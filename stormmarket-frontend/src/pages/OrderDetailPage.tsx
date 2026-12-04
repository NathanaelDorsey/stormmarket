// Order Detail Page
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { orderApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { OrderResponse } from '../types/api';

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const orderId = Number(id);

  const { data: order, isLoading, error } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => orderApi.getById(orderId),
    enabled: !!orderId && isAuthenticated,
    retry: false,
  });

  const getStatusClass = (status: OrderResponse['status']) => {
    switch (status) {
      case 'PENDING': return 'status-pending';
      case 'CONFIRMED': return 'status-confirmed';
      case 'SHIPPED': return 'status-shipped';
      case 'DELIVERED': return 'status-delivered';
      case 'CANCELLED': return 'status-cancelled';
      case 'REFUNDED': return 'status-refunded';
      default: return '';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!isAuthenticated) {
    return (
      <div className="empty-state card">
        <div className="empty-state-icon" style={{ fontSize: '5rem' }}>🔐</div>
        <h2>Please log in to view order details</h2>
        <Link to={`/login?redirect=/orders/${orderId}`} className="btn btn-primary mt-3">
          Sign In
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return <div className="loading">Loading order...</div>;
  }

  if (error) {
    return (
      <div className="alert alert-error">
        Failed to load order: {error.message}
        <div className="mt-3">
          <Link to="/orders" className="btn btn-primary">Back to Orders</Link>
        </div>
      </div>
    );
  }

  const orderData = order as OrderResponse | undefined;

  if (!orderData) {
    return (
      <div className="alert alert-error">
        Order not found
        <div className="mt-3">
          <Link to="/orders" className="btn btn-primary">Back to Orders</Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <Link to="/orders" className="btn btn-outline btn-sm mb-2">← Back to Orders</Link>
          <h1 style={{ margin: '0.5rem 0 0' }}>Order #{orderData.id}</h1>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span className={`order-status ${getStatusClass(orderData.status)}`} style={{ fontSize: '1rem', padding: '0.5rem 1rem' }}>
            {orderData.status}
          </span>
          <p style={{ margin: '0.5rem 0 0', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
            Placed {formatDate(orderData.createdAt || '')}
          </p>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        <section className="card">
          <div className="card-header">Order Items</div>
          <div className="card-body">
            {orderData.items.map((item, index) => (
              <div key={index} className="order-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0', borderBottom: '1px solid var(--color-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ width: '60px', height: '60px', borderRadius: 'var(--radius-md)', background: 'var(--color-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>
                    📦
                  </div>
                  <div>
                    <div style={{ fontWeight: 500 }}>{item.productName}</div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                      Qty: {item.quantity} × ${item.productPrice.toFixed(2)}
                    </div>
                  </div>
                </div>
                <div style={{ fontWeight: 600 }}>${item.subtotal.toFixed(2)}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="card-header">Shipping Information</div>
          <div className="card-body">
            <p style={{ margin: 0, whiteSpace: 'pre-line', lineHeight: 1.6 }}>
              {orderData.shippingAddress}
            </p>
            {orderData.shippingPhone && (
              <p style={{ margin: '1rem 0 0', color: 'var(--color-text-muted)' }}>
                Phone: {orderData.shippingPhone}
              </p>
            )}
            {orderData.guestEmail && (
              <p style={{ margin: '1rem 0 0', color: 'var(--color-text-muted)' }}>
                Email: {orderData.guestEmail}
              </p>
            )}
          </div>

          <div className="card-header" style={{ marginTop: '1.5rem' }}>Order Summary</div>
          <div className="card-body">
            <div className="summary-row">
              <span>Subtotal</span>
              <span>${orderData.subtotal.toFixed(2)}</span>
            </div>
            {orderData.discountAmount > 0 && (
              <div className="summary-row" style={{ color: 'var(--color-success)' }}>
                <span>Discount ({orderData.couponCode})</span>
                <span>-${orderData.discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="summary-row total">
              <span>Total</span>
              <span>${orderData.total.toFixed(2)}</span>
            </div>
          </div>

          {orderData.updatedAt && orderData.updatedAt !== orderData.createdAt && (
            <>
              <div className="card-header" style={{ marginTop: '1.5rem' }}>Timeline</div>
              <div className="card-body">
                <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                  Last updated: {formatDate(orderData.updatedAt)}
                </p>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}