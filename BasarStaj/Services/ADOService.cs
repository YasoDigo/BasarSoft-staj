using BasarStaj.Entity;
using BasarStaj.Dto;
using BasarStaj.Resources;
using System.Text.RegularExpressions;
using Npgsql;
using System.Data;

namespace BasarStaj.Services
{
    public class ADOService : IPointService
    {
        private readonly string _connectionString;

        public ADOService(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("PostgreSQL");
        }

        public async Task<ApiResponse<List<Point>>> GetAllAsync()
        {
            try
            {
                var points = new List<Point>();

                using var connection = new NpgsqlConnection(_connectionString);
                await connection.OpenAsync();

                using var command = new NpgsqlCommand("SELECT Id, Name, WKT FROM Points ORDER BY Id", connection);
                using var reader = await command.ExecuteReaderAsync();

                while (await reader.ReadAsync())
                {
                    points.Add(new Point
                    {
                        Id = reader.GetInt32("Id"),
                        Name = reader.GetString("Name"),
                        WKT = reader.GetString("WKT")
                    });
                }

                return ApiResponse<List<Point>>.SuccessResponse(points, Messages.Successful);
            }
            catch (Exception)
            {
                return ApiResponse<List<Point>>.ErrorResponse(Messages.Failed);
            }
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
                var points = new List<Point>();
                var searchValue = $"%{searchTerm.Trim()}%";

                using var connection = new NpgsqlConnection(_connectionString);
                await connection.OpenAsync();

                // Name ve WKT alanlarında ILIKE ile arama (case-insensitive)
                using var command = new NpgsqlCommand(
                    "SELECT Id, Name, WKT FROM Points WHERE Name ILIKE @search OR WKT ILIKE @search ORDER BY Id",
                    connection);

                command.Parameters.AddWithValue("@search", searchValue);

                using var reader = await command.ExecuteReaderAsync();

                while (await reader.ReadAsync())
                {
                    points.Add(new Point
                    {
                        Id = reader.GetInt32("Id"),
                        Name = reader.GetString("Name"),
                        WKT = reader.GetString("WKT")
                    });
                }

                return ApiResponse<List<Point>>.SuccessResponse(points, $"{points.Count} sonuç bulundu");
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

            try
            {
                using var connection = new NpgsqlConnection(_connectionString);
                await connection.OpenAsync();

                using var command = new NpgsqlCommand(
                    "INSERT INTO Points (Name, WKT) VALUES (@name, @wkt) RETURNING Id, Name, WKT",
                    connection);

                command.Parameters.AddWithValue("@name", pointDto.Name);
                command.Parameters.AddWithValue("@wkt", pointDto.WKT);

                using var reader = await command.ExecuteReaderAsync();
                if (await reader.ReadAsync())
                {
                    var point = new Point
                    {
                        Id = reader.GetInt32("Id"),
                        Name = reader.GetString("Name"),
                        WKT = reader.GetString("WKT")
                    };

                    return ApiResponse<Point>.SuccessResponse(point, Messages.Successful);
                }

                return ApiResponse<Point>.ErrorResponse(Messages.Failed);
            }
            catch (Exception)
            {
                return ApiResponse<Point>.ErrorResponse(Messages.Failed);
            }
        }

        public async Task<ApiResponse<Point>> GetByIdAsync(int id)
        {
            try
            {
                using var connection = new NpgsqlConnection(_connectionString);
                await connection.OpenAsync();

                using var command = new NpgsqlCommand("SELECT Id, Name, WKT FROM Points WHERE Id = @id", connection);
                command.Parameters.AddWithValue("@id", id);

                using var reader = await command.ExecuteReaderAsync();
                if (await reader.ReadAsync())
                {
                    var point = new Point
                    {
                        Id = reader.GetInt32("Id"),
                        Name = reader.GetString("Name"),
                        WKT = reader.GetString("WKT")
                    };

                    return ApiResponse<Point>.SuccessResponse(point, Messages.Successful);
                }

                return ApiResponse<Point>.ErrorResponse(Messages.Failed);
            }
            catch (Exception)
            {
                return ApiResponse<Point>.ErrorResponse(Messages.Failed);
            }
        }

