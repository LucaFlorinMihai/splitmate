using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SplitmateAPI.Data;
using SplitmateAPI.Models;
using SplitmateAPI.Services;

namespace SplitmateAPI.Controllers
{
    public class UserController : ApiControllerBase
    {
        private const int MaxNameLength = 50;
        private const int MaxEmailLength = 254;

        private readonly SplitmateDbContext _context;
        private readonly TokenService _tokens;

        public UserController(SplitmateDbContext context, TokenService tokens)
        {
            _context = context;
            _tokens = tokens;
        }

        /// <summary>Utilizatorul curent și oamenii cu care are legătură (prieteni, grupuri, datorii).</summary>
        [HttpGet]
        public async Task<IActionResult> GetUsers()
        {
            var knownIds = _context.KnownUserIds(CurrentUserId);
            var users = await _context.Users
                .Where(u => knownIds.Contains(u.Id))
                .OrderBy(u => u.Username)
                .Select(u => new { u.Id, u.Username, u.Email })
                .ToListAsync();

            return Ok(users);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetUserById(int id)
        {
            var knownIds = _context.KnownUserIds(CurrentUserId);
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == id && knownIds.Contains(u.Id));

            return user == null ? Missing("Utilizatorul nu a fost găsit.") : Ok(Profile(user));
        }

        [AllowAnonymous]
        [HttpPost]
        public async Task<IActionResult> Register(RegisterRequest request)
        {
            var username = request.Username.Trim();
            var email = request.Email.Trim();

            var error = await ValidateProfile(username, email, exceptUserId: null);
            if (error != null)
            {
                return Invalid(error);
            }

            if (request.Password.Length < PasswordService.MinLength)
            {
                return Invalid($"Parola trebuie să aibă minimum {PasswordService.MinLength} caractere.");
            }

            var user = new User { Username = username, Email = email };
            PasswordService.SetPassword(user, request.Password);
            _context.Users.Add(user);

            return await SaveProfile() ? Ok(Session(user)) : Invalid("Emailul sau numele este deja folosit.");
        }

        [AllowAnonymous]
        [HttpPost("login")]
        public async Task<IActionResult> Login(LoginRequest request)
        {
            // Același mesaj în ambele cazuri, ca să nu se poată afla ce emailuri au cont.
            const string wrongCredentials = "Emailul sau parola nu sunt corecte.";

            var email = request.Email.Trim().ToLower();
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == email);
            if (user == null || !PasswordService.Verify(user, request.Password, out var needsRehash))
            {
                return Invalid(wrongCredentials);
            }

            if (needsRehash)
            {
                PasswordService.SetPassword(user, request.Password);
                await _context.SaveChangesAsync();
            }

            return Ok(Session(user));
        }

        [HttpPut("{id}/profile")]
        public async Task<IActionResult> UpdateProfile(int id, UpdateUserProfileRequest request)
        {
            if (id != CurrentUserId)
            {
                return Forbid();
            }

            var user = await _context.Users.FindAsync(id);
            if (user == null)
            {
                return Missing("Utilizatorul nu a fost găsit.");
            }

            var username = request.Username.Trim();
            var email = request.Email.Trim();

            var error = await ValidateProfile(username, email, exceptUserId: id);
            if (error != null)
            {
                return Invalid(error);
            }

            user.Username = username;
            user.Email = email;

            return await SaveProfile() ? Ok(Profile(user)) : Invalid("Emailul sau numele este deja folosit.");
        }

        [HttpPut("{id}/password")]
        public async Task<IActionResult> ChangePassword(int id, ChangePasswordRequest request)
        {
            if (id != CurrentUserId)
            {
                return Forbid();
            }

            var user = await _context.Users.FindAsync(id);
            if (user == null)
            {
                return Missing("Utilizatorul nu a fost găsit.");
            }

            if (!PasswordService.Verify(user, request.CurrentPassword, out _))
            {
                return Invalid("Parola curentă nu este corectă.");
            }

            if (request.NewPassword.Length < PasswordService.MinLength)
            {
                return Invalid($"Parola nouă trebuie să aibă minimum {PasswordService.MinLength} caractere.");
            }

            PasswordService.SetPassword(user, request.NewPassword);
            await _context.SaveChangesAsync();
            return Ok(new { message = "Parola a fost schimbată." });
        }

        private static object Profile(User user) => new { user.Id, user.Username, user.Email };

        private object Session(User user) => new { user.Id, user.Username, user.Email, Token = _tokens.Issue(user) };

        private async Task<string?> ValidateProfile(string username, string email, int? exceptUserId)
        {
            if (username.Length == 0 || email.Length == 0)
            {
                return "Numele și emailul sunt obligatorii.";
            }

            if (username.Length > MaxNameLength)
            {
                return $"Numele poate avea cel mult {MaxNameLength} de caractere.";
            }

            if (email.Length > MaxEmailLength || !new EmailAddressAttribute().IsValid(email))
            {
                return "Adresa de email nu este validă.";
            }

            var emailLower = email.ToLower();
            if (await _context.Users.AnyAsync(u => u.Id != exceptUserId && u.Email.ToLower() == emailLower))
            {
                return "Există deja un cont cu acest email.";
            }

            var usernameLower = username.ToLower();
            if (await _context.Users.AnyAsync(u => u.Id != exceptUserId && u.Username.ToLower() == usernameLower))
            {
                return "Există deja un cont cu acest nume.";
            }

            return null;
        }

        /// <summary>False dacă un alt cont a luat între timp același email sau nume (index unic).</summary>
        private async Task<bool> SaveProfile()
        {
            try
            {
                await _context.SaveChangesAsync();
                return true;
            }
            catch (DbUpdateException)
            {
                return false;
            }
        }

        public class RegisterRequest
        {
            public string Username { get; set; } = string.Empty;
            public string Email { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;
        }

        public class UpdateUserProfileRequest
        {
            public string Username { get; set; } = string.Empty;
            public string Email { get; set; } = string.Empty;
        }

        public class ChangePasswordRequest
        {
            public string CurrentPassword { get; set; } = string.Empty;
            public string NewPassword { get; set; } = string.Empty;
        }

        public class LoginRequest
        {
            public string Email { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;
        }
    }
}
