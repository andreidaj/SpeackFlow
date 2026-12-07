-- SpeakFlow: schema bazei de date.
-- Regula de bază: fiecare utilizator își vede și își modifică doar datele lui (RLS).

-- ---------- utilizatori ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profil: citește-l pe al tău" on public.profiles for select to authenticated using (id = auth.uid());
create policy "profil: modifică-l pe al tău" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Profil creat automat la primul login (numele vine de la Google sau din email).
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1), ''), 60)
  )
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- progresul (obiectul S din prototip: nivel, lecții, cuvinte, greșeli, XP, insigne…) ----------
create table public.user_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint user_state_size check (pg_column_size(state) < 1000000)
);
alter table public.user_state enable row level security;
create policy "progres: citește-l pe al tău" on public.user_state for select to authenticated using (user_id = auth.uid());
create policy "progres: creează-l pe al tău" on public.user_state for insert to authenticated with check (user_id = auth.uid());
create policy "progres: modifică-l pe al tău" on public.user_state for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- conținutul (fișierele din continut/, câte un rând pe fișier) ----------
create table public.content (
  key text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.content enable row level security;
create policy "conținut: oricine îl citește" on public.content for select to anon, authenticated using (true);

-- ---------- lecțiile (cele 6 scrise + cele 42 pregătite cu scriptul) ----------
-- status: draft = scrisă de Claude, needs_review = trimisă la verificare,
--         published = verificată de un om și vizibilă în aplicație.
create table public.lessons (
  id text primary key,
  level text not null check (level in ('A1', 'A2', 'B1', 'B2')),
  title text not null,
  grammar text not null,
  lesson jsonb not null,
  status text not null default 'draft' check (status in ('draft', 'needs_review', 'published')),
  source text not null default 'manual',
  reviewer_note text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.lessons enable row level security;
create policy "lecții: oricine le vede pe cele publicate" on public.lessons for select to anon, authenticated using (status = 'published');

-- ---------- clasamentul săptămânal ----------
create table public.league (
  user_id uuid not null references auth.users (id) on delete cascade,
  week date not null,
  xp integer not null default 0 check (xp >= 0 and xp < 100000),
  level text not null default 'A1',
  updated_at timestamptz not null default now(),
  primary key (user_id, week)
);
alter table public.league enable row level security;
create policy "ligă: scrie doar rândul tău" on public.league for insert to authenticated with check (user_id = auth.uid());
create policy "ligă: modifică doar rândul tău" on public.league for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "ligă: citește rândul tău" on public.league for select to authenticated using (user_id = auth.uid());

-- Clasamentul unei săptămâni, cu prenumele jucătorilor (fără email sau alte date).
create function public.league_week(p_week date)
returns table (user_id uuid, name text, level text, xp integer)
language sql stable security definer set search_path = '' as $$
  select l.user_id, split_part(coalesce(p.name, ''), ' ', 1), l.level, l.xp
  from public.league l left join public.profiles p on p.id = l.user_id
  where l.week = p_week
  order by l.xp desc
  limit 200
$$;
revoke all on function public.league_week(date) from public, anon;
grant execute on function public.league_week(date) to authenticated;

-- ---------- limita zilnică de cereri către Claude ----------
create table public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  count integer not null default 0,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;
create policy "consum: îl vezi doar pe al tău" on public.ai_usage for select to authenticated using (user_id = auth.uid());

-- Folosit doar de server (Edge Function): numără o cerere și spune dacă mai e voie azi.
create function public.ai_take(p_user uuid, p_limit integer)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  insert into public.ai_usage as u (user_id, day, count)
  values (p_user, (now() at time zone 'Europe/Bucharest')::date, 1)
  on conflict (user_id, day) do update set count = u.count + 1
  returning count into n;
  return n <= p_limit;
end $$;
revoke all on function public.ai_take(uuid, integer) from public, anon, authenticated;
grant execute on function public.ai_take(uuid, integer) to service_role;
