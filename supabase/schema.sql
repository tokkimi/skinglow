-- Skin Glow Geneva. Tout vit dans le schéma privé « sg », jamais exposé par l'API.
-- Le site n'y accède que par public.sg_api(), qui exige le secret du serveur.
create schema if not exists sg;
create table if not exists sg.secret (hash text primary key);

create table if not exists sg.settings (id int primary key default 1 check (id = 1), data jsonb not null default '{}');

create table if not exists sg.admin (
  id int primary key default 1 check (id = 1),
  password_hash text, activation_hash text, google_token text, updated_at timestamptz not null default now()
);
-- Clé WhatsApp du cabinet, chiffrée par le site.
alter table sg.admin add column if not exists whatsapp text;

create table if not exists sg.soins (
  id text primary key, price numeric, promo numeric, promo_label text not null default '',
  duration int, visible boolean not null default true, updated_at timestamptz not null default now()
);
-- Prix quand le soin s'ajoute à un autre, et prix de la cure de 3 séances.
alter table sg.soins add column if not exists complement numeric, add column if not exists cure numeric;
-- Texte d'une prestation ajoutée depuis l'admin (nom, catégorie, photo…). Vide pour les soins livrés avec le site.
alter table sg.soins add column if not exists fiche jsonb;
-- Dernier jour de la promotion, compris. Vide : sans fin prévue.
alter table sg.soins add column if not exists promo_until date;
-- Photos envoyées depuis l'admin (JPEG en base 64), servies par /image/<id>.
create table if not exists sg.photos (id uuid primary key default gen_random_uuid(), data text not null, created_at timestamptz not null default now());

