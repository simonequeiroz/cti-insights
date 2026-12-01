<template>
  <!-- Footer: 1 coluna no mobile, 2 a partir de sm, 3 a partir de md -->
  <footer class="bg-cti-grafite-home text-cti-fundo py-12 md:py-16 mt-auto">
    <div
      class="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-[2fr_1fr_1fr] gap-10">

      <div class="sm:col-span-2 md:col-span-1">
        <div class="font-['Space_Grotesk'] font-bold text-2xl text-white mb-4">CTI Insights<span
            class="text-cti-laranja">.</span></div>
        <p class="text-[#A5A5A5] text-sm leading-[1.6] max-w-[320px] m-0">Transformando a gestão comercial do Provedor
          CTI com automação de planilhas e inteligência de dados.</p>
      </div>

      <div>
        <h4 class="font-['Space_Grotesk'] text-base mb-5 text-white">Plataforma</h4>
        <!-- Os dois primeiros rolam até a seção desta página; os dois
             últimos são telas do sistema, por isso levam ao login. -->
        <ul class="list-none p-0 m-0 space-y-3 text-sm text-[#A5A5A5]">
          <li><a href="#como-funciona" class="hover:text-cti-laranja transition-colors">Como funciona</a></li>
          <li><a href="#seguranca" class="hover:text-cti-laranja transition-colors">Segurança dos dados</a></li>
          <li><router-link to="/login" class="hover:text-cti-laranja transition-colors">Oportunidades de
              upsell</router-link></li>
          <li><router-link to="/login" class="hover:text-cti-laranja transition-colors">Carteira de
              clientes</router-link></li>
        </ul>
      </div>

      <!-- Só informativo (tecnologias do projeto), por isso não são links -->
      <div>
        <h4 class="font-['Space_Grotesk'] text-base mb-5 text-white">Tecnologias</h4>
        <ul class="list-none p-0 m-0 space-y-3 text-sm text-[#A5A5A5]">
          <li>Vue.js (Front-end)</li>
          <li>Spring Boot (API REST)</li>
          <li>Python/Pandas (Dados)</li>
          <li>PostgreSQL na nuvem (Neon)</li>
        </ul>
      </div>

    </div>

    <div class="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 text-[13px] text-[#A5A5A5]">
      <div class="border-t border-white/10 mt-10 pt-8">
        <!-- Crédito acadêmico (não comercial): o grupo e o curso, e na linha de
             baixo a equipe. -->
        <p class="m-0">© 2026 Grupo Data Pulse · Projeto Integrador II — <span class="whitespace-nowrap">SENAI "Roberto Mange"</span></p>
        <p class="mt-4 text-xs text-[#6B6B70]">
          Equipe: Simone, Miguel, Thyphanny, Ryan e Ricardo
        </p>
      </div>
    </div>
  </footer>
</template>
