-- Limita zilnică pe „folosiri”: o conversație, un scenariu, un articol sau o analiză de 60 s = 1 folosire.
-- Replicile din interiorul unei conversații, nota de la final și corectările din lecții se numără separat
-- (coloana turns), cu o limită mare, doar ca plasă de siguranță împotriva abuzului.
alter table public.ai_usage add column turns integer not null default 0;

create function public.ai_take_turn(p_user uuid, p_limit integer)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  insert into public.ai_usage as u (user_id, day, count, turns)
  values (p_user, (now() at time zone 'Europe/Bucharest')::date, 0, 1)
  on conflict (user_id, day) do update set turns = u.turns + 1
  returning turns into n;
  return n <= p_limit;
end $$;
revoke all on function public.ai_take_turn(uuid, integer) from public, anon, authenticated;
grant execute on function public.ai_take_turn(uuid, integer) to service_role;

-- Conversațiile față în față au și o limită proprie pe zi (ele intră și în totalul de folosiri).
-- Întoarce 'ok', 'limit' (nu mai sunt folosiri) sau 'talk' (nu mai sunt conversații); la refuz nu consumă nimic.
alter table public.ai_usage add column talks integer not null default 0;

create function public.ai_take_talk(p_user uuid, p_limit integer, p_talk_limit integer)
returns text
language plpgsql security definer set search_path = '' as $$
declare d date := (now() at time zone 'Europe/Bucharest')::date; c integer; t integer;
begin
  insert into public.ai_usage (user_id, day) values (p_user, d) on conflict (user_id, day) do nothing;
  select count, talks into c, t from public.ai_usage where user_id = p_user and day = d for update;
  if c >= p_limit then return 'limit'; end if;
  if t >= p_talk_limit then return 'talk'; end if;
  update public.ai_usage set count = count + 1, talks = talks + 1 where user_id = p_user and day = d;
  return 'ok';
end $$;
revoke all on function public.ai_take_talk(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.ai_take_talk(uuid, integer, integer) to service_role;
