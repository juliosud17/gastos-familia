// Conferência do repasse do iFood (pedido do Julio, 10/12/2026)
// O app estima quanto o iFood deve pagar por semana (pelas noites fechadas) e compara com os repasses anotados à mão.
// Estimado de uma noite = pedidos do iFood − o que foi pago na entrega (o dinheiro ficou com o boy) − comissão estimada.
// O repasse cai às quartas, com atraso que varia; por isso o recebido é encaixado nas semanas mais antigas primeiro.
import { somarDias } from './vendas.js'

const r2 = (v) => Math.round(v * 100) / 100
const norm = (t) =>
  String(t || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

export const DIAS_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

// Lançamento que é repasse do iFood anotado à mão: entrada do negócio, categoria com "iFood", fora do fechamento da noite
export function ehRepasse(l, catPorId) {
  return (l.escopo || 'casa') === 'negocio' && l.tipo === 'receita' && !l.noite_id && norm(catPorId[l.categoria_id]?.nome).includes('ifood')
}

function inicioDaSemana(iso, inicio) {
  const dia = new Date(iso + 'T12:00:00').getDay()
  return somarDias(iso, -((dia - inicio + 7) % 7))
}

export function conferirRepasse({ noites, lancamentos, catPorId, cfg, hoje }) {
  const inicio = Number.isInteger(+cfg.repasseInicioSemana) ? +cfg.repasseInicioSemana : 1 // segunda
  const prazo = +cfg.repassePrazo || 10 // dias depois do fim da semana até o repasse cair
  const fechadas = (noites || []).filter((n) => n.fechada && n.resumo?.ifood).sort((a, b) => (a.data < b.data ? -1 : 1))
  const desde = cfg.repasseDesde || fechadas[0]?.data || hoje
  const ignorados = new Set(cfg.repassesIgnorados || [])

  // Semanas de vendas
  const porSemana = new Map()
  for (const n of fechadas) {
    if (n.data < desde || n.data > hoje) continue
    const ini = inicioDaSemana(n.data, inicio)
    const s = porSemana.get(ini) || { ini, fim: somarDias(ini, 6), noites: 0, pedidos: 0, bruto: 0, naEntrega: 0, comissao: 0, esperado: 0 }
    const f = n.resumo.ifood
    s.noites++
    s.pedidos += +f.pedidos || 0
    s.bruto += +f.valor || 0
    s.naEntrega += +f.pagoEntrega || 0
    s.comissao += +f.comissao || 0
    s.esperado += (+f.valor || 0) - (+f.pagoEntrega || 0) - (+f.comissao || 0)
    porSemana.set(ini, s)
  }
  const semanas = [...porSemana.values()].sort((a, b) => (a.ini < b.ini ? -1 : 1))

  // Repasses anotados
  const todos = (lancamentos || []).filter((l) => ehRepasse(l, catPorId) && l.data >= desde).sort((a, b) => (a.data < b.data ? -1 : 1))
  const repasses = todos.map((l) => ({ id: l.id, data: l.data, valor: +l.valor, descricao: l.descricao, ignorado: ignorados.has(l.id) }))
  const recebido = r2(repasses.filter((r) => !r.ignorado).reduce((s, r) => s + r.valor, 0))

  // Encaixa o recebido nas semanas mais antigas primeiro
  let sobra = recebido
  for (const s of semanas) {
    s.bruto = r2(s.bruto)
    s.naEntrega = r2(s.naEntrega)
    s.comissao = r2(s.comissao)
    s.esperado = r2(s.esperado)
    s.pago = r2(Math.min(Math.max(sobra, 0), s.esperado))
    sobra = r2(sobra - s.pago)
    s.falta = r2(s.esperado - s.pago)
    s.venceEm = somarDias(s.fim, prazo)
    s.situacao = s.falta <= 0.5 ? 'pago' : hoje > s.venceEm ? 'atrasado' : s.pago > 0 ? 'parte' : 'esperando'
  }
  const esperado = r2(semanas.reduce((s, x) => s + x.esperado, 0))
  const atrasadas = semanas.filter((s) => s.situacao === 'atrasado')
  return {
    desde,
    inicio,
    prazo,
    semanas,
    repasses,
    esperado,
    recebido,
    aReceber: r2(Math.max(esperado - recebido, 0)),
    aMais: r2(Math.max(sobra, 0)), // recebeu mais do que o app estimou
    atrasado: r2(atrasadas.reduce((s, x) => s + x.falta, 0)),
    atrasadas: atrasadas.length,
  }
}
