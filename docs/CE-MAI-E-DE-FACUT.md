# Ce mai e de făcut până la lansare

Scopul: o aplicație publică, pe domeniul tău, în care oricine își face cont, care merge pe web, pe Android și pe iPhone. **Fără mod offline:** aplicația merge doar cu internet.

## Varianta recomandată de tehnologii

| Parte | Alegere | De ce |
|---|---|---|
| Aplicația | **React + Vite** (TypeScript) | populară, ușor de găsit ajutor, se ambalează ușor pentru telefon |
| Conturi + bază de date | **Supabase** | autentificare (email, Google, Apple) și Postgres într-un singur loc; plan gratuit la început |
| Server pentru Claude | **Supabase Edge Functions** (sau Vercel Functions) | ține cheia API ascunsă și limitează abuzurile |
| Inteligența artificială | **API-ul Claude** (Anthropic) | aceeași calitate ca în prototip; plătești după folosire |
| Găzduire web | **Vercel** | publicare automată din GitHub, domeniu propriu, plan gratuit la început |
| Telefon | **Capacitor** | același cod devine aplicație de Android și iPhone |
| Notificări | **Firebase Cloud Messaging** | notificare zilnică pe telefon |
| Microfon | **Web Speech API** sau un serviciu de transcriere | vorbit liber, pronunție, scenarii |

## Pașii, în ordine

### Faza 1 · Fundația (aplicația web cu conturi)
- [x] **1. Proiect nou React + Vite, pus pe GitHub.** Mutăm paginile din prototip în componente (Acasă, Lecții, Vorbește, Exersează, Articole, Evoluție, Clasament, Profil) și păstrăm designul.
- [ ] **2. Supabase:** *(codul e gata în `supabase/`; rămâne de creat proiectul, vezi [`PORNIRE.md`](PORNIRE.md))* proiect nou, autentificare cu email și Google, tabele pentru utilizatori, progres, greșeli, lecții, clasament, cu reguli de acces (fiecare își vede doar datele lui).
- [ ] **3. Server pentru Claude:** *(codul e gata în `supabase/functions/`; rămâne cheia API și publicarea)* funcții separate pentru corectare, articole, analiza vorbitului și scenarii. Limită de cereri pe utilizator pe zi, ca să controlezi costul.
- [ ] **4. Pregătirea lecțiilor:** *(scriptul e gata: `scripts/generate-lessons.mjs`)* un script care scrie cele 42 de lecții lipsă după `continut/catalog-lectii.json`, le salvează în baza de date și le trimite la verificare. Apoi lecțiile se deschid instant, fără Claude.
- [ ] **5. Importul conținutului** *(scriptul e gata: `scripts/import-content.mjs`)* din folderul `continut/` în baza de date.

### Faza 2 · Lansarea pe web
- [ ] **6. Domeniul**, de exemplu `vorbesteliber.ro`, cumpărat de la un registrar și legat la Vercel.
- [ ] **7. Publicare pe Vercel**, cu actualizare automată la fiecare modificare pe GitHub.
- [ ] **8. Partea legală:** politică de confidențialitate, termeni, acord pentru cookie-uri, respectarea GDPR. Pentru utilizatorii minori: acordul părinților sub vârsta cerută în România (de verificat exact).
- [ ] **9. Testare cu 5–10 tineri reali**: unde se blochează, ce nu înțeleg, ce le place.

### Faza 3 · Aplicațiile de telefon
- [ ] **10. Capacitor:** ambalăm aplicația web pentru Android și iPhone.
- [ ] **11. Microfonul nativ** pe telefon (pluginul de recunoaștere a vocii din Capacitor).
- [ ] **12. Notificarea zilnică** prin Firebase, la ora aleasă de fiecare utilizator în Profil.
- [ ] **13. Google Play:** cont de dezvoltator (taxă unică de 25 USD), fișa aplicației, capturi, testare închisă.
- [ ] **14. App Store:** Apple Developer Program (99 USD pe an), necesită un Mac pentru construirea aplicației de iPhone, plus verificarea Apple.

### Faza 4 · După lansare
- [ ] **15. Statistici** de folosire (câți revin a doua zi, unde renunță), fără date personale inutile.
- [ ] **16. Mai mult conținut:** 365 de provocări zilnice, mai multe scenarii, lecții pentru interese.
- [ ] **17. Plăți, dacă vrei:** variantă gratuită + abonament pentru funcțiile cu Claude, ca să acoperi costurile.

## Costuri

| Ce | Cost |
|---|---|
| Domeniu | câțiva euro sau câteva zeci de lei pe an, după registrar |
| Vercel, Supabase, Firebase | gratuit la început; plan plătit când crește numărul de utilizatori |
| API-ul Claude | după folosire; cel mai mare cost, crește cu utilizatorii. Se ține jos pregătind lecțiile o singură dată și limitând cererile zilnice |
| Google Play | 25 USD, o singură dată |
| Apple App Store | 99 USD pe an |

Prețurile exacte pentru Claude, Vercel și Supabase se verifică pe site-urile lor înainte de lansare; se schimbă des.

## Ce ai nevoie să faci tu (nu se poate face în locul tău)
- Să-ți faci conturile: GitHub, Supabase, Vercel, Anthropic (pentru API), Google Play, Apple Developer.
- Să plătești domeniul și taxele magazinelor.
- Să alegi numele final și să verifici că domeniul e liber.
- Să găsești pe cineva care verifică lecțiile de engleză.
- Să găsești primii utilizatori pentru testare.

## Cum continuăm
Cel mai simplu e să lucrăm în **Claude Code**, direct pe calculatorul tău: pornim de la folderul ăsta, facem pașii 1–5, și îți explic fiecare pas pe măsură ce îl facem.
