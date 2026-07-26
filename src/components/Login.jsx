import React, { useState } from 'react';
import { LogIn, Mail, Lock, Link2 } from 'lucide-react';

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.trim().length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setError('');
    onLogin({ email: trimmedEmail });
  };

  return (
    <div className="login-screen">
      <div className="login-card glass-card">
        <div className="login-header">
          <div className="login-icon">
            <LogIn size={28} />
          </div>
          <div>
            <h1>Welcome back</h1>
            <p>Sign in with your email and password to access the AI Interview Tracker.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="stack-form">
          <div className="form-group">
            <label className="form-label" htmlFor="loginEmail">
              Email address
            </label>
            <div className="input-with-icon">
              <Mail size={16} />
              <input
                id="loginEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
                placeholder="you@example.com"
                autoComplete="username"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="loginPassword">
              Password
            </label>
            <div className="input-with-icon">
              <Lock size={16} />
              <input
                id="loginPassword"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                placeholder="Enter your password"
                autoComplete="current-password"
              />
            </div>
          </div>

          {error && <div className="alert-box alert-danger">{error}</div>}

          <button type="submit" className="btn btn-primary">
            Sign in
          </button>

          <div className="login-footer">
            <p>Prefer LinkedIn?</p>
            <button
              type="button"
              className="btn btn-secondary link-button"
              onClick={() => onLogin({ email: 'linkedin-user@linkedin.com', provider: 'linkedin' })}
            >
              <Link2 size={16} /> Continue with LinkedIn
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
