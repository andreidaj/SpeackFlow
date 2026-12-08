# Testează totul pe calculatorul tău, cu Docker

Așa încerci aplicația completă (conturi, bază de date, salvarea progresului, clasament, Claude) **fără să-ți faci încă niciun cont** pe Supabase sau Anthropic. Totul rulează pe calculatorul tău și nu costă nimic.

## O singură dată: ce instalezi
1. **Docker Desktop**: [docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop/). Pe Windows acceptă instalarea WSL 2 când ți-o cere, apoi repornește calculatorul. Deschide Docker Desktop și așteaptă să scrie „Engine running”.
2. **Node.js**, varianta LTS: [nodejs.org](https://nodejs.org).
3. **Git**: [git-scm.com](https://git-scm.com/download/win).

## O singură dată: descarci proiectul
Deschide **PowerShell** (caută „PowerShell” în meniul Start) și scrie:
```powershell
cd $HOME\Documents
git clone https://github.com/andreidaj/SpeackFlow.git
cd SpeackFlow
```
Până unești PR-ul, treci pe ramura cu codul nou: `git checkout claude/project-thread-9iyd1d`.

## De fiecare dată când vrei să testezi
Ai nevoie de **3 ferestre PowerShell**, toate în folderul `SpeackFlow`. Docker Desktop trebuie să fie deschis.

**Fereastra 1, baza de date** (prima dată durează 5–10 minute, descarcă tot ce trebuie):
```powershell
npx supabase start
```
Când termină, baza de date are deja tabelele și tot conținutul din `continut/`.

**Fereastra 2, serverul pentru Claude** (în mod de test):
```powershell
copy supabase\functions\.env.example supabase\functions\.env
npx supabase functions serve
```
(`copy` doar prima dată.) În modul de test, Claude răspunde cu texte de probă care încep cu „(test)”: vezi toate ecranele fără cheie API și fără costuri. La conversația cu Max, nota de test depinde doar de lungimea răspunsului (1-3 cuvinte = Rău, 4-6 = Bine, 7-11 = Foarte bine, 12+ = Excelent), ca să vezi toate notele; corecturile adevărate vin doar de la Claude.

**Fereastra 3, aplicația**:
```powershell
cd app
npm install
npm run dev:docker
```
(`npm install` doar prima dată.) Deschide **http://localhost:5173**.

## Ce poți încerca
- **Cont nou:** la „Cont nou” scrie un nume, orice email (de exemplu `eu@test.ro`) și o parolă de cel puțin 8 caractere, cu litere și cifre. Emailul de confirmare nu pleacă nicăieri: îl găsești la **http://localhost:54324**. Apasă linkul din el și contul pornește. Tot acolo vin și emailurile de la „Am uitat parola”.
  După ce faci `git pull` cu aceste schimbări, oprește și pornește din nou Supabase (`npx supabase stop`, apoi `npx supabase start`), ca să ia noile setări pentru parole.
- **Progresul în cont:** fă o lecție, apoi ieși și intră din nou. Progresul e tot acolo.
- **Clasamentul:** intră cu 2–3 emailuri diferite (din ferestre private) și fă câteva lecții. Apar toți în ligă.
- **Claude (de test):** conversația cu Max, Vorbește 60 de secunde, Scenarii, Articole. Limita e de 10 folosiri pe zi pe cont: o conversație, un scenariu, un articol sau o analiză de 60 s = 1 folosire; replicile din conversație și corectările din lecții nu consumă folosiri.
- **Baza de date:** o vezi la **http://localhost:54323** (Table Editor). Acolo vezi exact ce se salvează.

## Microfonul
Recunoașterea vocii merge în **Chrome, Edge și Safari** (nu în Firefox, Brave sau Opera) și doar pe o adresă sigură: **http://localhost:5173** pe calculator sau **https** pe telefon. Pe o adresă ca `http://192.168.1.58:5173` browserul blochează microfonul, iar aplicația îți spune asta. Chrome trimite sunetul la Google ca să-l transforme în text, deci ai nevoie și de internet.

## Pe telefon (în aceeași rețea Wi-Fi)
În fereastra 3, în loc de `npm run dev:docker`, pornește:
```powershell
npm run dev:telefon
```
Apare o adresă de forma **https://192.168.1.58:5173**. Deschide-o pe telefon, în Chrome sau Safari. Telefonul te avertizează că certificatul nu e de încredere (e un certificat de test, făcut pe calculatorul tău): apasă „Avansat” și „Continuă”. Pe https microfonul merge.
Dacă Windows întreabă de firewall, permite accesul în **rețele private**. Pe telefon fă-ți contul pe calculator, apoi intră cu email și parolă (linkul de confirmare din email duce la calculator).

## Cu Claude adevărat (opțional)
Când ai o cheie de la [console.anthropic.com](https://console.anthropic.com), deschide `supabase\functions\.env` și schimbă:
```
AI_MOCK=0
ANTHROPIC_API_KEY=cheia-ta
```
Apoi oprește fereastra 2 (Ctrl+C) și pornește din nou `npx supabase functions serve`. Fiecare cerere costă puțin; limita zilnică te protejează.

## Când termini
```powershell
npx supabase stop
```
Datele rămân salvate pentru data viitoare. Ca să pornești de la zero: `npx supabase db reset`.

## Dacă ceva nu merge
- „Cannot connect to the Docker daemon”: Docker Desktop nu e pornit.
- Porturile 54321–54324 sau 5173 sunt ocupate: închide alte programe care le folosesc sau repornește calculatorul.
- Microfonul scrie „Te ascult…” dar nu apare nimic: verifică în Windows (Setări → Sunet → Intrare) că e ales microfonul bun și că browserul are voie la microfon (lacătul de lângă adresă).
- Ai schimbat ceva în `continut/`: rulează `node scripts/make-seed.mjs`, apoi `npx supabase db reset`.
