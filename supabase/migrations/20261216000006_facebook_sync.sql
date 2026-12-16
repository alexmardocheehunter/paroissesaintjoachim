-- Synchronisation Facebook (Apify)
-- Les publications de la page Facebook sont importées dans « articles »
-- (et dans « evenements » quand elles portent un hashtag d'agenda + date/heure).
-- On garde la trace de l'identifiant Facebook pour ne jamais réimporter un post.

alter table public.articles
  add column if not exists source text not null default 'manuel',
  add column if not exists source_id text,
  add column if not exists source_url text;

create unique index if not exists articles_source_unique
  on public.articles (source, source_id)
  where source_id is not null;

alter table public.evenements
  add column if not exists source text not null default 'manuel',
  add column if not exists source_id text,
  add column if not exists source_url text;

create unique index if not exists evenements_source_unique
  on public.evenements (source, source_id)
  where source_id is not null;

-- État de la dernière synchronisation, affiché dans l'admin.
-- Aucune politique RLS : lisible et modifiable uniquement avec la clé secrète.
create table if not exists public.synchronisations (
  source text primary key,
  derniere_execution timestamptz,
  statut text not null default 'jamais',
  message text,
  nb_articles integer not null default 0,
  nb_evenements integer not null default 0,
  dataset_id text,
  mis_a_jour timestamptz not null default now()
);

alter table public.synchronisations enable row level security;
revoke all on public.synchronisations from anon, authenticated;
