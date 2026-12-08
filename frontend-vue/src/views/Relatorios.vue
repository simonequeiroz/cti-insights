<script setup>
import { lerDashboard, USAR_MOCK } from '../services/api'
import { computed, onMounted, ref, watch } from 'vue'
import Sidebar from '../components/Sidebar.vue'
import AppToast from '../components/AppToast.vue'
import FormularioCliente from '../components/FormularioCliente.vue'
import { useAuthStore } from '../stores/authStore'
import { useClientesStore } from '../stores/clientesStore'
import { useUploadStore } from '../stores/uploadStore'
import { dentroDoPeriodo, periodoInvertido } from '../utils/periodo'
import { exportarClientesCsv } from '../utils/exportarCsv'
import { analisarUpsell } from '../utils/upsell'

// Tela Clientes (rota /relatorios): a carteira atual com busca, filtros,
// ordenação, exportação e manutenção (incluir, editar e excluir).

const auth = useAuthStore()

// Base de clientes: vem do clientesStore (a mesma do Dashboard e da importação)
const clientesStore = useClientesStore()
const clientes = computed(() => clientesStore.lista)

// ---------- Oportunidades de upsell (selo na tabela) ----------

// codigo_cliente -> motivos. Na API vem do resultado do Python (o mesmo do
// Dashboard); no modo simulado, das regras de utils/upsell.js.
const upsellPorCodigo = ref(new Map())

const carregarUpsell = async () => {
  try {
    if (USAR_MOCK) {
      const { oportunidades } = analisarUpsell(clientes.value, clientes.value)
      upsellPorCodigo.value = new Map(oportunidades.map(({ cliente, motivos }) => [cliente.codigo_cliente, motivos]))
      return
    }

    const dashboard = await lerDashboard()
    const oportunidades = dashboard?.estatisticas?.upsell?.oportunidades ?? []
    upsellPorCodigo.value = new Map(oportunidades.map(item => [item.codigo, item.motivos ?? []]))
  } catch {
    // Sem o selo a tela continua funcionando
    upsellPorCodigo.value = new Map()
  }
}

const motivosUpsell = cliente => upsellPorCodigo.value.get(cliente.codigo_cliente)

onMounted(async () => {
  await clientesStore.carregar()
  await carregarUpsell()
})

// ---------- Busca e filtros ----------

const busca = ref('')
const filtroSegmento = ref('')
const filtroNivel = ref('')
const filtroConsultor = ref('')
// Só clientes com oportunidade de upsell (clique no resumo da carteira)
const soUpsell = ref(false)
// Celular: os filtros ficam recolhidos para a lista aparecer logo
const filtrosAbertos = ref(false)

// Período (data de contratação), como "aaaa-mm-dd"; vazio = sem limite.
const dataInicio = ref('')
const dataFim = ref('')

const periodoImpossivel = computed(() => periodoInvertido(dataInicio.value, dataFim.value))

const filtrosAtivos = computed(() => Boolean(
  busca.value.trim() || filtroSegmento.value || filtroNivel.value || filtroConsultor.value || dataInicio.value || dataFim.value || soUpsell.value
))

// Quantos filtros (fora a busca) estão ligados: aparece no botão "Filtros" do celular
const quantosFiltros = computed(() => [filtroSegmento.value, filtroNivel.value, filtroConsultor.value, dataInicio.value || dataFim.value, soUpsell.value]
  .filter(Boolean).length)

const limparFiltros = () => {
  busca.value = ''
  filtroSegmento.value = ''
  filtroNivel.value = ''
  filtroConsultor.value = ''
  dataInicio.value = ''
  dataFim.value = ''
  soUpsell.value = false
}

// Opções dos filtros: só o que existe na carteira atual
const opcoes = campo => [...new Set(clientes.value.map(cliente => cliente[campo]).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, 'pt-BR'))
const segmentos = computed(() => opcoes('segmento'))
const consultores = computed(() => opcoes('consultor'))

