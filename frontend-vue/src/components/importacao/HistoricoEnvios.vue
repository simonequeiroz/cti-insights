<script setup>
import { USAR_MOCK } from '../../services/api'
import { computed, ref } from 'vue'
import { useAuthStore } from '../../stores/authStore'
import { useUploadStore } from '../../stores/uploadStore'
import { contar, formatarDataHora, formatarNumero } from '../../utils/datas'
import TabelaProblemas from '../TabelaProblemas.vue'

// Histórico de importações: começa aberto, como no protótipo da tela.
const upload = useUploadStore()
const auth = useAuthStore()
const aberto = ref(true)
const detalhesAbertos = ref(new Set())

// O histórico é o registro de auditoria: remover pede confirmação
const remover = item => {
  if (window.confirm(`Remover "${item.nomeArquivo}" do histórico? Esta ação não pode ser desfeita.`)) {
    upload.removerDoHistorico(item.id)
  }
}

const alternarDetalhes = id => {
  const abertos = new Set(detalhesAbertos.value)
  abertos.has(id) ? abertos.delete(id) : abertos.add(id)
  detalhesAbertos.value = abertos
}

// O histórico registra planilhas e também as alterações feitas na tela
// Clientes (o Spring informa o tipo em tipoOperacao)
const ALTERACOES_MANUAIS = {
  CRIACAO_CLIENTE: 'Cliente incluído',
  EDICAO_CLIENTE: 'Cliente editado',
  EXCLUSAO_CLIENTE: 'Cliente excluído'
}

const ehManual = item => Boolean(ALTERACOES_MANUAIS[item.tipoOperacao])

// Ícones (Heroicons, traço) e cor de cada tipo de origem
const ICONES = {
  planilha: 'M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z',
  CRIACAO_CLIENTE: 'M12 4.5v15m7.5-7.5h-15',
  EDICAO_CLIENTE: 'm16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125',
  EXCLUSAO_CLIENTE: 'm14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0',
  relogio: 'M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  seta: 'm19.5 8.25-7.5 7.5-7.5-7.5'
}
const COR_ORIGEM = {
  planilha: 'bg-blue-50 text-cti-azul',
  CRIACAO_CLIENTE: 'bg-green-50 text-green-700',
  EDICAO_CLIENTE: 'bg-orange-50 text-cti-laranja-texto',
  EXCLUSAO_CLIENTE: 'bg-red-50 text-red-600'
}

const origem = item => {
  const tipo = ehManual(item) ? item.tipoOperacao : 'planilha'
  return ehManual(item)
    ? { titulo: ALTERACOES_MANUAIS[item.tipoOperacao], detalhe: 'Alteração na tela Clientes', icone: ICONES[tipo], cor: COR_ORIGEM[tipo] }
    : { titulo: item.nomeArquivo, detalhe: 'Planilha', icone: ICONES[tipo], cor: COR_ORIGEM[tipo] }
}

// Iniciais do responsável ("Ricardo Silvestre" → "RS"), como no menu lateral
const iniciais = nome => {
  const partes = (nome || '').split(' ').filter(Boolean)
  if (!partes.length) return '?'
  return (partes.length > 1 ? partes[0][0] + partes[partes.length - 1][0] : partes[0].slice(0, 2)).toUpperCase()
}

// Clientes na carteira depois deste registro
const clientesNaCarteira = item => item.linhasImportadas ?? (item.status === 'NORMALIZADO' ? item.linhasLidas : null)

// Carteira atual: a planilha concluída mais recente é a base; o total de
// clientes vem do registro concluído mais recente (pode ser uma alteração
// feita depois na tela Clientes). O histórico vem do mais novo para o mais antigo.
const planilhaAtual = computed(() => upload.historico.find(item => item.status === 'NORMALIZADO' && !ehManual(item)) || null)
const registroAtual = computed(() => upload.origemBaseAtual)
const alteracoesDepois = computed(() => {
  if (!planilhaAtual.value) return 0
  const fim = upload.historico.indexOf(planilhaAtual.value)
  return upload.historico.slice(0, fim).filter(item => item.status === 'NORMALIZADO' && ehManual(item)).length
})

// Situação: texto (o mesmo de antes), cor e ícone
const ICONE_SITUACAO = {
  ok: 'm4.5 12.75 6 6 9-13.5',
  aviso: 'M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z',
  erro: 'M6 18 18 6M6 6l12 12',
  processando: 'M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99'
}

