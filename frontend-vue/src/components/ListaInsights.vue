<script setup>
// Insights do Dashboard em três partes, do mais importante ao mais técnico:
// 1. Insight principal (Curva ABC): card em destaque, com recomendação;
// 2. Carteira e equipe: grade de cards (segmento, consultor, serviço e
//    contratações), cada um com o número em destaque e a frase curta;
// 3. Análises estatísticas: grade de cards com o número e uma conclusão
//    curta; a frase completa do Python (p-valor, qui-quadrado) fica em
//    "Ver explicação", para a seção não virar um bloco de texto.
// O grupo, a conclusão curta e a recomendação vêm de utils/destaqueInsight.js.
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
    <!-- 1. Insight principal: número | frase | recomendação -->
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

      <div class="mt-4 grid gap-4 @2xl:grid-cols-[auto_1fr] @2xl:gap-x-8 @5xl:grid-cols-[auto_1fr_1fr]">
        <p v-if="item.numero">
          <span class="block font-['Space_Grotesk'] text-4xl font-bold leading-none text-cti-grafite">{{ item.numero }}</span>
          <span class="mt-1 block text-xs text-gray-600">{{ item.unidade }}</span>
        </p>
        <p class="max-w-[60ch] text-base leading-relaxed text-cti-grafite">{{ item.descricao }}</p>
        <p
          v-if="item.recomendacao"
          class="rounded-md border border-orange-200 bg-white px-4 py-3 text-sm leading-relaxed text-cti-grafite @2xl:col-start-2 @5xl:col-start-auto"
        >
          <strong class="block text-cti-laranja-texto">Recomendação</strong>
          {{ item.recomendacao }}
        </p>
      </div>
    </article>

    <!-- 2. Carteira e equipe -->
    <section v-if="comerciais.length" aria-label="Carteira e equipe">
      <h3 class="mb-3 text-xs font-bold uppercase tracking-wide text-gray-500">
        Carteira e equipe
      </h3>

      <ul class="grid grid-cols-1 gap-3 @lg:grid-cols-2 @5xl:grid-cols-4">
        <li
          v-for="item in comerciais"
          :key="item.descricao"
          class="flex min-w-0 flex-col rounded-lg border border-gray-200 bg-white p-4"
        >
          <div class="flex items-center gap-2.5">
            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-orange-50 text-cti-laranja-texto" aria-hidden="true">
              <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" :d="ICONES[item.icone]" />
              </svg>
            </span>
            <p class="text-xs font-bold uppercase tracking-wide text-cti-azul">
              {{ item.tema }}
            </p>
          </div>

          <p v-if="item.numero" class="mt-3">
            <span class="font-['Space_Grotesk'] text-2xl font-bold leading-none text-cti-grafite">{{ item.numero }}</span>
            <span class="ml-1.5 text-xs text-gray-500">{{ item.unidade }}</span>
          </p>

          <p class="mt-2 text-sm leading-relaxed text-gray-600">{{ item.descricao }}</p>
        </li>
      </ul>
    </section>

    <!-- 3. Análises estatísticas -->
    <section v-if="estatisticos.length" aria-label="Análises estatísticas">
      <h3 class="mb-3 text-xs font-bold uppercase tracking-wide text-gray-500">
        Análises estatísticas
      </h3>

      <ul class="grid grid-cols-1 gap-3 @2xl:grid-cols-2 @5xl:grid-cols-3">
        <li
          v-for="item in estatisticos"
          :key="item.descricao"
          class="flex min-w-0 flex-col rounded-lg border border-gray-200 bg-white p-4"
        >
          <div class="flex items-center gap-2.5">
            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-orange-50 text-cti-laranja-texto" aria-hidden="true">
              <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" :d="ICONES[item.icone]" />
              </svg>
            </span>
            <p class="text-xs font-bold uppercase tracking-wide text-cti-azul">
              {{ item.tema }}
            </p>
          </div>

          <p v-if="item.numero" class="mt-3">
            <span class="font-['Space_Grotesk'] text-2xl font-bold leading-none text-cti-grafite">{{ item.numero }}</span>
            <span class="ml-1.5 text-xs text-gray-500">{{ item.unidade }}</span>
          </p>

          <!-- Com conclusão curta: ela aparece e a frase completa fica em
               "Ver explicação". Sem conclusão curta: a frase toda aparece. -->
          <template v-if="item.resumo">
            <p class="mt-2 text-sm font-semibold leading-snug text-cti-grafite">{{ item.resumo }}</p>
            <p v-if="item.cautela" class="mt-1 text-xs text-gray-500">Amostra pequena: ler com cautela.</p>
          </template>
          <p v-else class="mt-2 text-sm leading-relaxed text-gray-600">{{ item.descricao }}</p>

          <p v-if="item.recomendacao" class="mt-3 rounded-md bg-orange-50/70 px-3 py-2 text-sm leading-relaxed text-cti-grafite">
            <strong class="text-cti-laranja-texto">Recomendação:</strong> {{ item.recomendacao }}
          </p>

          <details v-if="item.resumo" class="group mt-auto pt-3">
            <summary class="cursor-pointer list-none text-sm font-medium text-cti-azul hover:underline">
              <span class="inline-block transition-transform group-open:rotate-90" aria-hidden="true">▸</span>
              Ver explicação
            </summary>
            <p class="mt-2 text-sm leading-relaxed text-gray-600">{{ item.descricao }}</p>
          </details>
        </li>
      </ul>
    </section>
  </div>
</template>
