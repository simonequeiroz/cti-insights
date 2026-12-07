<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useUploadStore } from '../../stores/uploadStore'
import { USAR_MOCK } from '../../services/api'
import { contar, formatarNumero } from '../../utils/datas'

// Etapa 3: mostrar o impacto na base. Quem salva é a tela (evento
// "confirmar"): confirmarImportacao() limpa a análise, e isso tira este
// componente da tela antes de ele conseguir avisar que terminou.
const emit = defineEmits(['voltar', 'confirmar'])
const upload = useUploadStore()

const analise = computed(() => upload.analise)
const ignoradas = computed(() => analise.value.linhasComErro.length)

// Só no modo API: o ETL em Python descarta segmentos fora da lista conhecida.
const descartadasPorSegmento = computed(() => {
  if (USAR_MOCK) {
    return 0
  }

  return analise.value.segmentosNaoReconhecidos.reduce((total, segmento) => total + segmento.quantidade, 0)
})

const impacto = computed(() => [
  { rotulo: 'Novos clientes', valor: `+${formatarNumero(analise.value.clientesNovos)}`, classe: 'text-green-700' },
  { rotulo: 'Já estavam na carteira', valor: formatarNumero(analise.value.clientesAtualizados), classe: 'text-cti-grafite' },
  { rotulo: 'Saem da carteira', valor: formatarNumero(analise.value.foraDaPlanilha.length), classe: analise.value.foraDaPlanilha.length ? 'text-cti-laranja-texto' : 'text-cti-grafite' }
])

// Proteção contra planilha errada: se mais da metade da carteira atual vai
// sair, o botão só libera depois de a pessoa marcar que entendeu
const ciente = ref(false)
const exigeCiencia = computed(() => Boolean(analise.value.baseAnterior)
  && analise.value.foraDaPlanilha.length > analise.value.baseAnterior / 2)

const MAX_NOMES = 10

const listarNomes = nomes => {
  const restantes = nomes.length - MAX_NOMES
  return nomes.slice(0, MAX_NOMES).join(', ') + (restantes > 0 ? ` e mais ${restantes}` : '')
}

const nomesForaDaPlanilha = computed(() => listarNomes(analise.value.foraDaPlanilha.map(cliente => cliente.nome_cliente)))

// Relógio desde o clique em "Importar": no plano gratuito o envio pode levar
// até 1 minuto (servidores acordando), e o relógio mostra que a tela não travou.
// Conta a partir do horário guardado no store, então não atrasa.
const segundos = ref(0)
let relogio = null

const pararRelogio = () => {
  clearInterval(relogio)
  relogio = null
}

const atualizarRelogio = () => {
  segundos.value = upload.inicioImportacao ? Math.floor((Date.now() - upload.inicioImportacao) / 1000) : 0
}

watch(() => upload.carregando, carregando => {
  pararRelogio()
  atualizarRelogio()
  if (carregando) relogio = setInterval(atualizarRelogio, 250)
}, { immediate: true })

onBeforeUnmount(pararRelogio)

const relogioTexto = computed(() => `${Math.floor(segundos.value / 60)}:${String(segundos.value % 60).padStart(2, '0')}`)

// Etapas que a tela acompanha de verdade. O servidor só responde no fim, por
// isso padronizar, calcular e gravar aparecem juntos numa etapa só.
const ORDEM_ETAPAS = ['conferida', 'servidor', 'atualizando']
const passosImportacao = computed(() => {
  const atual = ORDEM_ETAPAS.indexOf(upload.etapaImportacao)
  return [
    { id: 'conferida', texto: 'Planilha conferida no navegador' },
    { id: 'servidor', texto: USAR_MOCK ? 'Gravando a carteira neste navegador' : 'Servidor processando: padronizando, calculando os indicadores e gravando a carteira' },
    { id: 'atualizando', texto: 'Atualizando o Dashboard e a lista de clientes' }
  ].map((passo, indice) => ({
    ...passo,
    estado: indice < atual ? 'feito' : indice === atual ? 'andamento' : 'espera'
  }))
})
</script>

