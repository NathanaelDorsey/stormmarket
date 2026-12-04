// Product Detail Page
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productApi, cartApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { ProductResponse } from '../types/api';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const productId = Number(id);

  const { data: product, isLoading, error } = useQuery({
    queryKey: ['product', productId],
    queryFn: () => productApi.getById(productId),
    enabled: !!productId,
  });

  const addToCartMutation = useMutation({
    mutationFn: (quantity: number) => cartApi.addItem(productId, quantity),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });

  if (isLoading) {
    return <div className="loading">Loading product...</div>;
  }

  if (error) {
    return (
      <div className="alert alert-error">
        Failed to load product: {error.message}
        <div className="mt-3">
          <Link to="/" className="btn btn-primary">Back to Products</Link>
        </div>
      </div>
    );
  }

  const productData = product as ProductResponse | undefined;

  if (!productData) {
    return (
      <div className="alert alert-error">
        Product not found
        <div className="mt-3">
          <Link to="/" className="btn btn-primary">Back to Products</Link>
        </div>
      </div>
    );
  }

  const handleAddToCart = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAuthenticated) {
      // Redirect to login with return URL
      window.location.href = `/login?redirect=/products/${productId}`;
      return;
    }
    const formData = new FormData(e.currentTarget);
    const quantity = Number(formData.get('quantity')) || 1;
    addToCartMutation.mutate(quantity);
  };

  return (
    <div className="product-detail">
      <Link to="/" className="btn btn-outline btn-sm mb-4">
        ← Back to Products
      </Link>

      <div className="card" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', maxWidth: '900px' }}>
        {/* Image Gallery */}
        <div className="product-gallery" style={{ padding: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-bg)' }}>
          {productData.imageUrl ? (
            <img src={productData.imageUrl} alt={productData.name} style={{ maxWidth: '100%', maxHeight: '500px', borderRadius: 'var(--radius-lg)', boxShadow: 'var(--shadow-md)' }} />
          ) : (
            <div style={{ fontSize: '8rem', opacity: 0.3 }}>📦</div>
          )}
        </div>

        {/* Product Info */}
        <div className="product-info" style={{ padding: '2rem', display: 'flex', flexDirection: 'column' }}>
          {productData.categories && productData.categories.length > 0 && (
            <div className="mb-3">
              {productData.categories.map((cat) => (
                <span key={cat.id} className="btn btn-outline btn-sm" style={{ marginRight: '0.5rem', marginBottom: '0.5rem', cursor: 'default' }}>
                  {cat.name}
                </span>
              ))}
            </div>
          )}

          <h1 style={{ marginBottom: '0.5rem', fontSize: '2rem' }}>{productData.name}</h1>

          <div className="product-price" style={{ fontSize: '2rem', marginBottom: '1.5rem' }}>
            ${productData.price.toFixed(2)}
          </div>

          <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem', lineHeight: 1.6 }}>
            {productData.description}
          </p>

          <div className={`product-stock ${productData.stockQuantity === 0 ? 'out' : productData.stockQuantity < 10 ? 'low' : ''}`} style={{ marginBottom: '1.5rem', fontSize: '1rem' }}>
            {productData.stockQuantity === 0
              ? 'Out of Stock'
              : productData.stockQuantity < 10
              ? `Only ${productData.stockQuantity} left in stock`
              : `In Stock: ${productData.stockQuantity} available`}
          </div>

          {productData.stockQuantity > 0 && productData.isActive ? (
            <form onSubmit={handleAddToCart} style={{ marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                <label htmlFor="quantity" style={{ fontWeight: 500, marginBottom: 0 }}>
                  Quantity:
                </label>
                <input
                  type="number"
                  id="quantity"
                  name="quantity"
                  min="1"
                  max={productData.stockQuantity}
                  defaultValue="1"
                  style={{ width: '80px', padding: '0.625rem' }}
                  className="form-input"
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-lg"
                  disabled={addToCartMutation.isPending}
                >
                  {addToCartMutation.isPending ? 'Adding...' : 'Add to Cart'}
                </button>
              </div>
            </form>
          ) : (
            <div className="alert alert-info">
              This product is currently unavailable.
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '1.5rem', marginTop: '1.5rem' }}>
            <h3 style={{ marginBottom: '0.75rem' }}>Product Details</h3>
            <dl style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '0.5rem 1rem', fontSize: '0.9375rem' }}>
              <dt style={{ color: 'var(--color-text-muted)' }}>SKU</dt>
              <dd style={{ margin: 0, fontFamily: 'monospace' }}>{productData.id}</dd>
              <dt style={{ color: 'var(--color-text-muted)' }}>Status</dt>
              <dd style={{ margin: 0 }}>{productData.isActive ? 'Active' : 'Inactive'}</dd>
              <dt style={{ color: 'var(--color-text-muted)' }}>Categories</dt>
              <dd style={{ margin: 0 }}>
                {productData.categories?.map((c) => c.name).join(', ') || 'None'}
              </dd>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}