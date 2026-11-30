<script setup>
// Faturamento de cada cliente: caixa horizontal com um ponto por cliente por
// cima (boxplot com strip plot). Uma caixa só, da seleção atual: acompanha
// os filtros do topo do Dashboard. Com menos de 5 clientes, a caixa some e
// ficam só os pontos (poucos dados para uma caixa ter sentido).
//
// Sem jargão na tela: nada de "Q1", "Q3" ou "IQR". A caixa é "a metade do
// meio dos clientes" e a linha laranja é "o cliente típico" (mediana).
// Pontos em cinza; só os clientes fora do padrão em laranja.
//
// Desenhado com o Chart.js: os pontos são um gráfico de dispersão, e a caixa
// e as linhas laterais são desenhadas por um plugin deste arquivo (o
// Chart.js não tem boxplot). Os números vêm de utils/estatistica.js, com o
// mesmo método do pandas.
import { computed, nextTick, ref, watch } from 'vue'
import { Chart, LinearScale, PointElement, Tooltip } from 'chart.js'
import { Scatter } from 'vue-chartjs'
import { resumoDistribuicao } from '../../utils/estatistica'
import { formatarMoeda, formatarMoedaCurta } from '../../utils/moeda'

Chart.register(PointElement, LinearScale, Tooltip)

const props = defineProps({
  // Clientes da seleção atual: [{ nome_cliente, faturamento }]
  clientes: { type: Array, required: true }
})

const MINIMO_PARA_CAIXA = 5
const AZUL = '#006EB7'
const LARANJA_MEDIANA = '#FF8F00'
const LARANJA_ALERTA = '#EA580C'
const CINZA_PONTO = 'rgba(156, 163, 175, 0.7)'

const resumo = computed(() => resumoDistribuicao(props.clientes))
const mostrarCaixa = computed(() => props.clientes.length >= MINIMO_PARA_CAIXA)

// Espalhamento vertical fixo (sempre igual para o mesmo cliente), para os
// pontos com faturamento parecido não ficarem um em cima do outro
const espalhar = indice => (((indice * 37) % 11) / 10 - 0.5) * 0.5

const pontos = computed(() => (resumo.value?.clientes ?? []).map((cliente, indice) => ({
  x: cliente.faturamento,
  y: espalhar(indice),
  nome: cliente.nome,
  fora: mostrarCaixa.value && cliente.fora
})))

const foraDoPadrao = computed(() => pontos.value.filter(ponto => ponto.fora))

const dados = computed(() => ({
  datasets: [
    {
      label: 'Clientes',
      data: pontos.value.filter(ponto => !ponto.fora),
      backgroundColor: CINZA_PONTO,
      borderColor: 'rgba(107, 114, 128, 0.8)',
      borderWidth: 1,
      pointRadius: 5,
      pointHoverRadius: 7
    },
    {
      label: 'Fora do padrão',
      data: foraDoPadrao.value,
      backgroundColor: LARANJA_ALERTA,
      borderColor: '#9A3412',
      borderWidth: 1,
      pointRadius: 6,
      pointHoverRadius: 8
    },
    {
      // Ponto invisível no meio da caixa: é ele que abre o tooltip da caixa
      label: 'Caixa',
      data: mostrarCaixa.value && resumo.value ? [{ x: resumo.value.mediana, y: 0 }] : [],
      pointRadius: 0,
      pointHitRadius: 0,
      pointHoverRadius: 0
    }
  ]
}))

const INDICE_CAIXA = 2

// Filtro que esconde a caixa: fecha o tooltip dela, se estava aberto.
// Feito depois de o gráfico se atualizar, fora do ciclo de desenho.
const grafico = ref(null)
watch(mostrarCaixa, async visivel => {
  if (visivel) return
  await nextTick()
  const chart = grafico.value?.chart
  if (chart?.tooltip?.getActiveElements().length) {
    chart.tooltip.setActiveElements([], { x: 0, y: 0 })
    chart.update('none')
  }
})

// Desenha a caixa e as linhas laterais atrás dos pontos e abre o tooltip
// da caixa quando o mouse passa por ela
const pluginCaixa = {
  id: 'caixaDistribuicao',
  beforeDatasetsDraw(chart) {
    const r = resumo.value
    chart.$caixa = null
    if (!r || !mostrarCaixa.value) return
    const { ctx, scales: { x, y } } = chart
    const px = valor => x.getPixelForValue(valor)
    const topo = y.getPixelForValue(0.38)
    const base = y.getPixelForValue(-0.38)
    const meio = y.getPixelForValue(0)

    ctx.save()
    ctx.strokeStyle = AZUL
    ctx.lineWidth = 2
    // linhas laterais e as marcas nas pontas
    ctx.beginPath()
    ctx.moveTo(px(r.linhaInferior), meio); ctx.lineTo(px(r.q1), meio)
    ctx.moveTo(px(r.q3), meio); ctx.lineTo(px(r.linhaSuperior), meio)
    ctx.moveTo(px(r.linhaInferior), meio - 10); ctx.lineTo(px(r.linhaInferior), meio + 10)
    ctx.moveTo(px(r.linhaSuperior), meio - 10); ctx.lineTo(px(r.linhaSuperior), meio + 10)
    ctx.stroke()
    // caixa: a metade do meio dos clientes
    const esquerda = px(r.q1)
    const largura = Math.max(2, px(r.q3) - esquerda)
    ctx.fillStyle = 'rgba(0, 110, 183, 0.08)'
    ctx.fillRect(esquerda, topo, largura, base - topo)
    ctx.strokeRect(esquerda, topo, largura, base - topo)
    // cliente típico (mediana)
    ctx.strokeStyle = LARANJA_MEDIANA
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(px(r.mediana), topo); ctx.lineTo(px(r.mediana), base)
    ctx.stroke()
    ctx.restore()

    chart.$caixa = { esquerda, direita: esquerda + largura, topo, base }
  },
  afterEvent(chart, args) {
    const caixa = chart.$caixa
    const { event } = args
    if (!caixa || !['mousemove', 'click'].includes(event.type)) return
    const sobrePonto = chart.getElementsAtEventForMode(event, 'nearest', { intersect: true }, false).length > 0
    const dentro = event.x >= caixa.esquerda && event.x <= caixa.direita && event.y >= caixa.topo && event.y <= caixa.base
    if (dentro && !sobrePonto) {
      chart.tooltip.setActiveElements([{ datasetIndex: INDICE_CAIXA, index: 0 }], { x: event.x, y: event.y })
      args.changed = true
    }
  }
}