<template>
  <section
    aria-labelledby="confirmar-titulo"
    class="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8"
  >
    <header>
      <h2 id="confirmar-titulo" class="text-xl font-bold text-cti-grafite">
        Confirme a importação
      </h2>
      <p class="mt-1 text-sm text-gray-500">
        <template v-if="analise.baseAnterior">
          Esta planilha substitui a carteira atual ({{ contar(analise.baseAnterior, 'cliente', 'clientes') }}).
        </template>
        <template v-else>
          Esta será a primeira carteira do sistema.
        </template>
      </p>
    </header>

    <dl class="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div
        v-for="item in impacto"
        :key="item.rotulo"
        class="rounded-lg bg-gray-50 px-4 py-3"
      >
        <dt class="text-xs text-gray-500">{{ item.rotulo }}</dt>
        <dd class="mt-1 text-2xl font-bold" :class="item.classe">{{ item.valor }}</dd>
      </div>
    </dl>

    <!-- O aviso mais importante vem primeiro -->
    <div
      v-if="analise.foraDaPlanilha.length"
      role="alert"
      class="rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
    >
      <p class="font-semibold">
        {{ analise.foraDaPlanilha.length === 1 ? '1 cliente da carteira atual não está nesta planilha:' : `${formatarNumero(analise.foraDaPlanilha.length)} clientes da carteira atual não estão nesta planilha:` }}
      </p>
      <p class="mt-1">{{ nomesForaDaPlanilha }}.</p>
      <p class="mt-1">
        {{ analise.foraDaPlanilha.length === 1 ? 'Ele sai' : 'Eles saem' }} da carteira ao confirmar. Se a planilha está incompleta, volte e envie a carteira completa.
      </p>
      <label v-if="exigeCiencia" class="mt-3 flex cursor-pointer items-start gap-2 rounded-md border border-amber-300 bg-white px-3 py-2 font-semibold">
        <input v-model="ciente" type="checkbox" class="mt-0.5 h-4 w-4 shrink-0 accent-cti-laranja-texto" />
        <span>Entendi que {{ contar(analise.foraDaPlanilha.length, 'cliente sai', 'clientes saem') }} da carteira ao confirmar.</span>
      </label>
    </div>

    <p
      v-if="analise.importacaoAnterior"
      class="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
    >
      Atenção: esta mesma planilha já foi importada antes. Confirme só se quiser reimportá-la.
    </p>

    <p
      v-if="ignoradas"
      class="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
    >
      {{ ignoradas === 1
        ? '1 linha com erro não será importada. Você pode corrigir e enviar de novo depois; ela também fica disponível para download no histórico.'
        : `${formatarNumero(ignoradas)} linhas com erro não serão importadas. Você pode corrigir e enviar de novo depois; elas também ficam disponíveis para download no histórico.` }}
    </p>

    <p
      v-if="descartadasPorSegmento"
      class="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
    >
      {{ descartadasPorSegmento === 1
        ? '1 cliente com segmento não reconhecido será descartado no processamento e não entra na carteira.'
        : `${formatarNumero(descartadasPorSegmento)} clientes com segmento não reconhecido serão descartados no processamento e não entram na carteira.` }}
    </p>

    <div
      v-if="upload.totalErros"
      role="alert"
      class="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
    >
      <p v-for="erro in upload.erros" :key="erro">{{ erro }}</p>
    </div>

    <!-- Enquanto importa: aviso visível logo acima dos botões -->
    <div
      v-if="upload.carregando"
      role="status"
      class="rounded-md border border-blue-200 bg-blue-50 px-4 py-4 text-sm text-blue-900 sm:px-5"
    >
      <div class="flex items-center justify-between gap-4">
        <p class="flex items-center gap-3 text-base font-semibold">
          <svg class="h-5 w-5 shrink-0 animate-spin text-cti-azul" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.25" stroke-width="3" />
            <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
          </svg>
          Importando a planilha
        </p>
        <!-- O relógio muda a cada segundo: fora do leitor de tela -->
        <span
          class="font-['IBM_Plex_Mono'] text-2xl font-semibold tabular-nums text-cti-azul"
          aria-hidden="true"
          data-testid="relogio-importacao"
        >{{ relogioTexto }}</span>
      </div>

      <ol class="mt-3 space-y-2" aria-label="Andamento da importação" data-testid="etapas-importacao">
        <li
          v-for="passo in passosImportacao"
          :key="passo.id"
          class="flex items-start gap-2.5"
          :class="passo.estado === 'espera' ? 'text-blue-800/60' : 'text-blue-900'"
          :data-estado="passo.estado"
        >
          <span class="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden="true">
            <span v-if="passo.estado === 'feito'" class="font-bold text-green-600">✓</span>
            <svg v-else-if="passo.estado === 'andamento'" class="h-4 w-4 animate-spin text-cti-azul" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.25" stroke-width="3" />
              <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
            </svg>
            <span v-else class="h-2.5 w-2.5 rounded-full border-2 border-current"></span>
          </span>
          <span :class="{ 'font-semibold': passo.estado === 'andamento' }">
            {{ passo.texto }}
            <span class="sr-only">{{ passo.estado === 'feito' ? '(concluído)' : passo.estado === 'andamento' ? '(em andamento)' : '(a seguir)' }}</span>
          </span>
        </li>
      </ol>

      <p v-if="segundos >= 20 && !USAR_MOCK" class="mt-3 font-medium text-blue-900">
        O servidor gratuito pode estar acordando: na primeira importação do dia isso leva cerca de 1 minuto. Não feche esta página.
      </p>
      <p v-else class="mt-3 text-blue-800">
        Pode levar até 1 minuto no primeiro acesso do dia. Não feche esta página.
      </p>
    </div>

    <footer class="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-between">
      <button
        type="button"
        :disabled="upload.carregando"
        class="rounded-md border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-600 transition hover:enabled:bg-gray-50 disabled:opacity-50"
        @click="emit('voltar')"
      >
        Voltar
      </button>

      <button
        type="button"
        :disabled="upload.carregando || !upload.podeConfirmar || (exigeCiencia && !ciente)"
        :aria-busy="upload.carregando"
        class="inline-flex items-center justify-center gap-2 rounded-md bg-cti-laranja px-6 py-2.5 text-sm font-semibold text-cti-grafite shadow-sm transition hover:enabled:bg-cti-laranja-escuro"
        :class="upload.carregando ? 'cursor-wait' : 'disabled:cursor-not-allowed disabled:opacity-50'"
        @click="emit('confirmar')"
      >
        <svg v-if="upload.carregando" class="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.3" stroke-width="3" />
          <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
        </svg>
        {{ upload.carregando ? 'Importando...' : `${analise.importacaoAnterior ? 'Reimportar' : 'Importar'} ${contar(analise.entramNaCarteira, 'cliente', 'clientes')}` }}
      </button>
    </footer>

  </section>
</template>