// Sem acento e minúsculo: "industria" acha "Indústria", "ana" acha "ANA"
const normalizar = texto => String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const clientesFiltrados = computed(() => {
  const termo = normalizar(busca.value.trim())

  return clientes.value.filter(cliente => {
    // Busca também por serviço, segmento e cidade (ex.: "Firewall", "Saúde", "Campinas")
    const textoBusca = !termo || [cliente.nome_cliente, cliente.codigo_cliente, cliente.consultor,
      cliente.segmento, cliente.cidade, cliente.servico, (cliente.servicos || []).join(' ')]
      .some(valor => normalizar(valor).includes(termo))

    return textoBusca &&
      (!filtroSegmento.value || cliente.segmento === filtroSegmento.value) &&
      (!filtroNivel.value || cliente.nivel_cliente === filtroNivel.value) &&
      (!filtroConsultor.value || cliente.consultor === filtroConsultor.value) &&
      dentroDoPeriodo(cliente, dataInicio.value, dataFim.value) &&
      (!soUpsell.value || Boolean(motivosUpsell(cliente)))
  })
})

// ---------- Ordenação (clique no cabeçalho) ----------

const COLUNAS_ORDENAVEIS = {
  nome_cliente: { rotulo: 'Empresa', primeiraDirecao: 'asc' },
  faturamento: { rotulo: 'Faturamento', primeiraDirecao: 'desc' },
  nivel_cliente: { rotulo: 'Nível', primeiraDirecao: 'asc' },
  data_contratacao: { rotulo: 'Contratação', primeiraDirecao: 'desc' }
}

const ordem = ref({ campo: 'nome_cliente', direcao: 'asc' })

const ordenarPor = campo => {
  ordem.value = ordem.value.campo === campo
    ? { campo, direcao: ordem.value.direcao === 'asc' ? 'desc' : 'asc' }
    : { campo, direcao: COLUNAS_ORDENAVEIS[campo].primeiraDirecao }
}

// Celular: a ordem vem de uma lista ("faturamento:desc")
const ordenarPelaLista = valor => {
  const [campo, direcao] = valor.split(':')
  ordem.value = { campo, direcao }
}

const ariaSort = campo => {
  if (ordem.value.campo !== campo) return 'none'
  return ordem.value.direcao === 'asc' ? 'ascending' : 'descending'
}

const setaOrdem = campo => {
  if (ordem.value.campo !== campo) return '↕'
  return ordem.value.direcao === 'asc' ? '↑' : '↓'
}

const clientesOrdenados = computed(() => {
  const { campo, direcao } = ordem.value
  const sinal = direcao === 'asc' ? 1 : -1

  return [...clientesFiltrados.value].sort((a, b) => {
    const x = a[campo]
    const y = b[campo]
    if (x == null && y == null) return 0
    if (x == null) return 1
    if (y == null) return -1
    const comparacao = typeof x === 'number' && typeof y === 'number'
      ? x - y
      : String(x).localeCompare(String(y), 'pt-BR')
    return comparacao * sinal
  })
})

// ---------- Resumo da lista filtrada ----------

const faturamentoFiltrado = computed(() => clientesFiltrados.value
  .reduce((total, cliente) => total + (Number(cliente.faturamento) || 0), 0))

const comUpsell = computed(() => clientesFiltrados.value.filter(cliente => motivosUpsell(cliente)).length)

const formatarCompacto = valor => valor.toLocaleString('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 1
})

// ---------- Paginação ----------

const ITENS_POR_PAGINA = 10
const paginaAtual = ref(1)

const totalPaginas = computed(() => Math.max(1, Math.ceil(clientesOrdenados.value.length / ITENS_POR_PAGINA)))

const clientesPaginados = computed(() => {
  const inicio = (paginaAtual.value - 1) * ITENS_POR_PAGINA
  return clientesOrdenados.value.slice(inicio, inicio + ITENS_POR_PAGINA)
})

// Mudou busca, filtro ou ordem: volta para a primeira página
watch([busca, filtroSegmento, filtroNivel, filtroConsultor, dataInicio, dataFim, soUpsell, ordem], () => {
  paginaAtual.value = 1
})

