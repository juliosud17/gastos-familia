// ---------- Subdivisões do Mercado (pedido do Julio, 01/12/2026) ----------
// O Mercado continua uma categoria só; cada anotação de mercado pode ter uma subdivisão.

export const SUBDIVISOES = [
  { id: 'acougue', nome: 'Açougue', emoji: '🥩', dica: 'carnes, frango, peixe, linguiça' },
  { id: 'frios', nome: 'Frios e laticínios', emoji: '🧀', dica: 'leite, queijo, presunto, iogurte, manteiga, ovos' },
  { id: 'padaria', nome: 'Padaria', emoji: '🍞', dica: 'pão, bolo pronto, torrada' },
  { id: 'hortifruti', nome: 'Hortifrúti', emoji: '🥦', dica: 'frutas, verduras, legumes' },
  { id: 'mercearia', nome: 'Mercearia', emoji: '🍚', dica: 'arroz, feijão, macarrão, óleo, açúcar, café, farinha, molhos, temperos, enlatados' },
  { id: 'bolachas', nome: 'Bolachas e doces', emoji: '🍪', dica: 'biscoitos, bolachas, chocolates, balas, salgadinhos' },
  { id: 'bebidas', nome: 'Bebidas', emoji: '🥤', dica: 'refrigerante, suco, água, café pronto' },
  { id: 'limpeza', nome: 'Limpeza', emoji: '🧽', dica: 'sabão, detergente, desinfetante, papel-toalha, saco de lixo' },
  { id: 'higiene', nome: 'Higiene e beleza', emoji: '🧴', dica: 'sabonete, xampu, pasta de dente, papel higiênico, desodorante' },
  { id: 'bebe', nome: 'Bebê', emoji: '🍼', dica: 'fraldas, lenço umedecido, papinha' },
  { id: 'outros', nome: 'Outros', emoji: '📦', dica: 'o que não se encaixa' },
]
export const SUBDIVISAO = Object.fromEntries(SUBDIVISOES.map((s) => [s.id, s]))

const norm = (t) => (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
export const ehMercado = (cat) => Boolean(cat) && (cat.escopo || 'casa') === 'casa' && cat.tipo === 'despesa' && norm(cat.nome).includes('mercado')

// Soma do Mercado por subdivisão (o que não tem subdivisão entra em "sem divisão")
export function somarSubdivisoes(lancamentos, catPorId) {
  const r = {}
  for (const l of lancamentos || []) {
    if (l.tipo !== 'despesa' || !ehMercado(catPorId[l.categoria_id])) continue
    const k = SUBDIVISAO[l.subcategoria] ? l.subcategoria : ''
    r[k] = (r[k] || 0) + +l.valor
  }
  return r
}

// ---------- Achar os insumos da Benjoca na nota (pedido do Julio, 01/12/2026: o maracujá caiu em Hortifrúti) ----------
// 1) o que ele já corrigiu antes (aprendido, guardado no aparelho); 2) o que a IA ligou; 3) o nome do insumo na descrição.
const PALAVRAS_FRACAS = new Set(['de', 'da', 'do', 'das', 'dos', 'em', 'com', 'c', 'e', 'p', 'para', 'sem', 'tipo'])
const palavras = (t) => norm(t).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean)

// Chave da descrição sem números, pesos e marcas de medida ("MARACUJA AZEDO KG 1,234" → "maracuja azedo")
export function chaveItem(descricao) {
  return palavras(descricao)
    .filter((p) => !/\d/.test(p) && !['kg', 'g', 'gr', 'un', 'und', 'l', 'ml', 'lt', 'cx', 'pct', 'pc'].includes(p))
    .join(' ')
}

export function acharInsumo(descricao, insumos) {
  const doItem = palavras(descricao).filter((p) => !/\d/.test(p))
  let melhor = null
  for (const i of insumos || []) {
    const doInsumo = palavras(i.nome).filter((p) => p.length >= 2 && !/\d/.test(p) && !PALAVRAS_FRACAS.has(p))
    if (!doInsumo.length) continue
    const bate = doInsumo.every((w) => doItem.some((t) => t === w || (t.length >= 3 && w.startsWith(t)) || (w.length >= 4 && t.startsWith(w)) || (w.length === 2 && t === w)))
    if (bate && (!melhor || doInsumo.length > melhor.n)) melhor = { i, n: doInsumo.length }
  }
  return melhor?.i || null
}

const CHAVE_APRENDIDOS = 'caderneta:nota-aprendidos'
export function lerAprendidos() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_APRENDIDOS) || '{}') || {}
  } catch {
    return {}
  }
}
export function guardarAprendidos(novos) {
  try {
    localStorage.setItem(CHAVE_APRENDIDOS, JSON.stringify({ ...lerAprendidos(), ...novos }))
  } catch {}
}
