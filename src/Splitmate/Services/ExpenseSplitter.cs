using SplitmateAPI.Models;

namespace SplitmateAPI.Services
{
    public static class ExpenseSplitter
    {
        public const decimal MaxAmount = 1_000_000m;

        public static decimal Round(decimal amount) => Math.Round(amount, 2, MidpointRounding.AwayFromZero);

        public static bool IsValidAmount(decimal amount) => amount > 0 && amount <= MaxAmount;

        /// <summary>
        /// Împarte suma egal, în bani întregi. Banii rămași merg câte unul la primii participanți,
        /// astfel încât suma părților să fie mereu exact suma cheltuielii.
        /// </summary>
        public static Dictionary<int, decimal> Split(decimal amount, IEnumerable<int> participantIds)
        {
            var participants = participantIds.Distinct().OrderBy(id => id).ToList();
            if (participants.Count == 0)
            {
                return new Dictionary<int, decimal>();
            }

            var totalCents = (long)(Round(amount) * 100m);
            var baseShare = totalCents / participants.Count;
            var remainder = totalCents % participants.Count;

            return participants
                .Select((id, index) => (id, cents: baseShare + (index < remainder ? 1 : 0)))
                .ToDictionary(share => share.id, share => share.cents / 100m);
        }

        public static List<Debt> BuildDebts(Expense expense, IEnumerable<int> participantIds)
        {
            return Split(expense.Amount, participantIds)
                .Where(share => share.Key != expense.PayerId && share.Value > 0)
                .Select(share => new Debt
                {
                    Amount = share.Value,
                    FromUserId = share.Key,
                    ToUserId = expense.PayerId,
                    ExpenseId = expense.Id
                })
                .ToList();
        }

        /// <summary>
        /// Cine a participat la o cheltuială deja salvată. Partea plătitorului nu are datorie proprie:
        /// ea este diferența dintre suma cheltuielii și suma datoriilor.
        /// </summary>
        public static Dictionary<int, decimal> SharesOf(Expense expense, IReadOnlyCollection<Debt> debts)
        {
            var shares = debts
                .GroupBy(debt => debt.FromUserId)
                .ToDictionary(group => group.Key, group => group.Sum(debt => debt.Amount));

            var payerShare = expense.Amount - debts.Sum(debt => debt.Amount);
            if (payerShare > 0)
            {
                shares[expense.PayerId] = payerShare;
            }

            return shares;
        }
    }
}
