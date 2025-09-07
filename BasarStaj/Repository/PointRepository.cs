using BasarStaj.Entity;
using BasarStaj.Data;
using Microsoft.EntityFrameworkCore;
using NetTopologySuite.Geometries;
using NetTopologySuite.IO;
using NetTopologySuite;
using Point = BasarStaj.Entity.Point;

namespace BasarStaj.Repository
{
    public class PointRepository : GenericRepository<Point>, IPointRepository
    {
        private readonly WKTWriter _wktWriter;
        public PointRepository(AppDbContext context) : base(context)
        {
            _wktWriter = new WKTWriter();
        }

        public async Task<IEnumerable<Point>> GetPointsByGeometryTypeAsync(string geometryType)
        {
            return await _dbSet
                .Where(p => p.Geometry.GeometryType == geometryType)
                .OrderBy(p => p.Id)
                .ToListAsync();
        }

        public async Task<IEnumerable<Point>> GetPointsWithinDistanceAsync(Coordinate coordinate, double distance)
        {
            var point = new NetTopologySuite.Geometries.Point(coordinate) { SRID = 4326 };

            return await _dbSet
                .Where(p => p.Geometry.Distance(point) <= distance)
                .OrderBy(p => p.Id)
                .ToListAsync();
        }

        public async Task<Point> GetPointWithGeometryAsync(int id)
        {
            return await _dbSet
                .FirstOrDefaultAsync(p => p.Id == id);
        }

        // GeoJSON dönüştürme metodları repository içinde
        public async Task<Dictionary<string, object>> GetPointAsGeoJsonAsync(int id)
        {
            var point = await GetByIdAsync(id);
            if (point?.Geometry == null) return null;

            return CreateGeoJsonFeature(point);
        }

        public async Task<Dictionary<string, object>> GetAllPointsAsGeoJsonAsync()
        {
            var points = await GetAllAsync();
            var features = new List<Dictionary<string, object>>();

            foreach (var point in points.Where(p => p.Geometry != null))
            {
                features.Add(CreateGeoJsonFeature(point));
            }

            return new Dictionary<string, object>
            {
                ["type"] = "FeatureCollection",
                ["features"] = features
            };
        }

        private Dictionary<string, object> CreateGeoJsonFeature(Point point)
        {
            var coordinates = ExtractCoordinatesFromGeometry(point.Geometry);

            return new Dictionary<string, object>
            {
                ["geometry"] = new Dictionary<string, object>
                {
                    ["type"] = point.Geometry.GeometryType,
                    ["coordinates"] = coordinates
                },
                // ...
            };
        }

        private object ExtractCoordinatesFromGeometry(Geometry geometry)
        {
            return geometry.GeometryType switch
            {
                "Point" => new[] { geometry.Coordinate.X, geometry.Coordinate.Y },
                "LineString" => geometry.Coordinates.Select(c => new[] { c.X, c.Y }).ToArray(),
                "Polygon" => new[] { geometry.Coordinates.Select(c => new[] { c.X, c.Y }).ToArray() },
                _ => geometry.Coordinates.Select(c => new[] { c.X, c.Y }).ToArray()
            };
        }
    }
}