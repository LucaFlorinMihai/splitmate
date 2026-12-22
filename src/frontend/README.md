# Interfața SplitMate

React 19, React Router 6, Create React App. Pornirea este descrisă în [README-ul principal](../../README.md).

| Folder | Ce conține |
| --- | --- |
| `src/pages` | câte un fișier pentru fiecare pagină |
| `src/dashboard` | secțiunile și ferestrele din aplicație |
| `src/components` | piese refolosite: avatare, bara împărțită, câmpuri, fereastra modală |
| `src/table` | masa de pe prima pagină și ilustrațiile ei SVG |
| `src/api.js` | toate apelurile către API |
| `src/session.js` | sesiunea salvată în browser |
| `src/format.js` | sume, date, plural și împărțirea egală |

## Reguli de design

Tema este masa de după cină, văzută de sus.

- **Vișiniul** (`.cloth`) este fața de masă: prima pagină, balanța și autentificarea. În rest, doar butonul principal.
- **Culorile vii aparțin oamenilor** (`data-tone`), pe avatare și linii subțiri, niciodată pe fundaluri mari. Ordinea lor
  a fost verificată pentru daltonism, iar numele sau inițiala apare mereu lângă culoare.
- **Fiecare grup are țesătura lui** (`data-cloth`), aleasă după id.
- **Categoriile sunt ghicite din descriere** (`src/dashboard/categories.js`). Pentru o categorie nouă, adaugă cuvinte acolo.
- Font: Familjen Grotesk. Sometype Mono apare doar pe bonuri. Iconițe: Phosphor, varianta duotone.
- Culorile, mărimile și umbrele sunt definite la începutul `src/index.css`.
