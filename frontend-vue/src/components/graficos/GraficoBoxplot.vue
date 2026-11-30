<script setup>
// Boxplot do faturamento por segmento (segmento × faturamento_anual), com
// Chart.js e o plugin @sgratzl/chartjs-chart-boxplot (o Chart.js sozinho não
// tem boxplot). Uma caixa por segmento: vai do Q1 ao Q3 (a metade do meio
// dos clientes), a linha laranja é a mediana, os "bigodes" vão até o último
// cliente dentro da regra de 1,5 × IQR e os pontos laranja são os clientes
// fora do padrão do próprio segmento (outliers).
//
// O plugin recebe os números já calculados (utils/estatistica.js, mesmo
// método do pandas), então não refaz os quartis do jeito dele.
import { computed } from 'vue'
import { Chart, CategoryScale, LinearScale, Tooltip } from 'chart.js'
import { BoxPlotController, BoxAndWiskers } from '@sgratzl/chartjs-chart-boxplot'
import { Chart as GraficoChart } from 'vue-chartjs'
import { formatarMoeda, formatarMoedaCurta } from '../../utils/moeda'

Chart.register(BoxPlotController, BoxAndWiskers, CategoryScale, LinearScale, Tooltip)

const props = defineProps({
  // [{ segmento, clientes, minimo, q1, mediana, q3, maximo,
  //    bigodeInferior, bigodeSuperior, outliers: [{ nome, faturamento }] }]
  segmentos: { type: Array, required: true }
})

// Com menos de 4 clientes, a caixa diz pouco: avisamos na tabela
const POUCOS = 4

const dados = computed(() => ({
  labels: props.segmentos.map(s => s.segmento),
  datasets: [{
    label: 'Faturamento anual',
    data: props.segmentos.map(s => ({
      min: s.minimo,
      q1: s.q1,
      median: s.mediana,
      q3: s.q3,
      max: s.maximo,
      whiskerMin: s.bigodeInferior,
      whiskerMax: s.bigodeSuperior,
      outliers: s.outliers.map(o => o.faturamento)
    })),
    backgroundColor: '#E6F1F8',
    borderColor: '#006EB7',
    borderWidth: 2,
    medianColor: '#FF8F00',
    outlierBackgroundColor: '#FF8F00',
    outlierBorderColor: '#A85700',
    outlierRadius: 5,
    itemRadius: 0,
    meanRadius: 0,
    barPercentage: 0.6
  }]
}))

const opcoes = computed(() => ({
  indexAxis: 'y',
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        title: itens => itens[0]?.label ?? '',
        label: ctx => {
          const s = props.segmentos[ctx.dataIndex]
          const linhas = [
            `${s.clientes} ${s.clientes === 1 ? 'cliente' : 'clientes'}`,
            `Mediana: ${formatarMoeda(s.mediana)}`,
            `Metade do meio: ${formatarMoedaCurta(s.q1)} a ${formatarMoedaCurta(s.q3)}`,
            `Mínimo: ${formatarMoedaCurta(s.minimo)} · Máximo: ${formatarMoedaCurta(s.maximo)}`
          ]
          s.outliers.forEach(o => linhas.push(`Fora do padrão: ${o.nome} (${formatarMoedaCurta(o.faturamento)})`))
          return linhas
        }
      }
    }
  },
  scales: {
    x: {
      title: { display: true, text: 'Faturamento anual' },
      ticks: { callback: valor => formatarMoedaCurta(valor) }
    },
    y: {
      ticks: { font: { size: 12 } }
    }
  }
}))

// Altura acompanha o número de segmentos (cada caixa com espaço para ler)
const altura = computed(() => `${Math.max(180, props.segmentos.length * 48 + 70)}px`)

const foraDoPadrao = computed(() =>
  props.segmentos.flatMap(s => s.outliers.map(o => ({ ...o, segmento: s.segmento }))))

const frase = computed(() => {
  if (!props.segmentos.length) return ''
  const maior = props.segmentos.reduce((a, b) => (b.mediana > a.mediana ? b : a))
  const inicio = props.segmentos.length > 1
    ? `${maior.segmento} tem o faturamento típico mais alto (mediana de ${formatarMoedaCurta(maior.mediana)}).`
    : `Mediana de ${formatarMoedaCurta(maior.mediana)}.`
  const n = foraDoPadrao.value.length
  if (!n) return `${inicio} Nenhum cliente fora do padrão do próprio segmento.`
  const nomes = foraDoPadrao.value.slice(0, 3).map(o => `${o.nome} (${o.segmento})`).join(', ')
  const resto = n > 3 ? ` e mais ${n - 3}` : ''
  return `${inicio} ${n === 1 ? '1 cliente fora do padrão' : `${n} clientes fora do padrão`} do próprio segmento: ${nomes}${resto}.`
})

const descricao = computed(() =>
  'Boxplot do faturamento por segmento. ' + props.segmentos
    .map(s => `${s.segmento}: mediana ${formatarMoeda(s.mediana)}, ${s.outliers.length} fora do padrão`)
    .join('; '))
</script>

<template>
  <article class="rounded-lg border border-gray-200 bg-white p-6">
    <h3 class="text-lg font-bold text-cti-grafite">
      Faturamento por segmento e valores fora do padrão (boxplot)
    </h3>
    <p class="mt-1 text-sm text-gray-500">
      Como ler: cada caixa é um segmento e reúne a metade do meio dos seus clientes; a linha laranja é a mediana (o cliente típico); os pontos laranja são clientes muito acima ou abaixo dos demais do mesmo segmento. Passe o mouse para ver os nomes.
    </p>

    <template v-if="segmentos.length">
      <div class="mt-5" :style="{ height: altura }">
        <GraficoChart
          type="boxplot"
          :data="dados"
          :options="opcoes"
          :aria-label="descricao"
          role="img"
        />
      </div>

      <div class="mt-4 overflow-x-auto">
        <table class="w-full min-w-[520px] text-left text-sm">
          <thead class="text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th class="py-2 pr-3 font-semibold">Segmento</th>
              <th class="py-2 pr-3 text-right font-semibold">Clientes</th>
              <th class="py-2 pr-3 text-right font-semibold text-cti-laranja-texto">Mediana</th>
              <th class="py-2 pr-3 text-right font-semibold">Q1 a Q3</th>
              <th class="py-2 font-semibold">Fora do padrão</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 text-cti-grafite">
            <tr v-for="s in segmentos" :key="s.segmento">
              <td class="py-2 pr-3 font-medium">{{ s.segmento }}</td>
              <td class="py-2 pr-3 text-right">
                {{ s.clientes }}
                <span v-if="s.clientes < POUCOS" class="block text-xs text-gray-500">poucos dados</span>
              </td>
              <td class="py-2 pr-3 text-right font-semibold">{{ formatarMoedaCurta(s.mediana) }}</td>
              <td class="py-2 pr-3 text-right">{{ formatarMoedaCurta(s.q1) }} a {{ formatarMoedaCurta(s.q3) }}</td>
              <td class="py-2">
                {{ s.outliers.length ? s.outliers.map(o => o.nome).join(', ') : '—' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p class="mt-4 rounded-md bg-gray-50 px-4 py-2.5 text-sm text-cti-grafite">
        {{ frase }}
      </p>
    </template>

    <p v-else class="mt-5 text-sm text-gray-500">Nenhum cliente nesta base.</p>
  </article>
</template>
