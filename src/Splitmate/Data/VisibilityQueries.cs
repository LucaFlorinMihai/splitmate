namespace SplitmateAPI.Data
{
    /// <summary>Ce are voie să vadă un utilizator: grupurile lui și oamenii cu care are legătură.</summary>
    public static class VisibilityQueries
    {
        public static IQueryable<int> GroupIdsOf(this SplitmateDbContext db, int userId) =>
            db.GroupMembers.Where(gm => gm.UserId == userId).Select(gm => gm.GroupId);

        public static IQueryable<int> FriendIdsOf(this SplitmateDbContext db, int userId) =>
            db.Friends
                .Where(f => f.UserId == userId || f.FriendId == userId)
                .Select(f => f.UserId == userId ? f.FriendId : f.UserId)
                .Distinct();

        /// <summary>El însuși, prietenii, colegii de grup și cei cu care are sau a avut datorii.</summary>
        public static IQueryable<int> KnownUserIds(this SplitmateDbContext db, int userId)
        {
            var groupIds = db.GroupIdsOf(userId);

            return db.Users
                .Where(u => u.Id == userId
                    || db.Friends.Any(f => (f.UserId == userId && f.FriendId == u.Id) || (f.FriendId == userId && f.UserId == u.Id))
                    || db.GroupMembers.Any(gm => gm.UserId == u.Id && groupIds.Contains(gm.GroupId))
                    || db.Expenses.Any(e => e.PayerId == u.Id && groupIds.Contains(e.GroupId))
                    || db.Debts.Any(d => (d.FromUserId == userId && d.ToUserId == u.Id) || (d.ToUserId == userId && d.FromUserId == u.Id)))
                .Select(u => u.Id);
        }
    }
}
