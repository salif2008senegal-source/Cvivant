-- 1) Table des profils
create table if not exists public.profiles (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique,
  edit_token_hash  text not null,
  discipline       text not null default 'pharmacie',
  theme            text not null default 'clair',
  data             jsonb not null default '{}'::jsonb,
  indexable        boolean not null default false,
  view_count       integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint profiles_slug_format check (
    slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 40
  ),
  constraint profiles_theme_valid check (theme in ('clair', 'sombre')),
  constraint profiles_discipline_format check (discipline ~ '^[a-z0-9-]{2,40}$')
);

-- Recherche rapide par lien secret (on ne stocke que le hash du token)
create unique index if not exists profiles_edit_token_hash_idx
  on public.profiles (edit_token_hash);

-- 2) updated_at mis à jour seulement quand le contenu change
--    (l'incrément du compteur de vues ne le modifie pas)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update of slug, discipline, theme, data, indexable, edit_token_hash
  on public.profiles
  for each row execute function public.set_updated_at();

-- 3) Sécurité : RLS activée, aucune policy.
--    Le navigateur (clé publique) ne peut rien lire ni écrire.
--    Seul le serveur Next.js (clé secrète service role) accède aux données.
alter table public.profiles enable row level security;
revoke all on table public.profiles from anon, authenticated;

-- 4) Compteur de vues atomique (appelé uniquement par le serveur)
create or replace function public.increment_view_count(p_slug text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.profiles set view_count = view_count + 1 where slug = p_slug;
$$;

revoke all on function public.increment_view_count(text) from public, anon, authenticated;
grant execute on function public.increment_view_count(text) to service_role;

-- 5) Bucket Storage public (photos et PDF)
--    Lecture publique par URL ; écriture uniquement par le serveur.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'cvivant-files',
  'cvivant-files',
  true,
  3145728,
  array['image/webp', 'image/jpeg', 'image/png', 'application/pdf']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;