-- Rebuild 2027 · esquema
-- Una tabla genérica: cada registro (día, noche, plan de seguridad…) es una fila con su tipo, su id y su contenido en JSON.
-- RLS garantiza que cada usuario solo lea y escriba sus propias filas. Los anónimos no ven nada.
create table if not exists public.entries (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  kind       text        not null,
  id         text        not null,
  data       jsonb       not null default '{}'::jsonb,
  deleted    boolean     not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, id)
);
alter table public.entries enable row level security;
revoke all on public.entries from anon;
grant select, insert, update, delete on public.entries to authenticated;
drop policy if exists "entries: solo el dueño" on public.entries;
create policy "entries: solo el dueño" on public.entries
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
