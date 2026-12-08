import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { extractApiError } from '../services/api.js';
import { loginUser, registerCustomer } from '../services/authService.js';
import FormInput from '../components/FormInput.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import {
  EyeIcon,
  EyeOffIcon,
  MapPinIcon,
  PackageIcon,
  ShieldIcon,
  TruckIcon,
} from '../components/Icons.jsx';
import './AuthPage.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;

const INITIAL_LOGIN = {
  email: '',
  password: '',
};

const INITIAL_REGISTER = {
  name: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
};

const AuthPage = () => {
  const { customer, token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [loginValues, setLoginValues] = useState(INITIAL_LOGIN);
  const [registerValues, setRegisterValues] = useState(INITIAL_REGISTER);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  if (token && customer) {
    const target = role === 'agent' || role === 'admin' ? '/agent' : '/book';
    return <Navigate to={target} replace />;
  }

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setFieldErrors({});
    setApiError('');
  };

  const handleLoginChange = (e) => {
    const { name, value } = e.target;
    setLoginValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleRegisterChange = (e) => {
    const { name, value } = e.target;
    setRegisterValues((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateLogin = () => {
    const errors = {};
    const email = loginValues.email.trim();

    if (!email) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(email)) {
      errors.email = 'Enter a valid email address.';
    }

    if (!loginValues.password) {
      errors.password = 'Password is required.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateRegistration = () => {
    const errors = {};
    const name = registerValues.name.trim();
    const email = registerValues.email.trim();
    const phone = registerValues.phone.trim();

    if (!name) {
      errors.name = 'Full name is required.';
    } else if (name.length < 2) {
      errors.name = 'Full name must be at least 2 characters.';
    }

    if (!email) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(email)) {
      errors.email = 'Enter a valid email address.';
    }

    if (!phone) {
      errors.phone = 'Phone number is required.';
    } else if (!PHONE_REGEX.test(phone)) {
      errors.phone = 'Enter a valid phone number (7–20 digits).';
    }

    if (!registerValues.password) {
      errors.password = 'Password is required.';
    } else if (registerValues.password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    if (!registerValues.confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.';
    } else if (registerValues.confirmPassword !== registerValues.password) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setApiError('');

    if (!validateLogin()) return;

    setIsSubmitting(true);
    try {
      const data = await loginUser({
        email: loginValues.email.trim().toLowerCase(),
        password: loginValues.password,
      });

      const authenticatedUser = data?.customer || data?.user;
      if (!data?.token || !authenticatedUser) {
        throw new Error('Unexpected authentication response from server.');
      }

      login({ customer: authenticatedUser, token: data.token });
      const nextRoute =
        authenticatedUser.role === 'agent' || authenticatedUser.role === 'admin'
          ? '/agent'
          : '/book';
      navigate(nextRoute, { replace: true });
    } catch (error) {
      setApiError(
        extractApiError(error, 'Unable to sign in. Please verify the API server and credentials.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setApiError('');

    if (!validateRegistration()) return;

    setIsSubmitting(true);
    try {
      const data = await registerCustomer({
        name: registerValues.name.trim(),
        email: registerValues.email.trim().toLowerCase(),
        phone: registerValues.phone.trim(),
        password: registerValues.password,
      });

      const registeredUser = data?.customer || data?.user;
      if (data?.token && registeredUser) {
        login({ customer: registeredUser, token: data.token });
        navigate('/book', { replace: true });
        return;
      }

      switchMode('login');
    } catch (error) {
      setApiError(
        extractApiError(error, 'Registration failed. Please check your details and try again.')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="auth-layout" aria-label="Authentication">
      <aside className="auth-brief">
        <div>
          <span className="auth-brief__eyebrow">
            <PackageIcon size={15} />
            SwiftParcel Logistics Network
          </span>
          <h1 className="auth-brief__title">Precision parcel booking and hub-to-door tracking.</h1>
          <p className="auth-brief__lead">
            Schedule standard or express dispatches from verified operational hubs, calculate
            transparent weight-based fares, and monitor every stage of transit.
          </p>
        </div>

        <div className="auth-brief__specs">
          <div className="auth-brief__spec-item">
            <span className="auth-brief__spec-icon">
              <MapPinIcon size={16} />
            </span>
            <div>
              <p className="auth-brief__spec-title">Verified Origin Hubs</p>
              <p className="auth-brief__spec-desc">
                Dispatches originate exclusively from active, operational regional hubs.
              </p>
            </div>
          </div>

          <div className="auth-brief__spec-item">
            <span className="auth-brief__spec-icon">
              <TruckIcon size={16} />
            </span>
            <div>
              <p className="auth-brief__spec-title">Standard &amp; Express Tiers</p>
              <p className="auth-brief__spec-desc">
                Real-time fare calculation for parcels between 0.1 kg and 30 kg.
              </p>
            </div>
          </div>

          <div className="auth-brief__spec-item">
            <span className="auth-brief__spec-icon">
              <ShieldIcon size={16} />
            </span>
            <div>
              <p className="auth-brief__spec-title">Role-Based Dispatch Access</p>
              <p className="auth-brief__spec-desc">
                Authenticated JWT sessions for customers and operations agents.
              </p>
            </div>
          </div>
        </div>
      </aside>

      <div className="auth-panel">
        <div className="auth-tabs" role="tablist" aria-label="Account Access Mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`auth-tab ${mode === 'login' ? 'auth-tab--active' : ''}`}
            onClick={() => switchMode('login')}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`auth-tab ${mode === 'register' ? 'auth-tab--active' : ''}`}
            onClick={() => switchMode('register')}
          >
            Create Account
          </button>
        </div>

        <div className="auth-panel__header">
          <h2 className="auth-panel__title">
            {mode === 'login' ? 'Sign in to SwiftParcel' : 'Register Customer Account'}
          </h2>
          <p className="auth-panel__subtitle">
            {mode === 'login'
              ? 'Access your courier bookings, waybills, or agent console.'
              : 'Create a customer profile to book and track parcel shipments.'}
          </p>
        </div>

        {apiError && (
          <div style={{ marginBottom: '1rem' }}>
            <ErrorMessage message={apiError} onDismiss={() => setApiError('')} />
          </div>
        )}

        {mode === 'login' ? (
          <form className="auth-form" onSubmit={handleLoginSubmit} noValidate>
            <FormInput
              name="email"
              label="Email Address"
              type="email"
              value={loginValues.email}
              onChange={handleLoginChange}
              placeholder="name@example.com"
              autoComplete="email"
              required
              disabled={isSubmitting}
              error={fieldErrors.email}
            />

            <FormInput
              name="password"
              label="Password"
              type={showLoginPassword ? 'text' : 'password'}
              value={loginValues.password}
              onChange={handleLoginChange}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              disabled={isSubmitting}
              error={fieldErrors.password}
              rightElement={
                <button
                  type="button"
                  className="form-addon-btn"
                  onClick={() => setShowLoginPassword((prev) => !prev)}
                  aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                >
                  {showLoginPassword ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
                </button>
              }
            />

            <button type="submit" className="btn btn-primary btn-block" disabled={isSubmitting}>
              {isSubmitting ? 'Signing In...' : 'Sign In'}
            </button>

            <p className="auth-switch-note">
              New to SwiftParcel?
              <button
                type="button"
                className="auth-switch-btn"
                onClick={() => switchMode('register')}
                disabled={isSubmitting}
              >
                Create a customer account
              </button>
            </p>
          </form>
        ) : (
          <form className="auth-form" onSubmit={handleRegisterSubmit} noValidate>
            <FormInput
              name="name"
              label="Full Name"
              type="text"
              value={registerValues.name}
              onChange={handleRegisterChange}
              placeholder="Aarav Sharma"
              autoComplete="name"
              required
              disabled={isSubmitting}
              error={fieldErrors.name}
            />

            <FormInput
              name="email"
              label="Email Address"
              type="email"
              value={registerValues.email}
              onChange={handleRegisterChange}
              placeholder="name@example.com"
              autoComplete="email"
              required
              disabled={isSubmitting}
              error={fieldErrors.email}
            />

            <FormInput
              name="phone"
              label="Phone Number"
              type="tel"
              value={registerValues.phone}
              onChange={handleRegisterChange}
              placeholder="+91 98765 43210"
              autoComplete="tel"
              required
              disabled={isSubmitting}
              error={fieldErrors.phone}
            />

            <FormInput
              name="password"
              label="Password"
              type={showRegPassword ? 'text' : 'password'}
              value={registerValues.password}
              onChange={handleRegisterChange}
              placeholder="Minimum 6 characters"
              autoComplete="new-password"
              required
              disabled={isSubmitting}
              error={fieldErrors.password}
              rightElement={
                <button
                  type="button"
                  className="form-addon-btn"
                  onClick={() => setShowRegPassword((prev) => !prev)}
                  aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                >
                  {showRegPassword ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
                </button>
              }
            />

            <FormInput
              name="confirmPassword"
              label="Confirm Password"
              type={showConfirmPassword ? 'text' : 'password'}
              value={registerValues.confirmPassword}
              onChange={handleRegisterChange}
              placeholder="Re-enter your password"
              autoComplete="new-password"
              required
              disabled={isSubmitting}
              error={fieldErrors.confirmPassword}
              rightElement={
                <button
                  type="button"
                  className="form-addon-btn"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
                </button>
              }
            />

            <button type="submit" className="btn btn-primary btn-block" disabled={isSubmitting}>
              {isSubmitting ? 'Creating Account...' : 'Register Account'}
            </button>

            <p className="auth-switch-note">
              Already have an account?
              <button
                type="button"
                className="auth-switch-btn"
                onClick={() => switchMode('login')}
                disabled={isSubmitting}
              >
                Back to Sign In
              </button>
            </p>
          </form>
        )}
      </div>
    </section>
  );
};

export default AuthPage;
