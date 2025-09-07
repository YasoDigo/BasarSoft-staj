using BasarStaj.Repository;

namespace BasarStaj.UnitOfWork
{
    public interface IUnitOfWork : IDisposable
    {
        IPointRepository Points { get; }
        IGenericRepository<T> Repository<T>() where T : class;
        Task<int> SaveAsync();
        Task BeginTransactionAsync();
        Task CommitTransactionAsync();
        Task RollbackTransactionAsync();
    }
}