// ---------- Fotos para a leitura (nota do mercado e pedidos do iFood) ----------
import { SABORES, CARDAPIO, configNegocio } from './vendas.js'
import { SUBDIVISOES } from './mercado.js'

// Diminui a foto (lado maior até 1600 px, JPEG) para enviar rápido e gastar menos
export async function prepararImagem(arquivo, lado = 1600, giro = 0) {
  const url = URL.createObjectURL(arquivo)
  try {
    const img = await new Promise((ok, falha) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = () => falha(new Error('Não consegui abrir essa imagem.'))
      i.src = url
    })
    const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight))
    const w = Math.round(img.naturalWidth * escala)
    const h = Math.round(img.naturalHeight * escala)
    // giro em graus (0, 90, 180, 270), no sentido do relógio: deixa a letra da nota em pé antes de mandar para a IA
    const g = ((giro % 360) + 360) % 360
    const c = document.createElement('canvas')
    c.width = g === 90 || g === 270 ? h : w
    c.height = g === 90 || g === 270 ? w : h
    const ctx = c.getContext('2d')
    ctx.translate(c.width / 2, c.height / 2)
    ctx.rotate((g * Math.PI) / 180)
    ctx.drawImage(img, -w / 2, -h / 2, w, h)
    const dados = c.toDataURL('image/jpeg', 0.85).split(',')[1]
    return { mime: 'image/jpeg', dados }
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function contextoPedidos(familia) {
  const cfg = configNegocio(familia)
  return {
    cardapio: CARDAPIO.map(({ id, nome, preco, potes, brownies, avulso }) => ({ id, nome, preco, potes, brownies, avulso })),
    sabores: SABORES.map(({ id, tipo, nome }) => ({ id, tipo, nome })),
    extraOvomaltine: cfg.ovomaltineExtra,
  }
}

export function contextoNota(insumos) {
  return { insumos: insumos.map((i) => ({ id: i.id, nome: i.nome, unidade: i.unidade, preco: +i.preco || undefined })) }
}

// Resposta da leitura de pedidos → pedidos no formato do app (sabores como objeto, só ids que existem)
export function pedidosDaLeitura(r) {
  const ids = new Set(SABORES.map((s) => s.id))
  const itens = new Set(CARDAPIO.map((c) => c.id))
  return (r?.pedidos || []).map((p) => ({
    cliente: (p.cliente || '').trim(),
    pago_na_entrega: Boolean(p.pago_na_entrega),
    valor_total: p.valor_total ?? null,
    linhas: (p.linhas || [])
      .filter((l) => itens.has(l.item))
      .map((l) => {
        const sabores = {}
        for (const s of l.sabores || []) if (ids.has(s.sabor) && +s.quantidade > 0) sabores[s.sabor] = (sabores[s.sabor] || 0) + Math.round(+s.quantidade)
        return { item: l.item, sabores }
      }),
  }))
}

// Nota do mercado da casa: grupos (partes do mercado) + insumos da Benjoca
export function contextoMercado(insumos) {
  return {
    grupos: SUBDIVISOES.map(({ id, nome, dica }) => ({ id, nome, dica })),
    insumos: (insumos || []).map((i) => ({ id: i.id, nome: i.nome, unidade: i.unidade })),
  }
}
