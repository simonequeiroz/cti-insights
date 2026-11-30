<script setup>
import { computed, ref } from 'vue'
import { PERMITIR_IMPORTACAO_PARCIAL, useUploadStore } from '../../stores/uploadStore'
import { USAR_MOCK } from '../../services/api'
import { formatarTamanho } from '../../utils/etl'
import { resumirCorrecoes } from '../../utils/correcoes'
import { contar, formatarDataHora, formatarNumero } from '../../utils/datas'
import TabelaProblemas from '../TabelaProblemas.vue'
import PreviaClientes from '../PreviaClientes.vue'

// Etapa 2: mostrar o que a análise encontrou. Nada foi salvo ainda.
const emit = defineEmits(['voltar', 'continuar'])
const upload = useUploadStore()

const analise = computed(() => upload.analise)
const correcoes = computed(() => resumirCorrecoes(analise.value.validos))
const totalComErro = computed(() => analise.value.linhasComErro.length)

const MAX_CORRECOES = 6
const verTodasCorrecoes = ref(false)

const correcoesVisiveis = computed(() => {
  return verTodasCorrecoes.value ? correcoes.value.lista : correcoes.value.lista.slice(0, MAX_CORRECOES)
})

const correcoesOcultas = computed(() => correcoes.value.lista.length - MAX_CORRECOES)

const rotuloContinuar = computed(() => {
  if (!totalComErro.value || !upload.podeConfirmar) {
    return 'Continuar para confirmar'
  }

  return totalComErro.value === 1
    ? 'Continuar sem a linha com erro'
    : `Continuar sem as ${formatarNumero(totalComErro.value)} linhas com erro`
})

const descartadosSegmento = computed(() => upload.totalClientes - analise.value.entramNaCarteira)

const indicadores = computed(() => [
  { rotulo: 'Linhas lidas', valor: formatarNumero(analise.value.linhasLidas), classe: 'bg-gray-50 text-cti-grafite' },
  // Quem tem segmento não reconhecido é descartado no processamento: não conta
  // Sem verde de propósito: nesta etapa nada foi salvo, e verde lia como "já importado"
  { rotulo: 'Podem ser importadas', valor: formatarNumero(analise.value.entramNaCarteira), classe: 'bg-gray-50 text-cti-grafite',
    nota: descartadosSegmento.value ? `+${formatarNumero(descartadosSegmento.value)} ${descartadosSegmento.value === 1 ? 'descartado' : 'descartados'} (segmento)` : '' },
  { rotulo: 'Corrigidas automaticamente', valor: formatarNumero(correcoes.value.clientesCorrigidos), classe: 'bg-blue-50 text-cti-azul' },
  { rotulo: 'Com erro', valor: formatarNumero(totalComErro.value), classe: totalComErro.value ? 'bg-red-50 text-red-600' : 'bg-gray-50 text-gray-500' }
])

const trocarArquivo = () => {
  upload.cancelarAnalise()
  emit('voltar')
}
</script>

