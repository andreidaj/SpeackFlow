-- Lecții create de asistent pentru fiecare cont: cel mult câteva pe zi (separat de folosirile zilnice).
alter table public.ai_usage add column lessons integer not null default 0;

create function public.ai_take_lesson(p_user uuid, p_limit integer)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  insert into public.ai_usage as u (user_id, day, count, lessons)
  values (p_user, (now() at time zone 'Europe/Bucharest')::date, 0, 1)
  on conflict (user_id, day) do update set lessons = u.lessons + 1
  returning lessons into n;
  return n <= p_limit;
end $$;
revoke all on function public.ai_take_lesson(uuid, integer) from public, anon, authenticated;
grant execute on function public.ai_take_lesson(uuid, integer) to service_role;
