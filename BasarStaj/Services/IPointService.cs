using BasarStaj.Dto;
using BasarStaj.Entity;


namespace BasarStaj.Services
{
    public interface IPointService
    {
        Task<ApiResponse<List<Point>>> GetAllAsync();
        Task<ApiResponse<Point>> AddAsync(PointDto pointDto);
        Task<ApiResponse<Point>> GetByIdAsync(int id);
        Task<ApiResponse<Point>> UpdateAsync(int id, PointDto pointDto);
        Task<ApiResponse<object>> DeleteAsync(int id);
        Task<ApiResponse<List<Point>>> AddRangeAsync(List<PointDto> pointDtos);
        bool IsValidWKT(string wkt);

        Task<ApiResponse<List<Point>>> SearchAsync(string searchTerm);
    }
}
