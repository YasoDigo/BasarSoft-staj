using BasarStaj.Entity;
using BasarStaj.Dto;
using BasarStaj.Resources;
using BasarStaj.UnitOfWork;
using NetTopologySuite.IO;
using NetTopologySuite;

namespace BasarStaj.Services
{
    public class EFService : IPointService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly ILogger<EFService> _logger;
        private readonly WKTReader _wktReader;
        private readonly WKTWriter _wktWriter;

        public EFService(IUnitOfWork unitOfWork, ILogger<EFService> logger)
        {
            _unitOfWork = unitOfWork;
            _logger = logger;

            var geometryFactory = NtsGeometryServices.Instance.CreateGeometryFactory(srid: 4326);
            _wktReader = new WKTReader(geometryFactory);
            _wktWriter = new WKTWriter();
        }

        public async Task<ApiResponse<List<Point>>> GetAllAsync()
        {
            _logger.LogInformation("GetAllAsync method called with Repository Pattern");
            try
            {
                var points = await _unitOfWork.Points.GetAllAsync();
                var pointList = points.ToList();

                // Geometry'den WKT oluştur (response için)
                foreach (var point in pointList)
                {
                    if (point.Geometry != null)
                    {
                        point.WKT = _wktWriter.Write(point.Geometry);
                    }
                }

                _logger.LogInformation($"Retrieved {pointList.Count} points from database");
                return ApiResponse<List<Point>>.SuccessResponse(pointList, Messages.Successful);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in GetAllAsync");
                return ApiResponse<List<Point>>.ErrorResponse(Messages.Failed);
            }
        }

        // YENİ EKLENEN ARAMA METODU
        public async Task<ApiResponse<List<Point>>> SearchAsync(string searchTerm)
        {
            _logger.LogInformation("SearchAsync called with term: {SearchTerm}", searchTerm);

            if (string.IsNullOrWhiteSpace(searchTerm))
            {
                // Boş arama terimiyse tüm kayıtları getir
                return await GetAllAsync();
            }

            try
            {
                var searchValue = searchTerm.Trim();

                // Repository'den arama yap (name ve WKT alanlarında)
                var allPoints = await _unitOfWork.Points.GetAllAsync();
                var filteredPoints = allPoints.Where(p =>
                    p.Name.Contains(searchValue, StringComparison.OrdinalIgnoreCase) ||
                    (p.Geometry != null && _wktWriter.Write(p.Geometry).Contains(searchValue, StringComparison.OrdinalIgnoreCase))
                ).ToList();

                // Geometry'den WKT oluştur (response için)
                foreach (var point in filteredPoints)
                {
                    if (point.Geometry != null)
                    {
                        point.WKT = _wktWriter.Write(point.Geometry);
                    }
                }

                _logger.LogInformation($"Search '{searchValue}' returned {filteredPoints.Count} results");
                return ApiResponse<List<Point>>.SuccessResponse(filteredPoints, $"{filteredPoints.Count} sonuç bulundu");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in SearchAsync with term: {SearchTerm}", searchTerm);
                return ApiResponse<List<Point>>.ErrorResponse("Arama sırasında hata oluştu");
            }
        }

        public async Task<ApiResponse<Point>> AddAsync(PointDto pointDto)
        {
            _logger.LogInformation("AddAsync called with Name: {Name}, WKT: {WKT}", pointDto.Name, pointDto.WKT);

            var validationResult = ValidatePointDto(pointDto);
            if (!validationResult.IsValid)
            {
                _logger.LogWarning("Validation failed: {Error}", validationResult.ErrorMessage);
                return ApiResponse<Point>.ErrorResponse(validationResult.ErrorMessage);
            }

            try
            {
                await _unitOfWork.BeginTransactionAsync();

                var geometry = ConvertWktToGeometry(pointDto.WKT);
                if (geometry == null)
                {
                    await _unitOfWork.RollbackTransactionAsync();
                    return ApiResponse<Point>.ErrorResponse("Invalid WKT format");
                }

                var point = new Point
                {
                    Name = pointDto.Name.Trim(),
                    Geometry = geometry
                };

                await _unitOfWork.Points.AddAsync(point);
                await _unitOfWork.SaveAsync();
                await _unitOfWork.CommitTransactionAsync();

                // Response için WKT set et
                point.WKT = _wktWriter.Write(point.Geometry);

                _logger.LogInformation("Point added successfully with ID: {Id}", point.Id);
                return ApiResponse<Point>.SuccessResponse(point, Messages.Successful);
            }
            catch (Exception ex)
            {
                await _unitOfWork.RollbackTransactionAsync();
                _logger.LogError(ex, "Error in AddAsync");
                return ApiResponse<Point>.ErrorResponse(Messages.Failed);
            }
        }

