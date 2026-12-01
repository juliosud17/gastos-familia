-- =============================================================
-- Caderneta — atualização 9: subdivisões do Mercado (açougue, padaria, limpeza…)
-- Cole no SQL Editor do Supabase e clique em Run.
-- Pode rodar mais de uma vez sem problema. Não apaga nada do que existe.
-- =============================================================

-- Subdivisão do gasto de Mercado (ex.: 'acougue', 'limpeza'); vazio nas outras categorias
alter table lancamentos add column if not exists subcategoria text;

-- Itens da nota que formam esta anotação: [{"descricao": "PICANHA KG", "valor": 52.9}]
alter table lancamentos add column if not exists itens jsonb;

notify pgrst, 'reload schema';