const paginaAnterior = () => {
  if (paginaAtual.value > 1) paginaAtual.value--
}

const proximaPagina = () => {
  if (paginaAtual.value < totalPaginas.value) paginaAtual.value++
}

// ---------- Formatação ----------

const formatarMoeda = valor => valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

const formatarData = valor => {
  if (!valor) return '—'
  const [ano, mes, dia] = valor.split('-')
  return `${dia}/${mes}/${ano}`
}

// ---------- Inclusão, edição e exclusão de clientes ----------

const formularioAberto = ref(false)
const clienteEmEdicao = ref(null)
const aviso = ref({ mensagem: '', tipo: 'sucesso' })
const excluindo = ref(null)

const podeEditar = computed(() => auth.pode('editarCliente'))
const podeExcluir = computed(() => auth.pode('excluirCliente'))
const mostrarAcoes = computed(() => podeEditar.value || podeExcluir.value)

const abrirFormulario = (cliente = null) => {
  clienteEmEdicao.value = cliente
  formularioAberto.value = true
}

// Depois de salvar ou excluir, o Python recalcula tudo: atualiza o selo
const aoSalvar = async mensagem => {
  formularioAberto.value = false
  aviso.value = { mensagem, tipo: 'sucesso' }
  await carregarUpsell()
}

const confirmarExclusao = async cliente => {
  const confirmou = window.confirm(
    `Excluir ${cliente.nome_cliente} (${cliente.codigo_cliente}) da carteira? Os indicadores do Dashboard serão recalculados sem esse cliente.`
  )
  if (!confirmou) return

  excluindo.value = cliente.codigo_cliente
  try {
    await clientesStore.excluirCliente(cliente)
    aviso.value = { mensagem: `${cliente.nome_cliente} foi excluído da carteira.`, tipo: 'sucesso' }
    await carregarUpsell()
  } catch (falha) {
    aviso.value = { mensagem: falha.message || 'Não foi possível excluir. Tente novamente.', tipo: 'erro' }
  } finally {
    excluindo.value = null
  }
}

// Só no modo simulado: zera o localStorage DESTE navegador (clientes e
// histórico). Com o back-end ligado, a exclusão é por cliente.
const limparDados = async () => {
  const confirmou = window.confirm(
    'Isso vai apagar os clientes e o histórico salvos neste navegador (dados de teste do modo simulado). Não tem como desfazer. Confirma?'
  )
  if (!confirmou) return
  await useUploadStore().limparDados()
}

const classeCampo = 'rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-cti-azul'

// Barrinha do faturamento: tamanho em relação ao maior cliente da lista
const maiorFaturamento = computed(() => Math.max(0, ...clientesFiltrados.value.map(cliente => Number(cliente.faturamento) || 0)))
const larguraFaturamento = cliente => maiorFaturamento.value > 0
  ? Math.max((Number(cliente.faturamento) || 0) / maiorFaturamento.value * 100, 2)
  : 0

// Nível com as cores do gráfico "Distribuição por nível" (A azul, B laranja, C cinza)
const ESTILO_NIVEL = {
  A: 'bg-cti-azul text-white',
  B: 'bg-cti-laranja text-cti-grafite',
  C: 'bg-slate-200 text-slate-700'
}
const estiloNivel = nivel => ESTILO_NIVEL[nivel] ?? 'bg-gray-100 text-gray-600'

// Serviços como lista: o Java manda "servicos" (lista) e "servico" com ";";
// o modo demonstração manda "servico" separado por vírgula
const listaServicos = cliente => Array.isArray(cliente.servicos) && cliente.servicos.length
  ? cliente.servicos
  : (cliente.servico || '').split(/[;,]/).map(s => s.trim()).filter(Boolean)

// Iniciais do consultor ("Ana Souza" → "AS"), como no menu lateral
const iniciais = nome => {
  const partes = (nome || '').split(' ').filter(Boolean)
  if (!partes.length) return '?'
  return (partes.length > 1 ? partes[0][0] + partes[partes.length - 1][0] : partes[0].slice(0, 2)).toUpperCase()
}

