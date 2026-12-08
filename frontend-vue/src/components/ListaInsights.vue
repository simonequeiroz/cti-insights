<script setup>
// Insights do Dashboard em três partes, do mais importante ao mais técnico:
// 1. Insight principal (Curva ABC): card em destaque, com barras
//    "% dos clientes" x "% do faturamento" e recomendação;
// 2. Carteira e equipe: grade de cards (segmento, consultor, serviço e
//    contratações), cada tema com a sua cor (faixa no topo, ícone e número);
// 3. Análises estatísticas: grade de cards com o número, uma conclusão
//    curta e o selo "Significativo"/"Não significativo" nos testes; a frase
//    completa do Python (p-valor, qui-quadrado) fica em "Ver explicação",
//    para a seção não virar um bloco de texto.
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

// Cor de cada tema em "Carteira e equipe", da paleta dos gráficos
const CORES_TEMA = {
  segmento: { faixa: 'bg-cti-azul', icone: 'bg-blue-50 text-cti-azul', numero: 'text-cti-azul' },
  consultor: { faixa: 'bg-cti-laranja', icone: 'bg-orange-50 text-cti-laranja-texto', numero: 'text-cti-laranja-texto' },
  servico: { faixa: 'bg-lime-500', icone: 'bg-lime-50 text-lime-700', numero: 'text-lime-700' },
  contratacoes: { faixa: 'bg-violet-500', icone: 'bg-violet-50 text-violet-700', numero: 'text-violet-700' }
}
const COR_PADRAO = { faixa: 'bg-cti-azul', icone: 'bg-blue-50 text-cti-azul', numero: 'text-cti-grafite' }
const corTema = item => CORES_TEMA[item.icone] ?? COR_PADRAO

const formatarPercentual = valor => `${valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`
</script>

<template>
  <div class="space-y-6">
    <!-- 1. Insight principal: número | frase | recomendação, com as barras
         da curva ABC quando a frase traz os dois percentuais -->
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

      <div
        v-if="item.comparacao"
        class="mt-5 grid gap-4 rounded-md bg-white/70 p-4 @lg:grid-cols-2"
        aria-hidden="true"
      >
        <div>
          <p class="text-sm text-gray-600">
            <span class="font-['Space_Grotesk'] text-xl font-bold text-cti-azul">{{ formatarPercentual(item.comparacao.clientes) }}</span>
            dos clientes
          </p>
          <div class="mt-1.5 h-2.5 rounded-full bg-gray-100">
            <div class="h-2.5 rounded-full bg-cti-azul" :style="{ width: Math.min(item.comparacao.clientes, 100) + '%' }"></div>
          </div>
        </div>
        <div>
          <p class="text-sm text-gray-600">
            <span class="font-['Space_Grotesk'] text-xl font-bold text-cti-laranja-texto">{{ formatarPercentual(item.comparacao.faturamento) }}</span>
            do faturamento
          </p>
          <div class="mt-1.5 h-2.5 rounded-full bg-gray-100">
            <div class="h-2.5 rounded-full bg-cti-laranja" :style="{ width: Math.min(item.comparacao.faturamento, 100) + '%' }"></div>
          </div>
        </div>
      </div>
    </article>

    <!-- 2. Carteira e equipe: uma cor por tema -->
    <section v-if="comerciais.length" aria-label="Carteira e equipe">
      <h3 class="mb-3 text-xs font-bold uppercase tracking-wide text-gray-500">
        Carteira e equipe
      </h3>

      <!-- Em 2 colunas, um card que sobre sozinho na última linha ocupa a
           largura toda (sem espaço vazio ao lado) -->
      <ul class="grid grid-cols-1 gap-3 @lg:grid-cols-2 @5xl:grid-cols-4">
        <li
          v-for="item in comerciais"
          :key="item.descricao"
          class="relative flex min-w-0 flex-col overflow-hidden rounded-lg border border-gray-200 bg-white p-4 pt-5 @lg:@max-5xl:last:odd:col-span-2"
        >
          <span class="absolute inset-x-0 top-0 h-1" :class="corTema(item).faixa" aria-hidden="true"></span>

          <div class="flex items-center gap-2.5">
            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-md" :class="corTema(item).icone" aria-hidden="true">
              <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" :d="ICONES[item.icone]" />
              </svg>
            </span>
            <p class="text-xs font-bold uppercase tracking-wide text-cti-grafite">
              {{ item.tema }}
            </p>
          </div>

          <p v-if="item.numero" class="mt-3">
            <span class="font-['Space_Grotesk'] text-2xl font-bold leading-none" :class="corTema(item).numero">{{ item.numero }}</span>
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

      <!-- 3 colunas já em largura média (são 3 análises); em 2 colunas, o
           card que sobrar sozinho ocupa a largura toda -->
      <ul class="grid grid-cols-1 gap-3 @2xl:grid-cols-2 @3xl:grid-cols-3">
        <li
          v-for="item in estatisticos"
          :key="item.descricao"
          class="flex min-w-0 flex-col rounded-lg border border-gray-200 bg-white p-4 @2xl:@max-3xl:last:odd:col-span-2"
        >
          <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-600" aria-hidden="true">
              <svg class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" :d="ICONES[item.icone]" />
              </svg>
            </span>
            <p class="text-xs font-bold uppercase tracking-wide text-cti-azul">
              {{ item.tema }}
            </p>
            <!-- Selo do teste: verde só quando p < 0,05 -->
            <span
              v-if="item.significativo !== null"
              class="ml-auto shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold"
              :class="item.significativo ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-gray-100 text-gray-600 ring-1 ring-gray-200'"
            >
              {{ item.significativo ? 'Significativo' : 'Não significativo' }}
            </span>
          </div>

          <p v-if="item.numero" class="mt-3">
            <span class="font-['Space_Grotesk'] text-2xl font-bold leading-none text-cti-grafite">{{ item.numero }}</span>
            <span class="ml-1.5 text-xs text-gray-500">{{ item.unidade }}</span>
          </p>

          <!-- Correlação: |r| numa escala de 0 a 1 -->
          <div v-if="item.forcaPearson !== null" class="mt-2" aria-hidden="true">
            <div class="h-1.5 rounded-full bg-gray-100">
              <div class="h-1.5 rounded-full bg-cti-azul" :style="{ width: item.forcaPearson * 100 + '%' }"></div>
            </div>
            <div class="mt-0.5 flex justify-between text-[10px] text-gray-400">
              <span>0</span><span>1</span>
            </div>
          </div>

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
