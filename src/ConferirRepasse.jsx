import { useMemo, useState } from 'react'
import { dinheiro, dataCurta, hojeISO } from './lib.js'
import { conferirRepasse, DIAS_SEMANA } from './repasse.js'

// Conferência do repasse do iFood no Relatório (pedido do Julio, 10/12/2026)
export default function ConferirRepasse({ noites, lancamentos, catPorId, cfg, salvar }) {
  const hoje = hojeISO()
  const c = useMemo(() => conferirRepasse({ noites, lancamentos, catPorId, cfg, hoje }), [noites, lancamentos, catPorId, cfg, hoje])
  const [ajustes, setAjustes] = useState(false)
  const [verTodas, setVerTodas] = useState(false)
  const [inicio, setInicio] = useState(String(c.inicio))
  const [desde, setDesde] = useState(cfg.repasseDesde || c.desde)
  const [prazo, setPrazo] = useState(String(c.prazo))

  const semanas = [...c.semanas].reverse()
  const mostradas = verTodas ? semanas : semanas.slice(0, 6)
  const periodo = (s) => `${dataCurta(s.ini)} a ${dataCurta(s.fim)}`

  function alternarIgnorado(id) {
    const atual = new Set(cfg.repassesIgnorados || [])
    atual.has(id) ? atual.delete(id) : atual.add(id)
    salvar({ repassesIgnorados: [...atual] }, atual.has(id) ? 'Esse repasse não entra mais na conferência' : 'Repasse voltou para a conferência')
  }

  function salvarAjustes(e) {
    e.preventDefault()
    salvar({ repasseInicioSemana: +inicio, repasseDesde: desde || null, repassePrazo: Math.max(1, +prazo || 10) }, 'Ajustes do repasse salvos')
    setAjustes(false)
  }

  return (
    <section className="bloco conferir-repasse">
      <h2>Repasse do iFood</h2>
      <p className="nota">
        Pelas noites fechadas desde {dataCurta(c.desde)}, o app compara o que o iFood deveria pagar (pedidos − pagos na entrega − comissão) com os
        repasses que você anotou.
      </p>

      <section className="pagina-pautada fechamento">
        <p className="linha-conta"><span>Deveria pagar (estimado)</span><strong>{dinheiro(c.esperado)}</strong></p>
        <p className="linha-conta"><span>Repasses anotados</span><strong className="tinta-verde">{dinheiro(c.recebido)}</strong></p>
        {c.aReceber - c.atrasado > 0.5 && (
          <p className="linha-conta"><span>Ainda vai cair (no prazo)</span><strong>{dinheiro(c.aReceber - c.atrasado)}</strong></p>
        )}
        {c.atrasado > 0.5 && (
          <p className="linha-conta soma"><span>⚠️ Faltou (prazo passou)</span><strong className="tinta-vermelha">{dinheiro(c.atrasado)}</strong></p>
        )}
        {c.aMais > 0.5 && (
          <p className="linha-conta soma"><span>Caiu a mais que o estimado</span><strong className="tinta-verde">{dinheiro(c.aMais)}</strong></p>
        )}
        {c.atrasado <= 0.5 && c.aMais <= 0.5 && c.semanas.length > 0 && (
          <p className="linha-conta soma"><span>Situação</span><strong className="tinta-verde">✓ Batendo</strong></p>
        )}
      </section>

      {c.atrasado > 0.5 && (
        <p className="aviso neutro">
          O repasse ficou abaixo do estimado em {dinheiro(c.atrasado)}. Pode ser: um repasse que você ainda não anotou, a mensalidade do iFood,
          pedido cancelado, promoção paga pela loja ou a comissão diferente da que está nos Ajustes. Confira no Portal do Parceiro do iFood (Financeiro).
        </p>
      )}
      {c.aMais > 0.5 && (
        <p className="nota">
          Caiu {dinheiro(c.aMais)} a mais do que o app estimou. Se for um repasse de vendas de antes de você fechar as noites no app, toque em
          “É de antes do app” nele, lá embaixo. Se for pouco, é a comissão: nos pedidos pagos na entrega o iFood não cobra a taxa de pagamento
          online, e o app desconta a comissão cheia.
        </p>
      )}
      {c.repasses.length === 0 && (
        <p className="nota">
          Nenhum repasse anotado ainda. Quando o repasse cair: toque no <strong>+</strong> → <strong>Entrada</strong> → conta <strong>Caixa Benjoca</strong> →
          categoria <strong>Repasse iFood</strong>, com o dia em que caiu.
        </p>
      )}

      {semanas.length > 0 && (
        <>
          <p className="rotulo-grupo espaco">Semanas de vendas</p>
          <ul className="lista-semanas-repasse">
            {mostradas.map((s) => (
              <li key={s.ini}>
                <div className="linha-conta">
                  <span>
                    {periodo(s)} · {s.pedidos} {s.pedidos === 1 ? 'pedido' : 'pedidos'}
                  </span>
                  <strong>{dinheiro(s.esperado)}</strong>
                </div>
                <p className={'nota situacao-' + s.situacao}>
                  {s.situacao === 'pago' && '✓ Pago'}
                  {s.situacao === 'parte' && `Parte paga · falta ${dinheiro(s.falta)} (prazo até ${dataCurta(s.venceEm)})`}
                  {s.situacao === 'esperando' && `Esperando · deve cair até ${dataCurta(s.venceEm)}`}
                  {s.situacao === 'atrasado' && `⚠️ Faltou ${dinheiro(s.falta)}`}
                  {' · '}iFood {dinheiro(s.bruto)}
                  {s.naEntrega > 0 ? ` − na entrega ${dinheiro(s.naEntrega)}` : ''} − comissão {dinheiro(s.comissao)}
                </p>
              </li>
            ))}
          </ul>
          {semanas.length > 6 && (
            <button type="button" className="botao secundario largo" onClick={() => setVerTodas(!verTodas)}>
              {verTodas ? 'Ver só as últimas' : `Ver todas as ${semanas.length} semanas`}
            </button>
          )}
        </>
      )}

      {c.repasses.length > 0 && (
        <>
          <p className="rotulo-grupo espaco">Repasses anotados</p>
          <ul className="lista-semanas-repasse">
            {[...c.repasses].reverse().map((r) => (
              <li key={r.id} className={r.ignorado ? 'ignorado' : ''}>
                <div className="linha-conta">
                  <span>{dataCurta(r.data)}{r.descricao ? ` · ${r.descricao}` : ''}</span>
                  <strong className={r.ignorado ? '' : 'tinta-verde'}>{dinheiro(r.valor)}</strong>
                </div>
                <button type="button" className="link" onClick={() => alternarIgnorado(r.id)}>
                  {r.ignorado ? 'Contar de novo' : 'É de antes do app (não contar)'}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {!ajustes ? (
        <button type="button" className="link" onClick={() => setAjustes(true)}>
          ⚙️ Ajustar a conferência (semana do iFood: {DIAS_SEMANA[c.inicio]} a {DIAS_SEMANA[(c.inicio + 6) % 7]}, prazo {c.prazo} dias)
        </button>
      ) : (
        <form className="formulario" onSubmit={salvarAjustes}>
          <label className="campo">
            <span>A semana de vendas do iFood começa na</span>
            <select value={inicio} onChange={(e) => setInicio(e.target.value)}>
              {DIAS_SEMANA.map((d, i) => (
                <option key={d} value={i}>
                  {d} (até {DIAS_SEMANA[(i + 6) % 7]})
                </option>
              ))}
            </select>
          </label>
          <label className="campo">
            <span>Conferir as vendas desde</span>
            <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
          </label>
          <label className="campo">
            <span>O repasse cai até quantos dias depois do fim da semana</span>
            <input inputMode="numeric" value={prazo} onChange={(e) => setPrazo(e.target.value.replace(/\D/g, ''))} />
          </label>
          <p className="nota">Veja no Portal do Parceiro (Financeiro → Repasses) qual período cada repasse paga.</p>
          <div className="linha-campos">
            <button type="button" className="botao secundario" onClick={() => setAjustes(false)}>Cancelar</button>
            <button className="botao principal">Salvar</button>
          </div>
        </form>
      )}
    </section>
  )
}
