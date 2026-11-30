<script setup>
// Insights do Dashboard em três partes, do mais importante ao mais técnico:
// 1. Insight principal (Curva ABC): card em destaque, com recomendação;
// 2. Carteira e equipe: segmento, consultor, serviço e contratações;
// 3. Análises estatísticas: média × mediana, correlação e qui-quadrado.
// O grupo e a recomendação vêm de utils/destaqueInsight.js. Em cada linha:
// tema com ícone, número em destaque e a frase, com largura máxima para a
// leitura não esticar até o fim da tela. No celular, o número fica ao lado
// do tema e a frase embaixo.
import { computed } from 'vue'
import { destacarInsight, ICONES } from '../utils/destaqueInsight'

const props = defineProps({
  // [{ titulo?, descricao }]
  insights: { type: Array, required: true }
})

const itens = computed(() => props.insights.map(destacarInsight))
const principais = computed(() => itens.value.filter(item => item.grupo === 'principal'))
const comerciais = computed(() => itens.value.filter(item => item.grupo === 'comercial'))
const estatisticos = computed(() => itens.value.filter(item => item.grupo === 'estatistico'))
</script>

<template>
  <div class="space-y-6">
    <!-- 1. Insight principal -->
    <article
      v-for="item in principais"
      :key="item.descricao"
      class="rounded-lg border border-orange-200 bg-orange-50/60 p-5"
    >
      <div class="flex items-center gap-3">
        <span class="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-cti-laranja-texto" aria-hidden="true">
          <svg class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" :d="ICONES[item.icone]" />
          </svg>
        </span>
        <p class="text-xs font-bold uppercase tracking-wide text-cti-azul">
          Insight principal · {{ item.tema }}
        </p>
      </div>

      <div class="mt-4 flex flex-col gap-4 @2xl:flex-row @2xl:items-start @2xl:gap-8">
        <p v-if="item.numero" class="shrink-0">
          <span class="block font-['Space_Grotesk'] text-4xl font-bold leading-none text-cti-grafite">{{ item.numero }}</span>
          <span class="mt-1 block text-xs text-gray-600">{{ item.unidade }}</span>
        </p>
        <div class="max-w-[68ch] space-y-3">
          <p class="text-base leading-relaxed text-cti-grafite">{{ item.descricao }}</p>
          <p
            v-if="item.recomendacao"
            class="rounded-md border border-orange-200 bg-white px-4 py-2.5 text-sm leading-relaxed text-cti-grafite"
          >
            <strong class="text-cti-laranja-texto">Recomendação:</strong> {{ item.recomendacao }}
          </p>
        </div>
      </div>
    </article>

    <!-- 2 e 3. Carteira e equipe; análises estatísticas -->
    <section
      v-for="grupo in [
        { chave: 'comercial', titulo: 'Carteira e equipe', lista: comerciais },
        { chave: 'estatistico', titulo: 'Análises estatísticas', lista: estatisticos }
      ].filter(g => g.lista.length)"
      :key="grupo.chave"
      :aria-label="grupo.titulo"
    >
      <h3 class="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">
        {{ grupo.titulo }}
      </h3>

      <ul class="divide-y divide-gray-100 rounded-lg border border-gray-100">
        <li
          v-for="item in grupo.lista"
          :key="item.descricao"
          class="grid grid-cols-[2.5rem_1fr_auto] items-start gap-x-3 gap-y-1 px-4 py-4 @2xl:grid-cols-[2.5rem_10rem_9rem_1fr] @2xl:items-center"
        >
          <span class="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-cti-laranja-texto" aria-hidden="true">
            <svg class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" :d="ICONES[item.icone]" />
            </svg>
          </span>

          <p class="self-center text-xs font-bold uppercase tracking-wide text-cti-azul">
            {{ item.tema }}
          </p>

          <p v-if="item.numero" class="self-center text-right @2xl:text-left">
            <span class="block font-['Space_Grotesk'] text-xl font-bold leading-tight text-cti-grafite">{{ item.numero }}</span>
            <span class="block text-[11px] text-gray-500">{{ item.unidade }}</span>
          </p>
          <span v-else aria-hidden="true"></span>

          <div class="col-span-3 max-w-[68ch] space-y-1.5 @2xl:col-span-1">
            <p class="text-sm leading-relaxed text-gray-600">{{ item.descricao }}</p>
            <p v-if="item.recomendacao" class="text-sm leading-relaxed text-cti-grafite">
              <strong class="text-cti-laranja-texto">Recomendação:</strong> {{ item.recomendacao }}
            </p>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>
