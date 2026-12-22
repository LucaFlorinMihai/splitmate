using Microsoft.AspNetCore.Identity;
using SplitmateAPI.Models;

namespace SplitmateAPI.Services
{
    public static class PasswordService
    {
        public const int MinLength = 6;

        private static readonly PasswordHasher<User> Hasher = new();

        public static void SetPassword(User user, string password)
        {
            user.Password = Hasher.HashPassword(user, password);
        }

        public static bool Verify(User user, string password, out bool needsRehash)
        {
            if (!IsHashed(user.Password))
            {
                // Conturi create înainte de hash-uirea parolelor: se compară textul,
                // iar apelantul rescrie parola ca hash.
                needsRehash = true;
                return user.Password == password;
            }

            var result = Hasher.VerifyHashedPassword(user, user.Password, password);
            needsRehash = result == PasswordVerificationResult.SuccessRehashNeeded;
            return result != PasswordVerificationResult.Failed;
        }

        // Formatul Identity V3: 61 de octeți în Base64, primul octet fiind 0x01.
        // Fără verificarea asta, hash-ul din baza de date ar fi acceptat el însuși ca parolă.
        private static bool IsHashed(string stored) => stored.Length == 84 && stored.StartsWith("AQAAAA", StringComparison.Ordinal);
    }
}
