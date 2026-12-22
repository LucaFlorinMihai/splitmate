using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SplitmateAPI.Data;
using SplitmateAPI.Models;
using SplitmateAPI.Services;

namespace SplitmateAPI.Controllers
{
    public class ExpenseController : ApiControllerBase
    {
        private const int MaxDescriptionLength = 200;
        private const string InvalidAmount = "Suma trebuie să fie între 0,01 și 1.000.000 lei.";

        private readonly SplitmateDbContext _context;

        public ExpenseController(SplitmateDbContext context)
        {
            _context = context;
        }

        /// <summary>Cheltuielile plătite de utilizator, din grupurile lui sau la care are o parte.</summary>
        [HttpGet]
        public async Task<IActionResult> GetExpenses()
        {
            var visible = VisibleExpenses();
            var expenses = await visible.OrderByDescending(e => e.Date).ThenByDescending(e => e.Id).ToListAsync();
            var debts = await _context.Debts
                .Where(d => visible.Select(e => e.Id).Contains(d.ExpenseId))
                .ToListAsync();
            var debtsByExpense = debts.ToLookup(d => d.ExpenseId);

            return Ok(expenses.Select(e => ToDto(e, debtsByExpense[e.Id].ToList())));
        }

        [HttpPost]
        public async Task<IActionResult> AddExpense(CreateExpenseRequest request)
        {
            var amount = ExpenseSplitter.Round(request.Amount);
            if (!ExpenseSplitter.IsValidAmount(amount))
            {
                return Invalid(InvalidAmount);
            }

            var description = request.Description.Trim();
            if (description.Length == 0)
            {
                return Invalid("Scrie pentru ce a fost cheltuiala.");
            }

            if (description.Length > MaxDescriptionLength)
            {
                return Invalid($"Descrierea poate avea cel mult {MaxDescriptionLength} de caractere.");
            }

            var payerId = request.PayerId ?? CurrentUserId;
            var participants = new List<int>();

            if (request.GroupId > 0)
            {
                var memberIds = await MemberIds(request.GroupId);
                var error = CheckMembership(memberIds, payerId);
                if (error != null)
                {
                    return Invalid(error);
                }

                participants = request.ParticipantUserIds ?? memberIds;
                if (participants.Count == 0)
                {
                    return Invalid("Alege cel puțin o persoană care participă la cheltuială.");
                }

                if (participants.Except(memberIds).Any())
                {
                    return Invalid("Toți participanții trebuie să fie membri în grup.");
                }
            }
            else if (payerId != CurrentUserId)
            {
                return Invalid("O cheltuială fără grup poate fi plătită doar de tine.");
            }

            var expense = new Expense
            {
                Amount = amount,
                Date = request.Date ?? DateTime.UtcNow,
                Description = description,
                PayerId = payerId,
                GroupId = Math.Max(request.GroupId, 0)
            };

            await SaveWithDebts(new List<(Expense, List<int>)> { (expense, participants) });
            return Ok(new { expense.Id });
        }

        /// <summary>Bon împărțit pe produse: fiecare produs devine o cheltuială cu participanții ei.</summary>
        [HttpPost("itemized-receipt")]
        public async Task<IActionResult> AddItemizedReceipt(ItemizedReceiptRequest request)
        {
            var payerId = request.PayerId ?? CurrentUserId;
            var memberIds = await MemberIds(request.GroupId);
            var error = CheckMembership(memberIds, payerId);
            if (error != null)
            {
                return Invalid(error);
            }

            if (request.Items.Count == 0)
            {
                return Invalid("Adaugă cel puțin un produs de pe bon.");
            }

            var date = request.Date ?? DateTime.UtcNow;
            var entries = new List<(Expense, List<int>)>();
            foreach (var item in request.Items)
            {
                var description = item.Description.Trim();
                if (description.Length == 0 || description.Length > MaxDescriptionLength)
                {
                    return Invalid($"Fiecare produs are nevoie de un nume de cel mult {MaxDescriptionLength} de caractere.");
                }

                var amount = ExpenseSplitter.Round(item.Amount);
                if (!ExpenseSplitter.IsValidAmount(amount))
                {
                    return Invalid($"{description}: {char.ToLower(InvalidAmount[0])}{InvalidAmount[1..]}");
                }

                if (item.ConsumerUserIds.Count == 0)
                {
                    return Invalid($"Alege cine a consumat: {description}.");
                }

                if (item.ConsumerUserIds.Except(memberIds).Any())
                {
                    return Invalid($"{description}: toți cei care au consumat trebuie să fie membri în grup.");
                }

                entries.Add((new Expense
                {
                    Amount = amount,
                    Date = date,
                    Description = description,
                    PayerId = payerId,
                    GroupId = request.GroupId
                }, item.ConsumerUserIds));
            }

            await SaveWithDebts(entries);
            return Ok(new { saved = entries.Count });
        }

