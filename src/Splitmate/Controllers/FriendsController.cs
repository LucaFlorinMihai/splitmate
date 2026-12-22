using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SplitmateAPI.Data;
using SplitmateAPI.Models;

namespace SplitmateAPI.Controllers
{
    public class FriendsController : ApiControllerBase
    {
        private readonly SplitmateDbContext _context;

        public FriendsController(SplitmateDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetFriends()
        {
            var friendIds = _context.FriendIdsOf(CurrentUserId);
            var friends = await _context.Users
                .Where(u => friendIds.Contains(u.Id))
                .OrderBy(u => u.Username)
                .Select(u => new { u.Id, u.Username, u.Email })
                .ToListAsync();

            return Ok(friends);
        }

        /// <summary>Prietenii se adaugă după email, ca lista tuturor conturilor să nu fie publică.</summary>
        [HttpPost]
        public async Task<IActionResult> AddFriend(AddFriendRequest request)
        {
            var me = CurrentUserId;
            var email = request.Email.Trim().ToLower();
            if (email.Length == 0)
            {
                return Invalid("Scrie emailul prietenului.");
            }

            var friend = await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == email);
            if (friend == null)
            {
                return Missing("Nu există niciun cont cu acest email.");
            }

            if (friend.Id == me)
            {
                return Invalid("Acesta este emailul tău. Scrie emailul prietenului.");
            }

            if (await _context.FriendIdsOf(me).ContainsAsync(friend.Id))
            {
                return Invalid($"{friend.Username} este deja în lista ta de prieteni.");
            }

            _context.Friends.Add(new Friends { UserId = me, FriendId = friend.Id });
            _context.Friends.Add(new Friends { UserId = friend.Id, FriendId = me });
            await _context.SaveChangesAsync();

            return Ok(new { friend.Id, friend.Username, friend.Email });
        }

        [HttpDelete("{friendId}")]
        public async Task<IActionResult> RemoveFriend(int friendId)
        {
            var me = CurrentUserId;
            var links = await _context.Friends
                .Where(f => (f.UserId == me && f.FriendId == friendId) || (f.UserId == friendId && f.FriendId == me))
                .ToListAsync();

            if (links.Count == 0)
            {
                return Missing("Persoana nu este în lista ta de prieteni.");
            }

            _context.Friends.RemoveRange(links);
            await _context.SaveChangesAsync();
            return Ok(new { message = "Prieten eliminat." });
        }

        public class AddFriendRequest
        {
            public string Email { get; set; } = string.Empty;
        }
    }
}
