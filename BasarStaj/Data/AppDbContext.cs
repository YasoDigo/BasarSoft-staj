using BasarStaj.Entity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace BasarStaj.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }

        public DbSet<Point> Points { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Point entity configuration
            modelBuilder.Entity<Point>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).ValueGeneratedOnAdd();
                entity.Property(e => e.Name).IsRequired().HasMaxLength(14);
                //entity.Property(e => e.WKT).IsRequired().HasColumnType("TEXT");

                // Geometry column için doğru mapping
                entity.Property(e => e.Geometry)
                    .HasColumnType("geometry")
                    .IsRequired(false);
            });
        }
    }
}
