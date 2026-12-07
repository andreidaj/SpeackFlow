# Conținutul

Tot conținutul e scos din cod în folderul `continut/`, ca JSON, gata de importat într-o bază de date.

## Formatul unei lecții (`lectii-scrise.json`)

```json
{
  "id": "a1-1",
  "lv": "A1",
  "title": "Salut, eu sunt…",
  "words":  [["hello", "salut"]],
  "sent":   [["Numele meu este Ana.", "My name is Ana"]],
  "gram":   { "name": "Verbul „to be”", "rule": "explicația regulii", "q": [["I ___ a student.", "am", ["am", "is", "are"], "de ce e corect (opțional)"]] },
  "listen": [["What is your name?", "My name is Dan.", ["I am fine.", "It is Monday."], "de ce (opțional)"]],
  "conv":   [["replica lui Max", "indiciu în română", ["cuvinte", "cheie"], "răspuns model"]]
}
```

Reguli:
- `words`: 8 cuvinte noi pe lecție.
- `sent`: 4 propoziții; engleza fără punctuație (se aranjează din cuvinte).
- `gram.q`: 4 exerciții; `___` marchează golul; al patrulea element e explicația „De ce?”.
- `listen`: 4 întrebări audio, cu 2 răspunsuri greșite dar plauzibile.
- `conv`: 4 replici pentru conversația cu Max.

## Stadiul conținutului

| Ce | Gata | Total |
|---|---|---|
| Lecții scrise complet | 6 (2 × A1, 2 × A2, 2 × B1) | 48 |
| Lecții de pregătit | 42 (inclusiv toate cele 12 de B2) | — |
| Provocări zilnice | 24 | ideal 365, câte una pe zi |
| Scenarii | 9 | — |
| Fraze de salvare | 17 | — |
| Propoziții de pronunție | 32 (8 pe nivel) | — |

Celelalte 42 de lecții le scrie acum Claude când le deschide cineva prima dată. Pentru lansare trebuie pregătite toate dinainte (vezi `CE-MAI-E-DE-FACUT.md`, pasul 4) și **verificate de un om** care știe engleză foarte bine: Claude greșește rar, dar într-o aplicație de învățat o greșeală în lecție se învață greșit.

## Cum adaugi conținut
1. Pentru o lecție nouă: adaugă o intrare în `catalog-lectii.json` (id, nivel, titlu, regula) și lecția completă în formatul de mai sus.
2. Pentru provocări, fraze, scenarii: adaugă un obiect nou în fișierul respectiv, cu aceleași câmpuri.
3. Păstrează diacriticele (ă, â, î, ș, ț) și verifică fiecare explicație „De ce?”.
