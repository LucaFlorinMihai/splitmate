using System.Globalization;
using System.Text.RegularExpressions;

namespace SplitmateAPI.Services
{
    /// <summary>Scoate totalul și produsele din textul citit de OCR de pe un bon fiscal românesc.</summary>
    public static class ReceiptParser
    {
        public static decimal ExtractTotal(string extractedText)
        {
            var lines = GetReceiptLines(extractedText);
            var preferredLabels = new[] { "TOTAL DE PLATA", "TOTAL PLATA", "TOTAL LEI", "TOTAL GENERAL", "TOTAL" };

            foreach (var label in preferredLabels)
            {
                var totalLine = lines.FirstOrDefault(line =>
                {
                    var upper = line.ToUpperInvariant();
                    return upper.Contains(label) && !upper.Contains("SUBTOTAL") && !upper.Contains("REDUCERE") && !upper.Contains("TVA");
                });

                if (totalLine != null && TryGetLastPositiveAmount(totalLine, out var amount)) return amount;
            }

            return lines
                .Where(line => !line.ToUpperInvariant().Contains("REDUCERE"))
                .SelectMany(line => Regex.Matches(line, @"-?\d+(?:[\.,]\d{2})").Cast<Match>())
                .Select(match => ParseMoney(match.Value))
                .Where(a => a > 0)
                .LastOrDefault();
        }

        public static List<ReceiptItem> ExtractItems(string extractedText)
        {
            var items = new List<ReceiptItem>();
            var descriptionBuffer = new List<string>();
            var lines = GetReceiptLines(extractedText);

            for (var index = 0; index < lines.Count; index++)
            {
                var line = lines[index];
                var upper = line.ToUpperInvariant();
                if (IsReceiptTotalsLine(upper)) break;
                if (IsItemNoiseLine(upper)) { descriptionBuffer.Clear(); continue; }

                if (TryParseItemLine(line, out var itemLine))
                {
                    if (HasImmediateFullDiscount(lines, index, itemLine.Amount)) { descriptionBuffer.Clear(); continue; }

                    var descriptionParts = descriptionBuffer.Concat(string.IsNullOrWhiteSpace(itemLine.DescriptionPrefix) ? Array.Empty<string>() : new[] { itemLine.DescriptionPrefix }).ToList();
                    var description = CleanItemDescription(string.Join(" ", descriptionParts));

                    if (IsValidItemDescription(description) && itemLine.Amount > 0)
                    {
                        items.Add(new ReceiptItem(description, itemLine.Amount));
                    }
                    descriptionBuffer.Clear();
                }
                else if (IsLikelyItemDescription(line))
                {
                    descriptionBuffer.Add(line);
                    if (descriptionBuffer.Count > 2) descriptionBuffer.RemoveAt(0);
                }
            }
            return MergeDuplicateItems(items);
        }

        private static List<string> GetReceiptLines(string text)
        {
            return text.Split(new[] { "\r\n", "\n" }, StringSplitOptions.RemoveEmptyEntries)
                       .Select(line => Regex.Replace(line, @"\s+", " ").Trim())
                       .Where(line => line.Length > 0).ToList();
        }

        private static bool TryParseItemLine(string line, out ParsedItemLine item)
        {
            var equalsMatch = Regex.Match(line, @"^(?<prefix>.*?)(?:\d+(?:[\.,]\d+)?\s*)?(?:BUC|BC|PCS|KG|G|L|ML)\s*X\s*\d+(?:[\.,]\d{2})\s*=\s*(?<amount>\d+(?:[\.,]\d{2}))", RegexOptions.IgnoreCase);
            if (equalsMatch.Success)
            {
                item = new ParsedItemLine(CleanItemDescription(equalsMatch.Groups["prefix"].Value), ParseMoney(equalsMatch.Groups["amount"].Value));
                return true;
            }
            item = new ParsedItemLine(string.Empty, 0);
            return false;
        }

        private static bool TryGetLastPositiveAmount(string line, out decimal amount)
        {
            var values = Regex.Matches(line, @"-?\d+(?:[\.,]\d{2})").Cast<Match>().Select(m => ParseMoney(m.Value)).Where(v => v > 0).ToList();
            amount = values.LastOrDefault();
            return amount > 0;
        }

        private static decimal ParseMoney(string value)
        {
            return decimal.TryParse(value.Replace(',', '.'), NumberStyles.Number | NumberStyles.AllowLeadingSign, CultureInfo.InvariantCulture, out var result) ? Math.Round(result, 2) : 0;
        }

        private static bool IsReceiptTotalsLine(string upperLine) => upperLine.Contains("TOTAL PRET") || upperLine.Contains("TOTAL PLATA");

        private static bool IsItemNoiseLine(string upperLine) => upperLine.Contains("REDUCERE") || upperLine.Contains("TVA") || upperLine.Contains("CARD") || upperLine.Contains("CIF") || IsCompanyLine(upperLine);

        // Antetul bonului („MEGA MARKET SRL”) nu trebuie lipit de numele primului produs.
        private static bool IsCompanyLine(string upperLine) => Regex.IsMatch(upperLine, @"\bS\.?\s?(R\.?\s?L|A)\b\.?\s*$");

        private static bool HasImmediateFullDiscount(List<string> lines, int itemLineIndex, decimal amount)
        {
            var maxIndex = Math.Min(lines.Count - 1, itemLineIndex + 3);
            for (var i = itemLineIndex + 1; i <= maxIndex; i++)
            {
                if (lines[i].ToUpperInvariant().Contains("REDUCERE") && ParseMoney(Regex.Match(lines[i], @"-\d+(?:[\.,]\d{2})").Value) == -amount) return true;
            }
            return false;
        }

        private static bool IsLikelyItemDescription(string line) => Regex.Matches(line, @"\p{L}").Count >= 3;

        private static string CleanItemDescription(string description) => Regex.Replace(description, @"^\s*[\d\s/.,:-]+", "").Trim();

        private static bool IsValidItemDescription(string description) => description.Length >= 3;

        // Același produs trecut de două ori pe bon a fost cumpărat de două ori: sumele se adună.
        private static List<ReceiptItem> MergeDuplicateItems(List<ReceiptItem> items) => items
            .GroupBy(item => item.Description.ToUpperInvariant())
            .Select(group => new ReceiptItem(group.First().Description, group.Sum(item => item.Amount)))
            .ToList();

        public sealed record ReceiptItem(string Description, decimal Amount);

        private sealed record ParsedItemLine(string DescriptionPrefix, decimal Amount);
    }
}
