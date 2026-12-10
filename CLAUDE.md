# Caderneta — notas para continuar o projeto

Leia isto antes de mexer. Escreva para o Julio em português, de forma simples e passo a passo (ele faz tudo pelo iPhone).

## O que é

PWA de gastos da família do Julio, com um segundo caderno para o negócio dele, a **Benjoca Brownies**.
Ele está migrando a gestão da Benjoca do app "Meu Bolso" (Lovable, antunesdespesas.lovable.app) para cá, para cancelar o Lovable.
**Regra de ouro: não estragar o caderno da casa.** Só cancelar o Lovable na última etapa.

- Site: https://juliosud17.github.io/gastos-familia/ (demonstração: `?demo`)
- Repo: juliosud17/gastos-familia. Push em `main` publica sozinho (`.github/workflows/publicar.yml`, GitHub Pages).
- Supabase: projeto `gastos-familia-dados` (ref `ghbaeaxcvbnlctaqwiyh`). URL e chave pública ficam em `src/lib.js`.
  SQL Editor direto: https://supabase.com/dashboard/project/ghbaeaxcvbnlctaqwiyh/sql/new
- Migrações ficam em `supabase/` e o **Julio roda à mão** no SQL Editor, em ordem: `schema.sql`, `02-contas.sql`, `03-a-pagar.sql`, `04-benjoca.sql` (todas já rodadas em 15/11/2026),
  `05-vendas.sql` e `06-estoque.sql` (rodados em 15/11/2026), `07-sobrou-casa.sql` e `08-pix-renan.sql` (rodados em 16/11/2026), `09-mercado.sql` (rodado em 01/12/2026, função `ler-imagem` atualizada no mesmo dia), `10-loja-tarde.sql` (rodado até 09/12/2026).
  Toda migração nova deve ser idempotente (`if not exists`, `create or replace`) e não apagar dados. Mande para ele o link do arquivo no GitHub + o link do SQL Editor.

## Stack e arquivos

React 18 + Vite 5, Supabase JS v2, sem roteador (aba no `location.hash`). Fonte Onest.

- `src/api.js` — `apiReal` (Supabase) e `criarApiDemo` (memória, com dados de exemplo da casa e da Benjoca). Toda função nova precisa existir nas duas.
- `src/lib.js` — formatação, datas, vencimentos, `ehRetirada`, `doCaderno`, `custosProducao`, `lerNumero`.
- `src/Painel.jsx` — casca do app: troca Casa/Benjoca, abas, Início, Extrato, Categorias, Ajustes.
- `src/Lancar.jsx` — folha de gasto/entrada/transferência (no negócio, "Retirada").
- `src/Contas.jsx` (Carteira), `src/APagar.jsx` (contas fixas e dívidas), `src/Producao.jsx` (insumos, receitas, produtos).
- `src/estoque.js` (estoque calculado, `situacaoEstoque`) e `src/Estoque.jsx` (segmento Estoque da Produção + `AvisoEstoque` no Início do negócio).
- `src/negocio.js` (lucro do negócio com divisão de luz/gás, meta, projeção de 28 dias, meses) e `src/Relatorio.jsx` (aba oculta `relatorio`, aberta pela meta no Início).
- `src/vendas.js` (cardápio iFood, sabores, `contaNoite`, `acumulados`, `lancamentosDaNoite`, `CONFIG_PADRAO`) e `src/Vendas.jsx` (aba Vendas da noite).
- `src/benjocaSeed.js` + `dados-benjoca/*.csv` — cadastros vindos do Meu Bolso.
- RLS: tudo filtrado por `familia_id = minha_familia()`. Atalhos do iPhone usam RPCs `security definer` com `p_token` (= `membros.token_atalho`): `lancar_rapido`, `listar_categorias`, `listar_contas`, `avisos_vencimento`.

## Modelo casa × negócio

