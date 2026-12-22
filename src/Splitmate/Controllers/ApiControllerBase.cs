using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace SplitmateAPI.Controllers
{
    /// <summary>
    /// Baza comună: orice endpoint cere autentificare, iar identitatea vine din token,
    /// niciodată din datele trimise de client.
    /// </summary>
    [ApiController]
    [Authorize]
    [Route("api/[controller]")]
    public abstract class ApiControllerBase : ControllerBase
    {
        protected int CurrentUserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        protected BadRequestObjectResult Invalid(string message) => BadRequest(new { message });

        protected NotFoundObjectResult Missing(string message) => NotFound(new { message });
    }
}
