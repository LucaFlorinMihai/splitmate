using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;
using SplitmateAPI.Data;
using SplitmateAPI.Models;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace Splitmate.Tests
{
    public class CustomWebApplicationFactory : WebApplicationFactory<Program>
    {
        private readonly string _databaseName = $"splitmate-tests-{Guid.NewGuid()}";

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.UseEnvironment("Development");
            builder.ConfigureTestServices(services =>
            {
                services.Remove(services.Single(d => d.ServiceType == typeof(DbContextOptions<SplitmateDbContext>)));
                services.AddDbContext<SplitmateDbContext>(options => options
                    .UseInMemoryDatabase(_databaseName)
                    // Baza din memorie nu are tranzacții; API-ul le folosește pe SQL Server.
                    .ConfigureWarnings(warnings => warnings.Ignore(InMemoryEventId.TransactionIgnoredWarning)));
            });
        }
    }

    public class ApiTests : IClassFixture<CustomWebApplicationFactory>
    {
        private static int _counter;

        private readonly CustomWebApplicationFactory _factory;

        public ApiTests(CustomWebApplicationFactory factory)
        {
            _factory = factory;
        }

        private sealed record Session(int Id, string Name, string Email, HttpClient Client);

        // ── Conturi ──

        [Fact]
        public async Task CreateUser_ReturnsOkAndUserExists()
        {
            var client = _factory.CreateClient();
            var response = await client.PostAsJsonAsync("/api/User", new { username = "test_integration", email = "integration@test.com", password = "Password123" });
            response.EnsureSuccessStatusCode();
            var created = await response.Content.ReadFromJsonAsync<JsonElement>();
            Assert.False(created.TryGetProperty("password", out _));

            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", created.GetProperty("token").GetString());
            var fetched = await client.GetFromJsonAsync<JsonElement>($"/api/User/{created.GetProperty("id").GetInt32()}");
            Assert.Equal("integration@test.com", fetched.GetProperty("email").GetString());
        }

        [Theory]
        [InlineData("/api/User")]
        [InlineData("/api/Group")]
        [InlineData("/api/Expense")]
        [InlineData("/api/Debt")]
        [InlineData("/api/Debt/history")]
        [InlineData("/api/Debt/summary")]
        [InlineData("/api/Friends")]
        public async Task Endpoints_WithoutToken_ReturnUnauthorized(string url)
        {
            var response = await _factory.CreateClient().GetAsync(url);
            Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        }

        [Fact]
        public async Task Health_IsPublic()
        {
            var response = await _factory.CreateClient().GetAsync("/health");
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        }

        [Fact]
        public async Task Login_AcceptsLegacyPlaintextPasswordAndHashesIt()
        {
            var email = await AddUserDirectly("parola_secreta_1");

            Assert.Equal(HttpStatusCode.OK, await LoginStatus(email, "parola_secreta_1"));
            var stored = await StoredPassword(email);
            Assert.NotEqual("parola_secreta_1", stored);
            Assert.Equal(HttpStatusCode.OK, await LoginStatus(email, "parola_secreta_1"));
        }

        [Fact]
        public async Task Login_RejectsTheStoredHashAsPassword()
        {
            var ana = await Register();
            Assert.Equal(HttpStatusCode.BadRequest, await LoginStatus(ana.Email, await StoredPassword(ana.Email)));
        }

        [Fact]
        public async Task Profile_OfAnotherUser_CannotBeChanged()
        {
            var ana = await Register();
            var dan = await Register();
            var response = await dan.Client.PutAsJsonAsync($"/api/User/{ana.Id}/profile", new { username = "furat", email = "furat@test.com" });
            Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        }

        // ── Vizibilitate ──

        [Fact]
        public async Task Strangers_SeeNothingAndCannotDelete()
        {
            var (ana, dan, _, groupId) = await GroupOfThree();
            var expenseId = await AddExpense(ana, 90m, groupId);
            var stranger = await Register();

            Assert.Equal(0, (await Get(stranger, "/api/Expense")).GetArrayLength());
            Assert.Equal(0, (await Get(stranger, "/api/Group")).GetArrayLength());
            Assert.Equal(1, (await Get(stranger, "/api/User")).GetArrayLength());
            Assert.Equal(HttpStatusCode.NotFound, (await stranger.Client.DeleteAsync($"/api/Expense/{expenseId}")).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await stranger.Client.DeleteAsync($"/api/Group/{groupId}")).StatusCode);

            var debtId = (await Get(dan, "/api/Debt"))[0].GetProperty("id").GetInt32();
            Assert.Equal(HttpStatusCode.NotFound, (await stranger.Client.PutAsJsonAsync($"/api/Debt/{debtId}/paid", new { isPaid = true })).StatusCode);
        }

        // ── Împărțire ──

        [Fact]
        public async Task GroupExpense_IsSplitExactlyBetweenMembers()
        {
            var (ana, dan, eva, groupId) = await GroupOfThree();
            await AddExpense(ana, 100m, groupId);

            var shares = Shares((await Get(ana, "/api/Expense"))[0]);
            Assert.Equal(3, shares.Count);
            Assert.Equal(100m, shares.Values.Sum());
            Assert.Equal(66.66m, await Balance(ana));
            Assert.Equal(-33.33m, await Balance(dan));
            Assert.Equal(-33.33m, await Balance(eva));
        }

        [Fact]
        public async Task Expense_CanBePaidByAnotherMemberForSomeParticipants()
        {
            var (ana, dan, eva, groupId) = await GroupOfThree();
            var response = await ana.Client.PostAsJsonAsync("/api/Expense", new
            {
                description = "Taxi", amount = 40m, groupId, payerId = dan.Id, participantUserIds = new[] { ana.Id, dan.Id }
            });
            response.EnsureSuccessStatusCode();

            Assert.Equal(-20m, await Balance(ana));
            Assert.Equal(20m, await Balance(dan));
            Assert.Equal(0m, await Balance(eva));
        }

        [Fact]
        public async Task EditingItemizedExpense_KeepsTheOriginalConsumers()
        {
            var (ana, dan, eva, groupId) = await GroupOfThree();
            (await ana.Client.PostAsJsonAsync("/api/Expense/itemized-receipt", new
            {
                groupId, items = new[] { new { description = "Vin", amount = 90m, consumerUserIds = new[] { dan.Id } } }
            })).EnsureSuccessStatusCode();
            var id = (await Get(ana, "/api/Expense"))[0].GetProperty("id").GetInt32();

            (await ana.Client.PutAsJsonAsync($"/api/Expense/{id}", new { description = "Vin roșu" })).EnsureSuccessStatusCode();
            Assert.Equal(-90m, await Balance(dan));
            Assert.Equal(0m, await Balance(eva));

            (await ana.Client.PutAsJsonAsync($"/api/Expense/{id}", new { amount = 80m })).EnsureSuccessStatusCode();
            Assert.Equal(-80m, await Balance(dan));
            Assert.Equal(0m, await Balance(eva));
        }

        [Theory]
        [InlineData(0)]
        [InlineData(-5)]
        [InlineData(0.001)]
        [InlineData(99999999)]
        public async Task Expense_WithInvalidAmount_IsRejected(double amount)
        {
            var ana = await Register();
            var response = await ana.Client.PostAsJsonAsync("/api/Expense", new { description = "x", amount });
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }

        // ── Achitare ──

        [Fact]
        public async Task PaidDebt_MovesToHistoryAndLocksTheExpense()
        {
            var (ana, dan, _, groupId) = await GroupOfThree();
            var expenseId = await AddExpense(ana, 90m, groupId);
            var debtId = (await Get(dan, "/api/Debt"))[0].GetProperty("id").GetInt32();

            (await dan.Client.PutAsJsonAsync($"/api/Debt/{debtId}/paid", new { isPaid = true })).EnsureSuccessStatusCode();
            Assert.Equal(0m, await Balance(dan));
            Assert.Equal(1, (await Get(dan, "/api/Debt/history")).GetArrayLength());
            Assert.Equal(HttpStatusCode.BadRequest, (await ana.Client.PutAsJsonAsync($"/api/Expense/{expenseId}", new { amount = 30m })).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await ana.Client.DeleteAsync($"/api/Expense/{expenseId}")).StatusCode);

            (await dan.Client.PutAsJsonAsync($"/api/Debt/{debtId}/paid", new { isPaid = false })).EnsureSuccessStatusCode();
            Assert.Equal(-30m, await Balance(dan));
            Assert.Equal(HttpStatusCode.OK, (await ana.Client.DeleteAsync($"/api/Expense/{expenseId}")).StatusCode);
        }

        [Fact]
        public async Task Settle_ClosesDebtsInBothDirections()
        {
            var (ana, dan, _, groupId) = await GroupOfThree();
            await AddExpense(ana, 90m, groupId);
            await AddExpense(dan, 60m, groupId);
            Assert.Equal(2, (await Get(dan, "/api/Debt")).EnumerateArray().Count(d => InvolvesUser(d, ana.Id)));

            (await dan.Client.PostAsync($"/api/Debt/settle/{ana.Id}", null)).EnsureSuccessStatusCode();
            Assert.DoesNotContain((await Get(dan, "/api/Debt")).EnumerateArray(), d => InvolvesUser(d, ana.Id));
        }

        [Fact]
        public async Task Group_WithUnpaidDebts_CannotBeDeletedNorLeft()
        {
            var (ana, dan, _, groupId) = await GroupOfThree();
            await AddExpense(ana, 90m, groupId);

            Assert.Equal(HttpStatusCode.BadRequest, (await ana.Client.DeleteAsync($"/api/Group/{groupId}")).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await dan.Client.DeleteAsync($"/api/Group/{groupId}/members/{dan.Id}")).StatusCode);
        }

        [Fact]
        public async Task ManualDebt_MustInvolveTheCurrentUserAndSomeoneKnown()
        {
            var (ana, dan, eva, _) = await GroupOfThree();
            var stranger = await Register();

            Assert.Equal(HttpStatusCode.OK, await AddDebt(ana, ana.Id, dan.Id));
            Assert.Equal(HttpStatusCode.BadRequest, await AddDebt(ana, dan.Id, eva.Id));
            Assert.Equal(HttpStatusCode.BadRequest, await AddDebt(ana, stranger.Id, ana.Id));
        }

        // ── Ajutoare ──

        private async Task<Session> Register()
        {
            var name = $"user{Interlocked.Increment(ref _counter)}";
            var email = $"{name}@test.com";
            var client = _factory.CreateClient();
            var response = await client.PostAsJsonAsync("/api/User", new { username = name, email, password = "Password123" });
            response.EnsureSuccessStatusCode();
            var body = await response.Content.ReadFromJsonAsync<JsonElement>();
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", body.GetProperty("token").GetString());
            return new Session(body.GetProperty("id").GetInt32(), name, email, client);
        }

        private async Task<(Session Ana, Session Dan, Session Eva, int GroupId)> GroupOfThree()
        {
            var ana = await Register();
            var dan = await Register();
            var eva = await Register();

            var response = await ana.Client.PostAsJsonAsync("/api/Group", new { groupName = "Munte" });
            var groupId = (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();
            foreach (var friend in new[] { dan, eva })
            {
                (await ana.Client.PostAsJsonAsync("/api/Friends", new { email = friend.Email })).EnsureSuccessStatusCode();
                (await ana.Client.PostAsJsonAsync($"/api/Group/{groupId}/members", new { userId = friend.Id })).EnsureSuccessStatusCode();
            }

            return (ana, dan, eva, groupId);
        }

        private static async Task<int> AddExpense(Session payer, decimal amount, int groupId)
        {
            var response = await payer.Client.PostAsJsonAsync("/api/Expense", new { description = "Cină", amount, groupId });
            response.EnsureSuccessStatusCode();
            return (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetInt32();
        }

        private static async Task<HttpStatusCode> AddDebt(Session session, int fromUserId, int toUserId) =>
            (await session.Client.PostAsJsonAsync("/api/Debt", new { amount = 10m, fromUserId, toUserId })).StatusCode;

        private static Task<JsonElement> Get(Session session, string url) => session.Client.GetFromJsonAsync<JsonElement>(url);

        private static async Task<decimal> Balance(Session session) =>
            (await Get(session, "/api/Debt/summary")).GetProperty("balance").GetDecimal();

        private static Dictionary<int, decimal> Shares(JsonElement expense) =>
            expense.GetProperty("shares").EnumerateArray()
                .ToDictionary(s => s.GetProperty("userId").GetInt32(), s => s.GetProperty("amount").GetDecimal());

        private static bool InvolvesUser(JsonElement debt, int userId) =>
            debt.GetProperty("fromUserId").GetInt32() == userId || debt.GetProperty("toUserId").GetInt32() == userId;

        private async Task<HttpStatusCode> LoginStatus(string email, string password) =>
            (await _factory.CreateClient().PostAsJsonAsync("/api/User/login", new { email, password })).StatusCode;

        private async Task<string> AddUserDirectly(string storedPassword)
        {
            var name = $"legacy{Interlocked.Increment(ref _counter)}";
            using var scope = _factory.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<SplitmateDbContext>();
            db.Users.Add(new User { Username = name, Email = $"{name}@test.com", Password = storedPassword });
            await db.SaveChangesAsync();
            return $"{name}@test.com";
        }

        private async Task<string> StoredPassword(string email)
        {
            using var scope = _factory.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<SplitmateDbContext>();
            return (await db.Users.SingleAsync(u => u.Email == email)).Password;
        }
    }
}