- Coluna `escopo` ('casa' | 'negocio') em `categorias`, `lancamentos`, `compromissos`; `contas.negocio` (boolean); `familias.negocio_nome`.
- Mesmo banco, mas a Benjoca tem a conta envelope **Caixa Benjoca** (`negocio = true`). Ela não entra no "Guardado" da casa.
- **Retirada** = transferência de conta do negócio para conta da casa. Na casa conta como entrada ("Benjoca trouxe para casa"); no negócio não reduz o lucro.
- Lucro do negócio = receitas − despesas do escopo negócio (iFood + vendas diretas juntos; o Meu Bolso errava isso).
- Atalho do iPhone: se a conta escolhida for do negócio, o lançamento vai para o escopo negócio.
- Visual: casa = papel pautado verde-claro com tinta azul/vermelha; negócio = papel kraft (`.modo-negocio`, `.folha-negocio`) com tinta chocolate `#4a2410` e caramelo `#b8692c`.

## Produção (já feita)

Insumos (preço por kg/L/un, estoque), receitas (rendimento + insumos), produtos (receitas por unidade, preço de venda direta). Custo calculado no cliente com os preços atuais.
Custos atuais: Brownie Brigadeiro 1,48 · Doce de Leite 1,33 · Ninho c/Nutella 1,54 · Pote Chocolate 6,39 · Limão 5,02 · Maracujá 6,73 · Ninho 4,76. Brownie R$ 8, pote R$ 14 (venda direta).

Decisões do Julio (15/11/2026):
- **Kraft** (embalagem) não entra no custo de receita: varia por pedido (1 brownie ou 7 potes). Tratar como gasto geral (categoria Embalagens). Futuro: custo de embalagem por pedido.
- **Emulsificante** vai no creme de ninho e no creme de chocolate dos potes; quantidade ainda não informada.
- **Brownie de Ovomaltine** (novo no iFood, R$ 13,99): receita ainda não informada.
- Estoque é da contagem de 07/07/2026; ele vai recontar.

## Próximas etapas (plano combinado)