        /// <summary>
        /// Schimbă descrierea sau suma. La schimbarea sumei, participanții rămân aceiași
        /// și se recalculează doar părțile lor.
        /// </summary>
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateExpense(int id, UpdateExpenseRequest request)
        {
            var expense = await EditableExpenses().FirstOrDefaultAsync(e => e.Id == id);
            if (expense == null)
            {
                return Missing("Cheltuiala nu a fost găsită.");
            }

            var description = request.Description?.Trim();
            if (!string.IsNullOrEmpty(description))
            {
                if (description.Length > MaxDescriptionLength)
                {
                    return Invalid($"Descrierea poate avea cel mult {MaxDescriptionLength} de caractere.");
                }

                expense.Description = description;
            }

            if (request.Amount.HasValue)
            {
                var amount = ExpenseSplitter.Round(request.Amount.Value);
                if (!ExpenseSplitter.IsValidAmount(amount))
                {
                    return Invalid(InvalidAmount);
                }

                if (amount != expense.Amount)
                {
                    var debts = await _context.Debts.Where(d => d.ExpenseId == id).ToListAsync();
                    if (debts.Any(d => d.IsPaid))
                    {
                        return Invalid("Suma nu se mai poate schimba: o parte din datorii sunt deja achitate.");
                    }

                    var participants = ExpenseSplitter.SharesOf(expense, debts).Keys.ToList();
                    expense.Amount = amount;
                    _context.Debts.RemoveRange(debts);
                    _context.Debts.AddRange(ExpenseSplitter.BuildDebts(expense, participants));
                }
            }

            await _context.SaveChangesAsync();
            return Ok(new { expense.Id });
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteExpense(int id)
        {
            var expense = await EditableExpenses().FirstOrDefaultAsync(e => e.Id == id);
            if (expense == null)
            {
                return Missing("Cheltuiala nu a fost găsită.");
            }

            var debts = await _context.Debts.Where(d => d.ExpenseId == id).ToListAsync();
            if (debts.Any(d => d.IsPaid))
            {
                return Invalid("Cheltuiala are datorii deja achitate. Anulează achitarea din Istoric dacă vrei să o ștergi.");
            }

            _context.Debts.RemoveRange(debts);
            _context.Expenses.Remove(expense);
            await _context.SaveChangesAsync();
            return Ok(new { message = "Cheltuiala a fost ștearsă." });
        }

        /// <summary>Proprii sau din grupurile din care utilizatorul face parte acum.</summary>
        private IQueryable<Expense> EditableExpenses()
        {
            var me = CurrentUserId;
            var groupIds = _context.GroupIdsOf(me);
            return _context.Expenses.Where(e => e.PayerId == me || groupIds.Contains(e.GroupId));
        }

        private IQueryable<Expense> VisibleExpenses()
        {
            var me = CurrentUserId;
            var groupIds = _context.GroupIdsOf(me);
            return _context.Expenses.Where(e =>
                e.PayerId == me
                || groupIds.Contains(e.GroupId)
                || _context.Debts.Any(d => d.ExpenseId == e.Id && d.FromUserId == me));
        }

        private Task<List<int>> MemberIds(int groupId) =>
            _context.GroupMembers.Where(gm => gm.GroupId == groupId).Select(gm => gm.UserId).ToListAsync();

        private string? CheckMembership(List<int> memberIds, int payerId)
        {
            if (!memberIds.Contains(CurrentUserId))
            {
                return "Alege un grup din care faci parte.";
            }

            return memberIds.Contains(payerId) ? null : "Cel care a plătit trebuie să fie membru în grup.";
        }

        /// <summary>Salvează cheltuielile și datoriile lor într-o singură tranzacție: ori toate, ori niciuna.</summary>
        private async Task SaveWithDebts(List<(Expense Expense, List<int> Participants)> entries)
        {
            var strategy = _context.Database.CreateExecutionStrategy();
            await strategy.ExecuteAsync(async () =>
            {
                // La o reîncercare, entitățile din încercarea anterioară nu trebuie să rămână urmărite.
                _context.ChangeTracker.Clear();
                foreach (var entry in entries)
                {
                    entry.Expense.Id = 0;
                }

                await using var transaction = await _context.Database.BeginTransactionAsync();

                _context.Expenses.AddRange(entries.Select(e => e.Expense));
                await _context.SaveChangesAsync();

                _context.Debts.AddRange(entries.SelectMany(e => ExpenseSplitter.BuildDebts(e.Expense, e.Participants)));
                await _context.SaveChangesAsync();

                await transaction.CommitAsync();
            });
        }

        private static object ToDto(Expense expense, List<Debt> debts) => new
        {
            expense.Id,
            expense.Amount,
            expense.Date,
            expense.Description,
            expense.PayerId,
            expense.GroupId,
            Shares = ExpenseSplitter.SharesOf(expense, debts)
                .OrderBy(share => share.Key)
                .Select(share => new { UserId = share.Key, Amount = share.Value })
        };

        public class CreateExpenseRequest
        {
            public decimal Amount { get; set; }
            public DateTime? Date { get; set; }
            public string Description { get; set; } = string.Empty;
            public int GroupId { get; set; }

            /// <summary>Implicit utilizatorul curent.</summary>
            public int? PayerId { get; set; }

            /// <summary>Implicit toți membrii grupului.</summary>
            public List<int>? ParticipantUserIds { get; set; }
        }

        public class UpdateExpenseRequest
        {
            public string? Description { get; set; }
            public decimal? Amount { get; set; }
        }

        public class ItemizedReceiptRequest
        {
            public int? PayerId { get; set; }
            public int GroupId { get; set; }
            public DateTime? Date { get; set; }
            public List<ItemizedReceiptItemRequest> Items { get; set; } = new();
        }

        public class ItemizedReceiptItemRequest
        {
            public string Description { get; set; } = string.Empty;
            public decimal Amount { get; set; }
            public List<int> ConsumerUserIds { get; set; } = new();
        }
    }
}
