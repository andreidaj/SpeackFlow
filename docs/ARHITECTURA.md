# Arhitectura prototipului

## Un singur fișier
`prototip/index.html` (~1.100 de linii) conține:
- **CSS:** temă, efect de sticlă, cub 3D, animații, varianta pentru telefon.
- **HTML:** scheletul: meniul lateral, bara de jos, zona de conținut, notificările.
- **JavaScript:** toată logica, scrisă fără framework. Fiecare pagină e o funcție care desenează conținutul (`home()`, `lessons()`, `speakHub()`, `practice()`, `articles()`, `progress()`, `league()`, `profile()`), iar navigarea se face prin `#nume-pagina` în adresă.

## Starea utilizatorului (obiectul `S`)
Tot progresul unui utilizator stă într-un singur obiect:

| Câmp | Ce ține |
|---|---|
| `level`, `mins`, `interests` | nivelul, minutele pe zi, interesele |
| `done`, `stars` | lecții terminate și stele pe lecție |
| `learned` | cuvinte învățate (engleză → română) |
| `srs` | repetarea la intervale: pentru fiecare cuvânt, cutia (0–5) și data următoarei repetări |
| `sessions` | istoricul lecțiilor și articolelor, cu scor pe categorii |
| `mist` | greșelile, cu explicația „De ce?” și dacă au fost corectate |
| `days` | minute învățate pe zi |
| `xp`, `xpw`, `badges` | puncte, puncte pe săptămână, insigne |
| `articles`, `speak`, `scen`, `pron`, `rescue`, `chal` | contoare pentru articole, vorbit, scenarii, pronunție, fraze, provocări |

Se salvează în browser și, cu cont, în baza de date (`data/users/<id>/state`).

## Ce oferă acum Claude și ce îl înlocuiește în aplicația reală

| Funcție în prototip | Ce face | În aplicația reală |
|---|---|---|
| `claude.use("user")` | contul și numele utilizatorului | **Supabase Auth** (email, Google, Apple) |
| `claude.use("db")` | salvarea progresului, lecțiile generate, clasamentul | **Supabase Postgres**, cu reguli de acces pe rând (RLS) |
| `claude.use("sample")` | Claude scrie lecții și articole, corectează răspunsuri, joacă scenarii | **API-ul Claude** apelat dintr-un server (Supabase Edge Functions sau Vercel Functions); cheia nu ajunge niciodată în aplicație |
| `claude.use("dictation")` | microfon → text | **Web Speech API** în browser sau un serviciu de transcriere apelat din server |
| `speechSynthesis` | citește cu voce cuvinte și întrebări | rămâne la fel, sau o voce de calitate printr-un serviciu text-to-speech |
| `claude.use("desktop")` | instalare pe calculator | nu mai e nevoie: aplicația web se instalează din browser, iar pe telefon vine din magazine |
| Sarcina programată din Claude | notificarea zilnică | **notificări push** (Firebase Cloud Messaging), programate din server |

## Unde apelează aplicația Claude (de mutat pe server)
1. `lessonPrompt()` / `ensure()`: scrie o lecție nouă după catalog. Se înlocuiește cu un script care pregătește toate lecțiile o singură dată.
2. `newArticle()`: articol IT pe nivel și subiect.
3. `evalAnswer()`: corectează un răspuns liber (conversație, articol).
4. `analyze60()`: analizează vorbitul de 60 de secunde.
5. `scenPlay()`: joacă un scenariu, tură cu tură, și dă nota finală.

Toate cer răspuns în JSON. Rezultatul e verificat și curățat de caractere periculoase înainte de afișare (`cleanLesson()`, `cleanArticle()`, `clean()`).