3. **Vendas e fechamento da noite** — **feita em 15/11/2026** (aba Vendas do caderno do negócio; "A pagar" do negócio virou botão no Início):
   - Tabelas `noites` (levou/sobrou por sabor em jsonb, `taxas` extras, `pegou`, `fechada`, `resumo`), `pedidos` (iFood: cliente, `linhas` [{item, sabores}],
     `pago_entrega`, `taxa` null = não anotada), `buscas` (dinheiro buscado na pizzaria); `familias.negocio_config` (sobrescreve `CONFIG_PADRAO`);
     `lancamentos.noite_id` (on delete cascade).
   - Fechar a noite cria no caderno do negócio (conta Caixa Benjoca): receita "Vendas diretas" (pizzaria), receita "Repasse iFood" (pagos na entrega)
     e despesa "Entregas" (taxas). Reabrir apaga essas anotações. Repasse semanal do iFood continua sendo anotado à mão.
   - Saldos acumulados: saldo dos boys (reserva − taxas) e "a buscar na pizzaria" (seu − pegou − buscas), com valores iniciais nos ajustes.
   - **Falta da etapa 3:** importar pedidos por print/foto (precisa de uma API de visão com chave — não há backend; avaliar Edge Function do Supabase);
     editar o cardápio/combos pelo app (hoje fica em `CARDAPIO` no código); custo/lucro por noite usando a Produção.
   - "Veio da noite anterior": ao abrir uma noite nova (sem "levou"), o app preenche "levou" com o "sobrou" da noite anterior
     e mostra "veio X + fez Y" em cada sabor (pedido do Julio, 15/11/2026).
   - **Sobrou separado** (pedido do Julio, 15/11/2026): `noites.sobrou_casa` (SQL 07) = parte do que sobrou que foi para casa; `sobrou` continua
     sendo o total (todo o resto do app usa só ele). Passo 4 tem abas "Ficou na pizzaria" / "Levou para casa"; o "veio" da noite seguinte mostra
     quanto veio de casa. O app só manda `sobrou_casa` ao salvar quando a noite já tem esse campo (não quebra antes do SQL 07).
   - **"Pegou" vai para a casa** (pedido do Julio, 16/11/2026): ao fechar a noite, se pegou > 0, `lancamentosDaNoite` cria uma retirada
     (transferência escopo negócio, Caixa Benjoca → primeira conta da casa do tipo `dinheiro`, "Peguei na noite de dd/mm", com `noite_id`;
     reabrir apaga junto). Sem conta dinheiro na casa, não cria e a tela avisa. O Pix do Renan (`buscas`) vira transferência pelo botão "Recebi" (ver abaixo).
   - **Resumo no WhatsApp** (pedido do Julio, 16/11/2026): `textoFechamento` + `mandarNoWhatsApp` (wa.me) em `vendas.js`. Botão na noite fechada
     e "prévia" na noite aberta: iFood e pizzaria por sabor, sobrou, dinheiro da noite e saldos acumulados.
   - **Nomes na tela** (pedido do Julio, 16/11/2026): reserva dos boys = **"Taxa Boy Realizado"**; taxas pagas aos boys = **"Custo Taxa Boy"**.
     No código continuam `reserva` e `taxas`.
     "A buscar na pizzaria" = na verdade **"A receber do Renan (Pix)"** (o Renan manda por Pix, ele não busca em dinheiro); no código continua `aBuscar`/`buscas`.
   - **Botão "Recebi"** (pedido do Julio, 16/11/2026): o a receber acumula noite a noite; na folha ele escolhe a conta (lembrada em localStorage,
     padrão = primeira conta `banco` da casa) e o app grava a busca + transferência escopo negócio Caixa Benjoca → conta (`origem` 'pix-renan',
     `busca_id`, SQL 08 com on delete cascade).
   - **Regra do menor valor** (pedido do Julio, 18/11/2026; substitui "dele = em mão − reserva"): da noite sai `descontoBoys = min(Realizado, Custo)`;
     `seu = em mão − descontoBoys`. **Banco dos boys** = soma de `saldoBoys = Realizado − Custo` das noites fechadas (+ `cfg.bancoBoysInicial`,
     que herda o antigo `saldoBoysInicial`): **soma quando o realizado passou do custo, tira quando o custo passou (ele ficou devendo)**
     — o Julio corrigiu o sinal em 18/11 00h10. Lucro (detalhamento e lucro da noite) desconta `descontoBoys` nas noites novas;
     noites fechadas antes continuam como foram fechadas.
   - **Custo e lucro da noite na aba Vendas** (pedido do Julio, 17/11/2026): bloco "Custo e lucro da noite" no passo 5 (`LucroNoite`), usando
     `detalhamento` com uma noite só (sem despesas do mês e sem luz/gás). Aberta = prévia com custo de hoje; fechada = `resumo.custos`.
   - **Leitura de fotos com IA** (pedido do Julio, 17/11/2026): Edge Function `supabase/functions/ler-imagem/index.ts` (Deno) chama a API da
     Anthropic (segredo `ANTHROPIC_API_KEY`, padrão `claude-sonnet-5-5`) **ou da OpenAI** (segredo `OPENAI_API_KEY`, padrão `gpt-4o-mini`,
     function calling) — se tiver as duas, usa o Claude; `MODELO` troca o modelo. O Julio já tem uma chave (do app de inglês, que usa GPT).
     O Julio cria a função **pelo painel do Supabase** (Edge Functions → editor), com "Verify JWT" ligado. App: `api.lerImagem(tipo, imagens, contexto)`
     (`supabase.functions.invoke`; demo devolve exemplo), `src/imagens.js` (`prepararImagem` reduz para JPEG ≤1600/2000 px, contextos, `pedidosDaLeitura`).
     - Vendas: "📷 Ler pedidos de print ou foto da comanda" → folha `PedidosLidos` → anota pedidos com `taxa` null; se já existe nome anotado sem itens
       (mesmo primeiro nome), completa esse pedido. Pago na entrega = valor da foto (ou calculado).
     - Estoque: "📷 Ler nota do mercado" → `NotaLida`: itens ligados aos insumos (IA converte para a unidade do insumo), itens que não são da Benjoca
       ficam recolhidos e podem ser ligados à mão. Salvar: junta linhas do mesmo insumo, grava compras (opcional), troca o preço do insumo pelo da nota
       **só se a nota não for mais velha que `atualizado_em`**, e lança uma despesa "Insumos" com o total (opcional, `origem` 'nota').
       Noites fechadas não mudam (custo guardado no `resumo`).
     - Status (17/11/2026): ele pôs o segredo `OPENAI_API_KEY` e criou a função pelo painel. Leitura real ainda não confirmada com foto de verdade.
   Plano original:
   - Durante a correria, anotar só o nome do cliente; no fim da noite o app pergunta quem falta completar.
   - Importar pedidos do iFood por print da tela ou foto da comanda impressa (OCR/visão). Nível 3 futuro: API do iFood (exige parceiro com CNPJ/MEI; não verificado).
   - Fechamento: levou − vendido iFood − sobrou = vendido na pizzaria; comparar com o dinheiro recebido em mão.
   - Conferência combos × sabores; taxas dos motoboys (R$ 4, 6, 7 e 8 por entrega) somadas para pagar.
   - Papel dele hoje: esquerda = combos do iFood; meio = potes por sabor (N=ninho, C=chocolate, M=maracujá…); direita = brownies por sabor; embaixo = taxas de motoboy. Contagem em quadradinhos: □=4, ☒=5, L=2, |=1.
