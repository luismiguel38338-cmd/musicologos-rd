-- ============================================================
-- MUSICÓLOGOS RD — esquema Supabase (plan Free, RD$0)
-- Ejecutar en: Supabase → SQL Editor → pegar todo → Run.
-- Crea tablas, índices y políticas RLS (Row Level Security).
-- La v1 de la app funciona sin esto (localStorage); este esquema
-- es para conectar el backend gratuito cuando se quiera comunidad real.
-- ============================================================

create extension if not exists pgcrypto;

-- ---------- Perfiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null check (char_length(username) between 3 and 20),
  display_name text not null check (char_length(display_name) between 2 and 40),
  province text not null,
  city text,
  bio text check (char_length(bio) <= 300),
  photo_url text,
  verified boolean not null default false,
  account_status text not null default 'active'
    check (account_status in ('active','suspended','banned','pending_deletion')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Roles: solo el servidor (service_role) los modifica. Nunca el navegador.
create table if not exists public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'user'
    check (role in ('user','business','moderator','admin','superadmin')),
  assigned_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

-- ---------- Garaje virtual ----------
create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  make_model text not null check (char_length(make_model) <= 60),
  year int check (year between 1950 and 2100),
  photo_urls text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.vehicle_equipment (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles (id) on delete cascade,
  type text not null check (type in ('bajo','bocina','planta','dsp','cajon','otro')),
  description text not null check (char_length(description) <= 120),
  brand text,
  quantity int not null default 1 check (quantity > 0),
  rms_watts int check (rms_watts > 0),
  impedance_ohms numeric check (impedance_ohms > 0)
);

-- ---------- Comunidad ----------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users (id) on delete cascade,
  province text not null,
  body text not null check (char_length(body) between 1 and 2000),
  photo_urls text[] not null default '{}'
    check (coalesce(array_length(photo_urls, 1), 0) <= 5),
  status text not null default 'published'
    check (status in ('pending','published','rejected','hidden','deleted')),
  created_at timestamptz not null default now()
);
create index if not exists posts_feed_idx
  on public.posts (status, created_at desc);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  status text not null default 'published'
    check (status in ('pending','published','rejected','hidden','deleted')),
  created_at timestamptz not null default now()
);
create index if not exists comments_post_idx
  on public.comments (post_id, created_at);

create table if not exists public.likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users (id) on delete cascade,
  post_id uuid references public.posts (id) on delete cascade,
  product_id uuid,
  reason text not null check (reason in
    ('spam','estafa','prohibido','suplantacion','acoso','amenazas',
     'sexual_violento','falso','publicidad_enganosa','otro')),
  details text check (char_length(details) <= 500),
  status text not null default 'pending'
    check (status in ('pending','reviewed','dismissed')),
  created_at timestamptz not null default now()
);

-- ---------- Mercado ----------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 2 and 80),
  category text not null check (category in
    ('bajos','bocinas','plantas','radios','accesorios')),
  price_dop int not null check (price_dop > 0),
  province text not null,
  whatsapp text not null,
  description text check (char_length(description) <= 500),
  photo_urls text[] not null default '{}'
    check (coalesce(array_length(photo_urls, 1), 0) <= 5),
  status text not null default 'active'
    check (status in ('active','reserved','sold','hidden','deleted')),
  created_at timestamptz not null default now()
);
create index if not exists products_feed_idx
  on public.products (status, province, created_at desc);

-- ---------- Directorio de negocios ----------
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  type text not null check (type in
    ('Tienda de car audio','Instalador','Fabricante de cajones',
     'Técnico de sonido','Reparación')),
  province text not null,
  phone text not null,
  address text check (char_length(address) <= 100),
  verified boolean not null default false,
  featured_until timestamptz,
  status text not null default 'active'
    check (status in ('active','hidden','deleted')),
  created_at timestamptz not null default now()
);
create index if not exists businesses_province_idx
  on public.businesses (status, province, name);

-- ---------- Ranking y votos ----------
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  name text not null check (char_length(name) between 2 and 40),
  province text not null,
  system text check (char_length(system) <= 80),
  created_at timestamptz not null default now()
);

-- Un voto por usuario y categoría; sin votar por uno mismo.
create table if not exists public.votes (
  voter_id uuid not null references auth.users (id) on delete cascade,
  category text not null check (category in
    ('general','bajo','chuchero','instalacion')),
  member_id uuid not null references public.members (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (voter_id, category)
);

-- ---------- MUSICÓLOGOS PRO (interés, sin cobro en v1) ----------
create table if not exists public.plan_interests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  plan text not null,
  name text not null check (char_length(name) between 2 and 60),
  whatsapp text not null,
  status text not null default 'new'
    check (status in ('new','contacted','active','cancelled')),
  created_at timestamptz not null default now()
);

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.profiles        enable row level security;
alter table public.user_roles      enable row level security;
alter table public.vehicles        enable row level security;
alter table public.vehicle_equipment enable row level security;
alter table public.posts           enable row level security;
alter table public.comments        enable row level security;
alter table public.likes           enable row level security;
alter table public.reports         enable row level security;
alter table public.products        enable row level security;
alter table public.businesses      enable row level security;
alter table public.members         enable row level security;
alter table public.votes           enable row level security;
alter table public.plan_interests  enable row level security;

-- ¿El usuario actual es moderador/admin? (lee user_roles, que el cliente no puede escribir)
create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role in ('moderator','admin','superadmin')
  );
$$;

-- Perfiles: lectura pública; cada quien crea/edita el suyo; verified no se auto-otorga
-- (se protege con trigger abajo).
create policy "profiles_read"   on public.profiles for select using (true);
create policy "profiles_insert" on public.profiles for insert
  with check (auth.uid() = id and verified = false);
