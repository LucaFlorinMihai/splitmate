namespace SplitmateAPI.Models
{
    public class Debt
    {
        public int Id { get; set; }
        public decimal Amount { get; set; }

        public int FromUserId { get; set; }
        public User? FromUser { get; set; }

        public int ToUserId { get; set; }
        public User? ToUser { get; set; }

        /// <summary>0 pentru datoriile adăugate manual, fără cheltuială.</summary>
        public int ExpenseId { get; set; }

        public bool IsPaid { get; set; }
        public DateTime? PaidAt { get; set; }
    }
}