4. Painel do negócio — **feita em 15/11/2026** (sem SQL novo; usa `familias.negocio_config` do 05):
   - Lucro do negócio = receitas − despesas do negócio − **divisão da casa** (gás 70%, luz 30%): gastos da casa cuja categoria ou descrição
     tenha as palavras configuradas. O caderno da casa não muda. Config: `metaLucro` (10.000), `rateios` [{nome, pct, termos}].
   - Início do negócio: linha da divisão, cartão da meta (% certo, quanto falta e por dia) → Relatório.
   - Relatório: vendas/gastos por categoria, contas de luz/gás que entraram, projeção (lucro do mês + média dos últimos 28 dias × dias restantes),
     noites fechadas do mês, últimos 6 meses com % da meta e variação (o mês em andamento não é comparado).
   - Falta: alertas (o Meu Bolso duplicava; aqui só existem os de vencimento, sem duplicar).
5. Estoque — **feita em 15/11/2026** (SQL `06-estoque.sql`: `insumos.estoque_minimo`, tabela `compras_insumo`):
   - Estoque de agora = contagem (`estoque`, `estoque_em`) + compras com data ≥ contagem − uso nas noites com data ≥ contagem.
     Uso: "fez" por noite = levou − sobrou da noite anterior; sabor → produto da Produção por nome (`PISTAS`); produto → insumos pelas receitas.
   - Lista de compras: abaixo do mínimo ou durando < 7 dias (média dos últimos 28 dias); sugestão = 2 semanas de uso (ou 2× mínimo) − o que tem; botão Enviar (share).
   - "Comprei": anota compra, lança despesa "Insumos" na Caixa Benjoca (opcional) e atualiza o preço do insumo (valor/quantidade). "Contei": nova contagem.
   - Ovomaltine não baixa estoque até ter produto/receita cadastrados. Estoque real ainda é a contagem de 07/07 — ele precisa recontar.
