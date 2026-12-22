using Microsoft.AspNetCore.Mvc;
using SplitmateAPI.Services;
using Tesseract;

namespace SplitmateAPI.Controllers
{
    public class OcrController : ApiControllerBase
    {
        private const long MaxReceiptBytes = 10 * 1024 * 1024;

        // Cererea multipart are câțiva octeți în plus față de fișier.
        private const long MaxRequestBytes = MaxReceiptBytes + 64 * 1024;

        private static readonly string[] SupportedExtensions = { ".jpg", ".jpeg", ".png", ".bmp", ".tif", ".tiff" };

        private readonly string _tessdataPath;
        private readonly ILogger<OcrController> _logger;

        public OcrController(IWebHostEnvironment env, ILogger<OcrController> logger)
        {
            _tessdataPath = Path.Combine(env.ContentRootPath, "tessdata");
            _logger = logger;
        }

        // Swashbuckle nu poate descrie IFormFile împreună cu [FromForm], de aceea endpointul e ascuns din Swagger.
        [ApiExplorerSettings(IgnoreApi = true)]
        [HttpPost("scan")]
        [Consumes("multipart/form-data")]
        [RequestSizeLimit(MaxRequestBytes)]
        public async Task<IActionResult> ScanReceipt([FromForm] IFormFile file)
        {
            if (file.Length == 0)
            {
                return Invalid("Imaginea este goală. Alege alt fișier.");
            }

            if (file.Length > MaxReceiptBytes)
            {
                return Invalid("Imaginea este prea mare. Limita este de 10 MB.");
            }

            if (!SupportedExtensions.Contains(Path.GetExtension(file.FileName).ToLowerInvariant()))
            {
                return Invalid("Format neacceptat. Încarcă o imagine JPG, PNG, BMP sau TIFF.");
            }

            using var buffer = new MemoryStream();
            await file.CopyToAsync(buffer);

            Pix image;
            try
            {
                image = Pix.LoadFromMemory(buffer.ToArray());
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Uploaded receipt is not a readable image.");
                return Invalid("Fișierul nu poate fi citit ca imagine. Încearcă altă poză.");
            }

            using (image)
            using (var engine = new TesseractEngine(_tessdataPath, "eng", EngineMode.LstmOnly))
            using (var page = engine.Process(image))
            {
                var text = page.GetText();
                return Ok(new
                {
                    TotalAmount = ReceiptParser.ExtractTotal(text),
                    Items = ReceiptParser.ExtractItems(text),
                    RawText = text
                });
            }
        }
    }
}
