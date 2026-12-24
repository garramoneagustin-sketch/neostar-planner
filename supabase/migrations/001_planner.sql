-- Planner de contenido Neostar
-- Proyecto de Supabase propio e independiente: sus usuarios y roles viven en planner_members.
--
-- Quién puede qué (planner_members.role):
--   admin  -> todo, y además cambia los roles del equipo
--   editor -> ve y carga todo (crear piezas, aprobar, comentar, subir imágenes)
--   viewer -> solo lectura
--   none   -> sin acceso (rol inicial de cualquier usuario nuevo hasta que un admin lo habilite)

-- ---------- miembros y roles ----------
create table if not exists public.planner_members (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text,
  full_name  text,
  role       text not null default 'none' check (role in ('admin','editor','viewer','none')),
  created_at timestamptz not null default now()
);

create or replace function public.planner_role() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.planner_members where id = auth.uid()), 'none') $$;

create or replace function public.planner_handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.planner_members(id, email, full_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', new.email), 'none')
  on conflict (id) do nothing;
  return new;
end; $$;
drop trigger if exists planner_on_auth_user_created on auth.users;
create trigger planner_on_auth_user_created after insert on auth.users
  for each row execute function public.planner_handle_new_user();

insert into public.planner_members(id, email, full_name)
select u.id, u.email, coalesce(u.raw_user_meta_data->>'full_name', u.email) from auth.users u
on conflict (id) do nothing;

-- ---------- helpers de acceso ----------
create or replace function public.planner_can_read() returns boolean
language sql stable security definer set search_path = public as $$
  select public.planner_role() in ('admin','editor','viewer') $$;

create or replace function public.planner_can_write() returns boolean
language sql stable security definer set search_path = public as $$
  select public.planner_role() in ('admin','editor') $$;

revoke execute on function public.planner_role() from public, anon;
revoke execute on function public.planner_can_read() from public, anon;
revoke execute on function public.planner_can_write() from public, anon;
grant execute on function public.planner_role() to authenticated;
grant execute on function public.planner_can_read() to authenticated;
grant execute on function public.planner_can_write() to authenticated;

-- ---------- piezas ----------
create table if not exists public.planner_pieces (
  id          uuid primary key default gen_random_uuid(),
  brand       text not null,                                   -- general, nissan, jeep, kia, subaru, suzuki, honda, byd
  type        text not null default 'feed' check (type in ('feed','story')),
  format      text not null,                                   -- Placa, Reel, Carrusel, Story
  category    text not null default '',
  title       text not null check (char_length(title) between 1 and 120),
  caption     text not null default '',
  date        date not null,
  status      text not null default 'pendiente' check (status in ('pendiente','aprobada','cambios')),
  stage       smallint not null default 0 check (stage between 0 and 5), -- Borrador..Publicado
  images      text[] not null default '{}',                    -- rutas en el bucket planner-media
  created_by  uuid not null default auth.uid() references auth.users(id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  decided_by  uuid references auth.users(id),
  decided_at  timestamptz
);
create index if not exists planner_pieces_brand_date on public.planner_pieces(brand, date);

create or replace function public.planner_touch() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;
drop trigger if exists planner_pieces_touch on public.planner_pieces;
create trigger planner_pieces_touch before update on public.planner_pieces
  for each row execute function public.planner_touch();

-- ---------- comentarios de cada pieza (y registro de movimientos) ----------
create table if not exists public.planner_comments (
  id         uuid primary key default gen_random_uuid(),
  piece_id   uuid not null references public.planner_pieces(id) on delete cascade,
  kind       text not null default 'comment' check (kind in ('comment','change','approve','stage')),
  text       text not null default '' check (char_length(text) <= 4000),
  images     text[] not null default '{}',
  author_id  uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists planner_comments_piece on public.planner_comments(piece_id, created_at);

-- ---------- comentarios generales del mes ----------
create table if not exists public.planner_notes (
  id         uuid primary key default gen_random_uuid(),
  brand      text not null,
  ym         text not null check (ym ~ '^[0-9]{4}-[0-9]{2}$'),
  text       text not null check (char_length(text) between 1 and 4000),
  author_id  uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists planner_notes_brand_ym on public.planner_notes(brand, ym);

-- ---------- RLS ----------
alter table public.planner_pieces   enable row level security;
alter table public.planner_comments enable row level security;
alter table public.planner_notes    enable row level security;

drop policy if exists planner_pieces_select on public.planner_pieces;
drop policy if exists planner_pieces_insert on public.planner_pieces;
drop policy if exists planner_pieces_update on public.planner_pieces;
drop policy if exists planner_pieces_delete on public.planner_pieces;
create policy planner_pieces_select on public.planner_pieces for select to authenticated
  using (public.planner_can_read());
create policy planner_pieces_insert on public.planner_pieces for insert to authenticated
  with check (public.planner_can_write() and created_by = auth.uid());
create policy planner_pieces_update on public.planner_pieces for update to authenticated
  using (public.planner_can_write()) with check (public.planner_can_write());
create policy planner_pieces_delete on public.planner_pieces for delete to authenticated
  using (public.planner_can_write());

drop policy if exists planner_comments_select on public.planner_comments;
drop policy if exists planner_comments_insert on public.planner_comments;
drop policy if exists planner_comments_delete on public.planner_comments;
create policy planner_comments_select on public.planner_comments for select to authenticated
  using (public.planner_can_read());
create policy planner_comments_insert on public.planner_comments for insert to authenticated
  with check (public.planner_can_write() and author_id = auth.uid());
create policy planner_comments_delete on public.planner_comments for delete to authenticated
  using (public.planner_can_write() and (author_id = auth.uid() or public.planner_role() = 'admin'));

drop policy if exists planner_notes_select on public.planner_notes;
drop policy if exists planner_notes_insert on public.planner_notes;
drop policy if exists planner_notes_delete on public.planner_notes;
create policy planner_notes_select on public.planner_notes for select to authenticated
  using (public.planner_can_read());
create policy planner_notes_insert on public.planner_notes for insert to authenticated
  with check (public.planner_can_write() and author_id = auth.uid());
create policy planner_notes_delete on public.planner_notes for delete to authenticated
  using (public.planner_can_write() and (author_id = auth.uid() or public.planner_role() = 'admin'));

-- ---------- RLS de miembros ----------
alter table public.planner_members enable row level security;
drop policy if exists planner_members_select on public.planner_members;
drop policy if exists planner_members_update on public.planner_members;
create policy planner_members_select on public.planner_members for select to authenticated
  using (id = auth.uid() or public.planner_can_read());
create policy planner_members_update on public.planner_members for update to authenticated
  using (public.planner_role() = 'admin') with check (public.planner_role() = 'admin');

-- ---------- imágenes ----------
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('planner-media','planner-media', true, 10485760, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do nothing;

drop policy if exists planner_media_insert on storage.objects;
drop policy if exists planner_media_update on storage.objects;
drop policy if exists planner_media_delete on storage.objects;
create policy planner_media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'planner-media' and public.planner_can_write());
create policy planner_media_update on storage.objects for update to authenticated
  using (bucket_id = 'planner-media' and public.planner_can_write());
create policy planner_media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'planner-media' and public.planner_can_write());

-- ---------- tiempo real (los cambios de un compañero aparecen solos) ----------
do $$
declare t text;
begin
  foreach t in array array['planner_pieces','planner_comments','planner_notes','planner_members'] loop
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
