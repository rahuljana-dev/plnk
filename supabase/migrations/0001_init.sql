-- Inbit: the whole database schema.
-- Run once, in the Supabase SQL editor of a new project. A project that already
-- has these tables needs nothing: running this there stops at the first table
-- and changes nothing.

begin;

-- ================================================================== tables

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text check (char_length(full_name) <= 100),
  avatar_url  text,
  created_at  timestamptz not null default now()
);

-- -------------------------------------------------------------- workspaces
create table public.workspaces (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name         text not null check (char_length(btrim(name)) between 1 and 60),
  is_personal  boolean not null default false,
  created_at   timestamptz not null default now()
);

create unique index workspaces_one_personal
  on public.workspaces (owner_id) where is_personal;

create table public.workspace_members (
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  user_id       uuid not null references auth.users (id) on delete cascade,
  role          text not null check (role in ('owner', 'admin', 'editor', 'viewer')),
  created_at    timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create index workspace_members_user_idx on public.workspace_members (user_id);

create table public.workspace_invites (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  email         text not null check (
    email = lower(email) and email like '_%@_%' and char_length(email) <= 254
  ),
  role          text not null check (role in ('admin', 'editor', 'viewer')),
  token         text not null unique default
    replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  created_by    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  expires_at    timestamptz not null default now() + interval '7 days',
  created_at    timestamptz not null default now(),
  unique (workspace_id, email)
);

-- --------------------------------------------------------------- campaigns
-- Team content stays when the member who made it deletes their account.
create table public.campaigns (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid default auth.uid() references auth.users (id) on delete set null,
  name          text not null check (char_length(btrim(name)) between 1 and 100),
  created_at    timestamptz not null default now(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  unique (id, workspace_id),
  unique (workspace_id, name)
);

-- ------------------------------------------------------------------- links
create table public.links (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid default auth.uid() references auth.users (id) on delete set null,
  slug             text not null unique,
  destination_url  text not null,
  title            text check (char_length(title) <= 200),
  is_active        boolean not null default true,
  expires_at       timestamptz,
  click_count      bigint not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  campaign_id      uuid,
  workspace_id     uuid not null references public.workspaces (id) on delete cascade,
  constraint links_slug_format check (slug ~ '^[A-Za-z0-9_-]{3,50}$'),
  -- keep in sync with RESERVED_SLUGS in src/lib/slug.ts
  constraint links_slug_not_reserved check (
    lower(slug) not in (
      'api', 'auth', 'login', 'logout', 'signup', 'signin', 'register', 'dashboard',
      'settings', 'admin', 'account', 'pricing', 'about', 'help', 'support',
      'terms', 'privacy', 'static', 'assets', 'public', '_next', 'invite'
    )
  ),
  constraint links_destination_http check (
    destination_url ~* '^https?://' and char_length(destination_url) <= 2048
  ),
  -- A link can only join a campaign in its own workspace.
  constraint links_campaign_workspace
    foreign key (campaign_id, workspace_id)
    references public.campaigns (id, workspace_id)
    on delete set null (campaign_id)
);

create index links_user_created_idx on public.links (user_id, created_at desc);
create index links_workspace_created_idx
  on public.links (workspace_id, created_at desc);
create index links_campaign_idx on public.links (campaign_id);

-- ------------------------------------------------------------------ clicks
create table public.clicks (
  id          bigint generated always as identity primary key,
  link_id     uuid not null references public.links (id) on delete cascade,
  clicked_at  timestamptz not null default now(),
  is_qr       boolean not null default false,
  referrer    text,
  country     text,
  city        text,
  device      text,
  browser     text,
  os          text
);

create index clicks_link_time_idx on public.clicks (link_id, clicked_at);

-- ---------------------------------------------------------------- qr codes
create table public.qr_codes (
  link_id       uuid primary key references public.links (id) on delete cascade,
  foreground    text not null default '#0b1f35' check (foreground ~ '^#[0-9a-fA-F]{6}$'),
  background    text not null default '#ffffff' check (background ~ '^#[0-9a-fA-F]{6}$'),
  dot_style     text not null default 'square' check (dot_style in ('square', 'rounded', 'dots')),
  corner_style  text not null default 'square' check (corner_style in ('square', 'rounded')),
  logo          text check (
    logo ~ '^data:image/(png|jpeg);base64,[A-Za-z0-9+/]+=*$'
    and char_length(logo) <= 100000
  ),
  created_at    timestamptz not null default now()
);

-- ----------------------------------------------------------- landing pages
create function public.valid_page_buttons(p_buttons jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when jsonb_typeof(p_buttons) <> 'array' then false
    when jsonb_array_length(p_buttons) > 30 then false
    else not exists (
      select 1 from jsonb_array_elements(p_buttons) as item
      where jsonb_typeof(item) <> 'object'
        or coalesce(char_length(item ->> 'label'), 0) not between 1 and 80
        or coalesce(item ->> 'url', '') !~* '^https?://'
        or char_length(item ->> 'url') > 2048
    )
  end;
$$;

create table public.pages (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  user_id       uuid default auth.uid() references auth.users (id) on delete set null,
  slug          text not null unique check (slug ~ '^[a-z0-9_-]{3,50}$'),
  title         text not null check (char_length(btrim(title)) between 1 and 100),
  description   text check (char_length(description) <= 300),
  buttons       jsonb not null default '[]' check (public.valid_page_buttons(buttons)),
  background    text not null default '#f4f6fa' check (background ~ '^#[0-9a-fA-F]{6}$'),
  accent        text not null default '#2a5bd7' check (accent ~ '^#[0-9a-fA-F]{6}$'),
  is_published  boolean not null default true,
  view_count    bigint not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index pages_workspace_idx on public.pages (workspace_id, created_at desc);

-- ---------------------------------------------------------------- api keys
-- Only a SHA-256 hash of each key is stored.
create table public.api_keys (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  created_by    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name          text not null check (char_length(btrim(name)) between 1 and 60),
  prefix        text not null check (char_length(prefix) <= 16),
  key_hash      text not null unique check (key_hash ~ '^[0-9a-f]{64}$'),
  last_used_at  timestamptz,
  window_start  timestamptz not null default now(),
  window_count  int not null default 0,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------- webhooks
create table public.webhooks (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid not null references public.workspaces (id) on delete cascade,
  created_by       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  url              text not null check (url ~* '^https?://' and char_length(url) <= 2048),
  secret           text not null default
    'whsec_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  events           text[] not null check (
    cardinality(events) >= 1
    and events <@ array['link.created', 'link.updated', 'link.deleted', 'link.clicked']
  ),
  last_status      text,
  last_attempt_at  timestamptz,
  created_at       timestamptz not null default now()
);

create index webhooks_workspace_idx on public.webhooks (workspace_id);

-- =============================================================== functions

-- True when the caller holds one of the roles in the workspace.
create function public.has_role(p_workspace_id uuid, p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = p_workspace_id
      and user_id = auth.uid()
      and role = any (p_roles)
  );
$$;

create function public.create_personal_workspace(p_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  select id into v_id from public.workspaces
  where owner_id = p_user_id and is_personal;

  if v_id is null then
    insert into public.workspaces (owner_id, name, is_personal)
    values (p_user_id, 'Personal', true)
    returning id into v_id;

    insert into public.workspace_members (workspace_id, user_id, role)
    values (v_id, p_user_id, 'owner');
  end if;
  return v_id;
end;
$$;

-- Google accounts send "name"; the sign-up form sends "full_name".
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    left(coalesce(
      new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'
    ), 100)
  )
  on conflict (id) do nothing;
  perform public.create_personal_workspace(new.id);
  return new;
end;
$$;

create function public.create_workspace(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not_signed_in' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  if (select count(*) from public.workspaces where owner_id = auth.uid()) >= 20 then
    raise exception 'too_many_workspaces' using errcode = 'P0001';
  end if;

  insert into public.workspaces (owner_id, name)
  values (auth.uid(), btrim(p_name))
  returning id into v_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (v_id, auth.uid(), 'owner');
  return v_id;
end;
$$;

-- Names and emails, visible only to fellow members.
create function public.list_members(p_workspace_id uuid)
returns table (user_id uuid, role text, full_name text, email text, joined_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id, m.role, p.full_name, u.email::text, m.created_at
  from public.workspace_members m
  join auth.users u on u.id = m.user_id
  left join public.profiles p on p.id = m.user_id
  where m.workspace_id = p_workspace_id
    and public.has_role(p_workspace_id, array['owner', 'admin', 'editor', 'viewer'])
  order by m.created_at;
$$;

-- What an invited person sees before accepting. Only works for the invited,
-- confirmed email address.
create function public.get_invite(p_token text)
returns table (workspace_name text, role text)
language sql
stable
security definer
set search_path = ''
as $$
  select w.name, i.role
  from public.workspace_invites i
  join public.workspaces w on w.id = i.workspace_id
  join auth.users u on u.id = auth.uid()
  where i.token = p_token
    and i.expires_at > now()
    and lower(u.email) = i.email
    and u.email_confirmed_at is not null;
$$;

create function public.accept_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invite public.workspace_invites;
begin
  select i.* into v_invite
  from public.workspace_invites i
  join auth.users u on u.id = auth.uid()
  where i.token = p_token
    and i.expires_at > now()
    and lower(u.email) = i.email
    and u.email_confirmed_at is not null
  for update of i;

  if v_invite.id is null then
    raise exception 'invite_invalid' using errcode = 'P0001';
  end if;

  -- Someone who is already a member keeps their current role.
  insert into public.workspace_members (workspace_id, user_id, role)
  values (v_invite.workspace_id, auth.uid(), v_invite.role)
  on conflict (workspace_id, user_id) do nothing;

  delete from public.workspace_invites where id = v_invite.id;
  return v_invite.workspace_id;
end;
$$;

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Basic rate limit: at most 120 new links per user per minute, so one bulk
-- upload (up to 100 rows) fits within it.
create function public.enforce_link_rate_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.user_id::text));
  if (
    select count(*) from public.links
    where user_id = new.user_id and created_at > now() - interval '1 minute'
  ) >= 120 then
    raise exception 'rate_limit_exceeded' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create function public.random_slug(p_length int default 7)
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text :=
    '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  bytes  bytea;
  result text := '';
  b      int;
begin
  while length(result) < p_length loop
    bytes := uuid_send(gen_random_uuid());
    -- bytes 6 and 8 of a v4 uuid are not fully random
    foreach b in array array[0, 1, 2, 3, 4, 5, 7, 9, 10, 11, 12, 13, 14, 15] loop
      if get_byte(bytes, b) < 248 and length(result) < p_length then
        result := result || substr(alphabet, get_byte(bytes, b) % 62 + 1, 1);
      end if;
    end loop;
  end loop;
  return result;
end;
$$;

-- Content without a workspace goes to the creator's personal one. Without a
-- chosen back-half the link gets a random one.
create function public.prepare_new_link()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.workspace_id is null then
    select id into new.workspace_id from public.workspaces
    where owner_id = new.user_id and is_personal;
  end if;
  if new.slug is null then
    loop
      new.slug := public.random_slug();
      exit when not exists (select 1 from public.links where slug = new.slug);
    end loop;
  end if;
  return new;
end;
$$;

create function public.default_workspace()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.workspace_id is null then
    select id into new.workspace_id from public.workspaces
    where owner_id = new.user_id and is_personal;
  end if;
  return new;
end;
$$;

create function public.limit_webhooks()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.workspace_id::text));
  if (select count(*) from public.webhooks where workspace_id = new.workspace_id) >= 10 then
    raise exception 'too_many_webhooks' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- Someone who is removed or loses admin rights must not keep a way in:
-- their API keys, webhooks and invitations go with the role.
create function public.revoke_member_access()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.role in ('owner', 'admin') then
    return null;
  end if;
  delete from public.api_keys
    where workspace_id = old.workspace_id and created_by = old.user_id;
  delete from public.webhooks
    where workspace_id = old.workspace_id and created_by = old.user_id;
  delete from public.workspace_invites
    where workspace_id = old.workspace_id and created_by = old.user_id;
  return null;
end;
$$;

-- Called only by the redirect handler with the secret key.
create function public.record_click(
  p_link_id  uuid,
  p_is_qr    boolean,
  p_referrer text,
  p_country  text,
  p_city     text,
  p_device   text,
  p_browser  text,
  p_os       text
)
returns void
language sql
set search_path = ''
as $$
  insert into public.clicks (link_id, is_qr, referrer, country, city, device, browser, os)
  values (p_link_id, p_is_qr, p_referrer, p_country, p_city, p_device, p_browser, p_os);

  update public.links set click_count = click_count + 1 where id = p_link_id;
$$;

create function public.record_page_view(p_page_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.pages set view_count = view_count + 1 where id = p_page_id;
$$;

-- Finds the key's workspace and counts the request: 120 a minute per key.
create function public.use_api_key(p_key_hash text)
returns table (workspace_id uuid, user_id uuid, allowed boolean)
language sql
security definer
set search_path = ''
as $$
  update public.api_keys k set
    last_used_at = now(),
    window_start = case
      when k.window_start <= now() - interval '1 minute' then now()
      else k.window_start end,
    window_count = case
      when k.window_start <= now() - interval '1 minute' then 1
      else k.window_count + 1 end
  where k.key_hash = p_key_hash
  returning k.workspace_id, k.created_by, k.window_count <= 120;
$$;

-- --------------------------------------------------------------- analytics
-- Aggregates clicks for the given workspaces. Not callable by users: the two
-- functions below decide which workspaces the caller may see.
create function public.analytics_report(
  p_workspace_ids  uuid[],
  p_link_id        uuid,
  p_days           int,
  p_campaign_id    uuid
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with bounds as (
    select
      (now() at time zone 'utc')::date as today,
      least(greatest(coalesce(p_days, 30), 1), 365) as days
  ),
  scoped as materialized (
    select c.*
    from public.clicks c
    join public.links l on l.id = c.link_id
    cross join bounds b
    where l.workspace_id = any (p_workspace_ids)
      and (p_link_id is null or l.id = p_link_id)
      and (p_campaign_id is null or l.campaign_id = p_campaign_id)
      and c.clicked_at >= ((b.today - (b.days - 1))::timestamp at time zone 'utc')
  ),
  series as (
    select d::date as day, count(s.id) as clicks
    from bounds b
    cross join generate_series(
      (b.today - (b.days - 1))::timestamp, b.today::timestamp, interval '1 day'
    ) as d
    left join scoped s on (s.clicked_at at time zone 'utc')::date = d::date
    group by d
  ),
  dims as (
    select dim, label, count(*) as clicks,
           row_number() over (partition by dim order by count(*) desc, label) as position
    from scoped s
    cross join lateral (values
      ('referrers', coalesce(s.referrer, 'Direct')),
      ('countries', coalesce(s.country, 'Unknown')),
      ('cities',    coalesce(s.city, 'Unknown')),
      ('devices',   coalesce(s.device, 'Unknown')),
      ('browsers',  coalesce(s.browser, 'Unknown')),
      ('systems',   coalesce(s.os, 'Unknown'))
    ) as v(dim, label)
    group by dim, label
  )
  select jsonb_build_object(
    'days', (select days from bounds),
    'total', (select count(*) from scoped),
    'scans', (select count(*) from scoped where is_qr),
    'series', (
      select jsonb_agg(jsonb_build_object('date', day, 'clicks', clicks) order by day)
      from series
    ),
    'breakdowns', coalesce((
      select jsonb_object_agg(dim, items)
      from (
        select dim,
               jsonb_agg(jsonb_build_object('label', label, 'clicks', clicks) order by position) as items
        from dims
        where position <= 8
        group by dim
      ) grouped
    ), '{}'::jsonb)
  );
$$;

create function public.get_analytics(
  p_workspace_id  uuid,
  p_link_id       uuid default null,
  p_days          int  default 30,
  p_campaign_id   uuid default null
)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select public.analytics_report(
    array(
      select workspace_id from public.workspace_members
      where user_id = auth.uid() and workspace_id = p_workspace_id
    ),
    p_link_id, p_days, p_campaign_id
  );
$$;

-- For the REST API, which has already checked the key.
create function public.api_analytics(p_workspace_id uuid, p_link_id uuid, p_days int)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select public.analytics_report(array[p_workspace_id], p_link_id, p_days, null);
$$;

-- ----------------------------------------------------- who may call them
-- For signed-in users (and the server).
revoke execute on function
  public.has_role(uuid, text[]), public.create_workspace(text),
  public.list_members(uuid), public.get_invite(text), public.accept_invite(text)
  from public, anon;
grant execute on function
  public.has_role(uuid, text[]), public.create_workspace(text),
  public.list_members(uuid), public.get_invite(text), public.accept_invite(text)
  to authenticated, service_role;

revoke execute on function public.get_analytics(uuid, uuid, int, uuid) from public, anon;
grant execute on function public.get_analytics(uuid, uuid, int, uuid) to authenticated;

-- For the server only.
revoke execute on function
  public.record_click(uuid, boolean, text, text, text, text, text, text),
  public.record_page_view(uuid), public.use_api_key(text),
  public.api_analytics(uuid, uuid, int)
  from public, anon, authenticated;
grant execute on function
  public.record_click(uuid, boolean, text, text, text, text, text, text),
  public.record_page_view(uuid), public.use_api_key(text),
  public.api_analytics(uuid, uuid, int)
  to service_role;

-- For other database functions only.
revoke execute on function
  public.create_personal_workspace(uuid),
  public.analytics_report(uuid[], uuid, int, uuid)
  from public, anon, authenticated;

-- ================================================================ triggers

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Only user edits move updated_at; click counting does not.
create trigger links_set_updated_at
  before update of destination_url, title, is_active, expires_at, campaign_id
  on public.links
  for each row execute function public.set_updated_at();

-- Triggers run in name order: the rate limit fires before the next one.
create trigger links_rate_limit
  before insert on public.links
  for each row execute function public.enforce_link_rate_limit();

create trigger links_zz_prepare
  before insert on public.links
  for each row execute function public.prepare_new_link();

create trigger campaigns_workspace
  before insert on public.campaigns
  for each row execute function public.default_workspace();

create trigger pages_set_updated_at
  before update of slug, title, description, buttons, background, accent, is_published
  on public.pages
  for each row execute function public.set_updated_at();

create trigger webhooks_limit
  before insert on public.webhooks
  for each row execute function public.limit_webhooks();

create trigger workspace_members_revoke
  after update of role or delete on public.workspace_members
  for each row execute function public.revoke_member_access();

-- ====================================================== row level security

alter table public.profiles          enable row level security;
alter table public.workspaces        enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_invites enable row level security;
alter table public.campaigns         enable row level security;
alter table public.links             enable row level security;
alter table public.clicks            enable row level security; -- no user policy
alter table public.qr_codes          enable row level security;
alter table public.pages             enable row level security;
alter table public.api_keys          enable row level security;
alter table public.webhooks          enable row level security;

create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "workspaces: members read" on public.workspaces
  for select to authenticated
  using (public.has_role(id, array['owner', 'admin', 'editor', 'viewer']));
create policy "workspaces: owner renames" on public.workspaces
  for update to authenticated
  using (public.has_role(id, array['owner']))
  with check (public.has_role(id, array['owner']));
create policy "workspaces: owner deletes" on public.workspaces
  for delete to authenticated
  using (public.has_role(id, array['owner']) and not is_personal);

create policy "members: read" on public.workspace_members
  for select to authenticated
  using (public.has_role(workspace_id, array['owner', 'admin', 'editor', 'viewer']));
-- The owner's row can never be changed or removed.
create policy "members: admins change roles" on public.workspace_members
  for update to authenticated
  using (role <> 'owner' and public.has_role(workspace_id, array['owner', 'admin']))
  with check (role <> 'owner' and public.has_role(workspace_id, array['owner', 'admin']));
create policy "members: remove or leave" on public.workspace_members
  for delete to authenticated
  using (
    role <> 'owner' and (
      user_id = (select auth.uid())
      or public.has_role(workspace_id, array['owner', 'admin'])
    )
  );

create policy "invites: admins" on public.workspace_invites
  for all to authenticated
  using (public.has_role(workspace_id, array['owner', 'admin']))
  with check (
    public.has_role(workspace_id, array['owner', 'admin'])
    and created_by = (select auth.uid())
    and exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and not w.is_personal
    )
  );

create policy "links: members read" on public.links
  for select to authenticated
  using (public.has_role(workspace_id, array['owner', 'admin', 'editor', 'viewer']));
create policy "links: editors create" on public.links
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.has_role(workspace_id, array['owner', 'admin', 'editor'])
  );
create policy "links: editors update" on public.links
  for update to authenticated
  using (public.has_role(workspace_id, array['owner', 'admin', 'editor']))
  with check (public.has_role(workspace_id, array['owner', 'admin', 'editor']));
create policy "links: editors delete" on public.links
  for delete to authenticated
  using (public.has_role(workspace_id, array['owner', 'admin', 'editor']));

create policy "campaigns: members read" on public.campaigns
  for select to authenticated
  using (public.has_role(workspace_id, array['owner', 'admin', 'editor', 'viewer']));
create policy "campaigns: editors create" on public.campaigns
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.has_role(workspace_id, array['owner', 'admin', 'editor'])
  );
create policy "campaigns: editors update" on public.campaigns
  for update to authenticated
  using (public.has_role(workspace_id, array['owner', 'admin', 'editor']))
  with check (public.has_role(workspace_id, array['owner', 'admin', 'editor']));
create policy "campaigns: editors delete" on public.campaigns
  for delete to authenticated
  using (public.has_role(workspace_id, array['owner', 'admin', 'editor']));

-- QR codes follow the access rules of their link.
create policy "qr codes: members read" on public.qr_codes
  for select to authenticated
  using (exists (select 1 from public.links l where l.id = qr_codes.link_id));
create policy "qr codes: editors create" on public.qr_codes
  for insert to authenticated
  with check (exists (
    select 1 from public.links l where l.id = qr_codes.link_id
      and public.has_role(l.workspace_id, array['owner', 'admin', 'editor'])
  ));
create policy "qr codes: editors update" on public.qr_codes
  for update to authenticated
  using (exists (
    select 1 from public.links l where l.id = qr_codes.link_id
      and public.has_role(l.workspace_id, array['owner', 'admin', 'editor'])
  ))
  with check (exists (
    select 1 from public.links l where l.id = qr_codes.link_id
      and public.has_role(l.workspace_id, array['owner', 'admin', 'editor'])
  ));
create policy "qr codes: editors delete" on public.qr_codes
  for delete to authenticated
  using (exists (
    select 1 from public.links l where l.id = qr_codes.link_id
      and public.has_role(l.workspace_id, array['owner', 'admin', 'editor'])
  ));

create policy "pages: members read" on public.pages
  for select to authenticated
  using (public.has_role(workspace_id, array['owner', 'admin', 'editor', 'viewer']));
create policy "pages: editors create" on public.pages
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.has_role(workspace_id, array['owner', 'admin', 'editor'])
  );
