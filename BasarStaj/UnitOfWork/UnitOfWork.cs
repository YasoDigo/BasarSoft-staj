using BasarStaj.Data;
using BasarStaj.Repository;
using Microsoft.EntityFrameworkCore.Storage;

namespace BasarStaj.UnitOfWork
{
    public class UnitOfWork : IUnitOfWork
    {
        private readonly AppDbContext _context;
        private readonly Dictionary<Type, object> _repositories;
        private IDbContextTransaction _transaction;

        public UnitOfWork(AppDbContext context)
        {
            _context = context;
            _repositories = new Dictionary<Type, object>();
        }

        public IPointRepository Points =>
            (IPointRepository)GetRepository<IPointRepository>(() => new PointRepository(_context));

        public IGenericRepository<T> Repository<T>() where T : class
        {
            return (IGenericRepository<T>)GetRepository<IGenericRepository<T>>(() => new GenericRepository<T>(_context));
        }

        private object GetRepository<T>(Func<object> factory)
        {
            var type = typeof(T);
            if (!_repositories.ContainsKey(type))
            {
                _repositories[type] = factory();
            }
            return _repositories[type];
        }

        public async Task<int> SaveAsync()
        {
            return await _context.SaveChangesAsync();
        }

        public async Task BeginTransactionAsync()
        {
            _transaction = await _context.Database.BeginTransactionAsync();
        }

        public async Task CommitTransactionAsync()
        {
            if (_transaction != null)
            {
                await _transaction.CommitAsync();
                await _transaction.DisposeAsync();
                _transaction = null;
            }
        }

        public async Task RollbackTransactionAsync()
        {
            if (_transaction != null)
            {
                await _transaction.RollbackAsync();
                await _transaction.DisposeAsync();
                _transaction = null;
            }
        }

        public void Dispose()
        {
            _transaction?.Dispose();
            _context?.Dispose();
        }
    }
}