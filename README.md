# SplitMate

Aplicație pentru împărțirea cheltuielilor între prieteni, colegi de apartament și grupuri de vacanță.
Notezi cine a plătit și cine participă, iar aplicația ține minte cine cui are de dat.

- `src/Splitmate`: API în ASP.NET Core 8, Entity Framework Core, SQL Server
- `src/frontend`: interfața în React
- `tests/Splitmate.Tests`: teste automate pentru API (xUnit)
- `database`: date demo și interogări utile

## Pornire locală

Ai nevoie de .NET 8 SDK (sau mai nou), Node.js LTS și SQL Server LocalDB, care vine cu Visual Studio 2022
(workload-ul `ASP.NET and web development`).

### 1. API-ul

```bash
cd src/Splitmate
dotnet run --launch-profile http
```

Sau deschide `src/Splitmate/SplitmateAPI.sln` în Visual Studio și apasă `F5`.

La prima pornire, API-ul creează singur baza `SplitmateDb` și tabelele, iar la următoarele aplică migrările noi.
Nu trebuie rulat niciun script înainte. API-ul răspunde pe `http://localhost:7252`, iar Swagger pe
`http://localhost:7252/swagger`.

### 2. Interfața

În alt terminal:

```bash
cd src/frontend
npm install
npm start
```

Se deschide pe `http://localhost:3000`. API-ul și interfața trebuie să ruleze în același timp.

### 3. Date demo (opțional)

După ce API-ul a pornit cel puțin o dată, rulează `database/Splitmate_DB_Setup.sql` în SSMS, conectat la
`(localdb)\MSSQLLocalDB`. Scriptul doar adaugă date, nu șterge nimic. Apoi intră în cont cu:

| Email | Parolă |
| --- | --- |
| `andrei@example.com` | `parola_secreta_1` |
| `elena@example.com` | `parola_secreta_2` |
| `cristi@example.com` | `parola_secreta_3` |

## Teste

```bash
cd tests/Splitmate.Tests
dotnet test
```

```bash
cd src/frontend
npm test
```

Testele API folosesc o bază de date în memorie, deci nu ating datele reale.

## Reguli de funcționare

- **Cont.** Toate rutele, în afară de înregistrare, login și `/health`, cer antetul `Authorization: Bearer <token>`.
  Token-ul vine din răspunsul de la login și este valabil 7 zile. În Swagger se pune la butonul „Authorize”.
- **Vizibilitate.** Fiecare vede doar grupurile lui, cheltuielile din ele și datoriile în care apare.
  Prietenii se adaugă după email.
- **Împărțire.** Suma se împarte egal, în bani întregi. Banii rămași merg câte unul la primii participanți, deci
  părțile adunate dau mereu exact suma. Un bon se poate împărți și pe produse.
- **Modificare.** Dacă schimbi suma unei cheltuieli, participanții rămân aceiași. Suma nu se mai poate schimba după
  ce o parte din datorii au fost achitate.
- **Achitare.** O datorie achitată trece în Istoric, de unde achitarea poate fi anulată.
- **Ștergere.** Un grup se poate șterge doar dacă nu are datorii neachitate.

## Configurare în Azure

API (App Service, Configuration):

| Variabilă | Valoare |
| --- | --- |
| `ConnectionStrings__DefaultConnection` | connection string-ul Azure SQL |
| `Cors__AllowedOrigins__0` | adresa interfeței, de exemplu `https://your-frontend.azurestaticapps.net` |

`Cors__AllowedOrigins__0` este obligatoriu: API-ul refuză cererile din browser venite de la alte adrese.

Interfața (la build): `REACT_APP_API_BASE_URL=https://<api-app>.azurewebsites.net/api`

## Migrări

API-ul aplică migrările la pornire. Pentru o migrare nouă:

```bash
cd src/Splitmate
dotnet ef migrations add NumeMigrare
```

Dacă baza este mai veche decât migrarea `StabilizeConstraintsAndExpensePayer`, rulează întâi
`database/Precheck_StabilizeConstraintsAndExpensePayer.sql` și rezolvă duplicatele de email sau nume.

## Probleme frecvente

- **„Serverul nu răspunde” în interfață**: API-ul nu rulează pe `http://localhost:7252`.
- **Eroare CORS în consola browserului**: adresa interfeței lipsește din `Cors:AllowedOrigins`.
- **`There is already an object named 'Debts'` la pornirea API-ului**: tabelele au fost create cu versiunea veche a
  scriptului SQL. Dacă nu ai date de păstrat, șterge baza `SplitmateDb` și pornește din nou API-ul.
- **`Cannot find module ... react-scripts.js`**: calea proiectului conține `&`, care strică scurtăturile npm pe Windows. Scripturile din
  `package.json` evită problema, deci folosește `npm start`, nu `npx react-scripts start`.
- **Portul 3000 sau 7252 este ocupat**: oprește procesul care îl folosește.
