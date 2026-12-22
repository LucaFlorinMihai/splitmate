using SplitmateAPI.Models;
using Xunit;
using System.Collections.Generic;
using System;

namespace Splitmate.Tests
{
    public class ModelTests
    {
        [Fact]
        public void User_Initialization_SetsDefaultValues()
        {
            // Arrange & Act
            var user = new User();

            // Assert
            Assert.NotNull(user.Groups);
            Assert.Empty(user.Groups);
            Assert.Equal(string.Empty, user.Username);
            Assert.Equal(string.Empty, user.Email);
            Assert.Equal(string.Empty, user.Password);
        }

        [Fact]
        public void Group_Initialization_SetsDefaultValues()
        {
            // Arrange & Act
            var group = new Group();

            // Assert
            Assert.NotNull(group.Members);
            Assert.Empty(group.Members);
            Assert.NotNull(group.Expenses);
            Assert.Empty(group.Expenses);
            Assert.Equal(string.Empty, group.GroupName);
        }

        [Fact]
        public void Expense_Properties_AreSetCorrectly()
        {
            // Arrange
            var date = DateTime.Now;
            
            // Act
            var expense = new Expense
            {
                Id = 1,
                Amount = 150.5m,
                Date = date,
                Description = "Cina oras",
                PayerId = 5,
                GroupId = 2
            };

            // Assert
            Assert.Equal(1, expense.Id);
            Assert.Equal(150.5m, expense.Amount);
            Assert.Equal(date, expense.Date);
            Assert.Equal("Cina oras", expense.Description);
            Assert.Equal(5, expense.PayerId);
            Assert.Equal(2, expense.GroupId);
        }

        [Fact]
        public void Debt_Properties_AreSetCorrectly()
        {
            // Arrange & Act
            var debt = new Debt
            {
                Id = 10,
                Amount = 50.0m,
                FromUserId = 2,
                ToUserId = 3,
                ExpenseId = 1
            };

            // Assert
            Assert.Equal(10, debt.Id);
            Assert.Equal(50.0m, debt.Amount);
            Assert.Equal(2, debt.FromUserId);
            Assert.Equal(3, debt.ToUserId);
            Assert.Equal(1, debt.ExpenseId);
        }
    }
}
