<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/authStore'
import AppToast from './AppToast.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

// Nome, e-mail e papel vêm da sessão (authStore), definidos no cadastro
const emailUsuario = computed(() => auth.email)
const nomeExibido = computed(() => auth.nome || 'Usuário')
const iniciais = computed(() => auth.iniciais)

const linkAtivo = caminho => {
  return route.path === caminho
}

// "permissao": o item só aparece para quem pode (regras em utils/papeis.js)
const todosItensMenu = [
  {
    caminho: '/dashboard',
    rotulo: 'Dashboard',
    icone: 'M3 3v18h18M7 15l4-6 3 4 5-8'
  },
  {
    caminho: '/upload',
    rotulo: 'Importar',
    icone: 'M12 16V4m0 0L8 8m4-4 4 4M5 20h14',
    permissao: 'importarPlanilha'
  },
  {
    caminho: '/relatorios',
    rotulo: 'Clientes',
    icone: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01'
  },
  {
    caminho: '/usuarios',
    rotulo: 'Usuários',
    icone: 'M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z',
    permissao: 'gerenciarUsuarios'
  }
]

const itensMenu = computed(() => {
  return todosItensMenu.filter(item => !item.permissao || auth.pode(item.permissao))
})

// Número mostrado sobre o ícone do item (0 = sem aviso)
const avisosDoItem = item => {
  return item.caminho === '/usuarios' ? auth.cadastrosPendentes : 0
}

const rotuloDoItem = item => {
  const avisos = avisosDoItem(item)

  if (!avisos) {
    return item.rotulo
  }

  return `${item.rotulo}: ${avisos} ${avisos === 1 ? 'cadastro aguardando' : 'cadastros aguardando'} aprovação`
}

// A guarda de rota manda para cá (?semPermissao=/upload) quem tenta abrir
// uma tela que o papel não pode usar. Mostra o aviso e limpa o endereço.
const avisoPermissao = ref('')

watch(
  () => route.query.semPermissao,
  destino => {
    if (!destino) {
      return
    }

    avisoPermissao.value = `Seu papel (${auth.rotuloPapel}) não tem acesso a essa tela.`
    router.replace({ query: { ...route.query, semPermissao: undefined } })
  },
  { immediate: true }
)

// Menu hambúrguer (só aparece abaixo de md). No desktop a sidebar é fixa.
const menuAberto = ref(false)

const alternarMenu = () => {
  menuAberto.value = !menuAberto.value
}

const fecharMenu = () => {
  menuAberto.value = false
}

// Ao navegar para outra tela, o menu fecha sozinho.
watch(() => route.path, fecharMenu)

const aoPressionarTecla = evento => {
  if (evento.key === 'Escape') {
    fecharMenu()
  }
}

// A Sidebar é montada a cada troca de tela, então o contador se atualiza ao
// navegar; o intervalo cobre quem fica parado na mesma tela.
const INTERVALO_PENDENTES_MS = 30000
let temporizadorPendentes = null

onMounted(() => {
  window.addEventListener('keydown', aoPressionarTecla)
  auth.atualizarCadastrosPendentes()
  temporizadorPendentes = setInterval(auth.atualizarCadastrosPendentes, INTERVALO_PENDENTES_MS)
})

onUnmounted(() => {
  window.removeEventListener('keydown', aoPressionarTecla)
  clearInterval(temporizadorPendentes)
})

const sair = async () => {
  await auth.sair()
  router.push('/login')
}
</script>

