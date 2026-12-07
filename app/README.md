# SpeakFlow · aplicația web (React + Vite + TypeScript)

Prototipul din `../prototip/index.html`, mutat în componente React, cu același design.

## Pornire pe calculator
```bash
cd app
npm install
npm run dev        # http://localhost:5173
npm run build      # varianta finală, în app/dist
```

Fără setări în plus, aplicația merge în modul „fără cont”: cele 6 lecții scrise, testul de nivel, provocările,
frazele de salvare, cartonașele, pronunția (în Chrome, Edge, Safari) și articolul de rezervă.

## Unde e fiecare lucru
| Folder | Ce conține |
|---|---|
| `src/pages/` | paginile: Acasă, Lecții, Vorbește, Exersează, Articole IT, Evoluție, Clasament, Profil, pornirea și intrarea în cont |
| `src/lesson/` | lecția în 5 etape, recapitularea la intervale și repetarea greșelilor |
| `src/state/` | progresul utilizatorului (obiectul `S` din prototip), XP, insigne, niveluri |
| `src/content/` | conținutul din `../continut/` (sau din baza de date, când e configurată) |
| `src/ai/` | cererile către Claude, care trec prin server |
| `src/styles.css` | stilurile prototipului, neschimbate |
