<script setup>
// Resumo do faturamento da seleção atual, em cards (sem gráfico de boxplot,
// a pedido da professora). Mostra os mesmos números que o boxplot mostraria:
// menor e maior faturamento, cliente típico (mediana), a metade do meio dos
// clientes (do 1º ao 3º quartil) e quem está fora do padrão (regra de
// 1,5 × a distância entre os quartis). Acompanha os filtros do topo.
//
// Sem jargão na tela: nada de "Q1", "Q3" ou "IQR". Os números vêm de
// utils/estatistica.js, com o mesmo método do pandas (batem com o Python).
import { computed } from 'vue'
import { resumoDistribuicao } from '../utils/estatistica'
import { formatarMoedaCurta } from '../utils/moeda'

const props = defineProps({
  // Clientes da seleção atual: [{ nome_cliente, faturamento }]
  clientes: { type: Array, required: true }
})

// Com poucos clientes, "fora do padrão" não tem sentido estatístico
const MINIMO_PARA_PADRAO = 5

const resumo = computed(() => resumoDistribuicao(props.clientes))
const avaliaPadrao = computed(() => props.clientes.length >= MINIMO_PARA_PADRAO)

const foraDoPadrao = computed(() =>
  avaliaPadrao.value ? (resumo.value?.clientes ?? []).filter(cliente => cliente.fora) : [])

const nomesFora = computed(() => {
  const lista = foraDoPadrao.value
  const nomes = lista.slice(0, 3).map(cliente => cliente.nome).join(', ')
  return lista.length > 3 ? `${nomes} e mais ${lista.length - 3}` : nomes
})

const cards = computed(() => {
  const r = resumo.value
  if (!r) return []
  const n = foraDoPadrao.value.length
  return [
    { titulo: 'Menor faturamento', valor: formatarMoedaCurta(r.minimo), detalhe: r.clientes[0].nome },
    { titulo: 'Cliente típico (mediana)', valor: formatarMoedaCurta(r.mediana), detalhe: 'metade fatura menos, metade fatura mais' },
    { titulo: 'Metade do meio fatura entre', valor: `${formatarMoedaCurta(r.q1)} e ${formatarMoedaCurta(r.q3)}`, detalhe: '50% dos clientes estão nesta faixa' },
    { titulo: 'Maior faturamento', valor: formatarMoedaCurta(r.maximo), detalhe: r.clientes[r.clientes.length - 1].nome },
    avaliaPadrao.value
      ? { titulo: 'Fora do padrão', valor: n === 1 ? '1 cliente' : `${n} clientes`, detalhe: n ? nomesFora.value : 'todos dentro do esperado', alerta: n > 0 }
      : { titulo: 'Fora do padrão', valor: '—', detalhe: `precisa de ${MINIMO_PARA_PADRAO} clientes ou mais` }
  ]
})

const frase = computed(() => {
  const r = resumo.value
  if (!r) return ''
  const meio = `Metade dos clientes fatura entre ${formatarMoedaCurta(r.q1)} e ${formatarMoedaCurta(r.q3)}; o cliente típico fatura ${formatarMoedaCurta(r.mediana)}.`
  if (!avaliaPadrao.value) {
    return `${meio} Com menos de ${MINIMO_PARA_PADRAO} clientes na seleção, não dá para apontar quem está fora do padrão.`
  }
  const n = foraDoPadrao.value.length
  if (!n) return `${meio} Nenhum cliente fora do padrão.`
  return `${meio} ${n === 1 ? '1 cliente fora do padrão' : `${n} clientes fora do padrão`}: ${nomesFora.value}.`
})
</script>

<template>
  <article class="rounded-lg border border-gray-200 bg-white p-6">
    <h3 class="text-lg font-bold text-cti-grafite">
      Resumo do faturamento dos clientes
    </h3>
    <p class="mt-1 text-sm text-gray-500">
      Os números que mostram onde está a maioria dos clientes e quem foge muito dos demais.
    </p>

    <template v-if="resumo">
      <ul class="mt-5 grid grid-cols-1 gap-3 @md:grid-cols-2 @3xl:grid-cols-5">
        <li
          v-for="card in cards"
          :key="card.titulo"
          class="min-w-0 rounded-xl border p-4"
          :class="card.alerta ? 'border-orange-200 bg-orange-50' : 'border-gray-200 bg-white'"
        >
          <p class="text-xs text-gray-500">
            {{ card.titulo }}
          </p>
          <p
            class="mt-2 text-lg font-bold tracking-tight"
            :class="card.alerta ? 'text-orange-700' : 'text-cti-grafite'"
          >
            {{ card.valor }}
          </p>
          <p class="mt-1 text-xs break-words text-gray-500">
            {{ card.detalhe }}
          </p>
        </li>
      </ul>

      <p class="mt-4 rounded-md bg-gray-50 px-4 py-2.5 text-sm text-cti-grafite">
        {{ frase }}
      </p>
    </template>

    <p v-else class="mt-5 text-sm text-gray-500">Nenhum cliente nesta base.</p>
  </article>
</template>
