import React, { useState, useEffect } from 'react';
import { Terminal, Cpu, Settings as SettingsIcon, LayoutDashboard, LogOut } from 'lucide-react';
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

  // Load API key, selected model, and login status from session storage on mount
  useEffect(() => {
    const cachedKey = sessionStorage.getItem('GEMINI_API_KEY') || '';
    const cachedModel = sessionStorage.getItem('AI_MODEL') || 'gemini-2.0-flash';
    const storedUser = sessionStorage.getItem('AIT_USER');

    setApiKey(cachedKey);
    setModel(cachedModel);

    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (error) {
        console.warn('Unable to restore user session', error);
      }
    }

    // If no key cached, default to using local fallback heuristics
    if (!cachedKey) {
      setUseFallback(true);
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

  if (!user) {
    return <Login onLogin={handleLogin} />;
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
          Signed in as <strong>{user.provider === 'linkedin' ? 'LinkedIn' : user.email}</strong>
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