<template>
  <section
    aria-labelledby="revisar-titulo"
    class="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8"
  >
    <header class="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 id="revisar-titulo" class="text-xl font-bold text-cti-grafite">
          Revise antes de importar
        </h2>
        <p class="mt-1 text-sm text-gray-500">
          Os dados abaixo já estão padronizados. Nada foi salvo ainda.
        </p>
      </div>
      <p class="text-xs text-gray-500">
        {{ analise.nomeArquivo }} · {{ formatarTamanho(analise.tamanho) }}
      </p>
    </header>

    <!-- Quem para aqui acha que já importou: deixa claro que falta confirmar -->
    <p
      v-if="upload.podeConfirmar"
      class="flex items-start gap-2 rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-cti-grafite"
    >
      <span aria-hidden="true" class="font-bold text-cti-azul">i</span>
      <span>
        <span class="font-semibold">Ainda não importado.</span>
        Confira os dados e clique em <span class="font-semibold">{{ rotuloContinuar }}</span>.
        A carteira só muda depois da confirmação, na próxima etapa.
      </span>
    </p>

    <!-- Mesma planilha (mesmo conteúdo) já importada antes -->
    <div
      v-if="analise.importacaoAnterior"
      role="alert"
      class="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
    >
      <p class="font-semibold">Esta planilha já foi importada.</p>
      <p class="mt-1">
        O mesmo conteúdo foi enviado como
        <span class="font-semibold">{{ analise.importacaoAnterior.nomeArquivo }}</span>
        em {{ formatarDataHora(analise.importacaoAnterior.dataHora) }}<template v-if="analise.importacaoAnterior.enviadoPor?.nome">
          por <span class="font-semibold">{{ analise.importacaoAnterior.enviadoPor.nome }}</span></template>.
        Importar de novo só repete a mesma base.
      </p>
    </div>

    <!-- Segmento fora da lista conhecida: novo ou erro de digitação -->
    <div
      v-if="analise.segmentosNaoReconhecidos.length"
      class="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
    >
      <p class="font-semibold">Confira estes segmentos: o sistema não os reconhece.</p>
      <p class="mt-1">
        <template v-for="(segmento, indice) in analise.segmentosNaoReconhecidos" :key="segmento.valor">
          {{ indice ? ', ' : '' }}<span class="font-semibold">{{ segmento.valor }}</span> ({{ contar(segmento.quantidade, 'cliente', 'clientes') }})</template>.
        <template v-if="USAR_MOCK">Se for erro de digitação, corrija a planilha e envie de novo.</template>
        <template v-else>
          <span class="font-semibold">Esses clientes serão descartados no processamento e não entram na carteira.</span>
          Corrija o segmento na planilha e envie de novo para incluí-los.
        </template>
      </p>
    </div>

    <!-- Números da análise -->
    <dl class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div
        v-for="item in indicadores"
        :key="item.rotulo"
        class="rounded-lg px-4 py-3"
        :class="item.classe"
      >
        <dt class="text-xs">{{ item.rotulo }}</dt>
        <dd class="mt-1 text-2xl font-bold">{{ item.valor }}</dd>
        <dd v-if="item.nota" class="text-xs text-amber-700">{{ item.nota }}</dd>
      </div>
    </dl>

    <div class="grid gap-6 lg:grid-cols-2">
      <!-- O que foi corrigido -->
      <div>
        <h3 class="text-sm font-bold text-cti-grafite">Corrigido automaticamente</h3>

        <p v-if="!correcoes.lista.length" class="mt-2 text-sm text-gray-500">
          Nenhuma correção necessária: a planilha já veio padronizada.
        </p>

        <ul v-else class="mt-2 divide-y divide-gray-100 rounded-md border border-gray-100 text-sm">
          <li
            v-for="correcao in correcoesVisiveis"
            :key="correcao.chave"
            class="flex items-center justify-between gap-3 px-3 py-2"
          >
            <span class="min-w-0 truncate">
              <span class="text-xs text-gray-400">{{ correcao.campo }}: </span>
              <span class="font-['IBM_Plex_Mono'] text-xs text-red-500 line-through">{{ correcao.de || '(vazio)' }}</span>
              <span aria-hidden="true"> → </span>
              <span class="sr-only"> corrigido para </span>
              <span class="font-semibold text-cti-grafite">{{ correcao.para }}</span>
            </span>
            <span class="shrink-0 text-xs text-gray-500">{{ correcao.quantidade }}×</span>
          </li>
        </ul>

        <button
          v-if="correcoesOcultas > 0"
          type="button"
          class="mt-2 text-xs font-semibold text-cti-azul hover:underline"
          :aria-expanded="verTodasCorrecoes"
          @click="verTodasCorrecoes = !verTodasCorrecoes"
        >
          {{ verTodasCorrecoes ? 'Mostrar menos' : `Ver mais ${contar(correcoesOcultas, 'correção', 'correções')}` }}
        </button>
      </div>

      <!-- O que precisa de ajuste -->
      <div>
        <h3 class="text-sm font-bold text-cti-grafite">Precisa de ajuste</h3>

        <p v-if="!totalComErro" class="mt-2 text-sm text-green-700">
          ✓ Nenhuma linha com erro.
        </p>

        <template v-else>
          <div class="mt-2">
            <TabelaProblemas :problemas="analise.problemas" :total="analise.totalProblemas" />
          </div>

          <button
            type="button"
            class="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-cti-azul hover:underline"
            @click="upload.baixarLinhasComErro()"
          >
            <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            {{ totalComErro === 1 ? 'Baixar a linha com erro' : `Baixar as ${formatarNumero(totalComErro)} linhas com erro` }}
          </button>
        </template>
      </div>
    </div>

    <!-- Prévia do que vai entrar -->
    <div v-if="upload.temDados">
      <h3 class="text-sm font-bold text-cti-grafite">Prévia do que será importado</h3>
      <p class="mb-3 mt-1 text-xs text-gray-500">
        Entram na carteira: {{ contar(analise.entramNaCarteira, 'cliente', 'clientes') }}<template v-if="descartadosSegmento"> ({{ formatarNumero(descartadosSegmento) }} na lista abaixo {{ descartadosSegmento === 1 ? 'será descartado' : 'serão descartados' }})</template> · Nível A: {{ formatarNumero(upload.clientesNivelA) }}
      </p>
      <PreviaClientes
        :clientes="analise.validos"
        :segmentos-descartados="USAR_MOCK ? [] : analise.segmentosNaoReconhecidos.map(s => s.valor)"
      />
    </div>

    <!-- Avisos que impedem continuar -->
    <p
      v-if="!upload.temDados"
      role="alert"
      class="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      Nenhuma linha pode ser importada. Corrija a planilha e envie de novo.
    </p>
    <p
      v-else-if="totalComErro && !PERMITIR_IMPORTACAO_PARCIAL"
      role="alert"
      class="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      A planilha só pode ser importada sem erros. Corrija {{ contar(totalComErro, 'linha', 'linhas') }} e envie de novo.
    </p>

    <footer class="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-between">
      <button
        type="button"
        class="rounded-md border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
        @click="trocarArquivo"
      >
        Trocar arquivo
      </button>

      <button
        type="button"
        :disabled="!upload.podeConfirmar"
        class="rounded-md bg-cti-azul px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:enabled:bg-cti-azul-escuro disabled:cursor-not-allowed disabled:opacity-50"
        @click="emit('continuar')"
      >
        {{ rotuloContinuar }} <span aria-hidden="true">→</span>
      </button>
    </footer>
  </section>
</template>
