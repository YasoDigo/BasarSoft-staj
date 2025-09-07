using BasarStaj.Entity;
using NetTopologySuite.Geometries;
using Point = BasarStaj.Entity.Point;

namespace BasarStaj.Repository
{
    public interface IPointRepository : IGenericRepository<Point>
    {
        Task<IEnumerable<Point>> GetPointsByGeometryTypeAsync(string geometryType);
        Task<IEnumerable<Point>> GetPointsWithinDistanceAsync(Coordinate coordinate, double distance);
        Task<Point> GetPointWithGeometryAsync(int id);
        Task<Dictionary<string, object>> GetPointAsGeoJsonAsync(int id);
        Task<Dictionary<string, object>> GetAllPointsAsGeoJsonAsync();
    }
}