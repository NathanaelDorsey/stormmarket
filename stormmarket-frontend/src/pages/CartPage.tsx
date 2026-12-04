// Cart Page
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { cartApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { CartResponse, CartItemResponse } from '../types/api';

export function CartPage() {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const { data: cart, isLoading, error } = useQuery({
    queryKey: ['cart'],
    queryFn: () => cartApi.get(),
    enabled: isAuthenticated,
    retry: false,
  });

  const updateQuantityMutation = useMutation({
    mutationFn: ({ productId, quantity }: { productId: number; quantity: number }) =>
      cartApi.updateItem(productId, quantity),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
    onError: (err: Error & { status?: number }) => {
      if (err.status === 409) {
        alert('Not enough stock available');
      }
    },
  });

  const removeItemMutation = useMutation({
    mutationFn: (productId: number) => cartApi.removeItem(productId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });

  const clearCartMutation = useMutation({
    mutationFn: () => cartApi.clear(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });

  const applyCouponMutation = useMutation({
    mutationFn: (code: string) => cartApi.applyCoupon(code),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
    onError: (err: Error & { status?: number }) => {
      if (err.status === 400) {
        alert('Invalid or expired coupon code');
      }
    },
  });

  const removeCouponMutation = useMutation({
    mutationFn: () => cartApi.removeCoupon(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });

  if (!isAuthenticated) {
    return (
      <div className="empty-state card">
        <div className="empty-state-icon">🛒</div>
        <h2>Please log in to view your cart</h2>
        <p>Your cart will be saved after you sign in.</p>
        <Link to="/login?redirect=/cart" className="btn btn-primary mt-3">
          Sign In
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return <div className="loading">Loading cart...</div>;
  }

  if (error) {
    return (
      <div className="alert alert-error">
        Failed to load cart: {error.message}
      </div>
    );
  }

  const cartData = cart as CartResponse | undefined;
  const isEmpty = !cartData || !cartData.items || cartData.items.length === 0;

  // Compute totals from items since backend doesn't return them
  const computeSubtotal = (items: CartItemResponse[]) =>
    items.reduce((sum, item) => sum + item.productPrice * item.quantity, 0);

  const subtotal = cartData ? computeSubtotal(cartData.items) : 0;
  const discountAmount = cartData?.discountAmount ?? 0;
  const total = subtotal - discountAmount;

  const handleQuantityChange = (productId: number, quantity: number) => {
    if (quantity < 1) {
      removeItemMutation.mutate(productId);
    } else {
      updateQuantityMutation.mutate({ productId, quantity });
    }
  };

  const handleApplyCoupon = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const code = formData.get('code') as string;
    if (code.trim()) {
      applyCouponMutation.mutate(code.trim());
    }
  };

  return (
    <div className="cart-page">
      <h1>Shopping Cart</h1>

      {isEmpty ? (
        <div className="empty-state card mt-4">
          <div className="empty-state-icon">🛒</div>
          <h2>Your cart is empty</h2>
          <p>Looks like you haven't added any products yet.</p>
          <Link to="/" className="btn btn-primary mt-3">
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 400px', gap: '2rem' }}>
          <div>
            <div className="card" style={{ overflow: 'hidden' }}>
              <table className="cart-table">
                <thead>
                  <tr>
                    <th style={{ width: '40%' }}>Product</th>
                    <th style={{ width: '15%' }}>Price</th>
                    <th style={{ width: '15%' }}>Quantity</th>
                    <th style={{ width: '15%' }}>Subtotal</th>
                    <th style={{ width: '15%' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {cartData!.items.map((item: CartItemResponse) => (
                    <tr key={item.productId}>
                      <td>
                        <div className="cart-item">
                          {item.productImageUrl ? (
                            <img src={item.productImageUrl} alt={item.productName} className="cart-item-image" />
                          ) : (
                            <div className="cart-item-image" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-bg)' }}>
                              📦
                            </div>
                          )}
                          <div className="cart-item-info">
                            <Link to={`/products/${item.productId}`} className="cart-item-name">
                              {item.productName}
                            </Link>
                            <p className="cart-item-price">${item.productPrice.toFixed(2)} each</p>
                          </div>
                        </div>
                      </td>
                      <td>${item.productPrice.toFixed(2)}</td>
                      <td>
                        <input
                          type="number"
                          className="quantity-input"
                          value={item.quantity}
                          min="1"
                          max={99}
                          onChange={(e) => handleQuantityChange(item.productId, Number(e.target.value))}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (val >= 1) handleQuantityChange(item.productId, val);
                          }}
                        />
                      </td>
                      <td><strong>${(item.productPrice * item.quantity).toFixed(2)}</strong></td>
                      <td>
                        <button
                          onClick={() => removeItemMutation.mutate(item.productId)}
                          className="btn btn-outline btn-sm"
                          style={{ color: 'var(--color-danger)', borderColor: 'var(--color-danger)' }}
                          disabled={removeItemMutation.isPending}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {cartData!.items.length > 1 && (
                <div className="card-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button
                    onClick={() => clearCartMutation.mutate()}
                    className="btn btn-outline btn-sm"
                    disabled={clearCartMutation.isPending}
                  >
                    Clear Cart
                  </button>
                  <form onSubmit={handleApplyCoupon} style={{ display: 'flex', gap: '0.5rem' }}>
                    <input
                      type="text"
                      name="code"
                      placeholder="Coupon code"
                      className="form-input"
                      style={{ width: '150px' }}
                    />
                    <button type="submit" className="btn btn-secondary btn-sm" disabled={applyCouponMutation.isPending}>
                      Apply
                    </button>
                    {cartData!.couponCode && (
                      <button
                        type="button"
                        onClick={() => removeCouponMutation.mutate()}
                        className="btn btn-outline btn-sm"
                        disabled={removeCouponMutation.isPending}
                      >
                        Remove Coupon
                      </button>
                    )}
                  </form>
                </div>
              )}
            </div>
          </div>

          <aside>
            <div className="card cart-summary">
              <h2 style={{ marginTop: 0, marginBottom: '1rem' }}>Order Summary</h2>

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

              <Link
                to="/checkout"
                className="btn btn-primary btn-lg w-full mt-4"
              >
                Proceed to Checkout
              </Link>

              <p className="text-center text-muted mt-3" style={{ fontSize: '0.8125rem' }}>
                Shipping and taxes calculated at checkout
              </p>
            </div>

            <div className="card mt-4" style={{ textAlign: 'center' }}>
              <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                <strong>Secure checkout</strong> - Your payment information is encrypted
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}