// 404 Not Found Page
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="empty-state card" style={{ maxWidth: '400px', margin: '4rem auto' }}>
      <div className="empty-state-icon" style={{ fontSize: '5rem' }}>🔍</div>
      <h1 style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>404</h1>
      <h2>Page Not Found</h2>
      <p>The page you're looking for doesn't exist or has been moved.</p>
      <Link to="/" className="btn btn-primary mt-4">
        Go Home
      </Link>
    </div>
  );
}