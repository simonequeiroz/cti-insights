<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { useUploadStore } from '../stores/uploadStore'
import { useClientesStore } from '../stores/clientesStore'
import Sidebar from '../components/Sidebar.vue'
import PassosImportacao from '../components/importacao/PassosImportacao.vue'
import EtapaEnviar from '../components/importacao/EtapaEnviar.vue'
import EtapaRevisar from '../components/importacao/EtapaRevisar.vue'
import EtapaConfirmar from '../components/importacao/EtapaConfirmar.vue'
import EtapaConcluido from '../components/importacao/EtapaConcluido.vue'
import HistoricoEnvios from '../components/importacao/HistoricoEnvios.vue'

// Assistente de importação em 4 etapas. A tela só controla em qual etapa
// está; ler, validar e salvar é tudo responsabilidade do store (Pinia).
const upload = useUploadStore()

const etapa = ref(1)
const registroConcluido = ref(null)
const tituloEtapa = ref(null)

onMounted(async () => {
  // A base atual é usada na análise (novos / atualizados / saem da base)
  await useClientesStore().carregar()
  upload.carregarHistorico()

  // Voltou pra tela com uma análise ainda aberta: retoma na revisão
  if (upload.analise) etapa.value = 2
})

// Ao trocar de etapa, leva o foco (e a rolagem) pro topo do assistente
const irPara = async numero => {
  etapa.value = numero
  await nextTick()
  tituloEtapa.value?.focus()
}

// Salva aqui, e não dentro da EtapaConfirmar: confirmarImportacao() limpa a
// análise, o que tira a etapa 3 da tela antes do fim do await, e um
// componente que já saiu da tela não consegue mais emitir eventos.
const confirmar = async () => {
  const registro = await upload.confirmarImportacao()

  if (registro) {
    registroConcluido.value = registro
    irPara(4)
  }
}

// Saiu no meio (revisão ou confirmação) achando que já tinha importado:
// avisa antes de trocar de tela ou fechar a aba. A ida para o login
// (sair ou sessão expirada) não pergunta.
const importacaoPendente = () => Boolean(upload.analise) && !upload.carregando
const AVISO_SAIDA = 'A importação ainda não foi concluída: nada foi salvo. Sair mesmo assim?'

onBeforeRouteLeave(to => {
  if (to.path.startsWith('/login') || !importacaoPendente()) return true
  return window.confirm(AVISO_SAIDA)
})

const aoFecharAba = event => {
  if (!importacaoPendente()) return
  event.preventDefault()
  event.returnValue = ''
}

onMounted(() => window.addEventListener('beforeunload', aoFecharAba))
onBeforeUnmount(() => window.removeEventListener('beforeunload', aoFecharAba))

const novaImportacao = () => {
  registroConcluido.value = null
  upload.descartarArquivo()
  irPara(1)
}
</script>

<template>
  <!-- dragover/drop no container todo: soltar o arquivo fora da área não
       deve fazer o navegador abrir o arquivo e sair do app. -->
  <div class="flex min-h-screen flex-col sm:flex-row" @dragover.prevent @drop.prevent>
    <Sidebar />

    <div class="grid-background min-w-0 flex-1">
      <main class="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 sm:py-16">
        <header>
          <h1
            ref="tituloEtapa"
            tabindex="-1"
            class="text-3xl font-bold tracking-tight text-cti-grafite outline-none md:text-4xl"
          >
            Importar clientes
          </h1>
          <p class="mt-3 text-sm text-gray-500">
            Envie a planilha, revise o que o sistema encontrou e confirme.
            Os insights são gerados a partir da base importada.
          </p>
        </header>

        <PassosImportacao :etapa-atual="etapa" />

        <EtapaEnviar v-if="etapa === 1" @analisado="irPara(2)" />

        <EtapaRevisar
          v-else-if="etapa === 2 && upload.analise"
          @voltar="irPara(1)"
          @continuar="irPara(3)"
        />

        <EtapaConfirmar
          v-else-if="etapa === 3 && upload.analise"
          @voltar="irPara(2)"
          @confirmar="confirmar"
        />

        <EtapaConcluido
          v-else-if="etapa === 4 && registroConcluido"
          :registro="registroConcluido"
          @nova="novaImportacao"
        />

        <HistoricoEnvios />
      </main>
    </div>
  </div>
</template>
