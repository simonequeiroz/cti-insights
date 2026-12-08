// Destaque de cada insight do Dashboard: o tema (com ícone) e o número
// principal, tirados da frase que o Python escreve (analytics-python/
// insights.py). Se a frase mudar e nenhuma regra reconhecer, o insight
// continua aparecendo, só sem o número em destaque.
import { formatarMoedaCurta } from './moeda.js'

// Ícones em traço da biblioteca Heroicons (licença MIT)
export const ICONES = {
  segmento: 'M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z',
  media: 'M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z',
  abc: 'M10.5 6a7.5 7.5 0 1 0 7.5 7.5h-7.5V6Z M13.5 10.5H21A7.5 7.5 0 0 0 13.5 3v7.5Z',
  consultor: 'M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z',
  servico: 'M8.288 15.038a5.25 5.25 0 0 1 7.424 0M5.106 11.856c3.807-3.808 9.98-3.808 13.788 0M1.924 8.674c5.565-5.565 14.587-5.565 20.152 0M12.53 18.22l-.53.53-.53-.53a.75.75 0 0 1 1.06 0Z',
  contratacoes: 'M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5',
  correlacao: 'M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941',
  // Heroicons "table-cells": a tabela segmento × nível do teste
  quiQuadrado: 'M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 0 1-1.125-1.125M3.375 19.5h7.5c.621 0 1.125-.504 1.125-1.125m-9.75 0V5.625m0 12.75v-1.5c0-.621.504-1.125 1.125-1.125m18.375 2.625V5.625m0 12.75c0 .621-.504 1.125-1.125 1.125m1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125m0 3.75h-7.5A1.125 1.125 0 0 1 12 18.375m9.75-12.75c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125m19.5 0v1.5c0 .621-.504 1.125-1.125 1.125M2.25 5.625v1.5c0 .621.504 1.125 1.125 1.125m0 0h17.25m-17.25 0h7.5c.621 0 1.125.504 1.125 1.125M3.375 8.25c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125m17.25-3.75h-7.5c-.621 0-1.125.504-1.125 1.125m8.625-1.125c.621 0 1.125.504 1.125 1.125v1.5c0 .621-.504 1.125-1.125 1.125m-17.25 0h7.5m-7.5 0c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125M12 10.875v-1.5m0 1.5c0 .621-.504 1.125-1.125 1.125M12 10.875c0 .621.504 1.125 1.125 1.125m-2.25 0c.621 0 1.125.504 1.125 1.125M13.125 12h7.5m-7.5 0c-.621 0-1.125.504-1.125 1.125M20.625 12c.621 0 1.125.504 1.125 1.125v1.5c0 .621-.504 1.125-1.125 1.125m-17.25 0h7.5M12 14.625v-1.5m0 1.5c0 .621-.504 1.125-1.125 1.125M12 14.625c0 .621.504 1.125 1.125 1.125m-2.25 0c.621 0 1.125.504 1.125 1.125m0 1.5v-1.5m0 0c0-.621.504-1.125 1.125-1.125m0 0h7.5',
  geral: 'M12 18v-5.25m0 0a6.01 6.01 0 0 0 1.5-.189m-1.5.189a6.01 6.01 0 0 1-1.5-.189m3.75 7.478a12.06 12.06 0 0 1-4.5 0m3.75 2.383a14.406 14.406 0 0 1-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 1 0-7.517 0c.85.493 1.509 1.333 1.509 2.316V18'
}

// "R$ 2.261.250,00" → 2261250
const valorEmReais = texto => Number(texto.replace(/[^\d,]/g, '').replace(',', '.'))

const primeiro = (texto, regex) => texto.match(regex)?.[1]

const reais = texto => {
  const achado = primeiro(texto, /(R\$\s?[\d.]+(?:,\d+)?)/)
  return achado ? formatarMoedaCurta(valorEmReais(achado)) : null
}

// "74,0%" → "74%"; "40,6%" continua "40,6%"
const percentual = texto => primeiro(texto, /(\d+(?:,\d+)?)%/)?.replace(/,0$/, '').concat('%') ?? null

// "74,0%" → 74
const percentualNumero = texto => Number(primeiro(texto, /(\d+(?:,\d+)?)%/)?.replace(',', '.'))

// Recomendações: só onde a frase sustenta uma ação. Testes estatísticos não
// ganham recomendação, porque não indicam causa nem o que fazer.
const recomendarCurvaAbc = texto => (percentualNumero(texto) >= 50
  ? 'Priorizar o relacionamento com os clientes nível A e acompanhar o risco de concentração: perder um deles pesa no faturamento.'
  : '')
const recomendarMediana = texto => (/maior que a mediana/i.test(texto)
  ? 'Usar a mediana, e não a média, como referência do cliente típico em metas e comparações.'
  : '')

// Conclusão curta das análises estatísticas, para o card. A frase completa
// do Python fica em "Ver explicação". Nunca mais conclusiva que a frase:
// p ≥ 0,05 vira "sem ... significativa", e não "não existe".
const AVISO_CAUTELA = /cautela/i
const resumirQuiQuadrado = t => {
  const forca = primeiro(t, /H[aá] associa[cç][aã]o (forte|moderada|fraca)/i)
  return forca ? `Associação ${forca} entre segmento e nível` : 'Sem associação significativa ao nível de 5%'
}
const resumirCorrelacao = t => {
  const achado = t.match(/Correla[cç][aã]o (forte|moderada|fraca) (positiva|negativa)/i)
  return achado ? `Relação ${achado[1]} e ${achado[2]} entre serviços e faturamento` : 'Sem correlação significativa ao nível de 5%'
}
const resumirMediana = t => (/maior que a mediana/i.test(t)
  ? 'Média puxada para cima por poucos clientes grandes'
  : /pr[oó]ximas/i.test(t) ? 'Média e mediana próximas: carteira equilibrada' : '')

