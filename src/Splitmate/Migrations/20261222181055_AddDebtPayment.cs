using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SplitmateAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddDebtPayment : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsPaid",
                table: "Debts",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "PaidAt",
                table: "Debts",
                type: "datetime2",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsPaid",
                table: "Debts");

            migrationBuilder.DropColumn(
                name: "PaidAt",
                table: "Debts");
        }
    }
}