        public async Task<ApiResponse<Point>> UpdateAsync(int id, PointDto pointDto)
        {
            if (string.IsNullOrEmpty(pointDto.Name) || pointDto.Name.Length > 14)
            {
                return ApiResponse<Point>.ErrorResponse(Messages.Failed);
            }

            if (string.IsNullOrEmpty(pointDto.WKT) || !IsValidWKT(pointDto.WKT))
            {
                return ApiResponse<Point>.ErrorResponse(Messages.Failed);
            }

            try
            {
                using var connection = new NpgsqlConnection(_connectionString);
                await connection.OpenAsync();

                using var command = new NpgsqlCommand(
                    "UPDATE Points SET Name = @name, WKT = @wkt WHERE Id = @id RETURNING Id, Name, WKT",
                    connection);

                command.Parameters.AddWithValue("@id", id);
                command.Parameters.AddWithValue("@name", pointDto.Name);
                command.Parameters.AddWithValue("@wkt", pointDto.WKT);

                using var reader = await command.ExecuteReaderAsync();
                if (await reader.ReadAsync())
                {
                    var point = new Point
                    {
                        Id = reader.GetInt32("Id"),
                        Name = reader.GetString("Name"),
                        WKT = reader.GetString("WKT")
                    };

                    return ApiResponse<Point>.SuccessResponse(point, Messages.Successful);
                }

                return ApiResponse<Point>.ErrorResponse(Messages.Failed);
            }
            catch (Exception)
            {
                return ApiResponse<Point>.ErrorResponse(Messages.Failed);
            }
        }

        public async Task<ApiResponse<object>> DeleteAsync(int id)
        {
            try
            {
                using var connection = new NpgsqlConnection(_connectionString);
                await connection.OpenAsync();

                using var command = new NpgsqlCommand("DELETE FROM Points WHERE Id = @id", connection);
                command.Parameters.AddWithValue("@id", id);

                var rowsAffected = await command.ExecuteNonQueryAsync();
                if (rowsAffected > 0)
                {
                    return ApiResponse<object>.SuccessResponse(null, Messages.Successful);
                }

                return ApiResponse<object>.ErrorResponse(Messages.Failed);
            }
            catch (Exception)
            {
                return ApiResponse<object>.ErrorResponse(Messages.Failed);
            }
        }

        public async Task<ApiResponse<List<Point>>> AddRangeAsync(List<PointDto> pointDtos)
        {
            if (pointDtos == null || pointDtos.Count == 0)
            {
                return ApiResponse<List<Point>>.ErrorResponse(Messages.Failed);
            }

            var validPoints = new List<Point>();
            var invalidPoints = new List<string>();

            try
            {
                using var connection = new NpgsqlConnection(_connectionString);
                await connection.OpenAsync();

                using var transaction = await connection.BeginTransactionAsync();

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
                        using var command = new NpgsqlCommand(
                            "INSERT INTO Points (Name, WKT) VALUES (@name, @wkt) RETURNING Id, Name, WKT",
                            connection, transaction);

                        command.Parameters.AddWithValue("@name", pointDto.Name);
                        command.Parameters.AddWithValue("@wkt", pointDto.WKT);

                        using var reader = await command.ExecuteReaderAsync();
                        if (await reader.ReadAsync())
                        {
                            validPoints.Add(new Point
                            {
                                Id = reader.GetInt32("Id"),
                                Name = reader.GetString("Name"),
                                WKT = reader.GetString("WKT")
                            });
                        }
                    }
                }

                if (validPoints.Count == 0)
                {
                    await transaction.RollbackAsync();
                    return ApiResponse<List<Point>>.ErrorResponse(Messages.Failed);
                }

                await transaction.CommitAsync();
                return ApiResponse<List<Point>>.SuccessResponse(validPoints, Messages.Successful);
            }
            catch (Exception)
            {
                return ApiResponse<List<Point>>.ErrorResponse(Messages.Failed);
            }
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