6. Resumo de 12 meses — **feito em 15/11/2026**: Relatório com seletor 6/12 meses, totais do período, média por mês fechado, melhor mês, meses que bateram a meta.
   - Histórico do Meu Bolso (15/11/2026): o Julio só tem o "Resumo por Mês" (lucro do negócio por mês, mai/2024 a set/2026; out/2026 sem lucro;
     receitas só de jun–out/2026). Ele cola essa tabela no Relatório (📥) e ela vai para `negocio_config.historico` {"AAAA-MM": {receitas, lucro}}.
     **Não pôr esses números no código: o repositório é público.** Meses sem anotação do negócio na Caderneta usam o lucro do histórico
     (`comHistorico`); seletor 6/12/Tudo. Divisão gás/luz: feita na etapa 4.
   - **Detalhamento** (15/11/2026, pedido do Julio, igual ao "Detalhamento Financeiro do Mês" do Meu Bolso) no topo do Relatório, com Dia/Semana(seg–dom)/Mês:
     iFood bruto − taxas iFood = líquido − custo de produção (iFood) + vendas diretas − custo (diretas) = lucro operacional − taxas dos boys
     − despesas operacionais (negócio, sem Insumos e sem as anotações da noite) − luz/gás (no dia/semana, proporcional aos dias do mês) = lucro líquido.
     Vem das noites fechadas (`resumo`) + custo atual de cada sabor (`custosProducao` + `produtoDoSabor`). Abaixo fica o "Caixa do mês" (dinheiro real).
     **Boys no detalhamento = reserva juntada nas vendas** (`resumo.reserva.total`), não a taxa cheia paga (pedido do Julio, 16/11/2026):
     a diferença fica no banco de saldo dos boys. A linha mostra também quanto foi pago. O Caixa do mês continua com a taxa paga (dinheiro real).
   - **Decisões do Julio (15/11/2026, 23h38):**
     - Meta de R$ 10 mil = **lucro das vendas do mês** (lucro líquido do detalhamento). Início do negócio mostra esse lucro em destaque;
       o caixa (entrou − saiu) fica numa linha menor. Projeção e comparação entre meses também usam o lucro das vendas
       (mês com noites fechadas → vendas; senão caixa; senão histórico do Meu Bolso).
     - Ovomaltine (sem receita) usa o custo do brownie mais caro (`custoPorSabor`, vale para qualquer sabor sem produto: o mais caro do tipo).
     - **Mudar o custo dos insumos não pode alterar o que já foi computado:** ao fechar a noite, `resumo.custos` guarda o custo de cada sabor;
       o detalhamento usa `resumo.custos` (só cai no custo atual se não tiver). Noites fechadas antes disso recebem o custo atual uma vez
       (Painel → `carregarVendasNeg`). Caixa e histórico já eram fixos. Estoque usa as receitas atuais (não é dinheiro).
   - **Lucros já apurados fora do app** (16/11/2026): o Julio tinha no Meu Bolso o lucro por semana de novembro (iFood e pizzaria, semanas 1 e 2).
     Ele cola o texto em Relatório → "➕ Lucros já apurados" (`lerApurados`; semana N = dias (N−1)·7+1 a N·7) e vai para
     `negocio_config.apurados` [{id, canal, semana, itens, lucro, ini, fim}] (mesma semana colada de novo substitui). O detalhamento soma pela
     data `fim` ao lucro líquido (linhas "Lucro já apurado"), então entra na meta, Início e comparação. Não pôr os números no código.
**Mercado dividido em partes** (pedido do Julio, 01/12/2026; SQL `09-mercado.sql`: `lancamentos.subcategoria` text e `lancamentos.itens` jsonb):
   - `src/mercado.js`: `SUBDIVISOES` (açougue, frios, padaria, hortifrúti, mercearia, bolachas, bebidas, limpeza, higiene, bebê, outros),
     `ehMercado(cat)` (categoria da casa, despesa, nome com "mercado"), `somarSubdivisoes`.
   - Lançar à mão: com Mercado escolhido na casa aparecem os chips "Parte do mercado (opcional)". Extrato mostra "Mercado · Açougue".
     Extrato → Por categoria: abaixo da barra do Mercado aparece quanto foi em cada parte (+ "Sem divisão").
   - Foto da nota: botão "📷 Ler nota do mercado" no Início da casa (`src/LerMercado.jsx`), Edge Function modo `mercado` (ferramenta `nota_mercado`).
     A IA põe cada item numa parte ou em `benjoca` (ligando ao insumo). Revisão: trocar parte/valor de cada item, "Pagou com" (conta da casa),
     aviso se a soma não bate com o total. Salvar = um gasto da casa por parte (`origem` 'nota-mercado', `itens` com cada produto) +
     itens da Benjoca como despesa "Insumos" do negócio paga pela conta da casa, compras e preço dos insumos (mesma regra da `NotaLida`).
   - Insumos achados no app também (01/12/2026, o maracujá caiu em Hortifrúti): ordem = correção aprendida (localStorage
     `caderneta:nota-aprendidos`, chave = descrição sem números/medidas, gravada ao salvar quando ele troca a parte/insumo) → insumo ligado pela IA →
     `acharInsumo` (todas as palavras do nome do insumo na descrição, aceita abreviação), menos nas partes bebidas/limpeza/higiene/bebê/açougue/padaria.
     Compras de insumos não entram em "Custos e despesas" do Início do negócio (viram custo de produção); o Início mostra uma linha com o total delas.
   - Nota difícil (01/12/2026: DANFE A4 fotografada de lado, o GPT leu mal): antes de ler aparece a folha "Foto da nota" para girar cada foto
     (`prepararImagem(arquivo, lado, giro)`); a função usa `gpt-4.1` para notas (`MODELO_GPT_NOTA`, cai no `gpt-4o-mini` se o modelo não existir),
     temperatura 0, dicas de DANFE (usar VLR.TOTAL, não BC/VLR.ICMS) e `frete` (vira item "Frete" em Outros). Precisa colar a função de novo.
   - O gasto da nota manda `subcategoria`/`itens`: precisa do SQL 09 rodado. O Julio precisa colar a função `ler-imagem` atualizada no painel.
