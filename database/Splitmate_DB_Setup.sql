-- =============================================
-- Date demo pentru SplitMate
--
-- Tabelele NU se creează aici: le creează API-ul la prima pornire (migrări EF Core).
-- Ordinea corectă: 1) pornește API-ul o dată, 2) rulează acest script.
--
-- Scriptul doar adaugă date. Dacă datele demo există deja, nu face nimic.
-- Parolele sunt în clar doar până la primul login, când API-ul le salvează ca hash.
-- =============================================
USE SplitmateDb;

SET NOCOUNT ON;
SET XACT_ABORT ON;
SET QUOTED_IDENTIFIER ON;

IF OBJECT_ID(N'dbo.Users') IS NULL OR COL_LENGTH(N'dbo.Debts', N'IsPaid') IS NULL
BEGIN
    RAISERROR(N'Tabelele lipsesc sau sunt vechi. Pornește întâi API-ul, apoi rulează din nou scriptul.', 16, 1);
    RETURN;
END;

IF EXISTS (SELECT 1 FROM Users WHERE Email IN (N'andrei@example.com', N'elena@example.com', N'cristi@example.com')
                                  OR Username IN (N'Andrei Demo', N'Elena Demo', N'Cristi Demo'))
BEGIN
    PRINT N'Datele demo există deja.';
    RETURN;
END;

BEGIN TRANSACTION;

DECLARE @andrei INT, @elena INT, @cristi INT, @apartament INT, @munte INT, @cheltuiala INT;

INSERT INTO Users (Username, Email, Password) VALUES (N'Andrei Demo', N'andrei@example.com', N'parola_secreta_1');
SET @andrei = SCOPE_IDENTITY();
INSERT INTO Users (Username, Email, Password) VALUES (N'Elena Demo', N'elena@example.com', N'parola_secreta_2');
SET @elena = SCOPE_IDENTITY();
INSERT INTO Users (Username, Email, Password) VALUES (N'Cristi Demo', N'cristi@example.com', N'parola_secreta_3');
SET @cristi = SCOPE_IDENTITY();

-- Prietenia se salvează în ambele sensuri, la fel ca în API.
INSERT INTO Friends (UserId, FriendId) VALUES
    (@andrei, @elena), (@elena, @andrei),
    (@elena, @cristi), (@cristi, @elena),
    (@cristi, @andrei), (@andrei, @cristi);

INSERT INTO Groups (GroupName) VALUES (N'Colocatari Ap 24');
SET @apartament = SCOPE_IDENTITY();
INSERT INTO Groups (GroupName) VALUES (N'Ieșire la munte');
SET @munte = SCOPE_IDENTITY();

INSERT INTO GroupMembers (GroupId, UserId) VALUES
    (@apartament, @andrei), (@apartament, @elena),
    (@munte, @andrei), (@munte, @elena), (@munte, @cristi);

-- 450,00 împărțit la 2
INSERT INTO Expenses (Amount, Date, Description, PayerId, GroupId)
VALUES (450.00, DATEADD(DAY, -12, SYSUTCDATETIME()), N'Factura de curent', @andrei, @apartament);
SET @cheltuiala = SCOPE_IDENTITY();
INSERT INTO Debts (Amount, FromUserId, ToUserId, ExpenseId, IsPaid) VALUES
    (225.00, @elena, @andrei, @cheltuiala, 0);

-- 120,00 împărțit la 3
INSERT INTO Expenses (Amount, Date, Description, PayerId, GroupId)
VALUES (120.00, DATEADD(DAY, -3, SYSUTCDATETIME()), N'Bilete la castel', @elena, @munte);
SET @cheltuiala = SCOPE_IDENTITY();
INSERT INTO Debts (Amount, FromUserId, ToUserId, ExpenseId, IsPaid) VALUES
    (40.00, @andrei, @elena, @cheltuiala, 0),
    (40.00, @cristi, @elena, @cheltuiala, 0);

-- 35,50 împărțit la 3: 11,84 + 11,83 + 11,83. Andrei și-a achitat deja partea.
INSERT INTO Expenses (Amount, Date, Description, PayerId, GroupId)
VALUES (35.50, DATEADD(DAY, -2, SYSUTCDATETIME()), N'Cafele la benzinărie', @cristi, @munte);
SET @cheltuiala = SCOPE_IDENTITY();
INSERT INTO Debts (Amount, FromUserId, ToUserId, ExpenseId, IsPaid, PaidAt) VALUES
    (11.84, @andrei, @cristi, @cheltuiala, 1, DATEADD(DAY, -1, SYSUTCDATETIME())),
    (11.83, @elena, @cristi, @cheltuiala, 0, NULL);

COMMIT TRANSACTION;

PRINT N'Date demo adăugate. Intră în aplicație cu andrei@example.com și parola parola_secreta_1.';
