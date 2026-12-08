# Cum pornești aplicația reală (pașii 2–5)

> Pentru domeniu, Vercel și emailuri vezi [`LANSARE.md`](LANSARE.md).

Codul e gata. Ce urmează are nevoie de conturile tale, așa că pașii de mai jos îi faci tu (sau îi facem împreună). Durează în jur de o oră, o singură dată.

Ai nevoie de [Node.js](https://nodejs.org) instalat pe calculator.

> Vrei să încerci totul înainte să-ți faci conturile? Vezi [`TEST-LOCAL.md`](TEST-LOCAL.md): totul rulează pe calculatorul tău, cu Docker.

## 1. Proiectul Supabase (conturi + bază de date)
1. Fă-ți cont pe [supabase.com](https://supabase.com) și creează un proiect nou (regiunea **Frankfurt**, aproape de România și în UE, pentru GDPR). Notează parola bazei de date.
2. În terminal, din folderul proiectului:
   ```bash
   npx supabase login
   npx supabase link --project-ref odxuazkhvglrtrulmxvj  # îți cere parola bazei de date
   npx supabase db push                                  # creează tabelele și regulile de acces
   ```
3. **Autentificarea** (Supabase → Authentication):
   - *URL Configuration*: la **Site URL** pune adresa aplicației (la început `http://localhost:5173`, apoi domeniul tău).
   - *Providers → Email*: pornit (implicit). Utilizatorii primesc un link de intrare, fără parolă.
   - *Providers → Google*: ai nevoie de un „OAuth client” din [Google Cloud Console](https://console.cloud.google.com/apis/credentials); Supabase îți arată exact ce adresă de redirect să pui acolo.

   - *Emailuri pentru utilizatori reali*: vezi [`EMAIL.md`](EMAIL.md). Ai nevoie de Resend și de domeniul tău.

## 2. Cheia pentru Claude (server)
1. Fă-ți cont pe [console.anthropic.com](https://console.anthropic.com), adaugă o metodă de plată și creează o **API key**.
2. Pune cheia pe server și publică funcțiile:
   ```bash
   npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
   npx supabase secrets set AI_DAILY_LIMIT=10              # câte folosiri Claude are fiecare utilizator pe zi (conversație, scenariu, articol, analiză = 1)
   npx supabase secrets set AI_TALK_LIMIT=2                # din ele, câte conversații față în față pe zi (opțional, implicit 2)
   npx supabase functions deploy ai
   npx supabase functions deploy delete-account
   ```
   Cheia nu ajunge niciodată în aplicație: doar funcțiile de pe server o folosesc. Modelul folosit în aplicație e **Claude Haiku 5.5** (`claude-haiku-5-5`), rapid și ieftin, pentru corectări, Max, scenarii și articole. Îl poți schimba cu `npx supabase secrets set ANTHROPIC_MODEL=claude-sonnet-5-5`. Lecțiile noi (pasul 4) se scriu cu **Claude Sonnet 5.5**.

## 3. Conținutul (pasul 5)
```bash
cd scripts
npm install
cp .env.example .env      # completează SUPABASE_URL și SUPABASE_SERVICE_ROLE_KEY (Supabase → Project Settings → API)
npm run import            # urcă tot din continut/ în baza de date
```

## 4. Cele 42 de lecții lipsă (pasul 4)
```bash
npm run lessons           # completează și ANTHROPIC_API_KEY în scripts/.env
```
Scriptul scrie fiecare lecție cu Claude, o verifică automat și o pune în `continut/de-verificat/<id>.md`, ușor de citit.
Lecțiile **nu apar în aplicație** până nu le verifică un om care știe engleză foarte bine. După verificare:
```bash
npm run publish -- --lista        # ce așteaptă verificare
npm run publish -- a1-3 a1-4      # publică lecțiile verificate
```
Corecturile se fac în `continut/lectii-generate/<id>.json`, apoi `npm run import`.

## 5. Aplicația pe calculator
Legătura cu proiectul Supabase e deja în `app/.env` (adresa proiectului și cheia publică „publishable”).
```bash
cd app
npm install
npm run dev                  # deschide http://localhost:5173, legată de Supabase-ul real
```
`npm run dev:docker` folosește în continuare Supabase din Docker, pentru teste.

## Ce urmează (Faza 2)
Publicarea pe Vercel: proiect nou din GitHub, cu **Root Directory** = `app` și aceleași două variabile `VITE_SUPABASE_...`. Apoi domeniul și partea legală.
