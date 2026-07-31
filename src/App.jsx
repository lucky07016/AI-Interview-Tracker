import React, { useState, useEffect } from 'react';
import { Terminal, Cpu, Settings as SettingsIcon, LayoutDashboard, LogOut, Loader } from 'lucide-react';
import { handleLinkedInCallback } from './lib/linkedinAuth';
import Tabs from './components/Tabs';
import TrackerDashboard from './components/TrackerDashboard';
import InteractiveSandbox from './components/InteractiveSandbox';
import JsonPlayground from './components/JsonPlayground';
import Settings from './components/Settings';
import Login from './components/Login';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [apiKey, setApiKey] = useState('');
  const [useFallback, setUseFallback] = useState(false);
  const [model, setModel] = useState('gemini-2.0-flash');
  const [user, setUser] = useState(null);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [oauthError, setOauthError] = useState('');

  // Load API key, selected model, and login status from session storage on mount.
  // Also handle the LinkedIn OAuth callback if ?code= is present in the URL.
  useEffect(() => {
    const cachedKey = sessionStorage.getItem('GEMINI_API_KEY') || '';
    const cachedModel = sessionStorage.getItem('AI_MODEL') || 'gemini-2.0-flash';
    const storedUser = sessionStorage.getItem('AIT_USER');

    setApiKey(cachedKey);
    setModel(cachedModel);

    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
        return; // Already logged in — no need to check OAuth params
      } catch (error) {
        console.warn('Unable to restore user session', error);
      }
    }

    // If no key cached, default to using local fallback heuristics
    if (!cachedKey) {
      setUseFallback(true);
    }

    // Detect LinkedIn OAuth callback (?code=...&state=...)
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const state = urlParams.get('state');
    const oauthError = urlParams.get('error');

    if (oauthError) {
      const desc = urlParams.get('error_description') || 'LinkedIn login was cancelled or failed.';
      setOauthError(desc);
      // Clean the URL
      window.history.replaceState({}, document.title, window.location.pathname);
      return;
    }

    if (code && state) {
      setOauthLoading(true);
      // Clean the URL immediately so refreshing doesn't re-trigger the flow
      window.history.replaceState({}, document.title, window.location.pathname);

      handleLinkedInCallback(code, state)
        .then((userData) => {
          setUser(userData);
          sessionStorage.setItem('AIT_USER', JSON.stringify(userData));
        })
        .catch((err) => {
          console.error('LinkedIn callback error:', err);
          setOauthError(err.message || 'LinkedIn login failed. Please try again.');
        })
        .finally(() => {
          setOauthLoading(false);
        });
    }
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    sessionStorage.setItem('AIT_USER', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    sessionStorage.removeItem('AIT_USER');
  };

  const tabs = [
    { id: 'dashboard', label: 'Tracker Dashboard', icon: LayoutDashboard },
    { id: 'sandbox', label: 'Interactive Sandbox', icon: Cpu },
    { id: 'playground', label: 'JSON Playground', icon: Terminal },
    { id: 'settings', label: 'Settings & Status', icon: SettingsIcon },
  ];

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'dashboard':
        return <TrackerDashboard />;
      case 'sandbox':
        return <InteractiveSandbox apiKey={apiKey} useFallback={useFallback} model={model} />;
      case 'playground':
        return <JsonPlayground apiKey={apiKey} useFallback={useFallback} model={model} />;
      case 'settings':
        return (
          <Settings
            apiKey={apiKey}
            setApiKey={setApiKey}
            useFallback={useFallback}
            setUseFallback={setUseFallback}
            model={model}
            setModel={setModel}
          />
        );
      default:
        return <TrackerDashboard />;
    }
  };

  // Show branded loading screen while processing the LinkedIn OAuth callback
  if (oauthLoading) {
    return (
      <div className="login-screen">
        <div className="login-card glass-card" style={{ textAlign: 'center', gap: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Loader size={40} className="spin-icon" style={{ color: 'var(--accent)' }} />
          <div>
            <h1 style={{ fontSize: '1.25rem' }}>Signing you in with LinkedIn…</h1>
            <p style={{ marginTop: '0.5rem', color: 'var(--text-dark)' }}>Verifying your credentials, please wait.</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={handleLogin} oauthError={oauthError} />;
  }

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="app-logo">
          <Terminal style={{ width: '1.75rem', height: '1.75rem' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <h1 className="app-title">AI Interview Tracker</h1>
            <p className="app-subtitle">
              Manage applications, prepare for interviews, analyze resumes, and draft recruiter outreach from one guided dashboard.
            </p>
          </div>
          <button type="button" onClick={handleLogout} className="btn btn-secondary" style={{ minWidth: '130px' }}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
        <p className="app-subtitle" style={{ marginTop: '0.75rem' }}>
          Signed in as{' '}
          <strong>
            {user.provider === 'linkedin'
              ? (user.name ? `${user.name} (LinkedIn)` : 'LinkedIn User')
              : user.email}
          </strong>
        </p>
      </header>

      {/* Tabs Menu */}
      <Tabs activeTab={activeTab} setActiveTab={setActiveTab} tabs={tabs} />

      {/* Primary Dashboard Console */}
      <main style={{ marginTop: '1.5rem' }}>
        {renderActiveTab()}
      </main>

      {/* Footer Status Indicators */}
      <footer style={{ marginTop: '5rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: 'var(--text-dark)' }}>
        <div>
          Engine version: <span>v1.0.0</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: (useFallback || !apiKey) ? 'var(--warning)' : 'var(--success)' }}></span>
          <span>Engine Status: {(useFallback || !apiKey) ? 'Local Heuristics Fallback' : 'Connected to Gemini API'}</span>
        </div>
      </footer>
    </div>
  );
}
