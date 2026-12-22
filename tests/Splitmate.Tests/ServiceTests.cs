using SplitmateAPI.Services;

namespace Splitmate.Tests
{
    public class ServiceTests
    {
        [Theory]
        [InlineData(100, 3)]
        [InlineData(0.01, 3)]
        [InlineData(187.35, 4)]
        [InlineData(999999.99, 7)]
        public void Split_SharesAlwaysAddUpToTheAmount(double value, int people)
        {
            var amount = (decimal)value;
            var shares = ExpenseSplitter.Split(amount, Enumerable.Range(1, people));

            Assert.Equal(amount, shares.Values.Sum());
            Assert.True(shares.Values.Max() - shares.Values.Min() <= 0.01m);
        }

        [Fact]
        public void Receipt_TotalIsNotConfusedWithSubtotal()
        {
            Assert.Equal(21.50m, ReceiptParser.ExtractTotal("SUBTOTAL 25,00\nREDUCERE -3,50\nTOTAL LEI 21,50\nTOTAL TVA 3,43"));
        }

        [Fact]
        public void Receipt_ItemBoughtTwice_IsAddedUp()
        {
            var items = ReceiptParser.ExtractItems("MEGA MARKET SRL\nLAPTE ZUZU\n1 BUC X 8,50 = 8,50\nPAINE ALBA\n2 BUC X 4,00 = 8,00\nLAPTE ZUZU\n1 BUC X 8,50 = 8,50\nTOTAL LEI 25,00");

            Assert.Equal(2, items.Count);
            Assert.Equal(17.00m, items.Single(i => i.Description == "LAPTE ZUZU").Amount);
            Assert.Equal(25.00m, items.Sum(i => i.Amount));
        }
    }
}