// Eixo com 3 ou 4 marcas "redondas" (1, 2, 2,5 ou 5 × 10ⁿ) que vão só até
// o maior cliente. Ex.: maior de R$ 7,2 mi → R$ 0, 2,5, 5 e 7,5 mi.
const eixo = computed(() => {
  const maior = Math.max(0, ...pontos.value.map(ponto => ponto.x))
  if (!maior) return { max: undefined, passo: undefined }
  const bruto = maior / 3
  const potencia = 10 ** Math.floor(Math.log10(bruto))
  const passo = [1, 2, 2.5, 5, 10].find(fator => fator * potencia >= bruto) * potencia
  return { max: Math.ceil(maior / passo) * passo, passo }
})

const opcoes = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  animation: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      displayColors: false,
      callbacks: {
        title: itens => {
          const item = itens[0]
          if (!item || item.datasetIndex === INDICE_CAIXA) return 'Metade do meio dos clientes'
          return item.raw.nome
        },
        label: item => {
          if (item.datasetIndex === INDICE_CAIXA) {
            const r = resumo.value
            return [
              `50% dos clientes faturam entre ${formatarMoedaCurta(r.q1)} e ${formatarMoedaCurta(r.q3)}`,
              `Cliente típico: ${formatarMoedaCurta(r.mediana)}`
            ]
          }
          return `${formatarMoeda(item.raw.x)}${item.raw.fora ? ' — fora do padrão' : ''}`
        }
      }
    }
  },
  scales: {
    x: {
      min: 0,
      max: eixo.value.max,
      grid: { color: '#F1F5F9' },
      border: { display: false },
      ticks: { stepSize: eixo.value.passo, callback: valor => formatarMoedaCurta(valor) },
      title: { display: true, text: 'Faturamento anual' }
    },
    y: { display: false, min: -0.6, max: 0.6 }
  }
}))

const frase = computed(() => {
  const r = resumo.value
  if (!r) return ''
  if (!mostrarCaixa.value) {
    return `Com menos de ${MINIMO_PARA_CAIXA} clientes na seleção, a caixa não aparece: cada ponto é um cliente.`
  }
  const meio = `Metade dos clientes fatura entre ${formatarMoedaCurta(r.q1)} e ${formatarMoedaCurta(r.q3)}; o cliente típico fatura ${formatarMoedaCurta(r.mediana)}.`
  const n = foraDoPadrao.value.length
  if (!n) return `${meio} Nenhum cliente fora do padrão.`
  const nomes = foraDoPadrao.value.slice(0, 3).map(ponto => ponto.nome).join(', ')
  const resto = n > 3 ? ` e mais ${n - 3}` : ''
  return `${meio} ${n === 1 ? '1 cliente fora do padrão' : `${n} clientes fora do padrão`}: ${nomes}${resto}.`
})

const descricao = computed(() => `Faturamento de cada cliente. ${frase.value}`)
</script>

<template>
  <article class="rounded-lg border border-gray-200 bg-white p-6">
    <h3 class="text-lg font-bold text-cti-grafite">
      Faturamento de cada cliente
    </h3>
    <p class="mt-1 text-sm text-gray-500">
      Como ler: cada ponto é um cliente. A caixa reúne a metade do meio dos clientes e a linha laranja marca o cliente típico. Em laranja forte, quem está muito acima ou abaixo dos demais.
    </p>

    <template v-if="resumo">
      <div class="mt-5 h-44">
        <Scatter ref="grafico" :data="dados" :options="opcoes" :plugins="[pluginCaixa]" :aria-label="descricao" role="img" />
      </div>

      <ul class="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-500" aria-hidden="true">
        <li class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-gray-400/70"></span>Cliente</li>
        <li v-if="foraDoPadrao.length" class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-orange-600"></span>Fora do padrão</li>
        <li v-if="mostrarCaixa" class="flex items-center gap-1.5"><span class="h-2.5 w-4 border-2 border-cti-azul bg-blue-50"></span>Metade do meio</li>
        <li v-if="mostrarCaixa" class="flex items-center gap-1.5"><span class="h-3 w-0.5 bg-cti-laranja"></span>Cliente típico</li>
      </ul>

      <p class="mt-4 rounded-md bg-gray-50 px-4 py-2.5 text-sm text-cti-grafite">
        {{ frase }}
      </p>
    </template>

    <p v-else class="mt-5 text-sm text-gray-500">Nenhum cliente nesta base.</p>
  </article>
</template>
