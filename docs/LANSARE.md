# Lansarea pe speakflow.win

Domeniul e la **Cloudflare**, aplicația pe **Vercel**, conturile pe **Supabase**, iar emailurile se trimit prin **Resend**.
Fă pașii în ordine. Cheile secrete (service_role, cheia Resend, cheia Anthropic) nu le trimite în chat.

> Regula de aur în Cloudflare: la fiecare înregistrare DNS de mai jos pune **Proxy status = DNS only** (norișor **gri**, nu portocaliu). Vercel și Resend trebuie să vadă înregistrările exact cum sunt.

## 1. Aplicația pe Vercel
1. Fă cont pe [vercel.com](https://vercel.com) cu **Continue with GitHub**.
2. **Add New → Project**, alege repo-ul `andreidaj/SpeackFlow` → **Import**.
3. Setări:
   - **Root Directory**: `app` (apasă Edit și alege folderul `app`)
   - **Framework Preset**: Vite (îl recunoaște singur)
   - Build Command `npm run build`, Output Directory `dist` (implicite)
   - **Environment Variables**: nimic. Legătura cu Supabase e deja în `app/.env`.
4. **Deploy**. În 1–2 minute primești o adresă de forma `speackflow.vercel.app`. Deschide-o și verifică dacă merge.

## 2. Domeniul speakflow.win pe Vercel
1. În Vercel: proiectul → **Settings → Domains** → scrie `speakflow.win` → **Add**. Alege varianta recomandată: `speakflow.win` principal, iar `www.speakflow.win` redirecționează la el.
2. Vercel îți arată ce înregistrări DNS îi trebuie, cam așa:

   | Type  | Name | Content (Target)                                              |
   |-------|------|---------------------------------------------------------------|
   | A     | `@`  | `216.198.79.1` (sau `76.76.21.21`; amândouă sunt ale Vercel)  |
   | CNAME | `www`| ce scrie la Vercel, de forma `….vercel-dns-0xx.com`            |

   **Copiază exact valorile pe care ți le arată Vercel**, pentru că pot fi diferite de la un proiect la altul.
3. În Cloudflare: **speakflow.win → DNS → Records**.
   - Dacă există deja înregistrări A, AAAA sau CNAME pentru `@` sau `www` (de exemplu o „parcare” a domeniului), șterge-le.
   - Apoi **Add record** pentru fiecare rând din tabel, cu **DNS only** (gri).
4. **SSL/TLS → Overview** în Cloudflare: pune **Full** (nu „Flexible”).
5. Așteaptă câteva minute, până când Vercel arată „Valid Configuration”. Apoi https://speakflow.win merge, cu certificat HTTPS făcut automat.

## 3. Supabase știe de domeniu
Supabase → proiectul tău → **Authentication → URL Configuration**:
- **Site URL**: `https://speakflow.win`
- **Redirect URLs** → Add URL, câte una pe rând:
  - `https://speakflow.win/**`
  - `https://www.speakflow.win/**`
  - `https://*.vercel.app/**` (pentru adresa de test de la Vercel)
  - `http://localhost:5173/**` (pentru lucrul pe laptop)

Fără asta, linkul din email te-ar trimite la localhost.

**Conturile cu parolă** (Authentication → Sign In / Providers → **Email**):
- **Enable Email provider**: pornit
- **Confirm email**: pornit (contul pornește doar după linkul de confirmare)
- **Minimum password length**: `8`
- **Password requirements**: „Letters and digits”

Emailurile de confirmare și de „Am uitat parola” ajung la toată lumea doar după pasul 4 (Resend).

## 4. Emailuri reale cu Resend
1. Fă cont pe [resend.com](https://resend.com).
2. **Domains → Add Domain** → `speakflow.win`, regiunea **Ireland (eu-west-1)**, la fel ca Supabase.
3. Resend îți arată 3–4 înregistrări DNS. Dacă îți oferă butonul **„Auto configure” / „Sign in to Cloudflare”**, folosește-l: le adaugă singur. Altfel le adaugi de mână în Cloudflare (**DNS → Add record**, **DNS only**), copiind exact din Resend. De obicei arată așa:

   | Type | Name                 | Content (copiat din Resend)            | Priority |
   |------|----------------------|----------------------------------------|----------|
   | TXT  | `resend._domainkey`  | `p=MIGfMA0...` (cheia DKIM, lungă)     |          |
   | MX   | `send`               | `feedback-smtp.eu-west-1.amazonses.com`| 10       |
   | TXT  | `send`               | `v=spf1 include:amazonses.com ~all`    |          |
   | TXT  | `_dmarc` (opțional)  | `v=DMARC1; p=none;`                    |          |

4. În Resend apasă **Verify DNS Records**. Când apare **Verified** (de obicei în câteva minute), mergi mai departe.
5. **API Keys → Create API Key**: nume `supabase`, permisiune **Sending access**, domeniu `speakflow.win`. Copiază cheia (`re_...`). O vezi o singură dată.
6. Supabase → **Authentication → Emails → SMTP Settings** → **Enable Custom SMTP**:
   - Sender email: `no-reply@speakflow.win`
   - Sender name: `SpeakFlow`
   - Host: `smtp.resend.com`
   - Port: `465`
   - Username: `resend`
   - Password: cheia `re_...`
   - **Save**
7. Supabase → **Authentication → Rate Limits**: „Rate limit for sending emails” la **100** pe oră.
8. Test: pe https://speakflow.win intră cu emailul unui prieten. Linkul trebuie să ajungă la el, de la `no-reply@speakflow.win`.

## 5. Baza de date la zi
Pe laptop, în folderul SpeakFlow, după ce sunt unite toate PR-urile:
```powershell
git checkout main
git pull
npx supabase db push
```

## Dacă ceva nu merge
- **Vercel: „Invalid Configuration”**: verifică dacă norișorul e gri și dacă ai șters înregistrările vechi pentru `@` și `www`.
- **„Too many redirects”**: în Cloudflare, SSL/TLS trebuie să fie **Full**, nu Flexible.
- **Linkul din email duce la localhost**: Site URL din Supabase (pasul 3).
- **Emailul nu ajunge**: în Resend → **Emails** vezi fiecare email trimis și de ce n-a plecat. Verifică și folderul Spam.
