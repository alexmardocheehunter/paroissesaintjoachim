-- Paroisse Saint Joachim : schéma initial
-- Lecture publique contrôlée par RLS. Aucune politique d'écriture :
-- seules les actions serveur (clé secrète / service_role) peuvent écrire.

create table public.parametres (
  cle text primary key check (cle in ('paroisse','accueil','cure','saint','don')),
  valeur jsonb not null default '{}'::jsonb,
  mis_a_jour timestamptz not null default now()
);

create table public.infos_flash (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(message) between 1 and 300),
  actif boolean not null default true,
  date_fin date,
  ordre integer not null default 0,
  cree_le timestamptz not null default now()
);

create table public.horaire_groupes (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (char_length(titre) between 1 and 80),
  sous_titre text,
  jours smallint[] not null default '{}',
  ordre integer not null default 0,
  cree_le timestamptz not null default now(),
  constraint jours_valides check (jours <@ array[0,1,2,3,4,5,6]::smallint[])
);

create table public.horaires (
  id uuid primary key default gen_random_uuid(),
  groupe_id uuid not null references public.horaire_groupes(id) on delete cascade,
  heure time,
  libelle text,
  description text not null check (char_length(description) between 1 and 120),
  est_messe boolean not null default true,
  ordre integer not null default 0,
  constraint heure_ou_libelle check (heure is not null or libelle is not null)
);
create index horaires_groupe_idx on public.horaires(groupe_id);

create table public.annonces (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (char_length(titre) between 1 and 140),
  texte text,
  etiquette text not null default 'Annonce',
  date_fin date,
  publie boolean not null default true,
  ordre integer not null default 0,
  cree_le timestamptz not null default now()
);

create table public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titre text not null check (char_length(titre) between 1 and 200),
  resume text,
  contenu text,
  categorie text not null default 'Vie paroissiale',
  auteur text not null default 'Rédaction paroissiale',
  image_chemin text,
  date_publication date not null default current_date,
  publie boolean not null default false,
  a_la_une boolean not null default false,
  cree_le timestamptz not null default now(),
  mis_a_jour timestamptz not null default now()
);
create index articles_date_idx on public.articles(date_publication desc);

create table public.evenements (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (char_length(titre) between 1 and 200),
  debut timestamptz not null,
  fin timestamptz,
  lieu text,
  description text,
  publie boolean not null default true,
  cree_le timestamptz not null default now()
);
create index evenements_debut_idx on public.evenements(debut);

create table public.mouvements (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nom text not null check (char_length(nom) between 1 and 100),
  sous_titre text,
  horaire text,
  description text,
  contact text,
  image_chemin text,
  ordre integer not null default 0,
  publie boolean not null default true,
  cree_le timestamptz not null default now()
);

create table public.albums (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titre text not null check (char_length(titre) between 1 and 200),
  date_evenement date not null default current_date,
  description text,
  publie boolean not null default true,
  cree_le timestamptz not null default now()
);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  album_id uuid not null references public.albums(id) on delete cascade,
  chemin text not null unique,
  largeur integer,
  hauteur integer,
  legende text,
  ordre integer not null default 0,
  cree_le timestamptz not null default now()
);
create index photos_album_idx on public.photos(album_id, ordre);

alter table public.albums
  add column couverture_id uuid references public.photos(id) on delete set null;

create table public.pages (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titre text not null,
  introduction text,
  contenu text,
  mis_a_jour timestamptz not null default now()
);

create table public.intentions_messe (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (char_length(nom) between 1 and 120),
  telephone text not null check (char_length(telephone) between 6 and 30),
  email text,
  intention text not null check (char_length(intention) between 1 and 1000),
  date_souhaitee date,
  messe_souhaitee text,
  statut text not null default 'nouvelle' check (statut in ('nouvelle','traitee','archivee')),
  cree_le timestamptz not null default now()
);

create table public.admin_tentatives (
  cle text primary key,
  echecs integer not null default 0,
  premier_echec timestamptz not null default now(),
  bloque_jusqua timestamptz
);

-- RLS partout
alter table public.parametres enable row level security;
alter table public.infos_flash enable row level security;
alter table public.horaire_groupes enable row level security;
alter table public.horaires enable row level security;
alter table public.annonces enable row level security;
alter table public.articles enable row level security;
alter table public.evenements enable row level security;
alter table public.mouvements enable row level security;
alter table public.albums enable row level security;
alter table public.photos enable row level security;
alter table public.pages enable row level security;
alter table public.intentions_messe enable row level security;
alter table public.admin_tentatives enable row level security;

-- Lecture publique (anon + authenticated) du contenu publié uniquement
create policy "lecture publique" on public.parametres for select to anon, authenticated using (true);
create policy "lecture publique" on public.infos_flash for select to anon, authenticated using (actif and (date_fin is null or date_fin >= current_date));
create policy "lecture publique" on public.horaire_groupes for select to anon, authenticated using (true);
create policy "lecture publique" on public.horaires for select to anon, authenticated using (true);
create policy "lecture publique" on public.annonces for select to anon, authenticated using (publie);
create policy "lecture publique" on public.articles for select to anon, authenticated using (publie);
create policy "lecture publique" on public.evenements for select to anon, authenticated using (publie);
create policy "lecture publique" on public.mouvements for select to anon, authenticated using (publie);
create policy "lecture publique" on public.albums for select to anon, authenticated using (publie);
create policy "lecture publique" on public.photos for select to anon, authenticated
  using (exists (select 1 from public.albums a where a.id = album_id and a.publie));
create policy "lecture publique" on public.pages for select to anon, authenticated using (true);
-- intentions_messe et admin_tentatives : aucune politique => inaccessibles hors serveur.

revoke insert, update, delete, truncate on all tables in schema public from anon, authenticated;
revoke all on public.intentions_messe, public.admin_tentatives from anon, authenticated;
grant select on public.parametres, public.infos_flash, public.horaire_groupes, public.horaires,
  public.annonces, public.articles, public.evenements, public.mouvements, public.albums,
  public.photos, public.pages to anon, authenticated;

-- Stockage des photos : bucket public en lecture (URL directe), aucune politique d'écriture.
-- Les envois passent par des URL signées créées côté serveur.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 10485760, array['image/jpeg','image/webp','image/png'])
on conflict (id) do nothing;