**Fundo de caixa da Benjoca** (pedido do Julio, 02/12/2026): ele criou uma conta "Caixa" na Carteira (começou com R$ 1.000) para as compras da Benjoca.
   Orientação: marcar a conta como "É dinheiro do negócio" (aparece no "Saiu de" da aba Benjoca), lançar gasto do negócio só na aba Benjoca
   (não duplicar na Casa) e repor o fundo até R$ 1.000 toda quarta (repasse do iFood) com "Retirada / mover" de Caixa Benjoca → Caixa.
   Código: a folha do negócio agora aceita destino em outra conta do negócio (`destinos` = contas da casa + do negócio; entre contas do
   negócio não é retirada, `ehRetirada` continua só negócio→casa); o Início do negócio mostra o saldo de cada conta do negócio quando há mais de uma.
   03/12/2026: a noite de 02/12 caiu na conta "CAIXA capital giro Benjoca" (era a `contasNegocio[0]`). Agora o Painel escolhe
   `contaVendas` (cfg.contaVendas → conta chamada "Caixa Benjoca" → primeira) para Vendas/Recebi e `contaCompras` (cfg.contaCompras → outra conta
   do negócio) para a Produção/Estoque; os dois aparecem em Ajustes das vendas quando há mais de uma conta do negócio.
   A despesa "Entregas" da noite agora vale `resumo.descontoBoys` (o que saiu de fato do dinheiro da noite, regra do menor valor), não o Custo cheio.
   Ele explicou: a taxa dos boys é descontada da noite e nem passa pela mão dele (a receita da noite é bruta; a despesa a desconta).
**Brownie de Nutella** (pedido do Julio, 04/12/2026): novo sabor `brownie-nutella` (letra Nu). Ovomaltine e Nutella são `especial: true`:
   avulso no iFood = `ovomaltineIfood` (13,99), +`ovomaltineExtra` (1,99) por unidade em combo (assumido igual ao Ovomaltine), na pizzaria
   `brownieEspecialPizzaria` (10, igual aos outros: confirmado por ele em 04/12/2026). Venda direta na Produção = 10 (ele cadastrou).
   Ele atualizou o custo do Ovomaltine e cadastrou o produto de Nutella. `produtoDoSabor`: Nutella não pode pegar o "Ninho c/ Nutella" (`PISTAS_NAO`).
