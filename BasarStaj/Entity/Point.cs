using NetTopologySuite.Geometries;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;
namespace BasarStaj.Entity
{
    public class Point
    {
        public int Id { get; set; }
        public string Name { get; set; }

        [NotMapped]
        public string WKT { get; set; }

        [JsonIgnore]
        public Geometry Geometry { get; set; }
    }
}
