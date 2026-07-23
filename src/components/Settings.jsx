import React, { useState } from 'react';
import { Key, AlertCircle, CheckCircle, Shield, HelpCircle, HardDrive } from 'lucide-react';

export default function Settings({ apiKey, setApiKey, useFallback, setUseFallback, model, setModel }) {
  const [tempKey, setTempKey] = useState(apiKey);
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setApiKey(tempKey);
    sessionStorage.setItem('GEMINI_API_KEY', tempKey);
    sessionStorage.setItem('AI_MODEL', model || 'gemini-2.0-flash');
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleClear = () => {
    setTempKey('');
    setApiKey('');
    sessionStorage.removeItem('GEMINI_API_KEY');
    sessionStorage.removeItem('AI_MODEL');
    setModel('gemini-2.0-flash');
  };

  const handleClearSession = () => {
    sessionStorage.removeItem('GEMINI_API_KEY');
    sessionStorage.removeItem('AI_MODEL');
    setTempKey('');
    setApiKey('');
    setModel('gemini-2.0-flash');
    setUseFallback(true);
  };

  return (
    <div className="animate-fadeIn" style={{ maxWidth: '650px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Configuration Form Card */}
      <div className="glass-card" style={{ position: 'relative', overflow: 'hidden' }}>
        <div className="flex-align-center" style={{ gap: '1rem', marginBottom: '1.5rem' }}>
          <div style={{ padding: '0.75rem', background: 'rgba(99, 102, 241, 0.1)', borderRadius: '0.75rem', border: '1px solid rgba(99, 102, 241, 0.2)', color: 'var(--primary)', display: 'flex' }}>
            <Shield style={{ width: '1.5rem', height: '1.5rem' }} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>AI Engine Configuration</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
              Configure your Gemini API settings or use our smart offline heuristic engine.
            </p>
          </div>
        </div>

        <form onSubmit={handleSave}>
          <div className="form-group">
            <label className="form-label" htmlFor="apiKey">
              Gemini API Key
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <div style={{ position: 'absolute', left: '1rem', color: 'var(--text-dark)', display: 'flex' }}>
                <Key style={{ width: '1.25rem', height: '1.25rem' }} />
              </div>
              <input
                type="password"
                id="apiKey"
                value={tempKey}
                onChange={(e) => setTempKey(e.target.value)}
                placeholder="Enter your GEMINI_API_KEY..."
                className="input-field"
                style={{ paddingLeft: '2.75rem' }}
              />
            </div>
            <p style={{ color: 'var(--text-dark)', fontSize: '0.75rem', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <HelpCircle style={{ width: '0.875rem', height: '0.875rem' }} />
              Keys are stored for the current browser session only and are cleared as soon as the tab is closed.
            </p>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="modelSelect">
              AI Model
            </label>
            <select
              id="modelSelect"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="input-field"
            >
              <option value="gemini-2.0-flash">Gemini 2.0 Flash</option>
              <option value="gemini-2.0-flash-lite">Gemini 2.0 Flash Lite</option>
              <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
            </select>
          </div>

          <div className="flex-between" style={{ marginTop: '1.5rem' }}>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary">
                Save Settings
              </button>
              {apiKey && (
                <button type="button" onClick={handleClear} className="btn btn-secondary">
                  Clear Key
                </button>
              )}
              <button type="button" onClick={handleClearSession} className="btn btn-secondary">
                Clear Session
              </button>
            </div>

            {saved && (
              <span style={{ color: 'var(--success)', fontSize: '0.875rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <CheckCircle style={{ width: '1rem', height: '1rem' }} /> Settings updated!
              </span>
            )}
          </div>
        </form>
      </div>

      {/* Engine Status Card */}
      <div className="glass-card">
        <h3 style={{ fontSize: '1.125rem', fontWeight: 'bold', marginBottom: '1.25rem' }}>Engine Mode Status</h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          <div
            onClick={() => setUseFallback(false)}
            className="glass-card"
            style={{
              padding: '1rem',
              cursor: 'pointer',
              borderColor: !useFallback && apiKey ? 'var(--success)' : 'var(--border-color)',
              background: !useFallback && apiKey ? 'rgba(16, 185, 129, 0.05)' : 'rgba(0, 0, 0, 0.15)',
              opacity: !useFallback && apiKey ? 1 : 0.65
            }}
          >
            <div className="flex-align-center" style={{ gap: '1rem' }}>
              <div style={{ color: !useFallback && apiKey ? 'var(--success)' : 'var(--text-muted)' }}>
                <CheckCircle style={{ width: '1.25rem', height: '1.25rem' }} />
              </div>
              <div style={{ flex: 1 }}>
                <div className="flex-align-center" style={{ gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: '600' }}>Live Gemini API Engine</span>
                  {!useFallback && apiKey && (
                    <span className="badge badge-success">Active</span>
                  )}
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.125rem' }}>
                  Queries Gemini 2.5 Flash. Requires a valid API Key.
                </p>
              </div>
            </div>
          </div>

          <div
            onClick={() => setUseFallback(true)}
            className="glass-card"
            style={{
              padding: '1rem',
              cursor: 'pointer',
              borderColor: useFallback || !apiKey ? 'var(--warning)' : 'var(--border-color)',
              background: useFallback || !apiKey ? 'rgba(245, 158, 11, 0.05)' : 'rgba(0, 0, 0, 0.15)',
              opacity: useFallback || !apiKey ? 1 : 0.65
            }}
          >
            <div className="flex-align-center" style={{ gap: '1rem' }}>
              <div style={{ color: useFallback || !apiKey ? 'var(--warning)' : 'var(--text-muted)' }}>
                <HardDrive style={{ width: '1.25rem', height: '1.25rem' }} />
              </div>
              <div style={{ flex: 1 }}>
                <div className="flex-align-center" style={{ gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: '600' }}>Fallback Heuristic Engine</span>
                  {(useFallback || !apiKey) && (
                    <span className="badge badge-warning">{!apiKey ? 'Active (No Key)' : 'Active (Forced)'}</span>
                  )}
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.125rem' }}>
                  Runs 100% locally. Processes and matches keywords offline instantly.
                </p>
              </div>
            </div>
          </div>

        </div>

        {!apiKey && (
          <div className="alert-box alert-warning" style={{ marginTop: '1.25rem' }}>
            <AlertCircle style={{ width: '1rem', height: '1rem', flexShrink: 0, marginTop: '0.125rem' }} />
            <span>
              <strong>Note:</strong> No API key is loaded. The application is currently using the offline <strong>Fallback Heuristic Engine</strong>. Add a Gemini API key above to enable advanced cognitive scoring.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
