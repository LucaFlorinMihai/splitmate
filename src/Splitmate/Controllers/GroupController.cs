using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SplitmateAPI.Data;
using SplitmateAPI.Models;

namespace SplitmateAPI.Controllers
{
    public class GroupController : ApiControllerBase
    {
        private const int MaxNameLength = 100;

        private readonly SplitmateDbContext _context;

        public GroupController(SplitmateDbContext context)
        {
            _context = context;
        }

        /// <summary>Grupurile utilizatorului curent, cu tot cu membri.</summary>
        [HttpGet]
        public async Task<IActionResult> GetGroups()
        {
            var groupIds = _context.GroupIdsOf(CurrentUserId);

            var groups = await _context.Groups
                .Where(g => groupIds.Contains(g.Id))
                .OrderBy(g => g.GroupName)
                .ToListAsync();

            var members = await (
                from link in _context.GroupMembers
                join user in _context.Users on link.UserId equals user.Id
                where groupIds.Contains(link.GroupId)
                orderby user.Username
                select new { link.GroupId, user.Id, user.Username, user.Email })
                .ToListAsync();

            return Ok(groups.Select(g => new
            {
                g.Id,
                g.GroupName,
                Members = members
                    .Where(m => m.GroupId == g.Id)
                    .Select(m => new { m.Id, m.Username, m.Email })
            }));
        }

        [HttpPost]
        public async Task<IActionResult> CreateGroup(CreateGroupRequest request)
        {
            var groupName = request.GroupName.Trim();
            if (groupName.Length == 0)
            {
                return Invalid("Dă un nume grupului.");
            }

            if (groupName.Length > MaxNameLength)
            {
                return Invalid($"Numele grupului poate avea cel mult {MaxNameLength} de caractere.");
            }

            var group = new Group { GroupName = groupName };

            // Navigarea Group face ca grupul și primul membru să se salveze împreună, atomic.
            _context.GroupMembers.Add(new GroupMember { Group = group, UserId = CurrentUserId });
            await _context.SaveChangesAsync();

            return Ok(new { group.Id, group.GroupName });
        }

        [HttpPost("{id}/members")]
        public async Task<IActionResult> AddGroupMember(int id, AddMemberRequest request)
        {
            if (!await IsMember(id, CurrentUserId))
            {
                return Missing("Grupul nu a fost găsit.");
            }

            if (await IsMember(id, request.UserId))
            {
                return Invalid("Persoana este deja în grup.");
            }

            if (!await _context.FriendIdsOf(CurrentUserId).ContainsAsync(request.UserId))
            {
                return Invalid("Poți adăuga în grup doar persoane din lista ta de prieteni.");
            }

            _context.GroupMembers.Add(new GroupMember { GroupId = id, UserId = request.UserId });
            await _context.SaveChangesAsync();
            return Ok(new { message = "Membru adăugat." });
        }

        [HttpDelete("{id}/members/{userId}")]
        public async Task<IActionResult> RemoveGroupMember(int id, int userId)
        {
            if (!await IsMember(id, CurrentUserId))
            {
                return Missing("Grupul nu a fost găsit.");
            }

            var link = await _context.GroupMembers.FindAsync(id, userId);
            if (link == null)
            {
                return Missing("Persoana nu este în grup.");
            }

            if (await _context.GroupMembers.CountAsync(gm => gm.GroupId == id) == 1)
            {
                return Invalid("Ești singurul membru. Șterge grupul dacă nu mai ai nevoie de el.");
            }

            if (await UnpaidDebtsOf(id).AnyAsync(d => d.FromUserId == userId || d.ToUserId == userId))
            {
                return Invalid("Persoana are datorii neachitate în grup. Achitați-le înainte să iasă.");
            }

            _context.GroupMembers.Remove(link);
            await _context.SaveChangesAsync();
            return Ok(new { message = "Membru eliminat." });
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteGroup(int id)
        {
            if (!await IsMember(id, CurrentUserId))
            {
                return Missing("Grupul nu a fost găsit.");
            }

            if (await UnpaidDebtsOf(id).AnyAsync())
            {
                return Invalid("Grupul are datorii neachitate. Achitați-le sau ștergeți cheltuielile, apoi ștergeți grupul.");
            }

            var expenses = await _context.Expenses.Where(e => e.GroupId == id).ToListAsync();
            var expenseIds = expenses.Select(e => e.Id).ToList();

            _context.Debts.RemoveRange(await _context.Debts.Where(d => expenseIds.Contains(d.ExpenseId)).ToListAsync());
            _context.Expenses.RemoveRange(expenses);
            _context.GroupMembers.RemoveRange(await _context.GroupMembers.Where(gm => gm.GroupId == id).ToListAsync());
            _context.Groups.Remove((await _context.Groups.FindAsync(id))!);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Grupul a fost șters." });
        }

        private Task<bool> IsMember(int groupId, int userId) =>
            _context.GroupMembers.AnyAsync(gm => gm.GroupId == groupId && gm.UserId == userId);

        private IQueryable<Debt> UnpaidDebtsOf(int groupId) =>
            _context.Debts.Where(d => !d.IsPaid && _context.Expenses.Any(e => e.Id == d.ExpenseId && e.GroupId == groupId));

        public class AddMemberRequest
        {
            public int UserId { get; set; }
        }

        public class CreateGroupRequest
        {
            public string GroupName { get; set; } = string.Empty;
        }
    }
}
