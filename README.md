# SplitMate

SplitMate is a web app for splitting shared expenses with friends, flatmates and travel groups.
You record who paid and who took part, and it keeps track of who owes whom, down to the cent.

![SplitMate home page: a dinner table with a receipt that shows what each person owes](docs/screenshots/home.jpg)

The interface is in Romanian and amounts are in lei (RON).

## Features

- **Groups and friends.** Add friends by email and organise expenses by flat, trip or night out.
- **Equal or per-item splits.** Divide a bill evenly, or assign each item on the receipt to the people who had it.
- **Receipt scanning.** Upload a photo and Tesseract OCR suggests the items and prices for you to review.
- **Balances.** See what each person owes you and what you owe them, as one net amount per person.
- **Settling up.** Mark debts as paid, look them up in the history, or undo a payment.
- **Monthly overview.** Your share of the last six months, broken down by category.
- **Desktop and mobile layouts.**

| Expenses and balance | Splitting a receipt by item |
| --- | --- |
| ![Expenses page with the balance, expense list and monthly chart](docs/screenshots/expenses.jpg) | ![Dialog where each receipt item is assigned to people](docs/screenshots/split-by-item.jpg) |

![Groups page with three groups](docs/screenshots/groups.jpg)

## Tech stack

| Part | Technologies |
| --- | --- |
| API | ASP.NET Core 8, Entity Framework Core 8, SQL Server, Tesseract OCR, Swagger |
| Web app | React 19, React Router 6, Create React App, plain CSS |
| Tests | xUnit, React Testing Library |

## Getting started

### Prerequisites

- Windows. The default setup uses SQL Server LocalDB, which only runs there.
- [.NET SDK](https://dotnet.microsoft.com/download) 8 or later, with the .NET 8 runtime
- [Node.js](https://nodejs.org/) LTS
- [SQL Server Express LocalDB](https://learn.microsoft.com/sql/database-engine/configure-windows/sql-server-express-localdb),
  also included in the Visual Studio 2022 workload "ASP.NET and web development"

### 1. Clone the repository

```bash
git clone https://github.com/LucaFlorinMihai/splitmate.git
cd splitmate
```

### 2. Start the API

```bash
cd src/Splitmate
dotnet run --launch-profile http
```

On first run the API creates the `SplitmateDb` database and its tables. It listens on `http://localhost:7252`, with
Swagger UI at `http://localhost:7252/swagger`.

### 3. Start the web app

In a second terminal, from the repository root:

```bash
cd src/frontend
npm install
npm start
```

Open `http://localhost:3000` and create an account.

### 4. Load sample data (optional)

Once the API has started at least once, run this from the repository root:

```bash
sqlcmd -E -S "(localdb)\MSSQLLocalDB" -i database/Splitmate_DB_Setup.sql
```

You can also run the script in SQL Server Management Studio. It only adds data, and does nothing if the sample
accounts already exist.

| Email | Password |
| --- | --- |
| `andrei@example.com` | `parola_secreta_1` |
| `elena@example.com` | `parola_secreta_2` |
| `cristi@example.com` | `parola_secreta_3` |

These accounts are for local use only. Do not load them into a public deployment.

## Running the tests

From the repository root:

```bash
dotnet test tests/Splitmate.Tests
```

```bash
cd src/frontend
npm test
```

The API tests use an in-memory database, so they never touch your local data.

## Project structure

```text
src/Splitmate/          ASP.NET Core API: controllers, services, models, EF Core migrations
src/frontend/           React app
tests/Splitmate.Tests/  API and unit tests
database/               Sample data and helper SQL scripts
docs/screenshots/       Images used in this README
```

## How it works

- **Rounding.** Amounts are split in whole cents. Leftover cents go one each to the first participants, so the shares
  always add up to the exact total.
- **Privacy.** You only see your own groups, their expenses and the debts you are part of.
- **Editing.** Once one of its debts has been paid, an expense can no longer be deleted or have its amount changed.
- **Deleting groups.** A group can only be deleted when it has no unpaid debts.
- **Categories.** They are guessed from the expense description with Romanian keywords, and are not stored in the
  database.
- **Receipt scanning.** It uses the English Tesseract model and accepts JPG, PNG, BMP and TIFF files up to 10 MB.
  Results depend on the photo, so check them before saving.

## API

All endpoints are under `/api`. Everything except registration and login needs an `Authorization: Bearer <token>`
header. The token comes from the login response and is valid for 7 days. Passwords are stored as hashes.

| Route | Purpose |
| --- | --- |
| `/api/User` | Registration, login, profile and password |
| `/api/Friends` | List, add and remove friends |
| `/api/Group` | Groups and their members |
| `/api/Expense` | Expenses, including itemised receipts |
| `/api/Debt` | Debts, balance summary, payments and history |
| `/api/Ocr/scan` | Read the items from a receipt photo |

`GET /health` reports whether the service is up and needs no token. The full reference is in Swagger UI, which is
available in development only.

## Configuration

Local development needs no configuration. For a deployment, set these values:

| Where | Variable | Value |
| --- | --- | --- |
| API | `ConnectionStrings__DefaultConnection` | SQL Server connection string |
| API | `Cors__AllowedOrigins__0` | Address of the web app, such as `https://app.example.com` |
| Web app, at build time | `REACT_APP_API_BASE_URL` | Address of the API, such as `https://api.example.com/api` |

Keep connection strings in environment variables or a secret store, never in the repository.

The API applies pending migrations when it starts. To add one, install the
[EF Core tools](https://learn.microsoft.com/ef/core/cli/dotnet), then run this from `src/Splitmate`:

```bash
dotnet ef migrations add MigrationName
```

## Troubleshooting

| Problem | What to do |
| --- | --- |
| The app says "Serverul nu răspunde" (the server is not responding) | Check that the API is running on `http://localhost:7252`. |
| CORS error in the browser console | Add the web app's address to `Cors:AllowedOrigins`. |
| `There is already an object named 'Debts'` when the API starts | The tables come from an old version of the SQL script. If you do not need the data, drop `SplitmateDb` and restart the API. |
| Port 3000 or 7252 is in use | Stop the process that is using it. |