// Curva ABC em barras: "74,0% do faturamento ... 40,6% dos clientes" →
// { faturamento: 74, clientes: 40.6 }. Sem os dois números, não há barras.
const numeroAntesDe = (t, sufixo) => {
  const achado = t.match(new RegExp(`(\\d+(?:,\\d+)?)%\\s*${sufixo}`, 'i'))
  return achado ? Number(achado[1].replace(',', '.')) : null
}
const compararCurvaAbc = t => {
  const faturamento = numeroAntesDe(t, 'do faturamento')
  const clientes = numeroAntesDe(t, 'dos clientes')
  return faturamento != null && clientes != null ? { faturamento, clientes } : null
}

// Grupo de cada insight na tela: "principal" (o achado mais importante, em
// destaque), "comercial" (carteira, equipe e serviços) ou "estatistico"
// (análises estatísticas, numa seção separada).
//
// Regras na ordem: a primeira que reconhecer a frase vale. O qui-quadrado
// vem primeiro porque a frase dele fala em "segmento" e em "A, B ou C".
const REGRAS = [
  { teste: /qui-quadrado/i, tema: 'Segmento × nível', icone: 'quiQuadrado', grupo: 'estatistico',
    // "p = 0,069" → "0,069"; "p < 0,001" → "< 0,001"
    numero: t => {
      const achado = t.match(/p\s*([=<])\s*(\d+(?:,\d+)?)/)
      if (!achado) return null
      return achado[1] === '<' ? `< ${achado[2]}` : achado[2]
    },
    unidade: 'p-valor (qui-quadrado)', resumo: resumirQuiQuadrado, testeHipotese: true },
  { teste: /correla[cç][aã]o|rela[cç][aã]o (clara|forte|moderada|fraca)/i, tema: 'Correlação', icone: 'correlacao', grupo: 'estatistico',
    numero: t => primeiro(t, /Pearson\s*=\s*(-?\d+(?:,\d+)?)/), unidade: 'r de Pearson', resumo: resumirCorrelacao,
    testeHipotese: true, escalaPearson: true },
  { teste: /n[ií]vel A/i, tema: 'Curva ABC', icone: 'abc', grupo: 'principal', numero: percentual, unidade: 'do faturamento',
    recomendacao: recomendarCurvaAbc, comparacao: compararCurvaAbc },
  { teste: /m[eé]dia.*mediana/i, tema: 'Média × mediana', icone: 'media', grupo: 'estatistico', numero: reais, unidade: 'é a média',
    recomendacao: recomendarMediana, resumo: resumirMediana },
  { teste: /consultor|sob gest[aã]o/i, tema: 'Consultor', icone: 'consultor', grupo: 'comercial', numero: reais, unidade: 'sob gestão' },
  { teste: /servi[cç]o mais contratado/i, tema: 'Serviço', icone: 'servico', grupo: 'comercial', numero: percentual, unidade: 'dos clientes' },
  { teste: /contrata[cç][oõ]es/i, tema: 'Contratações', icone: 'contratacoes', grupo: 'comercial',
    numero: t => primeiro(t, /(\d+) por m[eê]s/), unidade: 'por mês, no máximo' },
  { teste: /segmento/i, tema: 'Segmento', icone: 'segmento', grupo: 'comercial',
    numero: t => primeiro(t, /(\d+) clientes?/) ?? primeiro(t, /:\s*(\d+)\s*\(/), unidade: 'clientes' }
]

export function destacarInsight({ titulo, descricao }) {
  const regra = REGRAS.find(r => r.teste.test(descricao))
  const numero = regra?.numero(descricao) ?? null
  return {
    tema: titulo || regra?.tema || 'Insight',
    icone: regra?.icone || 'geral',
    grupo: regra?.grupo || 'comercial',
    numero,
    unidade: numero ? regra.unidade : '',
    recomendacao: regra?.recomendacao?.(descricao) || '',
    // Conclusão curta (só nas análises estatísticas); vazia = mostra a frase toda
    resumo: regra?.resumo?.(descricao) || '',
    cautela: AVISO_CAUTELA.test(descricao),
    // Curva ABC: { faturamento, clientes } em %, para as duas barras
    comparacao: regra?.comparacao?.(descricao) ?? null,
    // Testes (qui-quadrado e correlação): true/false vira o selo
    // "Significativo"/"Não significativo"; null = sem selo. Vem da mesma
    // conclusão curta, que só diz "Sem ... significativa" quando p ≥ 0,05.
    significativo: regra?.testeHipotese && regra.resumo
      ? !/^Sem /.test(regra.resumo(descricao))
      : null,
    // Correlação: |r| de 0 a 1, para a barrinha
    forcaPearson: regra?.escalaPearson && numero
      ? Math.min(Math.abs(Number(numero.replace(',', '.'))), 1)
      : null,
    descricao
  }
}