        public async Task<ApiResponse<Point>> GetByIdAsync(int id)
        {
            _logger.LogInformation("GetByIdAsync called with ID: {Id}", id);
            try
            {
                var point = await _unitOfWork.Points.GetByIdAsync(id);

                if (point == null)
                {
                    _logger.LogWarning("Point with ID {Id} not found", id);
                    return ApiResponse<Point>.ErrorResponse("Point not found");
                }

                // Geometry'den WKT oluştur
                if (point.Geometry != null)
                {
                    point.WKT = _wktWriter.Write(point.Geometry);
                }

                _logger.LogInformation("Point found: {Name}", point.Name);
                return ApiResponse<Point>.SuccessResponse(point, Messages.Successful);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in GetByIdAsync with ID: {Id}", id);
                return ApiResponse<Point>.ErrorResponse(Messages.Failed);
            }
        }

        public async Task<ApiResponse<Point>> UpdateAsync(int id, PointDto pointDto)
        {
            _logger.LogInformation("UpdateAsync called for ID: {Id}", id);

            var validationResult = ValidatePointDto(pointDto);
            if (!validationResult.IsValid)
            {
                return ApiResponse<Point>.ErrorResponse(validationResult.ErrorMessage);
            }

            try
            {
                await _unitOfWork.BeginTransactionAsync();

                var point = await _unitOfWork.Points.GetByIdAsync(id);
                if (point == null)
                {
                    await _unitOfWork.RollbackTransactionAsync();
                    return ApiResponse<Point>.ErrorResponse("Point not found");
                }

                var geometry = ConvertWktToGeometry(pointDto.WKT);
                if (geometry == null)
                {
                    await _unitOfWork.RollbackTransactionAsync();
                    return ApiResponse<Point>.ErrorResponse("Invalid WKT format");
                }

                point.Name = pointDto.Name.Trim();
                point.Geometry = geometry;

                _unitOfWork.Points.Update(point);
                await _unitOfWork.SaveAsync();
                await _unitOfWork.CommitTransactionAsync();

                // Response için WKT set et
                point.WKT = _wktWriter.Write(point.Geometry);

                _logger.LogInformation("Point updated successfully: ID {Id}", id);
                return ApiResponse<Point>.SuccessResponse(point, Messages.Successful);
            }
            catch (Exception ex)
            {
                await _unitOfWork.RollbackTransactionAsync();
                _logger.LogError(ex, "Error in UpdateAsync for ID: {Id}", id);
                return ApiResponse<Point>.ErrorResponse(Messages.Failed);
            }
        }

        public async Task<ApiResponse<object>> DeleteAsync(int id)
        {
            _logger.LogInformation("DeleteAsync called for ID: {Id}", id);
            try
            {
                await _unitOfWork.BeginTransactionAsync();

                var point = await _unitOfWork.Points.GetByIdAsync(id);
                if (point == null)
                {
                    await _unitOfWork.RollbackTransactionAsync();
                    return ApiResponse<object>.ErrorResponse("Point not found");
                }

                _unitOfWork.Points.Remove(point);
                await _unitOfWork.SaveAsync();
                await _unitOfWork.CommitTransactionAsync();

                _logger.LogInformation("Point deleted successfully: ID {Id}", id);
                return ApiResponse<object>.SuccessResponse(null, Messages.Successful);
            }
            catch (Exception ex)
            {
                await _unitOfWork.RollbackTransactionAsync();
                _logger.LogError(ex, "Error in DeleteAsync for ID: {Id}", id);
                return ApiResponse<object>.ErrorResponse(Messages.Failed);
            }
        }