**Loja da tarde** (pedido do Julio, 04/12/2026; SQL `10-loja-tarde.sql`: `pedidos.turno` 'noite' | 'tarde'): ele vai abrir o iFood à tarde,
   com comissão maior e entrega do iFood paga pelo cliente. Os pedidos da tarde ficam na mesma noite (o "levou" do dia inclui o que vendeu à tarde).
   `ehTarde(p)`: comissão `cfg.comissaoTarde` (padrão 27; ele ajustou para 23% nos Ajustes em 09/12/2026), sem taxa de boy, sem pago na entrega, não entra nos potes pagos
   (Taxa Boy Realizado). `resumo.ifood.tarde` {pedidos, valor, comissao}; `rotuloComissao`. Na aba Vendas: botões "🌙 Noite (boys)" / "☀️ Loja da tarde"
   acima do nome do cliente (lembrado em localStorage) e no pedido. O app só manda `turno` quando é tarde (não quebra antes do SQL 10).
   04/12/2026: o deploy do GitHub Pages falhou duas vezes ("Deployment failed, try again later"); o Nutella não aparecia para ele por isso.
**Gasto da Benjoca pago com dinheiro da casa** (pedido do Julio, 07/12/2026: parcela da moto paga da conta pessoal da esposa, estava na Casa):
   na folha da Casa, gasto, aparece "🧁 É gasto da Benjoca (paguei com dinheiro da casa)" → troca as categorias pelas do negócio e salva com
   `escopo: 'negocio'` e a conta da casa (some dos gastos da Casa, entra no lucro da Benjoca, o saldo da conta da casa desce).
   Na folha do negócio, o "Saiu de" de um gasto mostra também as contas da casa (`contasCasa`). Existe a categoria 🏍️ Moto no negócio.
**Checagem geral de 10/12/2026** (só análise, nada mudado no código):
   - Potes (embalagem) estão no custo de cada pote (insumo "Potes" via receita "Pote"): compra de pote tem que ir em **Insumos**, não em Embalagens
     (Embalagens entra nas despesas do detalhamento → duplicava). Ele **corrigiu os lançamentos** em 10/12.
   - Kraft é o contrário: não está em receita nenhuma, mas comprado pelo "Comprei"/nota vira Insumos e some do lucro. Ainda aberto.
   - Perdas/brindes: ele disse que **não tem perdas** (não precisa de campo).
   - Comissão da tarde: Plano Entrega = 23% + ~3,2% de pagamento online; ele vai ajustar o valor (estava 23%).
     Os 15,5% da noite também caem nos pedidos pagos na entrega (que não pagam a taxa online): diferença pequena, aberta.
   - Abertos: mensalidade do iFood não anotada; sem aviso de compra lançada em dobro.
**Conferência do repasse do iFood** (pedido do Julio, 10/12/2026): seção "Repasse do iFood" no Relatório (`src/repasse.js` + `src/ConferirRepasse.jsx`).
   Estimado por noite fechada = `resumo.ifood.valor − pagoEntrega − comissao`, agrupado em semanas (`cfg.repasseInicioSemana`, padrão 1 = segunda;
   ele achava quarta a terça). Repasses = entradas do negócio sem `noite_id` com categoria que tenha "ifood", desde `cfg.repasseDesde`
   (padrão = primeira noite fechada). O recebido é encaixado nas semanas mais antigas primeiro; semana não coberta depois de `cfg.repassePrazo`
   (10 dias após o fim) vira "⚠️ Faltou". "Caiu a mais" = repasse de antes do app (botão "É de antes do app" → `cfg.repassesIgnorados`) ou comissão.
   Sem SQL novo (tudo em `negocio_config`).
7. Desligar o Lovable (depois de 1–2 semanas usando a aba Vendas e de recontar o estoque).

**Checkup de 15/11/2026:** todas as telas testadas na demo (casa e negócio), API real e demo com as mesmas funções.
Corrigido: `intervalo` paginado (limite de 1000 linhas do Supabase) e projeção dividindo só pelos dias com anotação do negócio (mínimo 7).
Não deu para testar o Supabase real daqui (proxy bloqueia o host); ele disse que rodou o 05 e o 06.
Pendências do Julio: recontar estoque; receita do Ovomaltine; quantidade de emulsificante; lucro de out/2026; mensalidade do iFood;
saldo inicial dos boys e "a buscar" (Ajustes das vendas); anotar o repasse do iFood toda quarta (o lucro depende disso).

