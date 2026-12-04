// Product List Page
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { productApi } from '../api/client';
import type { ProductResponse } from '../types/api';

export function ProductListPage() {
  const { data: products, isLoading, error } = useQuery({
    queryKey: ['products'],
    queryFn: () => productApi.getAll(),
  });

  if (isLoading) {
    return <div className="loading">Loading products...</div>;
  }

  if (error) {
    return (
      <div className="alert alert-error">
        Failed to load products: {error.message}
      </div>
    );
  }

  const productList = products as ProductResponse[] | undefined;

  return (
    <div>
      <header className="mb-4">
        <h1>Products</h1>
        <p className="text-center text-muted">Browse our catalog</p>
      </header>

      {productList && productList.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📦</div>
          <h2>No products found</h2>
          <p>Check back later for new arrivals.</p>
        </div>
      ) : (
        <div className="product-grid" role="list">
          {productList?.map((product: ProductResponse) => (
            <article key={product.id} className="card product-card" role="listitem">
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="product-image"
                  loading="lazy"
                />
              ) : (
                <div className="product-image" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-muted)' }}>
                  📦
                </div>
              )}
              <div className="product-info">
                <h2 className="product-name">{product.name}</h2>
                <p className="product-description">{product.description}</p>
                <div className="product-price">${product.price.toFixed(2)}</div>
                <div className={`product-stock ${product.stockQuantity === 0 ? 'out' : product.stockQuantity < 10 ? 'low' : ''}`}>
                  {product.stockQuantity === 0 ? 'Out of Stock' : product.stockQuantity < 10 ? `Only ${product.stockQuantity} left` : `In Stock: ${product.stockQuantity}`}
                </div>
                <Link
                  to={`/products/${product.id}`}
                  className="btn btn-primary"
                  aria-disabled={product.stockQuantity === 0 || !product.isActive}
                  style={{ pointerEvents: product.stockQuantity === 0 || !product.isActive ? 'none' : 'auto', opacity: product.stockQuantity === 0 || !product.isActive ? 0.6 : 1 }}
                >
                  View Details
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}