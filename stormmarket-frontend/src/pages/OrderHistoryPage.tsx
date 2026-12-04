// Order History Page
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { orderApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { OrderResponse } from '../types/api';

export function OrderHistoryPage() {
  const { isAuthenticated } = useAuth();

  const { data: orders, isLoading, error } = useQuery({
    queryKey: ['orders'],
    queryFn: () => orderApi.getHistory(),
    enabled: isAuthenticated,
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
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!isAuthenticated) {
    return (
      <div className="empty-state card">
        <div className="empty-state-icon">🔐</div>
        <h2>Please log in to view your orders</h2>
        <Link to="/login?redirect=/orders" className="btn btn-primary mt-3">
          Sign In
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return <div className="loading">Loading orders...</div>;
  }

  if (error) {
    return <div className="alert alert-error">Failed to load orders: {error.message}</div>;
  }

  const orderList = orders as OrderResponse[] | undefined;

  return (
    <div>
      <h1>Order History</h1>

      {orderList && orderList.length === 0 ? (
        <div className="empty-state card mt-4">
          <div className="empty-state-icon">📦</div>
          <h2>No orders yet</h2>
          <p>Your order history will appear here.</p>
          <Link to="/" className="btn btn-primary mt-3">Start Shopping</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {orderList?.map((order: OrderResponse) => (
            <article key={order.id} className="order-card">
              <header className="order-header">
                <div>
                  <span className="order-id">Order #{order.id}</span>
                  <span style={{ marginLeft: '1rem', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                    {formatDate(order.createdAt || '')}
                  </span>
                </div>
                <span className={`order-status ${getStatusClass(order.status)}`}>
                  {order.status}
                </span>
              </header>

              <div className="order-body">
                <div className="order-items">
                  {order.items.slice(0, 3).map((item, index) => (
                    <div key={index} className="order-item">
                      <span>{item.productName} × {item.quantity}</span>
                      <span>${item.subtotal.toFixed(2)}</span>
                    </div>
                  ))}
                  {order.items.length > 3 && (
                    <div className="order-item" style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                      <span>+ {order.items.length - 3} more item(s)</span>
                    </div>
                  )}
                </div>

                <Link
                  to={`/orders/${order.id}`}
                  className="btn btn-outline btn-sm"
                >
                  View Details
                </Link>
              </div>

              <footer className="order-footer">
                <div>
                  <strong>Shipping to:</strong> {order.shippingAddress}
                </div>
                <div className="order-total">
                  Total: ${order.total.toFixed(2)}
                </div>
              </footer>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}