-- SUVI RAPPORT CEPEA — schéma initial
-- À exécuter une seule fois dans Supabase : SQL Editor > New query > Run.

create extension if not exists pgcrypto;

create table if not exists public.cepeas (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  commune text,
  created_at timestamptz not null default now()
);

create table if not exists public.questionnaires (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  version integer not null default 1,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.questionnaire_questions (
  id uuid primary key default gen_random_uuid(),
  questionnaire_id uuid not null references public.questionnaires(id) on delete cascade,
  section text not null,
  question_text text not null,
  maximum_points numeric(6,2) not null check (maximum_points >= 0),
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.evaluations (
  id uuid primary key default gen_random_uuid(),
  cepea_id uuid not null references public.cepeas(id),
  questionnaire_id uuid not null references public.questionnaires(id),
  follow_up_date date,
  follow_up_period text,
  inspected_service text,
  entity_name text,
  rccm text,
  ifu text,
  address text,
  phone text,
  email text,
  general_observations text,
  created_at timestamptz not null default now()
);

create table if not exists public.evaluation_answers (
  id uuid primary key default gen_random_uuid(),
  evaluation_id uuid not null references public.evaluations(id) on delete cascade,
  question_id uuid not null references public.questionnaire_questions(id),
  answer text check (answer in ('oui', 'non')),
  score numeric(6,2) not null default 0 check (score >= 0),
  observation text,
  unique (evaluation_id, question_id)
);

create table if not exists public.organization_settings (
  id boolean primary key default true check (id),
  organization_name text not null default 'PSARIZ SARL',
  logo_path text,
  updated_at timestamptz not null default now()
);

insert into public.cepeas (name)
values ('Tanguiéta'), ('Ouaké'), ('Kérou'), ('Kouandé'), ('Natitingou')
on conflict (name) do nothing;

insert into public.questionnaires (title, version, is_active)
select 'Questionnaire de suivi CEPEA', 1, true
where not exists (select 1 from public.questionnaires);

-- Sécurité : ces tables restent inaccessibles depuis Internet tant que
-- l’authentification et les règles d’accès ne sont pas ajoutées.
alter table public.cepeas enable row level security;
alter table public.questionnaires enable row level security;
alter table public.questionnaire_questions enable row level security;
alter table public.evaluations enable row level security;
alter table public.evaluation_answers enable row level security;
alter table public.organization_settings enable row level security;
