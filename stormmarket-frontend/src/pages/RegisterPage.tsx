// Register Page
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { authApi } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    address: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const registerMutation = useMutation({
    mutationFn: (data: {
      firstName: string;
      lastName: string;
      username: string;
      email: string;
      password: string;
      phone?: string;
      address?: string;
    }) =>
      authApi.register({
        firstName: data.firstName,
        lastName: data.lastName,
        username: data.username,
        email: data.email,
        password: data.password,
        phone: data.phone,
        address: data.address,
      }),
    onSuccess: async () => {
      // Auto-login after registration
      await login(formData.username, formData.password);
      navigate(redirect, { replace: true });
    },
    onError: (err: Error & { status?: number; validationErrors?: Record<string, string> }) => {
      if (err.validationErrors) {
        setFieldErrors(err.validationErrors);
        setError('Please fix the errors below');
      } else if (err.status === 409) {
        setError('Username or email already exists');
      } else {
        setError(err.message || 'Registration failed. Please try again.');
      }
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    // Client-side validation
    const errors: Record<string, string> = {};
    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }
    if (formData.password.length < 8) {
      errors.password = 'Password must be at least 8 characters';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    const { confirmPassword, ...registerData } = formData;
    registerMutation.mutate(registerData);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // Clear field error on change
    if (fieldErrors[name]) {
      setFieldErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  return (
    <div className="auth-page card">
      <h1 className="auth-title">Create Account</h1>
      <p className="auth-subtitle">Join StormMarket today</p>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit} className="auth-form">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div className="form-group">
            <label htmlFor="firstName" className="form-label">
              First Name
            </label>
            <input
              type="text"
              id="firstName"
              name="firstName"
              className="form-input"
              value={formData.firstName}
              onChange={handleChange}
              required
              autoComplete="given-name"
              disabled={registerMutation.isPending}
            />
            {fieldErrors.firstName && <div className="form-error">{fieldErrors.firstName}</div>}
          </div>

          <div className="form-group">
            <label htmlFor="lastName" className="form-label">
              Last Name
            </label>
            <input
              type="text"
              id="lastName"
              name="lastName"
              className="form-input"
              value={formData.lastName}
              onChange={handleChange}
              required
              autoComplete="family-name"
              disabled={registerMutation.isPending}
            />
            {fieldErrors.lastName && <div className="form-error">{fieldErrors.lastName}</div>}
          </div>
        </div>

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
            minLength={3}
            maxLength={20}
            disabled={registerMutation.isPending}
          />
          {fieldErrors.username && <div className="form-error">{fieldErrors.username}</div>}
        </div>

        <div className="form-group">
          <label htmlFor="email" className="form-label">
            Email
          </label>
          <input
            type="email"
            id="email"
            name="email"
            className="form-input"
            value={formData.email}
            onChange={handleChange}
            required
            autoComplete="email"
            disabled={registerMutation.isPending}
          />
          {fieldErrors.email && <div className="form-error">{fieldErrors.email}</div>}
        </div>

        <div className="form-group">
          <label htmlFor="phone" className="form-label">
            Phone (Optional)
          </label>
          <input
            type="tel"
            id="phone"
            name="phone"
            className="form-input"
            value={formData.phone}
            onChange={handleChange}
            autoComplete="tel"
            disabled={registerMutation.isPending}
          />
        </div>

        <div className="form-group">
          <label htmlFor="address" className="form-label">
            Address (Optional)
          </label>
          <textarea
            id="address"
            name="address"
            className="form-input"
            value={formData.address}
            onChange={handleChange}
            rows={2}
            disabled={registerMutation.isPending}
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
            autoComplete="new-password"
            minLength={8}
            disabled={registerMutation.isPending}
          />
          {fieldErrors.password && <div className="form-error">{fieldErrors.password}</div>}
          <p className="form-help">Must be at least 8 characters</p>
        </div>

        <div className="form-group">
          <label htmlFor="confirmPassword" className="form-label">
            Confirm Password
          </label>
          <input
            type="password"
            id="confirmPassword"
            name="confirmPassword"
            className="form-input"
            value={formData.confirmPassword}
            onChange={handleChange}
            required
            autoComplete="new-password"
            disabled={registerMutation.isPending}
          />
          {fieldErrors.confirmPassword && <div className="form-error">{fieldErrors.confirmPassword}</div>}
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-lg"
          disabled={registerMutation.isPending}
        >
          {registerMutation.isPending ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>

      <p className="auth-footer">
        Already have an account? <Link to={`/login?redirect=${encodeURIComponent(redirect)}`}>Sign in</Link>
      </p>
    </div>
  );
}