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
