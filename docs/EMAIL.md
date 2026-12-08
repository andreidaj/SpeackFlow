# Emailuri reale și verificate

## Ce face deja aplicația
- **Emailul e verificat la crearea contului.** Contul (email + parolă) pornește doar după ce apeși linkul de confirmare primit pe email. Cine scrie o adresă inventată sau a altcuiva nu poate folosi contul.
- **Emailurile temporare sunt blocate** (yopmail, mailinator, 10minutemail etc.). Aplicația arată un mesaj imediat, iar baza de date refuză oricum contul (`supabase/migrations/…_block_disposable_email.sql`).
  Lista e în `supabase/domenii-email-temporare.json`, pentru aplicație, și în tabelul `blocked_email_domains`, pentru baza de date. Un domeniu nou îl adaugi din Supabase → Table Editor → `blocked_email_domains`.

## Ce trebuie făcut înainte de lansare: un serviciu de trimis emailuri

**Pașii exacți pentru speakflow.win sunt în [`LANSARE.md`](LANSARE.md), la secțiunea 4.**
Supabase trimite gratuit emailuri **doar către membrii proiectului tău** și doar câteva pe oră. Pentru utilizatori reali ai nevoie de un serviciu de email (SMTP). Recomandarea mea e **Resend**. Planul gratuit are în jur de 3.000 de emailuri pe lună și 100 pe zi, suficient la început ([prețuri](https://resend.com/pricing)).

Ai nevoie de **domeniul tău** (de exemplu `speakflow.ro`), pentru că Resend trimite către oricine doar de pe un domeniu verificat.

1. Fă cont pe [resend.com](https://resend.com).
2. **Domains → Add domain**: scrii domeniul tău. Resend îți dă câteva înregistrări DNS (TXT / MX). Le adaugi la firma de la care ai cumpărat domeniul (la Cloudflare: DNS → Add record). În câteva minute domeniul apare „Verified”.
3. **API Keys → Create API key**, cu permisiunea „Sending access”. Cheia o pui doar în Supabase, nu o trimite în chat.
4. În Supabase: **Authentication → Emails → SMTP Settings → Enable custom SMTP**:
   - Sender email: `noreply@domeniul-tau`
   - Sender name: `SpeakFlow`
   - Host: `smtp.resend.com`, Port: `465`
   - Username: `resend`, Password: cheia API de la pasul 3
5. **Authentication → Rate Limits**: mărește „emails sent per hour” (de exemplu la 100).
6. Încearcă: intră în aplicație cu o adresă care nu e a ta (a unui prieten). Emailul trebuie să ajungă.

Ghidul oficial: [Resend + Supabase](https://resend.com/docs/knowledge-base/getting-started-with-resend-and-supabase).