create policy "profiles_update" on public.profiles for update
  using (auth.uid() = id) with check (auth.uid() = id);

create or replace function public.protect_verified()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.verified is distinct from old.verified and not public.is_staff() then
    new.verified := old.verified;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists profiles_protect on public.profiles;
create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_verified();

-- Roles: solo lectura del propio rol; escritura únicamente con service_role.
create policy "roles_read_own" on public.user_roles for select
  using (auth.uid() = user_id or public.is_staff());

-- Garaje: lectura pública, escritura del dueño.
create policy "vehicles_read"   on public.vehicles for select using (true);
create policy "vehicles_write"  on public.vehicles for all
  using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "equipment_read"  on public.vehicle_equipment for select using (true);
create policy "equipment_write" on public.vehicle_equipment for all
  using (exists (select 1 from public.vehicles v
                 where v.id = vehicle_id and v.owner_id = auth.uid()))
  with check (exists (select 1 from public.vehicles v
                 where v.id = vehicle_id and v.owner_id = auth.uid()));

-- Publicaciones: solo se ven las publicadas (o las propias / staff).
create policy "posts_read" on public.posts for select
  using (status = 'published' or auth.uid() = author_id or public.is_staff());
create policy "posts_insert" on public.posts for insert
  with check (auth.uid() = author_id and status = 'published');
create policy "posts_update" on public.posts for update
  using (auth.uid() = author_id or public.is_staff())
  with check (auth.uid() = author_id or public.is_staff());
create policy "posts_delete" on public.posts for delete
  using (auth.uid() = author_id or public.is_staff());

create policy "comments_read" on public.comments for select
  using (status = 'published' or auth.uid() = author_id or public.is_staff());
create policy "comments_insert" on public.comments for insert
  with check (auth.uid() = author_id and status = 'published');
create policy "comments_delete" on public.comments for delete
  using (auth.uid() = author_id or public.is_staff());

create policy "likes_read"   on public.likes for select using (true);
create policy "likes_insert" on public.likes for insert
  with check (auth.uid() = user_id);
create policy "likes_delete" on public.likes for delete
  using (auth.uid() = user_id);

-- Reportes: crea el usuario; solo staff los lee y resuelve.
create policy "reports_insert" on public.reports for insert
  with check (auth.uid() = reporter_id and status = 'pending');
create policy "reports_read_staff" on public.reports for select
  using (public.is_staff());
create policy "reports_update_staff" on public.reports for update
  using (public.is_staff()) with check (public.is_staff());

-- Mercado: productos activos públicos; escritura del vendedor.
create policy "products_read" on public.products for select
  using (status = 'active' or auth.uid() = seller_id or public.is_staff());
create policy "products_insert" on public.products for insert
  with check (auth.uid() = seller_id and status = 'active');
create policy "products_update" on public.products for update
  using (auth.uid() = seller_id or public.is_staff())
  with check (auth.uid() = seller_id or public.is_staff());
create policy "products_delete" on public.products for delete
  using (auth.uid() = seller_id or public.is_staff());

-- Directorio: lectura pública; escritura del dueño; verified/featured solo staff.
create policy "businesses_read" on public.businesses for select
  using (status = 'active' or auth.uid() = owner_id or public.is_staff());
create policy "businesses_insert" on public.businesses for insert
  with check (auth.uid() = owner_id and verified = false and featured_until is null);
create policy "businesses_update" on public.businesses for update
  using (auth.uid() = owner_id or public.is_staff())
  with check (auth.uid() = owner_id or public.is_staff());
create policy "businesses_delete" on public.businesses for delete
  using (auth.uid() = owner_id or public.is_staff());

-- Ranking: miembros públicos; añadir requiere sesión.
create policy "members_read"   on public.members for select using (true);
create policy "members_insert" on public.members for insert
  with check (auth.uid() is not null);
create policy "members_staff"  on public.members for update
  using (public.is_staff()) with check (public.is_staff());
create policy "members_delete" on public.members for delete
  using (public.is_staff());

-- Votos: lectura pública (conteo); cada quien vota/cambia el suyo,
-- nunca por el miembro que es él mismo.
create policy "votes_read" on public.votes for select using (true);
create policy "votes_insert" on public.votes for insert
  with check (
    auth.uid() = voter_id
    and not exists (select 1 from public.members m
                    where m.id = member_id and m.user_id = auth.uid())
  );
create policy "votes_update" on public.votes for update
  using (auth.uid() = voter_id)
  with check (
    auth.uid() = voter_id
    and not exists (select 1 from public.members m
                    where m.id = member_id and m.user_id = auth.uid())
  );
create policy "votes_delete" on public.votes for delete
  using (auth.uid() = voter_id);

-- Interés PRO: cualquiera con sesión registra; solo staff lee la lista.
create policy "interests_insert" on public.plan_interests for insert
  with check (status = 'new');
create policy "interests_read_staff" on public.plan_interests for select
  using (public.is_staff());
create policy "interests_update_staff" on public.plan_interests for update
  using (public.is_staff()) with check (public.is_staff());

-- ============================================================
-- Notas de operación (plan gratuito)
-- * Fotos: crear bucket público "musicologos-media" en Storage,
--   subir WebP comprimido (máx. recomendado 500 KB, 5 por publicación).
-- * La clave anon/publishable puede ir en el frontend CON RLS activo.
--   La clave service_role JAMÁS va en el código de la app ni en GitHub.
-- * Supabase Free puede pausar el proyecto tras ~1 semana sin uso:
--   entrar al panel lo reactiva. Exportar la base de datos de vez en cuando.
-- ============================================================
