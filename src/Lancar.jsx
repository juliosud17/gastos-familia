import { useEffect, useRef, useState } from 'react'
import { SUBDIVISOES, ehMercado } from './mercado.js'
import { hojeISO, numero, primeiroNome, textoErro } from './lib.js'
import Folha from './Folha.jsx'

// "12,50" | "12.5" -> centavos em texto ("1250")
function paraCentavos(v) {
  if (v == null || v === '') return ''
  const s = String(v).replace(/[^0-9,.]/g, '')
  const n = s.includes(',') ? Number(s.replace(/\./g, '').replace(',', '.')) : Number(s)
  return n > 0 ? String(Math.round(n * 100)) : ''
}

const CHAVE_CONTA = 'caderneta-ultima-conta'
export function lerUltimaConta() {
  try {
    return localStorage.getItem(CHAVE_CONTA)
  } catch {
    return null
  }
}
export function guardarUltimaConta(id) {
  try {
    if (id) localStorage.setItem(CHAVE_CONTA, id)
  } catch {}
}

const TITULOS = {
  despesa: ['Anotar gasto', 'Anotar gasto'],
  receita: ['Anotar entrada', 'Anotar entrada'],
  transferencia: ['Transferir entre contas', 'Transferir'],
}

// categoriasNegocio + contasCasa (07/12/2026, parcela da moto): um gasto pode ser do negócio mesmo pago com dinheiro da casa
export default function Lancar({ inicial, categorias, categoriasNegocio = [], contas, contasCasa = [], destinos, escopo = 'casa', membros, eu, aoSalvar, aoExcluir, aoFechar }) {
  const ed = inicial.editar
  // Na casa: marcar "É gasto da Benjoca" leva o gasto para o caderno do negócio (sai da conta da casa, conta no lucro da Benjoca)
  const [paraNegocio, setParaNegocio] = useState(false)
  const negocio = escopo === 'negocio' || paraNegocio
  const listaDestino = destinos || contas
  const ultima = lerUltimaConta()
  const contaPadrao = contas.some((c) => c.id === ultima) ? ultima : contas[0]?.id || null

  const [tipo, setTipo] = useState(ed?.tipo || inicial.tipo || 'despesa')
  const [centavos, setCentavos] = useState(ed ? paraCentavos(ed.valor) : paraCentavos(inicial.valor))
  const [categoriaId, setCategoriaId] = useState(ed?.categoria_id || inicial.categoria_id || null)
  const [subcategoria, setSubcategoria] = useState(ed?.subcategoria || null)
  const [contaId, setContaId] = useState(ed ? ed.conta_id : inicial.conta_id || contaPadrao)
  const [destinoId, setDestinoId] = useState(ed?.conta_destino_id || null)
  const [descricao, setDescricao] = useState(ed?.descricao || inicial.descricao || '')
  const [data, setData] = useState(ed?.data || hojeISO())
  const [quem, setQuem] = useState(ed?.user_id || eu)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [confirmar, setConfirmar] = useState(false)
  const campoValor = useRef(null)

  useEffect(() => {
    if (!ed) campoValor.current?.focus()
  }, [ed])

  const transferencia = tipo === 'transferencia'
  const despesa = tipo === 'despesa'
  const daVez = (paraNegocio ? categoriasNegocio : categorias).filter((c) => c.tipo === tipo)
  const mercadoEscolhido = tipo === 'despesa' && !negocio && ehMercado(categorias.find((c) => c.id === categoriaId))

  useEffect(() => {
    if (categoriaId && !daVez.some((c) => c.id === categoriaId)) setCategoriaId(null)
    if (tipo === 'transferencia' && !destinoId) setDestinoId(listaDestino.find((c) => c.id !== contaId)?.id || null)
    if (tipo === 'transferencia' && !contas.some((c) => c.id === contaId)) setContaId(contas[0]?.id || null)
  }, [tipo, paraNegocio]) // eslint-disable-line

  // Se a conta de origem virar a mesma do destino, troca o destino
  useEffect(() => {
    if (transferencia && destinoId === contaId) setDestinoId(listaDestino.find((c) => c.id !== contaId)?.id || null)
  }, [contaId]) // eslint-disable-line

  const valor = (Number(centavos) || 0) / 100

  async function salvar(e) {
    e.preventDefault()
    if (!valor) {
      setErro('Digite o valor.')
      campoValor.current?.focus()
      return
    }
    if (transferencia && (!contaId || !destinoId)) return setErro('Escolha de qual conta sai e para qual vai.')
    if (transferencia && contaId === destinoId) return setErro('As duas contas precisam ser diferentes.')
    setEnviando(true)
    setErro('')
    try {
      if (!transferencia && !negocio) guardarUltimaConta(contaId)
      await aoSalvar({
        id: ed?.id,
        tipo,
        valor,
        categoria_id: transferencia ? null : categoriaId,
        // Subdivisão do Mercado: só vai junto quando foi escolhida (antes do SQL 09 a coluna não existe)
        ...(mercadoEscolhido && (subcategoria || ed?.subcategoria) ? { subcategoria: subcategoria || null } : {}),
        conta_id: contaId,
        conta_destino_id: transferencia ? destinoId : null,
        descricao: descricao.trim() || null,
        data,
        user_id: quem,
        escopo: paraNegocio ? 'negocio' : ed?.escopo || escopo,
        ...(!ed && inicial.compromisso_id ? { compromisso_id: inicial.compromisso_id, referencia: inicial.referencia } : {}),
      })
    } catch (err) {
      setErro(textoErro(err))
      setEnviando(false)
    }
  }

  const tom = transferencia ? 'tom-tinta' : despesa ? 'tom-vermelho' : 'tom-azul'
  const titulos = negocio
    ? { despesa: ['Gasto do negócio', 'Anotar gasto'], receita: ['Entrada do negócio', 'Anotar entrada'], transferencia: ['Retirada para casa', 'Anotar retirada'] }
    : TITULOS

  return (
    <Folha titulo={ed ? 'Editar anotação' : inicial.titulo || titulos[tipo][0]} aoFechar={aoFechar} classe={tom + (negocio ? ' folha-negocio' : '')}>
      <form className="formulario" onSubmit={salvar}>
        {!inicial.compromisso_id && <div className="segmento tipo">
          <button type="button" aria-pressed={despesa} className="opcao-gasto" onClick={() => setTipo('despesa')}>Gasto</button>
          <button type="button" aria-pressed={tipo === 'receita'} className="opcao-entrada" onClick={() => setTipo('receita')}>Entrada</button>
          {(negocio ? listaDestino.length > 0 : contas.length > 1) && (
            <button type="button" aria-pressed={transferencia} onClick={() => setTipo('transferencia')}>{negocio ? 'Retirada / mover' : 'Transferir'}</button>
          )}
        </div>}

        <label className="valor-grande">
          <span className="visualmente-oculto">Valor</span>
          <span className="moeda">R$</span>
          <input
            ref={campoValor}
            inputMode="numeric"
            enterKeyHint="done"
            value={centavos ? numero(valor) : ''}
            placeholder="0,00"
            onChange={(e) => setCentavos(e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 9))}
          />
        </label>

        {escopo === 'casa' && despesa && categoriasNegocio.length > 0 && (
          <label className="campo-check">
            <input type="checkbox" checked={paraNegocio} onChange={(e) => { setParaNegocio(e.target.checked); setCategoriaId(null) }} />
            🧁 É gasto da Benjoca (paguei com dinheiro da casa)
          </label>
        )}
        {contas.length > 0 && (
          <EscolhaConta
            rotulo={transferencia ? (negocio ? 'Sai do caixa' : 'Sai de') : despesa ? 'Saiu de' : 'Entrou em'}
            contas={escopo === 'negocio' && despesa ? [...contas, ...contasCasa] : contas}
            valor={contaId}
            aoEscolher={setContaId}
            permiteNenhuma={!transferencia}
          />
        )}
        {transferencia && (
          <EscolhaConta rotulo={negocio ? (listaDestino.find((c) => c.id === destinoId)?.negocio ? 'Vai para (fica no negócio)' : 'Vai para a casa, na conta') : 'Vai para'} contas={listaDestino.filter((c) => c.id !== contaId)} valor={destinoId} aoEscolher={setDestinoId} />
        )}

        {!transferencia && (
          <fieldset className="grade-categorias">
            <legend className="rotulo-grupo">Categoria</legend>
            {daVez.map((c) => (
              <button
                type="button"
                key={c.id}
                className="cat"
                aria-pressed={categoriaId === c.id}
                onClick={() => setCategoriaId(categoriaId === c.id ? null : c.id)}
              >
                <span aria-hidden="true">{c.emoji}</span>
                {c.nome}
              </button>
            ))}
          </fieldset>
        )}

        {mercadoEscolhido && (
          <fieldset className="grade-categorias subdivisoes">
            <legend className="rotulo-grupo">Parte do mercado (opcional)</legend>
            {SUBDIVISOES.map((s) => (
              <button type="button" key={s.id} className="cat" aria-pressed={subcategoria === s.id} onClick={() => setSubcategoria(subcategoria === s.id ? null : s.id)}>
                <span aria-hidden="true">{s.emoji}</span>
                {s.nome}
              </button>
            ))}
          </fieldset>
        )}

        <label className="campo">
          <span>Descrição (opcional)</span>
          <input
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder={
              negocio
                ? transferencia ? 'Ex.: retirada da semana' : despesa ? 'Ex.: chocolate, potes, motoboys' : 'Ex.: repasse iFood, vendas da noite'
                : transferencia ? 'Ex.: saque, guardar na poupança' : despesa ? 'Ex.: feira, luz, farmácia' : 'Ex.: salário, freela'
            }
          />
        </label>

        <div className="linha-campos">
          <label className="campo">
            <span>Dia</span>
            <input type="date" value={data} onChange={(e) => setData(e.target.value)} required />
          </label>
          {membros.length > 1 && (
            <label className="campo">
              <span>Quem</span>
              <select value={quem} onChange={(e) => setQuem(e.target.value)}>
                {membros.map((m) => (
                  <option key={m.user_id} value={m.user_id}>{primeiroNome(m.nome)}</option>
                ))}
              </select>
            </label>
          )}
        </div>

        {erro && <p className="aviso erro">{erro}</p>}

        <button className={'botao principal ' + (transferencia ? '' : despesa ? 'vermelho' : 'azul')} disabled={enviando}>
          {enviando ? 'Salvando…' : ed ? 'Salvar alterações' : inicial.compromisso_id ? 'Marcar como pago' : titulos[tipo][1]}
        </button>

        {ed &&
          (confirmar ? (
            <button type="button" className="botao perigo" onClick={() => aoExcluir(ed.id)}>Confirmar exclusão</button>
          ) : (
            <button type="button" className="link perigo-texto" onClick={() => setConfirmar(true)}>Excluir anotação</button>
          ))}
      </form>
    </Folha>
  )
}

function EscolhaConta({ rotulo, contas, valor, aoEscolher, permiteNenhuma }) {
  return (
    <fieldset className="grade-categorias contas-escolha">
      <legend className="rotulo-grupo">{rotulo}</legend>
      {contas.map((c) => (
        <button
          type="button"
          key={c.id}
          className="cat"
          aria-pressed={valor === c.id}
          onClick={() => aoEscolher(permiteNenhuma && valor === c.id ? null : c.id)}
        >
          <span aria-hidden="true">{c.emoji}</span>
          {c.nome}
        </button>
      ))}
    </fieldset>
  )
}