-- Espace client : la cliente ne voit que les rendez-vous rattachés à son compte.
create table if not exists sg.accounts (
  id uuid primary key default gen_random_uuid(),
  email text not null unique, password_hash text not null,
  first_name text not null default '', last_name text not null default '', phone text not null default '',
  remind_by text not null default 'whatsapp' check (remind_by in ('whatsapp','email')),
  wishlist text[] not null default '{}', cart text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists sg.clients (
  id uuid primary key default gen_random_uuid(),
  account_id uuid references sg.accounts(id) on delete set null,
  first_name text not null default '', last_name text not null default '',
  email text not null default '', phone text not null default '', notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists sg.appointments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references sg.clients(id) on delete cascade,
  account_id uuid references sg.accounts(id) on delete set null,
  soins text[] not null default '{}',
  starts_at timestamptz, duration int not null default 60, preference text not null default '',
  status text not null default 'demande' check (status in ('demande','confirme','honore','annule','absent')),
  note text not null default '', message text not null default '',
  source text not null default 'site' check (source in ('site','scan','admin')),
  remind_by text not null default 'whatsapp' check (remind_by in ('whatsapp','email')),
  confirmed_at timestamptz, reminded_at timestamptz, seen_at timestamptz, google_event_id text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists appointments_starts on sg.appointments (starts_at);
create index if not exists appointments_client on sg.appointments (client_id);
create index if not exists appointments_account on sg.appointments (account_id);
create index if not exists clients_account on sg.clients (account_id);

create table if not exists sg.invoices (
  id uuid primary key default gen_random_uuid(),
  number text unique, client_id uuid references sg.clients(id) on delete restrict,
  appointment_id uuid references sg.appointments(id) on delete set null,
  date date not null default current_date, due date,
  lines jsonb not null default '[]', vat_rate numeric not null default 0,
  total numeric not null default 0, vat numeric not null default 0,
  status text not null default 'a_payer' check (status in ('a_payer','payee','annulee')),
  paid_at date, method text not null default '', note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists invoices_client on sg.invoices (client_id);
create index if not exists invoices_appointment on sg.invoices (appointment_id);

create table if not exists sg.expenses (
  id uuid primary key default gen_random_uuid(),
  date date not null default current_date, supplier text not null default '',
  category text not null default 'Autre', amount numeric not null default 0,
  vat numeric not null default 0, note text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists sg.events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(), type text not null, path text not null default '',
  ref text not null default '', device text not null default '', visitor text not null default '',
  data jsonb not null default '{}'
);
create index if not exists events_at on sg.events (at);

alter table sg.secret enable row level security;
alter table sg.settings enable row level security;
alter table sg.admin enable row level security;
alter table sg.soins enable row level security;
alter table sg.accounts enable row level security;
alter table sg.clients enable row level security;
alter table sg.appointments enable row level security;
alter table sg.invoices enable row level security;
alter table sg.expenses enable row level security;
alter table sg.events enable row level security;
alter table sg.photos enable row level security;

-- Numéros de facture continus, par année : 2026-001, 2026-002…
create or replace function sg.number_invoice() returns trigger language plpgsql set search_path = '' as $$
declare y text := to_char(new.date, 'YYYY');
begin
  if new.number is null then
    perform pg_advisory_xact_lock(7331);
    select y || '-' || lpad((coalesce(max(split_part(number, '-', 2)::int), 0) + 1)::text, 3, '0')
      into new.number from sg.invoices where number like y || '-%';
  end if;
  return new;
end $$;
create or replace trigger number_invoice before insert on sg.invoices for each row execute function sg.number_invoice();

create or replace function sg.stats(p_days int) returns jsonb language sql stable set search_path = '' as $$
  with bounds as (select (now() at time zone 'Europe/Zurich')::date as today),
  e as (
    select ev.*, (ev.at at time zone 'Europe/Zurich')::date as day from sg.events ev, bounds b
    where ev.at > now() - make_interval(days => p_days * 2 + 1)
  ),
  cur as (select e.* from e, bounds b where e.day > b.today - p_days),
  prev as (select e.* from e, bounds b where e.day <= b.today - p_days and e.day > b.today - 2 * p_days),
  top as (
    select 'pages' as k, path as label, count(*) as n from cur where type = 'view' group by path
    union all select 'refs', case when ref = '' then 'Accès direct' else ref end, count(distinct visitor || day) from cur where type = 'view' group by 2
    union all select 'devices', device, count(distinct visitor || day) from cur where type = 'view' group by device
    union all select 'concerns', c, count(*) from cur, jsonb_array_elements_text(coalesce(cur.data -> 'concerns', '[]')) c where type = 'scan' group by c
  )
  select jsonb_build_object(
    'days', (select jsonb_agg(jsonb_build_object('day', d::date,
        'visitors', (select count(distinct visitor) from cur where type = 'view' and cur.day = d::date),
        'views', (select count(*) from cur where type = 'view' and cur.day = d::date),
        'scans', (select count(*) from cur where type = 'scan' and cur.day = d::date)) order by d)
      from bounds b, generate_series((b.today - p_days + 1)::timestamp, b.today::timestamp, interval '1 day') d),
    'visitors', (select count(distinct visitor || day) from cur where type = 'view'),
    'views', (select count(*) from cur where type = 'view'),
    'scans', (select count(*) from cur where type = 'scan'),
    'bookings', (select count(*) from cur where type = 'booking'),
    'prev', jsonb_build_object(
      'visitors', (select count(distinct visitor || day) from prev where type = 'view'),
      'views', (select count(*) from prev where type = 'view'),
      'scans', (select count(*) from prev where type = 'scan'),
      'bookings', (select count(*) from prev where type = 'booking')),
    'top', (select coalesce(jsonb_object_agg(k, items), '{}') from (
      select k, jsonb_agg(jsonb_build_object('label', label, 'n', n) order by n desc) as items from top group by k) t)
  )
$$;

-- Unique porte d'entrée du site. Tables limitées à la liste ci-dessous.
create or replace function public.sg_api(p_secret text, p_op text, p_table text default '', p_data jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare res jsonb; cols text;
begin
  if not exists (select 1 from sg.secret s where s.hash = encode(sha256(convert_to(coalesce(p_secret, ''), 'utf8')), 'hex')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_op = 'stats' then return sg.stats(least(greatest((p_data ->> 'days')::int, 1), 366)); end if;
  if p_table not in ('settings','admin','soins','accounts','clients','appointments','invoices','expenses','events','photos') then
    raise exception 'unknown table';
  end if;

  if p_op = 'list' then
    execute format('select coalesce(jsonb_agg(to_jsonb(t)), ''[]'') from (select * from sg.%I x where to_jsonb(x) @> $1 limit 5000) t', p_table)
      into res using p_data;
    return res;
  end if;
  if p_op = 'delete' then
    execute format('with d as (delete from sg.%I x where x.id::text = $1 returning 1) select to_jsonb(count(*)) from d', p_table) into res using p_data ->> 'id';
    return res;
  end if;

  select string_agg(quote_ident(k), ',') into cols from jsonb_object_keys(p_data) k
    where exists (select 1 from pg_catalog.pg_attribute a where a.attrelid = format('sg.%I', p_table)::regclass and a.attname = k and a.attnum > 0 and not a.attisdropped)
      and not (p_op = 'update' and k = 'id');
  if cols is null then raise exception 'nothing to write'; end if;

  if p_op = 'insert' then
    execute format('insert into sg.%1$I as x (%2$s) select %2$s from jsonb_populate_record(null::sg.%1$I, $1) returning to_jsonb(x)', p_table, cols) into res using p_data;
  elsif p_op = 'upsert' then
    execute format('insert into sg.%1$I as x (%2$s) select %2$s from jsonb_populate_record(null::sg.%1$I, $1) on conflict (id) do update set (%2$s) = row(%3$s) returning to_jsonb(x)',
      p_table, cols, (select string_agg('excluded.' || quote_ident(trim(both '"' from c)), ',') from unnest(string_to_array(cols, ',')) c)) into res using p_data;
  elsif p_op = 'update' then
    execute format('update sg.%1$I x set (%2$s) = row(%3$s) from jsonb_populate_record(null::sg.%1$I, $1) r where x.id::text = $1 ->> ''id'' returning to_jsonb(x)',
      p_table, cols, (select string_agg('r.' || c, ',') from unnest(string_to_array(cols, ',')) c)) into res using p_data;
  else raise exception 'unknown op';
  end if;
  return res;
end $$;
revoke all on function public.sg_api(text, text, text, jsonb) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    grant execute on function public.sg_api(text, text, text, jsonb) to anon;
  end if;
end $$;
