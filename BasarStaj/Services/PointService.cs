using BasarStaj.Dto;
using BasarStaj.Entity;
using BasarStaj.Resources;
using BasarStaj.Services;
using System.Text.RegularExpressions;

namespace BasarStaj.Services
{
    public class PointService : IPointService
    {
        private static List<Point> liste = new List<Point>();
        private static int nextId = 1;

        public async Task<ApiResponse<List<Point>>> GetAllAsync()
        {
            return ApiResponse<List<Point>>.SuccessResponse(liste, Messages.Successful);
        }

        // YENİ EKLENEN ARAMA METODU
        public async Task<ApiResponse<List<Point>>> SearchAsync(string searchTerm)
        {
            if (string.IsNullOrWhiteSpace(searchTerm))
            {
                // Boş arama terimiyse tüm kayıtları getir
                return await GetAllAsync();
            }

            try
            {
                var searchValue = searchTerm.Trim();

                // In-memory listede Name ve WKT alanlarında arama yap (case-insensitive)
                var filteredPoints = liste.Where(p =>
                    p.Name.Contains(searchValue, StringComparison.OrdinalIgnoreCase) ||
                    p.WKT.Contains(searchValue, StringComparison.OrdinalIgnoreCase)
                ).ToList();

                return ApiResponse<List<Point>>.SuccessResponse(filteredPoints, $"{filteredPoints.Count} sonuç bulundu");
            }
            catch (Exception)
            {
                return ApiResponse<List<Point>>.ErrorResponse("Arama sırasında hata oluştu");
            }
        }

        public async Task<ApiResponse<Point>> AddAsync(PointDto pointDto)
        {
            if (string.IsNullOrEmpty(pointDto.Name) || pointDto.Name.Length > 14)
            {
                return ApiResponse<Point>.ErrorResponse(Messages.Failed);
            }

            if (string.IsNullOrEmpty(pointDto.WKT) || !IsValidWKT(pointDto.WKT))
            {
                return ApiResponse<Point>.ErrorResponse(Messages.Failed);
            }

            var point = new Point
            {
                Id = nextId++,
                Name = pointDto.Name,
                WKT = pointDto.WKT
            };

            liste.Add(point);
            return ApiResponse<Point>.SuccessResponse(point, Messages.Successful);
        }

        public async Task<ApiResponse<Point>> GetByIdAsync(int id)
        {
            var point = liste.FirstOrDefault(p => p.Id == id);
            if (point == null)
            {
                return ApiResponse<Point>.ErrorResponse(Messages.Failed);
            }

            return ApiResponse<Point>.SuccessResponse(point, Messages.Successful);
        }

        public async Task<ApiResponse<Point>> UpdateAsync(int id, PointDto pointDto)
        {
            var point = liste.FirstOrDefault(p => p.Id == id);
            if (point == null)
            {
                return ApiResponse<Point>.ErrorResponse(Messages.Failed);
            }

            if (string.IsNullOrEmpty(pointDto.Name) || pointDto.Name.Length > 14)
            {
                return ApiResponse<Point>.ErrorResponse(Messages.Failed);
            }

            if (string.IsNullOrEmpty(pointDto.WKT) || !IsValidWKT(pointDto.WKT))
            {
                return ApiResponse<Point>.ErrorResponse(Messages.Failed);
            }

            point.Name = pointDto.Name;
            point.WKT = pointDto.WKT;

            return ApiResponse<Point>.SuccessResponse(point, Messages.Successful);
        }

        public async Task<ApiResponse<object>> DeleteAsync(int id)
        {
            var point = liste.FirstOrDefault(p => p.Id == id);
            if (point == null)
            {
                return ApiResponse<object>.ErrorResponse(Messages.Failed);
            }

            liste.Remove(point);
            return ApiResponse<object>.SuccessResponse(null, Messages.Successful);
        }

        public async Task<ApiResponse<List<Point>>> AddRangeAsync(List<PointDto> pointDtos)
        {
            if (pointDtos == null || pointDtos.Count == 0)
            {
                return ApiResponse<List<Point>>.ErrorResponse(Messages.Failed);
            }

            var validPoints = new List<Point>();
            var invalidPoints = new List<string>();

            foreach (var pointDto in pointDtos)
            {
                var validationErrors = new List<string>();

                if (string.IsNullOrEmpty(pointDto.Name) || pointDto.Name.Length > 14)
                {
                    validationErrors.Add("Name validation error");
                }

                if (string.IsNullOrEmpty(pointDto.WKT) || !IsValidWKT(pointDto.WKT))
                {
                    validationErrors.Add("Invalid WKT format");
                }

                if (validationErrors.Count > 0)
                {
                    invalidPoints.Add($"Point '{pointDto.Name}': {string.Join(", ", validationErrors)}");
                }
                else
                {
                    var point = new Point
                    {
                        Id = nextId++,
                        Name = pointDto.Name,
                        WKT = pointDto.WKT
                    };
                    validPoints.Add(point);
                }
            }

            if (validPoints.Count == 0)
            {
                return ApiResponse<List<Point>>.ErrorResponse(Messages.Failed);
            }

            liste.AddRange(validPoints);
            return ApiResponse<List<Point>>.SuccessResponse(validPoints, Messages.Successful);
        }

        public bool IsValidWKT(string WKT)
        {
            WKT = WKT.Trim();

            if (string.IsNullOrWhiteSpace(WKT))
            {
                return false;
            }

            string pointRegex = @"^POINT\s*\(\s*-?\d+(\.\d+)?\s+-?\d+(\.\d+)?\s*\)$";
            string lineRegex = @"^LINESTRING\s*\(\s*-?\d+(\.\d+)?\s+-?\d+(\.\d+)?(\s*,\s*-?\d+(\.\d+)?\s+-?\d+(\.\d+)?)+\s*\)$";
            string polygonRegex = @"^POLYGON\s*\(\(\s*-?\d+(\.\d+)?\s+-?\d+(\.\d+)?(\s*,\s*-?\d+(\.\d+)?\s+-?\d+(\.\d+)?)+\s*\)\)$";

            List<string> extractCoordinates(string input)
            {
                int first = input.IndexOf('(');
                int last = input.LastIndexOf(')');
                if (first < 0 || last < 0 || last <= first) return new List<string>();

                string inside = input.Substring(first + 1, last - first - 1).Trim();

                if (inside.StartsWith("(") && inside.EndsWith(")"))
                    inside = inside.Substring(1, inside.Length - 2).Trim();

                var parts = inside.Split(',', StringSplitOptions.RemoveEmptyEntries);
                return parts.Select(p => p.Trim()).ToList();
            }

            if (Regex.IsMatch(WKT, pointRegex, RegexOptions.IgnoreCase))
            {
                return true;
            }
            else if (Regex.IsMatch(WKT, lineRegex, RegexOptions.IgnoreCase))
            {
                var coords = extractCoordinates(WKT);
                return coords.Count >= 2;
            }
            else if (Regex.IsMatch(WKT, polygonRegex, RegexOptions.IgnoreCase))
            {
                var coords = extractCoordinates(WKT);
                if (coords.Count < 4) return false;
                return coords[0] == coords[^1];
            }

            return false;
        }
    }
}