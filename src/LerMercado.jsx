import { useMemo, useRef, useState } from 'react'
import { dinheiro, hojeISO, lerNumero, textoErro } from './lib.js'
import Folha from './Folha.jsx'
import { SUBDIVISOES, SUBDIVISAO, ehMercado, chaveItem, acharInsumo, lerAprendidos, guardarAprendidos } from './mercado.js'
import { prepararImagem, contextoMercado } from './imagens.js'
import { lerUltimaConta, guardarUltimaConta } from './Lancar.jsx'

// ---------- Nota do mercado da casa (pedido do Julio, 01/12/2026) ----------
// Lê a foto, separa cada item numa parte do mercado (açougue, limpeza…) e acha os insumos da Benjoca.
// Salva uma anotação de Mercado por parte (com a lista de itens) e, se tiver, as compras da Benjoca.

const GRUPOS = [...SUBDIVISOES, { id: 'benjoca', nome: 'Benjoca (insumos)', emoji: '🧁' }]
const GRUPO = Object.fromEntries(GRUPOS.map((g) => [g.id, g]))
// Partes onde um insumo da confeitaria não aparece (ex.: "SUCO MARACUJA" é bebida, não a fruta)
const NAO_E_INSUMO = new Set(['bebidas', 'limpeza', 'higiene', 'bebe', 'acougue', 'padaria'])
const n = (v) => lerNumero(String(v ?? '')) || 0