// Ícones (Heroicons, traço)
const ICONE_UPSELL = 'M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941'
const ICONE_CLIENTES = 'M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z'
const ICONE_BUSCA = 'm21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z'
</script>

<template>

  <div class="flex min-h-screen flex-col sm:flex-row">

    <Sidebar />

    <div class="grid-background min-w-0 flex-1">

      <main class="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">

        <!-- TÍTULO + AÇÃO PRINCIPAL -->

        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 class="text-3xl font-bold text-cti-grafite">
              Clientes
            </h1>
            <p class="mt-2 text-sm text-gray-500">
              A carteira atual: encontre clientes, veja quem tem oportunidade de upsell e mantenha os dados em dia.
            </p>
          </div>

          <button
            v-if="podeEditar"
            type="button"
            @click="abrirFormulario()"
            class="rounded-md bg-cti-azul px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-cti-azul-escuro"
          >
            + Novo cliente
          </button>
        </div>

        <!-- BUSCA E FILTROS -->

        <div class="mt-6 rounded-lg border border-gray-200 bg-white p-4">
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label class="text-xs font-semibold text-gray-500 sm:col-span-2">
              Buscar
              <span class="relative mt-1 block">
                <svg class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" :d="ICONE_BUSCA" />
                </svg>
                <input
                  v-model="busca"
                  type="search"
                  placeholder="Empresa, código, consultor, serviço ou cidade"
                  :class="[classeCampo, 'w-full pl-9']"
                />
              </span>
            </label>

            <button
              type="button"
              class="flex items-center justify-between rounded-md border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 sm:col-span-2 md:hidden"
              :aria-expanded="filtrosAbertos"
              @click="filtrosAbertos = !filtrosAbertos"
            >
              <span>Filtros<template v-if="quantosFiltros"> ({{ quantosFiltros }} {{ quantosFiltros === 1 ? 'ativo' : 'ativos' }})</template></span>
              <span aria-hidden="true">{{ filtrosAbertos ? '▴' : '▾' }}</span>
            </button>

            <label class="text-xs font-semibold text-gray-500" :class="{ 'hidden md:block': !filtrosAbertos }">
              Segmento
              <select v-model="filtroSegmento" :class="[classeCampo, 'mt-1 w-full']">
                <option value="">Todos</option>
                <option v-for="segmento in segmentos" :key="segmento" :value="segmento">{{ segmento }}</option>
              </select>
            </label>

            <label class="text-xs font-semibold text-gray-500" :class="{ 'hidden md:block': !filtrosAbertos }">
              Nível
              <select v-model="filtroNivel" :class="[classeCampo, 'mt-1 w-full']">
                <option value="">Todos</option>
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
              </select>
            </label>

            <label class="text-xs font-semibold text-gray-500 sm:col-span-2" :class="{ 'hidden md:block': !filtrosAbertos }">
              Consultor
              <select v-model="filtroConsultor" :class="[classeCampo, 'mt-1 w-full']">
                <option value="">Todos</option>
                <option v-for="consultor in consultores" :key="consultor" :value="consultor">{{ consultor }}</option>
              </select>
            </label>

            <label class="text-xs font-semibold text-gray-500" :class="{ 'hidden md:block': !filtrosAbertos }">
              Contratação de
              <input v-model="dataInicio" type="date" :class="[classeCampo, 'mt-1 w-full']" />
            </label>

            <label class="text-xs font-semibold text-gray-500" :class="{ 'hidden md:block': !filtrosAbertos }">
              até
              <input v-model="dataFim" type="date" :class="[classeCampo, 'mt-1 w-full']" />
            </label>
          </div>

          <div class="mt-3 flex flex-wrap items-center justify-end gap-3">
            <span
              v-if="quantosFiltros"
              class="mr-auto rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-cti-azul-escuro"
            >
              {{ quantosFiltros }} {{ quantosFiltros === 1 ? 'filtro ativo' : 'filtros ativos' }}
            </span>

            <button
              v-if="filtrosAtivos"
              type="button"
              @click="limparFiltros"
              class="text-sm font-medium text-cti-azul transition hover:underline"
            >
              Limpar filtros
            </button>

            <button
              v-if="clientes.length && USAR_MOCK && auth.pode('limparDados')"
              type="button"
              @click="limparDados"
              class="text-sm font-medium text-red-500 transition hover:text-red-600"
            >
              Limpar dados locais deste navegador
            </button>

            <button
              v-if="clientesOrdenados.length"
              type="button"
              @click="exportarClientesCsv(clientesOrdenados)"
              class="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition hover:border-cti-azul hover:text-cti-azul"
              title="Baixa os clientes desta lista (com a busca, os filtros e a ordem aplicados) para abrir no Excel"
            >
              Exportar CSV
            </button>
          </div>
        </div>

        <p
          v-if="periodoImpossivel"
          class="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
        >
          A data inicial é posterior à data final — nenhum cliente pode aparecer nesse período.
        </p>

        <!-- LISTA -->

        <section
          v-if="clientesOrdenados.length"
          aria-labelledby="carteira-titulo"
          class="@container mt-6 overflow-hidden rounded-lg border border-gray-200 bg-white"
        >

          <div class="flex items-start gap-3 border-b border-gray-200 p-5">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-cti-azul" aria-hidden="true">
              <svg class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" :d="ICONE_CLIENTES" />
              </svg>
            </span>
            <div class="min-w-0">
            <h2 id="carteira-titulo" class="text-lg font-bold text-cti-grafite">
              Carteira atual
            </h2>

            <!-- Resumo do que está na tela (respeita busca e filtros) -->
            <p class="mt-1 text-sm text-gray-600" role="status">
              <span class="font-semibold text-cti-grafite">{{ clientesFiltrados.length }} de {{ clientes.length }} clientes</span>
              · <strong class="font-semibold text-cti-grafite">{{ formatarCompacto(faturamentoFiltrado) }}</strong> em faturamento
              <template v-if="comUpsell">
                ·
                <button
                  type="button"
                  :aria-pressed="soUpsell"
                  class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 transition"
                  :class="soUpsell ? 'bg-cti-laranja text-white ring-cti-laranja' : 'bg-orange-50 text-cti-laranja-texto ring-orange-200 hover:bg-orange-100'"
                  :title="soUpsell ? 'Mostrar todos os clientes' : 'Mostrar só os clientes com oportunidade de upsell'"
                  @click="soUpsell = !soUpsell"
                >
                  <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" :d="ICONE_UPSELL" />
                  </svg>
                  {{ soUpsell ? `Mostrando só os ${comUpsell} com upsell · ver todos` : `${comUpsell} com oportunidade de upsell` }}
                </button>
              </template>
            </p>
            </div>
          </div>

          <!-- Computador: tabela com cabeçalhos que ordenam -->
          <!-- A tabela aparece só quando cabe inteira (sem rolar para o lado);
               com menos espaço, a lista em cards abaixo -->
          <div class="hidden overflow-x-auto @min-[58rem]:block">
            <table class="w-full text-left text-sm">
              <thead class="bg-gray-50">
                <tr>
                  <th class="px-3 py-4 font-semibold text-gray-500">Código</th>

                  <th class="px-3 py-4 font-semibold text-gray-500" :aria-sort="ariaSort('nome_cliente')">
                    <button type="button" class="inline-flex items-center gap-1 hover:text-cti-azul" @click="ordenarPor('nome_cliente')">
                      Empresa
                      <span aria-hidden="true" :class="ordem.campo === 'nome_cliente' ? 'text-cti-azul' : 'text-gray-300'">{{ setaOrdem('nome_cliente') }}</span>
                    </button>
                  </th>

                  <th class="px-3 py-4 font-semibold text-gray-500">Consultor</th>
                  <th class="px-3 py-4 font-semibold text-gray-500">Segmento</th>

                  <th
                    v-for="campo in ['faturamento', 'nivel_cliente']"
                    :key="campo"
                    class="px-3 py-4 font-semibold text-gray-500"
                    :aria-sort="ariaSort(campo)"
                  >
                    <button type="button" class="inline-flex items-center gap-1 hover:text-cti-azul" @click="ordenarPor(campo)">
                      {{ COLUNAS_ORDENAVEIS[campo].rotulo }}
                      <span aria-hidden="true" :class="ordem.campo === campo ? 'text-cti-azul' : 'text-gray-300'">{{ setaOrdem(campo) }}</span>
                    </button>
                  </th>

                  <th class="px-3 py-4 font-semibold text-gray-500">Serviços</th>

                  <th class="px-3 py-4 font-semibold text-gray-500" :aria-sort="ariaSort('data_contratacao')">
                    <button type="button" class="inline-flex items-center gap-1 text-left hover:text-cti-azul" @click="ordenarPor('data_contratacao')">
                      {{ COLUNAS_ORDENAVEIS.data_contratacao.rotulo }}
                      <span aria-hidden="true" :class="ordem.campo === 'data_contratacao' ? 'text-cti-azul' : 'text-gray-300'">{{ setaOrdem('data_contratacao') }}</span>
                    </button>
                  </th>

                  <th v-if="mostrarAcoes" class="px-3 py-4 text-right font-semibold text-gray-500">Ações</th>
                </tr>
              </thead>

              <tbody>
                <tr
                  v-for="(cliente, indice) in clientesPaginados"
                  :key="cliente.codigo_cliente || `${cliente.nome_cliente}-${indice}`"
                  class="border-t border-gray-200 align-top transition-colors hover:bg-gray-50"
                >
                  <td class="whitespace-nowrap px-3 py-4 font-['IBM_Plex_Mono'] text-xs text-gray-500">{{ cliente.codigo_cliente || '—' }}</td>

                  <td class="px-3 py-4 font-semibold text-cti-grafite">
                    {{ cliente.nome_cliente }}
                    <span
                      v-if="motivosUpsell(cliente)"
                      class="ml-1 inline-flex cursor-help items-center gap-0.5 rounded-full bg-orange-50 px-2 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wide text-cti-laranja-texto ring-1 ring-orange-200"
                      :title="motivosUpsell(cliente).join(' · ')"
                      :aria-label="`Oportunidade de upsell: ${motivosUpsell(cliente).join('; ')}`"
                    ><svg class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" :d="ICONE_UPSELL" /></svg>Upsell</span>
                    <p v-if="motivosUpsell(cliente)" class="mt-1 max-w-xs text-xs font-normal text-cti-laranja-texto">{{ motivosUpsell(cliente)[0] }}</p>
                  </td>

                  <td class="px-3 py-4 text-gray-600">
                    <span v-if="cliente.consultor" class="flex items-center gap-2 whitespace-nowrap">
                      <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#FFF4E5] font-['IBM_Plex_Mono'] text-[10px] font-bold text-cti-laranja-texto" aria-hidden="true">{{ iniciais(cliente.consultor) }}</span>
                      {{ cliente.consultor }}
                    </span>
                    <template v-else>—</template>
                  </td>
                  <td class="px-3 py-4">
                    <span class="whitespace-nowrap rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">{{ cliente.segmento }}</span>
                  </td>
                  <td class="whitespace-nowrap px-3 py-4">
                    <span class="font-semibold text-cti-grafite">{{ cliente.faturamento != null ? formatarMoeda(cliente.faturamento) : '—' }}</span>
                    <div v-if="cliente.faturamento != null" class="mt-1.5 h-1.5 w-24 rounded-full bg-gray-100" aria-hidden="true">
                      <div class="h-1.5 rounded-full bg-cti-azul" :style="{ width: larguraFaturamento(cliente) + '%' }"></div>
                    </div>
                  </td>

                  <td class="px-3 py-4">
                    <span
                      class="inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold"
                      :class="estiloNivel(cliente.nivel_cliente)"
                      :title="'Nível ' + cliente.nivel_cliente"
                    >{{ cliente.nivel_cliente }}</span>
                  </td>

                  <td class="px-3 py-4">
                    <ul v-if="listaServicos(cliente).length" class="flex max-w-[12rem] flex-wrap gap-1">
                      <li
                        v-for="servico in listaServicos(cliente)"
                        :key="servico"
                        class="whitespace-nowrap rounded-md border border-blue-100 bg-blue-50 px-1.5 py-0.5 text-[11px] text-cti-azul-escuro"
                      >{{ servico }}</li>
                    </ul>
                    <span v-else class="text-gray-400">—</span>
                  </td>
                  <td class="whitespace-nowrap px-3 py-4 text-gray-600">{{ formatarData(cliente.data_contratacao) }}</td>

                  <td v-if="mostrarAcoes" class="whitespace-nowrap px-3 py-4 text-right">
                    <button
                      v-if="podeEditar"
                      type="button"
                      :aria-label="`Editar ${cliente.nome_cliente}`"
                      class="rounded-md border border-gray-300 px-2.5 py-1 text-xs font-semibold text-cti-azul transition hover:border-cti-azul hover:bg-blue-50"
                      @click="abrirFormulario(cliente)"
                    >
                      Editar
                    </button>
                    <button
                      v-if="podeExcluir"
                      type="button"
                      :disabled="excluindo === cliente.codigo_cliente"
                      :aria-label="`Excluir ${cliente.nome_cliente}`"
                      class="ml-1.5 rounded-md border border-gray-300 px-2.5 py-1 text-xs font-semibold text-red-600 transition hover:border-red-300 hover:bg-red-50 disabled:opacity-50"
                      @click="confirmarExclusao(cliente)"
                    >
                      {{ excluindo === cliente.codigo_cliente ? 'Excluindo...' : 'Excluir' }}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Celular e tablet: um cartão por cliente, ações sempre visíveis -->
          <div class="@min-[58rem]:hidden">
            <label class="flex items-center gap-2 border-b border-gray-100 px-5 py-3 text-xs font-semibold text-gray-500">
              Ordenar por
              <select
                :value="`${ordem.campo}:${ordem.direcao}`"
                class="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm font-normal text-gray-700"
                @change="ordenarPelaLista($event.target.value)"
              >
                <option value="nome_cliente:asc">Empresa (A–Z)</option>
                <option value="faturamento:desc">Maior faturamento</option>
                <option value="faturamento:asc">Menor faturamento</option>
                <option value="nivel_cliente:asc">Nível (A → C)</option>
                <option value="data_contratacao:desc">Contratação mais recente</option>
                <option value="data_contratacao:asc">Contratação mais antiga</option>
              </select>
            </label>

            <ul class="divide-y divide-gray-100">
              <li
                v-for="(cliente, indice) in clientesPaginados"
                :key="cliente.codigo_cliente || `${cliente.nome_cliente}-${indice}`"
                class="px-5 py-4"
              >
                <div class="flex items-start justify-between gap-3">
                  <div class="min-w-0">
                    <p class="font-semibold text-cti-grafite">
                      {{ cliente.nome_cliente }}
                      <span
                        v-if="motivosUpsell(cliente)"
                        class="ml-1 inline-flex items-center gap-0.5 rounded-full bg-orange-50 px-2 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wide text-cti-laranja-texto ring-1 ring-orange-200"
                      ><svg class="h-3 w-3" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" :d="ICONE_UPSELL" /></svg>Upsell</span>
                    </p>
                    <p class="mt-0.5 text-xs text-gray-500">
                      {{ cliente.codigo_cliente }} · {{ cliente.segmento }} · {{ cliente.consultor || '—' }}
                    </p>
                  </div>
                  <span
                    class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                    :class="estiloNivel(cliente.nivel_cliente)"
                    :title="'Nível ' + cliente.nivel_cliente"
                  >{{ cliente.nivel_cliente }}</span>
                </div>

                <p class="mt-2 text-sm font-semibold text-cti-grafite">
                  {{ cliente.faturamento != null ? formatarMoeda(cliente.faturamento) : '—' }}
                  <span class="font-normal text-gray-500">· desde {{ formatarData(cliente.data_contratacao) }}</span>
                </p>
                <ul v-if="listaServicos(cliente).length" class="mt-2 flex flex-wrap gap-1">
                  <li
                    v-for="servico in listaServicos(cliente)"
                    :key="servico"
                    class="rounded-md border border-blue-100 bg-blue-50 px-1.5 py-0.5 text-[11px] text-cti-azul-escuro"
                  >{{ servico }}</li>
                </ul>
                <p v-else class="mt-1 text-xs text-gray-500">—</p>
                <p v-if="motivosUpsell(cliente)" class="mt-1 text-xs text-cti-laranja-texto">{{ motivosUpsell(cliente)[0] }}</p>

                <div v-if="mostrarAcoes" class="mt-3 flex gap-2">
                  <button
                    v-if="podeEditar"
                    type="button"
                    :aria-label="`Editar ${cliente.nome_cliente}`"
                    class="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-semibold text-cti-azul"
                    @click="abrirFormulario(cliente)"
                  >
                    Editar
                  </button>
                  <button
                    v-if="podeExcluir"
                    type="button"
                    :disabled="excluindo === cliente.codigo_cliente"
                    :aria-label="`Excluir ${cliente.nome_cliente}`"
                    class="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-semibold text-red-600 disabled:opacity-50"
                    @click="confirmarExclusao(cliente)"
                  >
                    {{ excluindo === cliente.codigo_cliente ? 'Excluindo...' : 'Excluir' }}
                  </button>
                </div>
              </li>
            </ul>
          </div>

          <div
            v-if="totalPaginas > 1"
            class="flex items-center justify-between border-t border-gray-200 px-5 py-4"
          >
            <p class="text-xs text-gray-500">
              Página {{ paginaAtual }} de {{ totalPaginas }}
            </p>

            <div class="flex gap-2">
              <button
                type="button"
                :disabled="paginaAtual === 1"
                class="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-600 disabled:cursor-not-allowed disabled:opacity-40 hover:enabled:bg-gray-50"
                @click="paginaAnterior"
              >
                Anterior
              </button>

              <button
                type="button"
                :disabled="paginaAtual === totalPaginas"
                class="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-600 disabled:cursor-not-allowed disabled:opacity-40 hover:enabled:bg-gray-50"
                @click="proximaPagina"
              >
                Próxima
              </button>
            </div>
          </div>

        </section>

        <!-- NADA PARA MOSTRAR -->

        <div
          v-else
          class="mt-6 rounded-lg border border-gray-200 bg-white p-8 text-center"
        >
          <h2 class="font-bold text-cti-grafite">
            {{ clientes.length ? 'Nenhum cliente com esses filtros.' : 'Nenhum cliente na carteira.' }}
          </h2>

          <p class="mt-2 text-sm text-gray-500">
            {{ clientes.length
              ? 'Tente outra busca ou limpe os filtros.'
              : auth.pode('importarPlanilha')
                ? 'Importe uma planilha na tela Importar.'
                : 'Peça a um Consultor para importar a carteira de clientes.' }}
          </p>

          <button
            v-if="clientes.length && filtrosAtivos"
            type="button"
            class="mt-6 rounded-md border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            @click="limparFiltros"
          >
            Limpar filtros
          </button>

          <RouterLink
            v-if="!clientes.length && auth.pode('importarPlanilha')"
            to="/upload"
            class="mt-6 inline-block rounded-md bg-cti-azul px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-cti-azul-escuro"
          >
            Importar planilha
          </RouterLink>
        </div>

      </main>

    </div>

    <FormularioCliente
      v-if="formularioAberto"
      :cliente="clienteEmEdicao"
      :consultores="consultores"
      @fechar="formularioAberto = false"
      @salvo="aoSalvar"
    />

    <AppToast
      :mensagem="aviso.mensagem"
      :tipo="aviso.tipo"
      @fechar="aviso.mensagem = ''"
    />

  </div>

</template>
