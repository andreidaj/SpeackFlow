-- Blochează conturile cu adrese de email temporare („de unică folosință”).
-- Lista de domenii stă în tabelul blocked_email_domains; poți adăuga altele din Table Editor.

create table if not exists public.blocked_email_domains (
  domain text primary key check (domain = lower(domain))
);
alter table public.blocked_email_domains enable row level security;
-- nicio regulă: tabelul nu se vede din aplicație, doar de funcția de mai jos

insert into public.blocked_email_domains (domain) values
  ('10minutemail.co.uk'),
  ('10minutemail.com'),
  ('10minutemail.net'),
  ('1secmail.com'),
  ('1secmail.net'),
  ('1secmail.org'),
  ('20minutemail.com'),
  ('anonbox.net'),
  ('burnermail.io'),
  ('byom.de'),
  ('cool.fr.nf'),
  ('crazymailing.com'),
  ('discard.email'),
  ('discardmail.com'),
  ('dispostable.com'),
  ('dropmail.me'),
  ('einrot.com'),
  ('emailfake.com'),
  ('emailondeck.com'),
  ('emailtemporanea.net'),
  ('esiix.com'),
  ('fake-mail.net'),
  ('fakeinbox.com'),
  ('fakemail.net'),
  ('getairmail.com'),
  ('getnada.com'),
  ('grr.la'),
  ('guerrillamail.com'),
  ('guerrillamail.net'),
  ('guerrillamail.org'),
  ('guerrillamailblock.com'),
  ('harakirimail.com'),
  ('inboxkitten.com'),
  ('jetable.org'),
  ('linshiyouxiang.net'),
  ('mail-temp.com'),
  ('mailcatch.com'),
  ('maildrop.cc'),
  ('mailforspam.com'),
  ('mailinator.com'),
  ('mailnesia.com'),
  ('mailpoof.com'),
  ('mailsac.com'),
  ('mailtemp.net'),
  ('mintemail.com'),
  ('minuteinbox.com'),
  ('moakt.com'),
  ('mohmal.com'),
  ('mytemp.email'),
  ('nada.email'),
  ('owlymail.com'),
  ('pokemail.net'),
  ('sharklasers.com'),
  ('spam4.me'),
  ('spambox.us'),
  ('spamex.com'),
  ('spamfree24.org'),
  ('spamgourmet.com'),
  ('temp-mail.io'),
  ('temp-mail.org'),
  ('tempinbox.com'),
  ('tempmail.com'),
  ('tempmail.dev'),
  ('tempmail.net'),
  ('tempmailaddress.com'),
  ('tempmailo.com'),
  ('tempr.email'),
  ('throwawaymail.com'),
  ('tmail.ws'),
  ('tmpmail.net'),
  ('tmpmail.org'),
  ('trash-mail.com'),
  ('trashmail.com'),
  ('trashmail.de'),
  ('trashmail.net'),
  ('wegwerfmail.de'),
  ('wegwerfmail.net'),
  ('wwjmp.com'),
  ('xojxe.com'),
  ('yomail.info'),
  ('yopmail.com'),
  ('yopmail.fr'),
  ('yopmail.net'),
  ('zetmail.com')
on conflict do nothing;

-- Verificarea rulează înaintea fiecărui cont nou (trigger pe auth.users), deci merge la fel
-- local și pe proiectul real, fără setări în plus. Aplicația arată un mesaj clar înainte de asta.
create or replace function public.block_disposable_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  dom text := lower(split_part(coalesce(new.email, ''), '@', 2));
begin
  if dom <> '' and exists (
    select 1 from public.blocked_email_domains b
    where dom = b.domain or dom like '%.' || b.domain
  ) then
    raise exception 'disposable_email: Adresele de email temporare nu sunt acceptate.' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists block_disposable_email on auth.users;
create trigger block_disposable_email
  before insert on auth.users
  for each row execute function public.block_disposable_email();
