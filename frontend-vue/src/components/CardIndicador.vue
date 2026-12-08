<script setup>
// Cartão de indicador (KPI) do Dashboard. O mesmo componente mostra
// faturamento total, clientes, serviços contratados e ticket médio: quem usa
// passa o título, o valor já formatado, o ícone, a cor e (opcional) uma
// linha curta de contexto embaixo do número.
import { computed } from 'vue'

const props = defineProps({
  titulo: { type: String, required: true },
  valor: { type: [String, Number], required: true },
  // Caminho SVG (Heroicons, traço)
  icone: { type: String, default: '' },
  // azul | laranja | verde | roxo (mesma paleta dos gráficos e dos Insights)
  cor: { type: String, default: 'azul' },
  detalhe: { type: String, default: '' }
})

const CORES = {
  azul: { faixa: 'bg-cti-azul', icone: 'bg-blue-50 text-cti-azul' },
  laranja: { faixa: 'bg-cti-laranja', icone: 'bg-orange-50 text-cti-laranja-texto' },
  verde: { faixa: 'bg-lime-500', icone: 'bg-lime-50 text-lime-700' },
  roxo: { faixa: 'bg-violet-500', icone: 'bg-violet-50 text-violet-700' }
}
const estilo = computed(() => CORES[props.cor] ?? CORES.azul)
</script>

<template>
  <article class="relative min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
    <span class="absolute inset-x-0 top-0 h-1" :class="estilo.faixa" aria-hidden="true"></span>

    <div class="flex items-center gap-2.5">
      <span
        v-if="icone"
        class="flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
        :class="estilo.icone"
        aria-hidden="true"
      >
        <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" :d="icone" />
        </svg>
      </span>
      <p class="min-w-0 text-xs font-medium text-gray-500">
        {{ titulo }}
      </p>
    </div>

    <p class="mt-3 text-lg font-bold tracking-tight whitespace-nowrap text-cti-grafite sm:text-2xl">
      {{ valor }}
    </p>

    <p v-if="detalhe" class="mt-1 text-xs text-gray-500">
      {{ detalhe }}
    </p>
  </article>
</template>