export default function LerMercado({ api, familia, categorias, contasCasa, temNegocio, eu, aviso }) {
  const ref = useRef(null)
  const [lendo, setLendo] = useState(false)
  const [nota, setNota] = useState(null)
  const [insumos, setInsumos] = useState([])
  const [fotos, setFotos] = useState(null)

  // 1º passo: mostra as fotos para ele girar se a nota estiver de lado (a IA lê muito melhor com a letra em pé)
  function escolher(e) {
    const arquivos = [...(e.target.files || [])].slice(0, 6)
    e.target.value = ''
    if (!arquivos.length) return
    setFotos(arquivos.map((arquivo) => ({ arquivo, url: URL.createObjectURL(arquivo), giro: 0 })))
  }
  function fecharFotos() {
    for (const f of fotos || []) URL.revokeObjectURL(f.url)
    setFotos(null)
  }

  async function ler() {
    const escolhidas = fotos || []
    if (!escolhidas.length) return
    setLendo(true)
    try {
      let lista = []
      if (temNegocio) {
        try {
          lista = (await api.producao(familia.id)).insumos || []
        } catch {}
      }
      setInsumos(lista)
      const imagens = await Promise.all(escolhidas.map((f) => prepararImagem(f.arquivo, 2000, f.giro)))
      const r = await api.lerImagem('mercado', imagens, contextoMercado(temNegocio ? lista : []))
      const ids = new Set(lista.map((i) => i.id))
      const aprendidos = lerAprendidos()
      const itens = (r.itens || []).map((it, k) => {
        let grupo = GRUPO[it.grupo] ? it.grupo : 'outros'
        let insumo_id = ids.has(it.insumo_id) ? it.insumo_id : ''
        // O que ele já corrigiu numa nota anterior vale mais que a IA
        const lembrado = aprendidos[chaveItem(it.descricao)]
        if (lembrado?.grupo && GRUPO[lembrado.grupo]) {
          grupo = lembrado.grupo
          insumo_id = lembrado.grupo === 'benjoca' && ids.has(lembrado.insumo_id) ? lembrado.insumo_id : ''
        } else if (temNegocio && !insumo_id && !NAO_E_INSUMO.has(grupo)) {
          // A IA não ligou: procura o nome de um insumo na descrição (ex.: "MARACUJA AZEDO KG" → Maracujá)
          const achado = acharInsumo(it.descricao, lista)
          if (achado) {
            grupo = 'benjoca'
            insumo_id = achado.id
          }
        }
        if (grupo === 'benjoca' && !temNegocio) grupo = 'outros'
        return {
          k,
          descricao: it.descricao || '',
          valor: it.valor_total ?? '',
          grupo,
          insumo_id,
          qtd: it.quantidade_insumo ?? it.quantidade ?? '',
          inicio: { grupo, insumo_id },
        }
      })
      if (+r.frete > 0) itens.push({ k: itens.length, descricao: 'Frete', valor: +r.frete, grupo: 'outros', insumo_id: '', qtd: '', inicio: { grupo: 'outros', insumo_id: '' } })
      if (!itens.length) return aviso('Não achei itens nessa foto. Tente uma foto mais nítida, com a nota inteira.')
      fecharFotos()
      setNota({
        mercado: r.mercado || '',
        data: /^\d{4}-\d{2}-\d{2}$/.test(r.data || '') ? r.data : hojeISO(),
        total: r.total ?? null,
        pagamento: r.forma_pagamento || '',
        itens,
      })
    } catch (err) {
      aviso(textoErro(err))
    } finally {
      setLendo(false)
    }
  }

  return (
    <>
      <input ref={ref} type="file" accept="image/*" multiple hidden onChange={escolher} />
      <button className="botao secundario largo botao-foto" disabled={lendo} onClick={() => ref.current?.click()}>
        {lendo ? 'Lendo a nota…' : '📷 Ler nota do mercado'}
      </button>
      {fotos && (
        <Folha titulo="Foto da nota" aoFechar={lendo ? () => {} : fecharFotos}>
          <div className="formulario">
            <p className="nota">Deixe a letra da nota <strong>em pé</strong> (gire se precisar). Dica: foto de perto, só da lista de produtos, sem sombra. Nota comprida: tire 2 ou 3 fotos.</p>
            <div className="fotos-nota">
              {fotos.map((f, i) => (
                <figure key={f.url} className="foto-nota">
                  <div className="moldura-foto">
                    <img src={f.url} alt={`Foto ${i + 1}`} style={{ transform: `rotate(${f.giro}deg)` }} />
                  </div>
                  <figcaption>
                    <button type="button" className="botao secundario" disabled={lendo} onClick={() => setFotos((x) => x.map((y, j) => (j === i ? { ...y, giro: y.giro - 90 } : y)))}>↺</button>
                    <span>Foto {i + 1}</span>
                    <button type="button" className="botao secundario" disabled={lendo} onClick={() => setFotos((x) => x.map((y, j) => (j === i ? { ...y, giro: y.giro + 90 } : y)))}>↻</button>
                  </figcaption>
                </figure>
              ))}
            </div>
            <button className="botao principal largo" disabled={lendo} onClick={ler}>
              {lendo ? 'Lendo a nota… (pode levar até 1 minuto)' : 'Ler a nota'}
            </button>
          </div>
        </Folha>
      )}
      {nota && (
        <RevisarMercado
          nota={nota}
          setNota={setNota}
          insumos={insumos}
          api={api}
          familia={familia}
          categorias={categorias}
          contasCasa={contasCasa}
          temNegocio={temNegocio}
          eu={eu}
          aviso={aviso}
        />
      )}
    </>
  )
}

