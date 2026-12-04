// Checkout Page
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { cartApi, orderApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { CartResponse } from '../types/api';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [isGuest, setIsGuest] = useState(false);
  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address || '',
  });
  const [error, setError] = useState<string | null>(null);

  const { data: cart, isLoading: cartLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: () => cartApi.get(),
    enabled: isAuthenticated && !isGuest,
  });

  const placeOrderMutation = useMutation({
    mutationFn: (guestData?: {
      guestEmail: string;
      guestFirstName: string;
      guestLastName: string;
      guestPhone: string;
      guestAddress: string;
    }) => orderApi.place(guestData),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      navigate(`/orders/${order.id}`, { replace: true });
    },
    onError: (err: Error & { status?: number; validationErrors?: Record<string, string> }) => {
      if (err.status === 409) {
        setError('Some items are no longer available. Please check your cart.');
      } else if (err.status === 400) {
        setError('Invalid checkout data. Please check all fields.');
      } else if (err.validationErrors) {
        setError(Object.values(err.validationErrors).join(', '));
      } else {
        setError(err.message || 'Order failed. Please try again.');
      }
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isGuest && !isAuthenticated) {
      navigate('/login?redirect=/checkout');
      return;
    }

    // Validate required fields
    const requiredFields = ['firstName', 'lastName', 'email', 'phone', 'address'];
    const missing = requiredFields.filter(field => !formData[field as keyof typeof formData].trim());
    if (missing.length > 0) {
      setError('Please fill in all required fields');
      return;
    }

    if (isGuest) {
      placeOrderMutation.mutate({
        guestEmail: formData.email,
        guestFirstName: formData.firstName,
        guestLastName: formData.lastName,
        guestPhone: formData.phone,
        guestAddress: formData.address,
      });
    } else {
      // For authenticated users, pass shipping info to backend
      placeOrderMutation.mutate({
        guestEmail: formData.email,
        guestFirstName: formData.firstName,
        guestLastName: formData.lastName,
        guestPhone: formData.phone,
        guestAddress: formData.address,
      });
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // Allow guest checkout without redirecting to login
  if (!isAuthenticated && !isGuest) {
    return (
      <div className="empty-state card">
        <div className="empty-state-icon">🔐</div>
        <h2>Please log in to checkout</h2>
        <p>Or continue as a guest.</p>
        <div className="mt-4" style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/login?redirect=/checkout" className="btn btn-primary">
            Sign In
          </Link>
          <button onClick={() => setIsGuest(true)} className="btn btn-secondary">
            Continue as Guest
          </button>
        </div>
      </div>
    );
  }

  if (cartLoading) {
    return <div className="loading">Loading cart...</div>;
  }

  const cartData = cart as CartResponse | undefined;

  if (!cartData || cartData.items.length === 0) {
    return (
      <div className="empty-state card">
        <div className="empty-state-icon">🛒</div>
        <h2>Your cart is empty</h2>
        <Link to="/" className="btn btn-primary mt-3">Continue Shopping</Link>
      </div>
    );
  }

  // Compute totals from items
  const computeSubtotal = (items: any[]) =>
    items.reduce((sum, item) => sum + item.productPrice * item.quantity, 0);

  const subtotal = cartData ? computeSubtotal(cartData.items) : 0;
  const discountAmount = cartData?.discountAmount ?? 0;
  const total = subtotal - discountAmount;

  return (
    <div className="checkout-page">
      <h1>Checkout</h1>

      {error && <div className="alert alert-error mb-4">{error}</div>}

      <div className="checkout-grid">
        <div>
          <section className="checkout-section">
            <h2 className="checkout-section-title">Contact Information</h2>
            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label htmlFor="firstName" className="form-label">First Name *</label>
                  <input
                    type="text"
                    id="firstName"
                    name="firstName"
                    className="form-input"
                    value={formData.firstName}
                    onChange={handleChange}
                    required
                    disabled={placeOrderMutation.isPending}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="lastName" className="form-label">Last Name *</label>
                  <input
                    type="text"
                    id="lastName"
                    name="lastName"
                    className="form-input"
                    value={formData.lastName}
                    onChange={handleChange}
                    required
                    disabled={placeOrderMutation.isPending}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="email" className="form-label">Email *</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  className="form-input"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  disabled={placeOrderMutation.isPending}
                />
              </div>

              <div className="form-group">
                <label htmlFor="phone" className="form-label">Phone *</label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  className="form-input"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  disabled={placeOrderMutation.isPending}
                />
              </div>
            </form>
          </section>

          <section className="checkout-section">
            <h2 className="checkout-section-title">Shipping Address</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="address" className="form-label">Address *</label>
                <textarea
                  id="address"
                  name="address"
                  className="form-input"
                  value={formData.address}
                  onChange={handleChange}
                  rows={3}
                  required
                  disabled={placeOrderMutation.isPending}
                  placeholder="Street address, city, state, ZIP"
                />
              </div>
            </form>
          </section>

          <section className="checkout-section">
            <h2 className="checkout-section-title">Payment</h2>
            <div className="alert alert-info">
              <strong>Demo Mode:</strong> No actual payment is processed. Click "Place Order" to complete your order.
            </div>
          </section>

          <button
            type="submit"
            form="checkout-form"
            className="btn btn-primary btn-lg w-full mt-4"
            disabled={placeOrderMutation.isPending}
          >
            {placeOrderMutation.isPending ? 'Processing...' : `Place Order - $${total.toFixed(2)}`}
          </button>
        </div>

        <aside>
          <div className="card cart-summary">
            <h2 style={{ marginTop: 0, marginBottom: '1rem' }}>Order Summary</h2>

            <div style={{ marginBottom: '1rem', maxHeight: '200px', overflowY: 'auto' }}>
              {cartData!.items.map((item) => (
                <div key={item.productId} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--color-border)' }}>
                  <div>
                    <div style={{ fontWeight: 500 }}>{item.productName}</div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>
                      Qty: {item.quantity} × ${item.productPrice.toFixed(2)}
                    </div>
                  </div>
                  <div style={{ fontWeight: 500 }}>${(item.productPrice * item.quantity).toFixed(2)}</div>
                </div>
              ))}
            </div>

            <div className="summary-row">
              <span>Subtotal ({cartData!.items.length} items)</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>

            {discountAmount > 0 && (
              <div className="summary-row" style={{ color: 'var(--color-success)' }}>
                <span>Discount ({cartData!.couponCode})</span>
                <span>-${discountAmount.toFixed(2)}</span>
              </div>
            )}

            <div className="summary-row total">
              <span>Total</span>
              <span>${total.toFixed(2)}</span>
            </div>

            <form id="checkout-form" onSubmit={handleSubmit} style={{ marginTop: '1rem' }}>
              <button
                type="submit"
                className="btn btn-primary btn-lg w-full"
                disabled={placeOrderMutation.isPending}
              >
                {placeOrderMutation.isPending ? 'Processing...' : `Place Order - $${total.toFixed(2)}`}
              </button>
            </form>
          </div>
        </aside>
      </div>
    </div>
  );
}