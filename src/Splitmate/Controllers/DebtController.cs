using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SplitmateAPI.Data;
using SplitmateAPI.Models;
using SplitmateAPI.Services;

namespace SplitmateAPI.Controllers
{
    public class DebtController : ApiControllerBase
    {
        private readonly SplitmateDbContext _context;

        public DebtController(SplitmateDbContext context)
        {
            _context = context;
        }

        /// <summary>Datoriile neachitate în care apare utilizatorul curent.</summary>
        [HttpGet]
        public async Task<IActionResult> GetDebts()
        {
            var debts = await Describe(MyDebts().Where(d => !d.IsPaid));
            return Ok(debts.OrderByDescending(d => d.Date ?? DateTime.MaxValue).ThenByDescending(d => d.Id));
        }

        /// <summary>Datoriile achitate, cele mai recente primele.</summary>
        [HttpGet("history")]
        public async Task<IActionResult> GetHistory()
        {
            var debts = await Describe(MyDebts().Where(d => d.IsPaid));
            return Ok(debts.OrderByDescending(d => d.PaidAt).ThenByDescending(d => d.Id));
        }

        /// <summary>Totalul și balanța cu fiecare persoană, doar din datoriile neachitate.</summary>
        [HttpGet("summary")]
        public async Task<IActionResult> GetSummary()
        {
            var me = CurrentUserId;
            var debts = await MyDebts().Where(d => !d.IsPaid).ToListAsync();

            var people = debts
                .GroupBy(d => d.FromUserId == me ? d.ToUserId : d.FromUserId)
                .Select(group => new
                {
                    UserId = group.Key,
                    ToReceive = group.Where(d => d.ToUserId == me).Sum(d => d.Amount),
                    ToPay = group.Where(d => d.FromUserId == me).Sum(d => d.Amount)
                })
                .Select(p => new { p.UserId, p.ToReceive, p.ToPay, Balance = p.ToReceive - p.ToPay })
                .OrderByDescending(p => Math.Abs(p.Balance))
                .ToList();

            var toReceive = people.Sum(p => p.ToReceive);
            var toPay = people.Sum(p => p.ToPay);

            return Ok(new
            {
                TotalToReceive = toReceive,
                TotalToPay = toPay,
                Balance = toReceive - toPay,
                People = people
            });
        }

        /// <summary>Datorie manuală, fără cheltuială în spate (de exemplu bani împrumutați cash).</summary>
        [HttpPost]
        public async Task<IActionResult> CreateDebt(CreateDebtRequest request)
        {
            var me = CurrentUserId;
            var amount = ExpenseSplitter.Round(request.Amount);
            if (!ExpenseSplitter.IsValidAmount(amount))
            {
                return Invalid("Suma trebuie să fie între 0,01 și 1.000.000 lei.");
            }

            if (request.FromUserId == request.ToUserId)
            {
                return Invalid("Alege o altă persoană decât tine.");
            }

            if (request.FromUserId != me && request.ToUserId != me)
            {
                return Invalid("Poți adăuga doar datorii în care ești implicat.");
            }

            var other = request.FromUserId == me ? request.ToUserId : request.FromUserId;
            if (!await _context.KnownUserIds(me).ContainsAsync(other))
            {
                return Invalid("Adaugă persoana la prieteni înainte să notezi o datorie.");
            }

            var debt = new Debt { Amount = amount, FromUserId = request.FromUserId, ToUserId = request.ToUserId };
            _context.Debts.Add(debt);
            await _context.SaveChangesAsync();
            return Ok(new { debt.Id });
        }

        /// <summary>Marchează datoria ca achitată sau anulează marcarea.</summary>
        [HttpPut("{id}/paid")]
        public async Task<IActionResult> SetPaid(int id, SetPaidRequest request)
        {
            var debt = await MyDebts().FirstOrDefaultAsync(d => d.Id == id);
            if (debt == null)
            {
                return Missing("Datoria nu a fost găsită.");
            }

            if (debt.IsPaid != request.IsPaid)
            {
                debt.IsPaid = request.IsPaid;
                debt.PaidAt = request.IsPaid ? DateTime.UtcNow : null;
                await _context.SaveChangesAsync();
            }

            return Ok(new { debt.Id, debt.IsPaid, debt.PaidAt });
        }

        /// <summary>Achită tot ce e deschis între utilizatorul curent și o altă persoană.</summary>
        [HttpPost("settle/{userId}")]
        public async Task<IActionResult> SettleWith(int userId)
        {
            var debts = await MyDebts()
                .Where(d => !d.IsPaid && (d.FromUserId == userId || d.ToUserId == userId))
                .ToListAsync();

            if (userId == CurrentUserId || debts.Count == 0)
            {
                return Missing("Nu aveți datorii deschise.");
            }

            var now = DateTime.UtcNow;
            foreach (var debt in debts)
            {
                debt.IsPaid = true;
                debt.PaidAt = now;
            }

            await _context.SaveChangesAsync();
            return Ok(new { settled = debts.Count });
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteDebt(int id)
        {
            var debt = await MyDebts().FirstOrDefaultAsync(d => d.Id == id);
            if (debt == null)
            {
                return Missing("Datoria nu a fost găsită.");
            }

            if (debt.ExpenseId > 0)
            {
                return Invalid("Datoria vine dintr-o cheltuială. Marcheaz-o ca achitată sau șterge cheltuiala.");
            }

            _context.Debts.Remove(debt);
            await _context.SaveChangesAsync();
            return Ok(new { message = "Datoria a fost ștearsă." });
        }

        private IQueryable<Debt> MyDebts()
        {
            var me = CurrentUserId;
            return _context.Debts.Where(d => d.FromUserId == me || d.ToUserId == me);
        }

        private Task<List<DebtDto>> Describe(IQueryable<Debt> debts) =>
            (from debt in debts
             join expense in _context.Expenses on debt.ExpenseId equals expense.Id into expenses
             from expense in expenses.DefaultIfEmpty()
             select new DebtDto
             {
                 Id = debt.Id,
                 Amount = debt.Amount,
                 FromUserId = debt.FromUserId,
                 ToUserId = debt.ToUserId,
                 ExpenseId = debt.ExpenseId,
                 Description = expense != null ? expense.Description : null,
                 Date = expense != null ? expense.Date : null,
                 PaidAt = debt.PaidAt
             }).ToListAsync();

        public class DebtDto
        {
            public int Id { get; set; }
            public decimal Amount { get; set; }
            public int FromUserId { get; set; }
            public int ToUserId { get; set; }
            public int ExpenseId { get; set; }
            public string? Description { get; set; }
            public DateTime? Date { get; set; }
            public DateTime? PaidAt { get; set; }
        }

        public class CreateDebtRequest
        {
            public decimal Amount { get; set; }
            public int FromUserId { get; set; }
            public int ToUserId { get; set; }
        }

        public class SetPaidRequest
        {
            public bool IsPaid { get; set; }
        }
    }
}
