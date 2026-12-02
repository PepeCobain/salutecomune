-- SaluteComune: salvataggio facoltativo della demo per account.
-- Da eseguire una volta nel SQL Editor del progetto Supabase (regione UE consigliata).
--
-- Una riga per account Clerk. Nessuna email, nessun nome: solo l'ID pseudonimo dell'account
-- (claim `sub` del token di Clerk) e lo stato della demo con dati sintetici.
-- Prerequisito: Clerk attivato come "Third-Party Auth" in Supabase, così i token di Clerk
-- arrivano con il ruolo `authenticated` e `auth.jwt()->>'sub'` è l'ID dell'account.

create table if not exists public.demo_states (
  user_id    text primary key default (auth.jwt() ->> 'sub'),
  state      jsonb not null,
  updated_at timestamptz not null default now(),
  constraint demo_states_user_id_len check (char_length(user_id) between 1 and 64),
  constraint demo_states_state_is_object check (jsonb_typeof(state) = 'object'),
  constraint demo_states_state_size check (pg_column_size(state) < 1000000)
);

alter table public.demo_states enable row level security;
alter table public.demo_states force row level security;

-- Nessun accesso per chi non ha effettuato l'accesso. Agli account solo le 4 operazioni coperte dalle policy:
-- si tolgono i privilegi predefiniti (TRUNCATE scavalcherebbe la RLS, REFERENCES e TRIGGER non servono).
revoke all on public.demo_states from anon, authenticated;
grant select, insert, update, delete on public.demo_states to authenticated;

-- Ogni account vede, crea, modifica e cancella solo la propria riga.
drop policy if exists "demo_states_select_own" on public.demo_states;
create policy "demo_states_select_own" on public.demo_states
  for select to authenticated
  using ((select auth.jwt() ->> 'sub') = user_id);

drop policy if exists "demo_states_insert_own" on public.demo_states;
create policy "demo_states_insert_own" on public.demo_states
  for insert to authenticated
  with check ((select auth.jwt() ->> 'sub') = user_id);

drop policy if exists "demo_states_update_own" on public.demo_states;
create policy "demo_states_update_own" on public.demo_states
  for update to authenticated
  using ((select auth.jwt() ->> 'sub') = user_id)
  with check ((select auth.jwt() ->> 'sub') = user_id);

drop policy if exists "demo_states_delete_own" on public.demo_states;
create policy "demo_states_delete_own" on public.demo_states
  for delete to authenticated
  using ((select auth.jwt() ->> 'sub') = user_id);

-- Verifica rapida (da eseguire dopo): deve restituire rowsecurity = true e 4 policy.
-- select relrowsecurity from pg_class where relname = 'demo_states';
-- select policyname, cmd from pg_policies where tablename = 'demo_states';
-- select grantee, privilege_type from information_schema.role_table_grants where table_name = 'demo_states';
--   (atteso: solo authenticated con SELECT, INSERT, UPDATE, DELETE)