create policy "pages: editors update" on public.pages
  for update to authenticated
  using (public.has_role(workspace_id, array['owner', 'admin', 'editor']))
  with check (public.has_role(workspace_id, array['owner', 'admin', 'editor']));
create policy "pages: editors delete" on public.pages
  for delete to authenticated
  using (public.has_role(workspace_id, array['owner', 'admin', 'editor']));

create policy "api keys: admins" on public.api_keys
  for all to authenticated
  using (public.has_role(workspace_id, array['owner', 'admin']))
  with check (
    public.has_role(workspace_id, array['owner', 'admin'])
    and created_by = (select auth.uid())
  );

create policy "webhooks: admins" on public.webhooks
  for all to authenticated
  using (public.has_role(workspace_id, array['owner', 'admin']))
  with check (
    public.has_role(workspace_id, array['owner', 'admin'])
    and created_by = (select auth.uid())
  );

-- ============================================================== privileges
-- Column level privileges: users cannot set owners, counts or timestamps, and
-- cannot change a link's back-half or workspace after creation.
revoke all on
  public.profiles, public.workspaces, public.workspace_members,
  public.workspace_invites, public.campaigns, public.links, public.clicks,
  public.qr_codes, public.pages, public.api_keys, public.webhooks
  from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

grant select, delete on public.workspaces to authenticated;
grant update (name) on public.workspaces to authenticated;

