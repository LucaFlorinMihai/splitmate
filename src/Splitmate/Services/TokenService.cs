using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.BearerToken;
using Microsoft.Extensions.Options;
using SplitmateAPI.Models;

namespace SplitmateAPI.Services
{
    /// <summary>
    /// Emite token-ul de sesiune. Folosește schema BearerToken din ASP.NET Core 8,
    /// care criptează token-ul cu Data Protection, deci nu există o cheie de configurat.
    /// </summary>
    public class TokenService
    {
        private readonly BearerTokenOptions _options;

        public TokenService(IOptionsMonitor<BearerTokenOptions> options)
        {
            _options = options.Get(BearerTokenDefaults.AuthenticationScheme);
        }

        public string Issue(User user)
        {
            var identity = new ClaimsIdentity(
                new[] { new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()) },
                BearerTokenDefaults.AuthenticationScheme);

            var ticket = new AuthenticationTicket(
                new ClaimsPrincipal(identity),
                new AuthenticationProperties { ExpiresUtc = DateTimeOffset.UtcNow.Add(_options.BearerTokenExpiration) },
                BearerTokenDefaults.AuthenticationScheme);

            return _options.BearerTokenProtector.Protect(ticket);
        }
    }
}