<template>

  <!-- Fixo na tela (sticky) ao rolar: no computador e no tablet a coluna
       inteira acompanha a página; no celular, a barra do topo com o
       hambúrguer. -->
  <aside
    class="sticky top-0 z-40 flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 sm:h-screen sm:w-16 sm:shrink-0 sm:flex-col sm:items-stretch sm:justify-start sm:self-start sm:border-b-0 sm:border-r sm:px-2 sm:py-6 md:w-48 md:px-4 2xl:w-64 2xl:px-5"
  >

    <!-- Logo + botão hambúrguer (o botão só aparece no celular) -->

    <div class="flex w-full items-center justify-between sm:block sm:w-auto">

      <RouterLink
        to="/dashboard"
        class="font-['Space_Grotesk'] text-lg font-bold tracking-tight text-cti-azul sm:block sm:text-center md:text-left md:text-xl"
      >
        <span class="sm:hidden md:inline">CTI Insights</span><span class="hidden sm:inline md:hidden">CTI</span><span class="text-cti-laranja">.</span>
      </RouterLink>

      <button
        type="button"
        @click="alternarMenu"
        :aria-expanded="menuAberto"
        aria-controls="menu-principal"
        :aria-label="menuAberto ? 'Fechar menu' : (auth.cadastrosPendentes ? 'Abrir menu (há cadastros aguardando aprovação)' : 'Abrir menu')"
        class="relative flex h-10 w-10 items-center justify-center rounded-md text-gray-600 transition hover:bg-gray-100 sm:hidden"
      >
        <!-- No celular o link Usuários fica escondido com o menu fechado -->
        <span
          v-if="auth.cadastrosPendentes && !menuAberto"
          aria-hidden="true"
          class="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-red-600 ring-2 ring-white"
        ></span>

        <svg
          xmlns="http://www.w3.org/2000/svg"
          class="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
        >
          <path
            v-if="menuAberto"
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M6 6l12 12M18 6L6 18"
          />
          <path
            v-else
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M4 6h16M4 12h16M4 18h16"
          />
        </svg>
      </button>

    </div>

    <!-- Fundo escurecido do menu do celular: tocar fora fecha o menu -->
    <div
      v-if="menuAberto"
      aria-hidden="true"
      class="fixed inset-0 top-[65px] -z-10 bg-black/30 sm:hidden"
      @click="fecharMenu"
    ></div>

    <!-- Painel do menu. No celular abre POR CIMA da página, logo abaixo da
         barra do topo; a partir de sm, "sm:contents" faz o painel sumir do
         layout e os dois blocos (navegação e usuário) ficam direto na coluna. -->
    <div
      id="menu-principal"
      class="absolute left-0 right-0 top-full max-h-[calc(100vh-65px)] overflow-y-auto border-b border-gray-200 bg-white px-4 pb-5 shadow-lg sm:contents"
      :class="menuAberto ? 'block' : 'hidden'"
    >

      <div>

        <p class="mt-4 border-b border-dashed border-gray-300 pb-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-500 sm:hidden md:mb-3.5 md:mt-8 md:block">
          Navegação
        </p>

        <nav class="mt-3 flex flex-col space-y-1 sm:mt-8 md:mt-0">

          <RouterLink
            v-for="item in itensMenu"
            :key="item.caminho"
            :to="item.caminho"
            :title="rotuloDoItem(item)"
            :aria-label="rotuloDoItem(item)"
            class="group flex items-center gap-3 rounded-[10px] p-1 transition-colors sm:justify-center md:justify-start"
            :class="linkAtivo(item.caminho) ? 'bg-blue-50' : 'hover:bg-gray-100'"
          >
            <!-- Ativo: ícone num quadrado azul e a linha inteira azul-clara -->
            <span
              class="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] transition-colors"
              :class="linkAtivo(item.caminho) ? 'bg-cti-azul' : 'bg-transparent'"
            >
              <span
                v-if="avisosDoItem(item)"
                aria-hidden="true"
                class="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white ring-2 ring-white"
              >{{ avisosDoItem(item) > 99 ? '99+' : avisosDoItem(item) }}</span>

              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="h-[17px] w-[17px] transition-colors"
                :class="linkAtivo(item.caminho) ? 'text-white' : 'text-gray-500 group-hover:text-cti-grafite'"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  :d="item.icone"
                />
              </svg>
            </span>

            <span
              class="text-sm transition-colors sm:hidden md:inline"
              :class="linkAtivo(item.caminho) ? 'font-semibold text-cti-azul-escuro' : 'font-medium text-gray-600 group-hover:text-cti-grafite'"
            >{{ item.rotulo }}</span>
          </RouterLink>

        </nav>

      </div>

      <!-- Usuário logado + sair (no computador fica no rodapé da coluna) -->

      <div class="mt-4 border-t border-dashed border-gray-300 pt-4 sm:mt-auto">

        <div class="flex items-center gap-3 sm:justify-center md:justify-start">

          <div
            :title="nomeExibido"
            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-[#FFF4E5] font-['IBM_Plex_Mono'] text-[11px] font-bold text-cti-laranja-texto">
            {{ iniciais }}
          </div>

          <div class="min-w-0 sm:hidden md:block">
            <p
              class="truncate text-sm font-semibold text-cti-grafite"
              :title="emailUsuario"
            >
              {{ nomeExibido }}
            </p>

            <p class="text-[11px] font-medium uppercase tracking-wider text-gray-500">
              {{ auth.rotuloPapel }}
            </p>
          </div>

        </div>

        <RouterLink
          to="/trocar-senha"
          title="Trocar senha"
          aria-label="Trocar senha"
          class="mt-4 flex items-center gap-2 rounded-md py-1 text-[13px] font-medium text-gray-500 transition hover:text-cti-azul sm:w-full sm:justify-center md:w-auto md:justify-start"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-[15px] w-[15px] shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"
            />
          </svg>

          <span class="sm:hidden md:inline">Trocar senha</span>
        </RouterLink>

        <button
          type="button"
          @click="sair"
          title="Sair do sistema"
          aria-label="Sair do sistema"
          class="mt-1 flex items-center gap-2 rounded-md py-1 text-[13px] font-medium text-gray-500 transition hover:text-red-600 sm:w-full sm:justify-center md:w-auto md:justify-start"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-[15px] w-[15px] shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M17 16l4-4m0 0-4-4m4 4H7m6 4v1a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v1"
            />
          </svg>

          <span class="sm:hidden md:inline">Sair</span>
        </button>

      </div>

    </div>

    <AppToast
      :mensagem="avisoPermissao"
      tipo="erro"
      @fechar="avisoPermissao = ''"
    />

  </aside>

</template>