grant select, delete on public.workspace_members to authenticated;
grant update (role) on public.workspace_members to authenticated;

grant select, delete on public.workspace_invites to authenticated;
grant insert (workspace_id, email, role) on public.workspace_invites to authenticated;

grant select, delete on public.campaigns to authenticated;
grant insert (workspace_id, name) on public.campaigns to authenticated;
grant update (name) on public.campaigns to authenticated;

grant select, delete on public.links to authenticated;
grant insert (workspace_id, slug, destination_url, title, is_active, expires_at, campaign_id)
  on public.links to authenticated;
grant update (destination_url, title, is_active, expires_at, campaign_id)
  on public.links to authenticated;

-- Clicks are only readable through get_analytics.

grant select, delete on public.qr_codes to authenticated;
grant insert (link_id, foreground, background, dot_style, corner_style, logo)
  on public.qr_codes to authenticated;
grant update (foreground, background, dot_style, corner_style, logo)
  on public.qr_codes to authenticated;

grant select, delete on public.pages to authenticated;
grant insert (workspace_id, slug, title, description, buttons, background, accent, is_published)
  on public.pages to authenticated;
grant update (slug, title, description, buttons, background, accent, is_published)
  on public.pages to authenticated;

grant select (id, workspace_id, created_by, name, prefix, last_used_at, created_at),
  delete on public.api_keys to authenticated;
grant insert (workspace_id, name, prefix, key_hash) on public.api_keys to authenticated;

grant select, delete on public.webhooks to authenticated;
grant insert (workspace_id, url, events) on public.webhooks to authenticated;

grant all on
  public.profiles, public.workspaces, public.workspace_members,
  public.workspace_invites, public.campaigns, public.links, public.clicks,
  public.qr_codes, public.pages, public.api_keys, public.webhooks
  to service_role;

-- ========================================================= existing users
-- Accounts made before this file ran get a profile and a personal workspace.
insert into public.profiles (id, full_name)
select id, left(coalesce(
  raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name'
), 100)
from auth.users
on conflict (id) do nothing;

select public.create_personal_workspace(id) from auth.users;

commit;