const statusInfo = item => {
  if (item.status === 'PROCESSANDO') {
    return { texto: 'Processando...', classe: 'bg-orange-50 text-cti-laranja-texto ring-orange-200', icone: ICONE_SITUACAO.processando }
  }

  if (item.status === 'NORMALIZADO' && ehManual(item)) {
    return { texto: 'Atualizada', classe: 'bg-green-50 text-green-700 ring-green-200', icone: ICONE_SITUACAO.ok }
  }

  if (item.status === 'NORMALIZADO') {
    return item.linhasIgnoradas
      ? { texto: `${item.reimportacao ? 'Reimportado' : 'Importado'} (${contar(item.linhasIgnoradas, 'ignorada', 'ignoradas')})`, classe: 'bg-amber-50 text-amber-700 ring-amber-200', icone: ICONE_SITUACAO.aviso }
      : { texto: `${item.reimportacao ? 'Reimportado' : 'Importado'}`, classe: 'bg-green-50 text-green-700 ring-green-200', icone: ICONE_SITUACAO.ok }
  }

  return { texto: 'Com erro', classe: 'bg-red-50 text-red-600 ring-red-200', icone: ICONE_SITUACAO.erro }
}
</script>

<template>
  <section
    aria-labelledby="historico-titulo"
    class="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
  >
    <h2 id="historico-titulo">
      <button
        type="button"
        class="flex w-full items-center justify-between px-6 py-4 text-left transition hover:bg-gray-50"
        :aria-expanded="aberto"
        aria-controls="historico-conteudo"
        @click="aberto = !aberto"
      >
        <span class="flex min-w-0 items-center gap-3">
          <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-cti-azul" aria-hidden="true">
            <svg class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" :d="ICONES.relogio" />
            </svg>
          </span>
          <span class="min-w-0">
            <span class="block text-base font-bold text-cti-grafite">Histórico da carteira</span>
            <span class="mt-0.5 block text-xs font-normal text-gray-500">
              Planilhas enviadas e alterações feitas na tela Clientes, da mais recente para a mais antiga.
            </span>
          </span>
        </span>
        <span class="flex shrink-0 items-center gap-2 pl-3">
          <span class="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-600">
            {{ contar(upload.historico.length, 'registro', 'registros') }}
          </span>
          <svg
            class="h-4 w-4 text-gray-400 transition-transform"
            :class="aberto ? 'rotate-180' : ''"
            fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"
          >
            <path stroke-linecap="round" stroke-linejoin="round" :d="ICONES.seta" />
          </svg>
        </span>
      </button>
    </h2>

    <div v-if="aberto" id="historico-conteudo" class="border-t border-gray-200">
      <p
        v-if="!upload.historico.length"
        class="px-6 py-8 text-center text-sm text-gray-500"
      >
        Nenhuma planilha enviada ainda.
      </p>

      <!-- Carteira atual: a base que está valendo agora (sem <p class="rounded-md">:
           o teste de importação procura essa classe na caixa de detalhes) -->
      <div
        v-if="planilhaAtual && registroAtual"
        class="mx-6 mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-blue-100 bg-blue-50/60 px-4 py-3 text-sm"
      >
        <span class="text-xs font-bold uppercase tracking-wide text-cti-azul">Carteira atual</span>
        <span class="font-semibold text-cti-grafite">{{ planilhaAtual.nomeArquivo }}</span>
        <span v-if="clientesNaCarteira(registroAtual) != null" class="text-gray-600">
          <strong class="text-cti-grafite">{{ formatarNumero(clientesNaCarteira(registroAtual)) }}</strong> clientes
        </span>
        <span class="text-gray-600">{{ formatarDataHora(planilhaAtual.dataHora) }}</span>
        <span v-if="planilhaAtual.enviadoPor?.nome" class="text-gray-600">por {{ planilhaAtual.enviadoPor.nome }}</span>
        <span v-if="alteracoesDepois" class="text-xs text-gray-500">
          + {{ contar(alteracoesDepois, 'alteração', 'alterações') }} na tela Clientes depois
        </span>
      </div>

      <div v-if="upload.historico.length" class="relative mt-5 overflow-x-auto border-t border-gray-100">
        <p class="sticky left-0 px-4 py-2 text-xs text-gray-500 sm:hidden" aria-hidden="true">Arraste para o lado para ver todas as colunas →</p>
        <table class="w-full min-w-[680px] text-left text-sm">
          <caption class="sr-only">Planilhas enviadas e alterações na carteira, da mais recente para a mais antiga</caption>

          <thead class="bg-gray-50 text-gray-500">
            <tr>
              <th scope="col" class="px-4 py-3 font-semibold">Origem</th>
              <th scope="col" class="px-4 py-3 font-semibold">Data</th>
              <th scope="col" class="px-4 py-3 font-semibold">Responsável</th>
              <th scope="col" class="px-4 py-3 font-semibold">Clientes na carteira</th>
              <th scope="col" class="px-4 py-3 font-semibold">Situação</th>
              <th scope="col" class="px-4 py-3 font-semibold"><span class="sr-only">Ações</span></th>
            </tr>
          </thead>

          <tbody>
            <template v-for="item in upload.historico" :key="item.id">
              <tr class="border-t border-gray-100 transition-colors hover:bg-gray-50">
                <th scope="row" class="px-4 py-3.5 font-semibold text-cti-grafite">
                  <span class="flex items-center gap-3">
                    <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-md" :class="origem(item).cor" aria-hidden="true">
                      <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" :d="origem(item).icone" />
                      </svg>
                    </span>
                    <span class="min-w-0 [overflow-wrap:anywhere]">
                      {{ origem(item).titulo }}
                      <!-- Planilha que é a base da carteira atual -->
                      <span
                        v-if="item === planilhaAtual"
                        class="mt-1 block w-fit whitespace-nowrap rounded-full bg-cti-azul px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white"
                        title="Base da carteira atual"
                      >
                        Base atual
                      </span>
                      <span class="mt-0.5 block text-xs font-normal text-gray-400">{{ origem(item).detalhe }}</span>
                    </span>
                  </span>
                </th>

                <!-- Data em duas linhas (dia / hora), para a tabela caber sem rolar -->
                <td class="whitespace-nowrap px-4 py-3.5 text-gray-600">
                  <time :datetime="item.dataHora">
                    <span class="block">{{ formatarDataHora(item.dataHora).split(' às ')[0] }}</span>
                    <span class="block text-xs text-gray-400">às {{ formatarDataHora(item.dataHora).split(' às ')[1] }}</span>
                  </time>
                </td>

                <td class="px-4 py-3.5 text-gray-600" :title="item.enviadoPor?.email || ''">
                  <span v-if="item.enviadoPor?.nome" class="flex items-center gap-2">
                    <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#FFF4E5] font-['IBM_Plex_Mono'] text-[10px] font-bold text-cti-laranja-texto" aria-hidden="true">
                      {{ iniciais(item.enviadoPor.nome) }}
                    </span>
                    {{ item.enviadoPor.nome }}
                  </span>
                  <template v-else>--</template>
                </td>

                <td class="px-4 py-3.5">
                  <span class="font-semibold text-cti-grafite">{{ formatarNumero(clientesNaCarteira(item)) }}</span>
                </td>

                <td class="px-4 py-3.5">
                  <span class="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold ring-1" :class="statusInfo(item).classe">
                    <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true">
                      <path stroke-linecap="round" stroke-linejoin="round" :d="statusInfo(item).icone" />
                    </svg>
                    {{ statusInfo(item).texto }}
                  </span>

                  <button
                    v-if="item.mensagem"
                    type="button"
                    class="mt-1.5 block text-xs font-semibold text-cti-azul hover:underline"
                    :aria-expanded="detalhesAbertos.has(item.id)"
                    @click="alternarDetalhes(item.id)"
                  >
                    {{ detalhesAbertos.has(item.id) ? 'ocultar detalhes ▴' : 'ver detalhes ▾' }}
                  </button>
                </td>

                <td class="px-4 py-3.5">
                  <div class="flex items-center justify-end gap-3">
                    <button
                      v-if="item.conteudoOriginal"
                      type="button"
                      class="text-gray-400 transition hover:text-cti-azul"
                      aria-label="Baixar linhas com erro"
                      title="Baixar linhas com erro"
                      @click="upload.baixarOriginal(item)"
                    >
                      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                      </svg>
                    </button>

                    <!-- O histórico é o registro de auditoria: só o
                         Administrador remove itens -->
                    <button
                      v-if="USAR_MOCK && auth.pode('removerHistorico')"
                      type="button"
                      class="text-gray-400 transition hover:text-red-500"
                      aria-label="Remover do histórico"
                      title="Remover do histórico"
                      @click="remover(item)"
                    >
                      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </td>
              </tr>

              <tr v-if="item.mensagem && detalhesAbertos.has(item.id)" class="bg-gray-50/60">
                <td colspan="6" class="px-6 pb-5 pt-1">
                  <TabelaProblemas
                    v-if="item.problemas?.length"
                    :problemas="item.problemas"
                    :total="item.totalProblemas"
                  />
                  <p
                    v-else
                    class="rounded-md border bg-white px-3 py-2 text-xs"
                    :class="item.status === 'NORMALIZADO' ? 'border-green-200 text-green-700' : 'border-red-200 text-red-700'"
                  >
                    {{ item.mensagem.replace(/^ETL concluído/, 'Processamento concluído') }}
                  </p>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>
