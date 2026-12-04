// Header Component with Navigation
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <header className="header">
      <div className="header-inner">
        <Link to="/" className="logo" aria-label="StormMarket Home">
          StormMarket
        </Link>

        <nav className="nav" aria-label="Main navigation">
          <Link
            to="/"
            className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
          >
            Products
          </Link>
          <Link
            to="/products?category=all"
            className={`nav-link ${location.pathname.startsWith('/products') && location.pathname !== '/' ? 'active' : ''}`}
          >
            Categories
          </Link>

          {isAuthenticated ? (
            <>
              <Link
                to="/cart"
                className="nav-link cart-link"
                aria-label="Shopping Cart"
              >
                🛒 Cart
                <span className="cart-badge">0</span>
              </Link>
              <Link to="/orders" className={`nav-link ${location.pathname.startsWith('/orders') ? 'active' : ''}`}>
                Orders
              </Link>
              <div className="user-menu">
                <span className="user-name">{user?.firstName || user?.username}</span>
                <button onClick={() => { logout(); navigate('/'); }} className="btn btn-outline btn-sm">
                  Logout
                </button>
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline btn-sm">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}