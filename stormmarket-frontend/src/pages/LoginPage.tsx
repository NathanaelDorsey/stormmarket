// Login Page
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';
  const { login } = useAuth();
  const [formData, setFormData] = useState({ username: '', password: '' });
  const [error, setError] = useState<string | null>(null);

  const loginMutation = useMutation({
    mutationFn: (data: { username: string; password: string }) => login(data.username, data.password),
    onSuccess: () => {
      navigate(redirect, { replace: true });
    },
    onError: (err: Error & { status?: number; validationErrors?: Record<string, string> }) => {
      if (err.status === 401) {
        setError('Invalid username or password');
      } else if (err.status === 403) {
        setError('Account is deactivated');
      } else if (err.validationErrors) {
        setError(Object.values(err.validationErrors).join(', '));
      } else {
        setError(err.message || 'Login failed. Please try again.');
      }
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    loginMutation.mutate(formData);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  return (
    <div className="auth-page card">
      <h1 className="auth-title">Welcome Back</h1>
      <p className="auth-subtitle">Sign in to your StormMarket account</p>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit} className="auth-form">
        <div className="form-group">
          <label htmlFor="username" className="form-label">
            Username
          </label>
          <input
            type="text"
            id="username"
            name="username"
            className="form-input"
            value={formData.username}
            onChange={handleChange}
            required
            autoComplete="username"
            disabled={loginMutation.isPending}
          />
        </div>

        <div className="form-group">
          <label htmlFor="password" className="form-label">
            Password
          </label>
          <input
            type="password"
            id="password"
            name="password"
            className="form-input"
            value={formData.password}
            onChange={handleChange}
            required
            autoComplete="current-password"
            disabled={loginMutation.isPending}
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-lg"
          disabled={loginMutation.isPending}
        >
          {loginMutation.isPending ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <p className="auth-footer">
        Don't have an account? <Link to={`/register?redirect=${encodeURIComponent(redirect)}`}>Create one</Link>
      </p>
    </div>
  );
}