        public async Task<ApiResponse<List<Point>>> AddRangeAsync(List<PointDto> pointDtos)
        {
            _logger.LogInformation("AddRangeAsync called with {Count} points", pointDtos?.Count ?? 0);

            if (pointDtos == null || pointDtos.Count == 0)
            {
                return ApiResponse<List<Point>>.ErrorResponse("No points provided");
            }

            var validPoints = new List<Point>();
            var invalidPoints = new List<string>();

            foreach (var pointDto in pointDtos)
            {
                var validationResult = ValidatePointDto(pointDto);
                if (!validationResult.IsValid)
                {
                    invalidPoints.Add($"Point '{pointDto.Name}': {validationResult.ErrorMessage}");
                    continue;
                }

                var geometry = ConvertWktToGeometry(pointDto.WKT);
                if (geometry == null)
                {
                    invalidPoints.Add($"Point '{pointDto.Name}': Invalid WKT format");
                    continue;
                }

                validPoints.Add(new Point
                {
                    Name = pointDto.Name.Trim(),
                    Geometry = geometry
                });
            }

            if (validPoints.Count == 0)
            {
                return ApiResponse<List<Point>>.ErrorResponse("No valid points to insert");
            }

            try
            {
                await _unitOfWork.BeginTransactionAsync();

                await _unitOfWork.Points.AddRangeAsync(validPoints);
                await _unitOfWork.SaveAsync();
                await _unitOfWork.CommitTransactionAsync();

                // Response için WKT set et
                foreach (var point in validPoints)
                {
                    if (point.Geometry != null)
                    {
                        point.WKT = _wktWriter.Write(point.Geometry);
                    }
                }

                _logger.LogInformation("Successfully added {Count} points", validPoints.Count);
                return ApiResponse<List<Point>>.SuccessResponse(validPoints, Messages.Successful);
            }
            catch (Exception ex)
            {
                await _unitOfWork.RollbackTransactionAsync();
                _logger.LogError(ex, "Error in AddRangeAsync");
                return ApiResponse<List<Point>>.ErrorResponse(Messages.Failed);
            }
        }

        // GeoJSON metodları EFService içinde
        public async Task<Dictionary<string, object>> GetAllAsGeoJsonAsync()
        {
            try
            {
                return await _unitOfWork.Points.GetAllPointsAsGeoJsonAsync();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting all points as GeoJSON");
                return null;
            }
        }

        public async Task<Dictionary<string, object>> GetByIdAsGeoJsonAsync(int id)
        {
            try
            {
                return await _unitOfWork.Points.GetPointAsGeoJsonAsync(id);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting point {Id} as GeoJSON", id);
                return null;
            }
        }

        private ValidationResult ValidatePointDto(PointDto pointDto)
        {
            if (string.IsNullOrWhiteSpace(pointDto.Name))
                return new ValidationResult(false, "Name cannot be empty");

            if (pointDto.Name.Length > 14)
                return new ValidationResult(false, "Name cannot be longer than 14 characters");

            if (string.IsNullOrWhiteSpace(pointDto.WKT))
                return new ValidationResult(false, "WKT cannot be empty");

            if (!IsValidWKT(pointDto.WKT))
                return new ValidationResult(false, "Invalid WKT format");

            return new ValidationResult(true, null);
        }

        private NetTopologySuite.Geometries.Geometry ConvertWktToGeometry(string wkt)
        {
            try
            {
                var geometry = _wktReader.Read(wkt.Trim());
                geometry.SRID = 4326;
                return geometry;
            }
            catch
            {
                return null;
            }
        }

        public bool IsValidWKT(string wkt)
        {
            try
            {
                var geometry = _wktReader.Read(wkt.Trim());
                return geometry != null && geometry.IsValid;
            }
            catch
            {
                return false;
            }
        }

        private class ValidationResult
        {
            public bool IsValid { get; }
            public string ErrorMessage { get; }

            public ValidationResult(bool isValid, string errorMessage)
            {
                IsValid = isValid;
                ErrorMessage = errorMessage;
            }
        }
    }
}