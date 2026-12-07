# SpeakFlow

Aplicație pentru tineri care vor să învețe engleza ușor și să nu se mai blocheze când vorbesc: vocabular, legarea cuvintelor, gramatică, ascultare și conversație, pe nivelul fiecăruia (A1 → B2).

> **Stadiu:** aplicația React e în `app/`, baza de date în `supabase/`, scripturile în `scripts/`. Test pe calculator, cu Docker: [`docs/TEST-LOCAL.md`](docs/TEST-LOCAL.md). Lansarea reală: [`docs/PORNIRE.md`](docs/PORNIRE.md).
>
> Înainte: prototip funcțional. Merge online, în browser și pe telefon, găzduit de Claude. Ca să devină o aplicație publică (domeniu propriu, conturi pentru oricine, magazinele de aplicații) urmează pașii din [`docs/CE-MAI-E-DE-FACUT.md`](docs/CE-MAI-E-DE-FACUT.md).

## Ce găsești în folder

```
speakflow/
├── README.md                     ← fișierul ăsta
├── prototip/
│   └── index.html                ← toată aplicația de acum, într-un singur fișier
├── continut/                     ← conținutul, scos din cod, gata de mutat într-o bază de date
│   ├── catalog-lectii.json       ← cele 48 de lecții (nivel, titlu, regula de gramatică)
│   ├── lectii-scrise.json        ← cele 6 lecții scrise complet
│   ├── explicatii.json           ← explicațiile „De ce?” pentru gramatică și audio
│   ├── test-nivel.json           ← testul de plasare (8 întrebări)
│   ├── niveluri.json             ← niveluri și reguli de dificultate
│   ├── provocari-zilnice.json    ← 24 de provocări ale zilei
│   ├── fraze-de-salvare.json     ← 17 expresii pentru când te blochezi
│   ├── subiecte-vorbit.json      ← subiecte pentru „Vorbește 60 de secunde”
│   ├── propozitii-pronuntie.json ← propoziții pentru pronunție, pe niveluri
│   ├── scenarii.json             ← 9 scenarii din viața reală
│   ├── insigne.json              ← 14 insigne
│   ├── interese.json             ← lista de interese
│   └── articol-exersare.json     ← articolul IT de rezervă
└── docs/
    ├── FUNCTII.md                ← tot ce face aplicația acum
    ├── ARHITECTURA.md            ← cum e construit prototipul și ce îl înlocuiește în aplicația reală
    ├── CONTINUT.md               ← formatul lecțiilor și cum adaugi conținut
    └── CE-MAI-E-DE-FACUT.md      ← planul până la lansare, pas cu pas
```

## Cum îl deschizi

Prototipul folosește funcții oferite de Claude (cont, salvare, Claude care scrie lecții, microfon). De aceea merge complet doar la linkul lui de pe claude.ai.

Dacă deschizi `prototip/index.html` direct pe calculator, merge în modul „fără cont”: cele 6 lecții scrise, testul de nivel, provocările, frazele de salvare, cartonașele, evoluția și articolul de rezervă. Lecțiile noi, articolele, corectările, scenariile și microfonul au nevoie de Claude.

## Pe scurt, ce urmează

1. Mutăm prototipul într-un proiect web adevărat (React + Vite).
2. Adăugăm conturi și bază de date proprii (Supabase).
3. Legăm API-ul Claude printr-un server, cu cheia ascunsă.
4. Pregătim toate cele 48 de lecții dinainte.
5. Publicăm pe un domeniu propriu (Vercel).
6. Ambalăm pentru Android și iPhone (Capacitor) și publicăm în magazine.

Detalii, costuri și ordinea exactă: [`docs/CE-MAI-E-DE-FACUT.md`](docs/CE-MAI-E-DE-FACUT.md).
