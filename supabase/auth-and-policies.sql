-- SUVI RAPPORT CEPEA — utilisateurs, rôles et sécurité
-- À exécuter après schema.sql dans Supabase : SQL Editor > New query > Run.

do $$ begin
  create type public.app_role as enum ('administrateur', 'superviseur', 'evaluateur');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role public.app_role not null default 'evaluateur',
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.current_user_role()
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = (select auth.uid())
$$;

alter table public.evaluations
  add column if not exists created_by uuid references auth.users(id);

alter table public.profiles enable row level security;

grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.cepeas to authenticated;
grant select, insert, update, delete on public.questionnaires to authenticated;
grant select, insert, update, delete on public.questionnaire_questions to authenticated;
grant select, insert, update, delete on public.evaluations to authenticated;
grant select, insert, update, delete on public.evaluation_answers to authenticated;
grant select, insert, update, delete on public.organization_settings to authenticated;

drop policy if exists "Users read their profile" on public.profiles;
create policy "Users read their profile" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Authenticated users read CEPEA" on public.cepeas;
drop policy if exists "Administrators manage CEPEA" on public.cepeas;
create policy "Authenticated users read CEPEA" on public.cepeas
  for select to authenticated using (true);
create policy "Administrators manage CEPEA" on public.cepeas
  for all to authenticated
  using ((select public.current_user_role()) = 'administrateur')
  with check ((select public.current_user_role()) = 'administrateur');

drop policy if exists "Authenticated users read questionnaires" on public.questionnaires;
drop policy if exists "Administrators manage questionnaires" on public.questionnaires;
create policy "Authenticated users read questionnaires" on public.questionnaires
  for select to authenticated using (true);
create policy "Administrators manage questionnaires" on public.questionnaires
  for all to authenticated
  using ((select public.current_user_role()) = 'administrateur')
  with check ((select public.current_user_role()) = 'administrateur');

drop policy if exists "Authenticated users read questions" on public.questionnaire_questions;
drop policy if exists "Administrators manage questions" on public.questionnaire_questions;
create policy "Authenticated users read questions" on public.questionnaire_questions
  for select to authenticated using (true);
create policy "Administrators manage questions" on public.questionnaire_questions
  for all to authenticated
  using ((select public.current_user_role()) = 'administrateur')
  with check ((select public.current_user_role()) = 'administrateur');

drop policy if exists "Users read permitted evaluations" on public.evaluations;
drop policy if exists "Users create their evaluations" on public.evaluations;
drop policy if exists "Users update their evaluations" on public.evaluations;
create policy "Users read permitted evaluations" on public.evaluations
  for select to authenticated
  using (
    created_by = (select auth.uid())
    or (select public.current_user_role()) in ('administrateur', 'superviseur')
  );
create policy "Users create their evaluations" on public.evaluations
  for insert to authenticated
  with check (created_by = (select auth.uid()));
create policy "Users update their evaluations" on public.evaluations
  for update to authenticated
  using (
    created_by = (select auth.uid())
    or (select public.current_user_role()) in ('administrateur', 'superviseur')
  );

drop policy if exists "Users read permitted answers" on public.evaluation_answers;
drop policy if exists "Users manage permitted answers" on public.evaluation_answers;
create policy "Users read permitted answers" on public.evaluation_answers
  for select to authenticated
  using (
    exists (
      select 1 from public.evaluations
      where evaluations.id = evaluation_answers.evaluation_id
        and (
          evaluations.created_by = (select auth.uid())
          or (select public.current_user_role()) in ('administrateur', 'superviseur')
        )
    )
  );
create policy "Users manage permitted answers" on public.evaluation_answers
  for all to authenticated
  using (
    exists (
      select 1 from public.evaluations
      where evaluations.id = evaluation_answers.evaluation_id
        and (
          evaluations.created_by = (select auth.uid())
          or (select public.current_user_role()) in ('administrateur', 'superviseur')
        )
    )
  )
  with check (
    exists (
      select 1 from public.evaluations
      where evaluations.id = evaluation_answers.evaluation_id
        and (
          evaluations.created_by = (select auth.uid())
          or (select public.current_user_role()) in ('administrateur', 'superviseur')
        )
    )
  );

drop policy if exists "Authenticated users read organization settings" on public.organization_settings;
drop policy if exists "Administrators manage organization settings" on public.organization_settings;
create policy "Authenticated users read organization settings" on public.organization_settings
  for select to authenticated using (true);
create policy "Administrators manage organization settings" on public.organization_settings
  for all to authenticated
  using ((select public.current_user_role()) = 'administrateur')
  with check ((select public.current_user_role()) = 'administrateur');

-- Après votre première inscription, attribuez votre rôle d’administrateur :
-- update public.profiles set role = 'administrateur'
-- where id = (select id from auth.users where email = 'votre-adresse@email.com');