**Esperando do Julio (checklist, blocos 2 a 5):**
- Bloco 2: cardápio do iFood e combos — **recebido em 15/11/2026** (prints), salvo em `dados-benjoca/cardapio-ifood.csv`
  (colunas `potes`/`brownies` = quantas unidades o combo gasta, já contando as grátis). Não há itens além do Ovomaltine.
  Complementos dos combos (obrigatórios): cliente escolhe o sabor de cada unidade — grupo de potes (Ninho c/ Nutella,
  Chocolate, Maracujá; Limão pausado), R$ 0,00; grupo de brownies (Doce de Leite, Brigadeiro, Ninho c/ Nutella R$ 0,00;
  **Ovomaltine + R$ 1,99**). Mesma lógica em todos os combos. Então: valor do pedido = preço do combo + 1,99 × Ovomaltines.
- Bloco 3: dinheiro do iFood — **recebido em 15/11/2026**:
  - Comissão do iFood: 12% ou 15,5% do total do pedido; o Julio quer usar **sempre 15,5%** (é a maioria).
    Mensalidade e taxa de repasse: ele ainda vai ver (deixar configurável).
  - Repasse cai toda quarta; período provavelmente quarta a terça (ele não tem certeza — deixar configurável).
  - Preço riscado ("de R$ 28 por R$ 19,99") é desconto "fake": o iFood não paga nada, vale o preço verde.
  - Entrega do iFood é feita pelos **motoboys da pizzaria** (taxa R$ 4 a 8 conforme o bairro), não pelo iFood.
  - **Reserva dos boys**: o preço "real" do pote é R$ 17; no iFood é 19,99 → sobra 2,99; tirando 15,5% fica **R$ 2,52 por pote pago**
    vendido no iFood, que vai para pagar as taxas dos motoboys. Potes grátis dos combos não contam (3+1 → 3; 2 potes+1 brownie → 2).
    Brownies não entram na reserva. Ideia para o fechamento: mostrar reserva × taxas pagas na noite (sobrou/faltou).
- Bloco 4: noite na pizzaria — **recebido em 15/11/2026**:
  - Preço na pizzaria: **pote R$ 16, brownie R$ 10**. Valor "real" dele: pote 14, brownie 8 (= preço de venda direta da Produção).
    **R$ 2 por unidade vendida na pizzaria** (pote ou brownie) vai para a reserva dos boys, junto com os 2,52/pote pago do iFood.
  - "107" e "21" no papel = pedidos do iFood **pagos na entrega direto ao motoboy** (dinheiro/cartão), não pelo app.
  - Não paga nada ao irmão. Taxas 4–8 dependem do bairro.
  - Conta da noite (interpretação, **a confirmar com ele** com exemplo):
    em mão = vendas pizzaria + iFood pago na entrega; reserva = 2,52 × potes pagos iFood + 2 × unidades pizzaria;
    dele = em mão − reserva; **banco de saldo dos boys** += reserva − taxas pagas (acumula, um dia compensa o outro, pode ficar negativo);
    da parte dele, pega R$ 50 ou 100 em dinheiro na hora e o resto fica guardado para buscar na **segunda seguinte** (saldo "a buscar").
  - Ele **confirmou** essa conta com um exemplo (15/11/2026).
- Bloco 5: decisões — **recebido em 15/11/2026**: histórico do Meu Bolso **entra** (precisa exportar de lá);
  meta = **R$ 10.000 de lucro por mês**; hoje não divide contas, mas aceita dividir **gás 70% Benjoca** e **luz 30% Benjoca**.
- Ele avisou que os preços do iFood são um pouco maiores que os da pizzaria, para cobrir a taxa.

## Como trabalhar

- Teste no navegador com `npx vite build && npx vite preview --port 4174` e Playwright em `/?demo` (bloqueie as fontes do Google se não houver rede).
- Teste SQL num Postgres local antes de mandar para o Julio (crie um schema `auth` falso com `auth.uid()`).
- Commits com autor `Claude <noreply@anthropic.com>`.
