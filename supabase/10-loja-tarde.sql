-- 10 · Loja da tarde (pedido do Julio, 04/12/2026)
-- Pedidos do iFood da tarde: entrega feita pelo iFood (o cliente paga), comissão maior, sem boy.
-- Pode rodar mais de uma vez; não apaga nada.

alter table pedidos add column if not exists turno text not null default 'noite';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pedidos_turno_check') then
    alter table pedidos add constraint pedidos_turno_check check (turno in ('noite', 'tarde'));
  end if;
end $$;

notify pgrst, 'reload schema';