function RevisarMercado({ nota, setNota, insumos, api, familia, categorias, contasCasa, temNegocio, eu, aviso }) {
  const ultima = lerUltimaConta()
  const [contaId, setContaId] = useState(contasCasa.some((c) => c.id === ultima) ? ultima : contasCasa[0]?.id || null)
  const [precos, setPrecos] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const porId = Object.fromEntries(insumos.map((i) => [i.id, i]))
  const catMercado = categorias.find((c) => ehMercado(c))
  const catInsumos = categorias.find((c) => c.escopo === 'negocio' && c.tipo === 'despesa' && c.nome.toLowerCase() === 'insumos')

  const mudar = (k, campos) => setNota((x) => ({ ...x, itens: x.itens.map((it) => (it.k === k ? { ...it, ...campos } : it)) }))
  const grupos = useMemo(() => {
    const r = {}
    for (const it of nota.itens) (r[it.grupo] ||= []).push(it)
    return GRUPOS.filter((g) => r[g.id]).map((g) => ({ ...g, itens: r[g.id], total: r[g.id].reduce((s, it) => s + n(it.valor), 0) }))
  }, [nota.itens])
  const somaItens = grupos.reduce((s, g) => s + g.total, 0)
  const diferenca = nota.total ? Math.round((nota.total - somaItens) * 100) / 100 : 0
  const casa = grupos.filter((g) => g.id !== 'benjoca' && g.total > 0)
  const benjoca = grupos.find((g) => g.id === 'benjoca')

  async function salvar() {
    setSalvando(true)
    try {
      const base = { familia_id: familia.id, tipo: 'despesa', data: nota.data, conta_id: contaId, user_id: eu, origem: 'nota-mercado' }
      const onde = nota.mercado || 'Mercado'
      // 1) Casa: uma anotação de Mercado por parte, com os itens dentro
      for (const g of casa) {
        await api.salvarLancamento({
          ...base,
          escopo: 'casa',
          valor: Math.round(g.total * 100) / 100,
          categoria_id: catMercado?.id || null,
          subcategoria: g.id,
          itens: g.itens.filter((it) => n(it.valor) > 0).map((it) => ({ descricao: it.descricao, valor: n(it.valor) })),
          descricao: `${onde} · ${g.nome}`,
        })
      }
      // 2) Benjoca: um gasto de Insumos (pago com a conta da casa escolhida) + compras e preço novo dos insumos ligados
      let atualizados = 0
      if (benjoca && benjoca.total > 0) {
        await api.salvarLancamento({
          ...base,
          escopo: 'negocio',
          valor: Math.round(benjoca.total * 100) / 100,
          categoria_id: catInsumos?.id || null,
          itens: benjoca.itens.filter((it) => n(it.valor) > 0).map((it) => ({ descricao: it.descricao, valor: n(it.valor) })),
          descricao: `${onde}: ${benjoca.itens.map((it) => porId[it.insumo_id]?.nome || it.descricao).join(', ')}`.slice(0, 200),
        })
        const junto = {}
        for (const it of benjoca.itens) {
          if (!it.insumo_id || !(n(it.qtd) > 0) || !(n(it.valor) > 0)) continue
          const j = (junto[it.insumo_id] ||= { qtd: 0, valor: 0 })
          j.qtd += n(it.qtd)
          j.valor += n(it.valor)
        }
        for (const [id, j] of Object.entries(junto)) {
          const i = porId[id]
          await api.salvarCompra({ familia_id: familia.id, insumo_id: id, quantidade: Math.round(j.qtd * 1000) / 1000, valor: Math.round(j.valor * 100) / 100, lancamento_id: null, data: nota.data })
          if (precos && (!i.atualizado_em || nota.data >= i.atualizado_em)) {
            await api.salvarInsumo({
              id: i.id, familia_id: i.familia_id || familia.id, nome: i.nome, unidade: i.unidade, estoque: i.estoque, estoque_em: i.estoque_em,
              preco: Math.round((j.valor / j.qtd) * 10000) / 10000, atualizado_em: nota.data,
            })
            atualizados++
          }
        }
      }
      guardarUltimaConta(contaId)
      // Aprende as correções: na próxima nota o mesmo item já vem na parte certa
      const corrigidos = {}
      for (const it of nota.itens) {
        const chave = chaveItem(it.descricao)
        if (chave && (it.grupo !== it.inicio?.grupo || (it.grupo === 'benjoca' && it.insumo_id !== it.inicio?.insumo_id)))
          corrigidos[chave] = { grupo: it.grupo, insumo_id: it.grupo === 'benjoca' ? it.insumo_id || '' : '' }
      }
      if (Object.keys(corrigidos).length) guardarAprendidos(corrigidos)
      setNota(null)
      aviso(
        `Anotado: ${casa.length} ${casa.length === 1 ? 'parte' : 'partes'} do mercado` +
          (benjoca?.total ? `, ${dinheiro(benjoca.total)} da Benjoca${atualizados ? ` (${atualizados} ${atualizados === 1 ? 'preço atualizado' : 'preços atualizados'})` : ''}` : '')
      )
    } catch (err) {
      aviso(textoErro(err))
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Folha titulo="Nota do mercado" aoFechar={() => setNota(null)}>
      <div className="formulario">
        <div className="campos-lido nota-cabeca">
          <input aria-label="Mercado" value={nota.mercado} placeholder="Mercado" onChange={(e) => setNota((x) => ({ ...x, mercado: e.target.value }))} />
          <input type="date" aria-label="Data da compra" value={nota.data} onChange={(e) => setNota((x) => ({ ...x, data: e.target.value }))} />
        </div>

        {contasCasa.length > 0 && (
          <div className="campo">
            <span>Pagou com{nota.pagamento ? ` (na nota: ${nota.pagamento})` : ''}</span>
            <div className="fichas">
              {contasCasa.map((c) => (
                <button type="button" key={c.id} className="ficha" aria-pressed={contaId === c.id} onClick={() => setContaId(c.id)}>
                  {c.emoji} {c.nome}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="resumo-nota">
          {grupos.map((g) => (
            <p key={g.id} className="linha-conta">
              <span>{g.emoji} {g.nome}<small>{g.itens.length} {g.itens.length === 1 ? 'item' : 'itens'}</small></span>
              <strong>{dinheiro(g.total)}</strong>
            </p>
          ))}
          <p className="linha-conta soma">
            <span>Total{nota.total ? <small>na nota: {dinheiro(nota.total)}{Math.abs(diferenca) >= 0.05 ? ` (diferença de ${dinheiro(diferenca)}, confira)` : ''}</small> : null}</span>
            <strong>{dinheiro(somaItens)}</strong>
          </p>
        </div>

        <p className="nota">Confira os itens. Se algum caiu na parte errada, troque no seletor. O valor de cada parte é a soma dos itens.</p>

        {grupos.map((g) => (
          <section key={g.id} className="grupo-nota">
            <p className="rotulo-grupo">{g.emoji} {g.nome} · {dinheiro(g.total)}</p>
            <ul className="lista-lidos">
              {g.itens.map((it) => (
                <li key={it.k}>
                  <div className="item-lido item-mercado">
                    <span className="texto-lido">
                      <strong>{it.descricao}</strong>
                      <div className="campos-lido">
                        <select value={it.grupo} aria-label="Parte do mercado" onChange={(e) => mudar(it.k, { grupo: e.target.value })}>
                          {GRUPOS.filter((x) => temNegocio || x.id !== 'benjoca').map((x) => (
                            <option key={x.id} value={x.id}>{x.emoji} {x.nome}</option>
                          ))}
                        </select>
                        <input inputMode="decimal" aria-label="Valor" value={it.valor} placeholder="R$" onChange={(e) => mudar(it.k, { valor: e.target.value })} />
                        {it.grupo === 'benjoca' && (
                          <>
                            <select value={it.insumo_id} aria-label="Insumo" onChange={(e) => mudar(it.k, { insumo_id: e.target.value })}>
                              <option value="">Sem insumo (só o gasto)</option>
                              {insumos.map((x) => <option key={x.id} value={x.id}>{x.nome} ({x.unidade})</option>)}
                            </select>
                            {it.insumo_id && (
                              <input inputMode="decimal" aria-label="Quantidade" value={it.qtd} placeholder={`qtd (${porId[it.insumo_id]?.unidade})`} onChange={(e) => mudar(it.k, { qtd: e.target.value })} />
                            )}
                          </>
                        )}
                      </div>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}

        {benjoca && (
          <label className="campo-check">
            <input type="checkbox" checked={precos} onChange={(e) => setPrecos(e.target.checked)} />
            Atualizar o preço dos insumos da Benjoca com esta nota
          </label>
        )}
        {!catMercado && <p className="aviso erro">Não achei a categoria Mercado da casa: as partes vão ficar sem categoria.</p>}

        <button className="botao principal" disabled={salvando || !(somaItens > 0)} onClick={salvar}>
          {salvando ? 'Anotando…' : `Anotar ${dinheiro(somaItens)}`}
        </button>
        <p className="nota centro">
          Casa: {casa.length} {casa.length === 1 ? 'anotação' : 'anotações'} de Mercado (uma por parte).
          {benjoca?.total ? ` Benjoca: ${dinheiro(benjoca.total)} em Insumos, saindo da mesma conta.` : ''}
        </p>
      </div>
    </Folha>
  )
}

export { SUBDIVISAO }
