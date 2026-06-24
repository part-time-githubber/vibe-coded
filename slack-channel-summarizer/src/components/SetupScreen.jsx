import React, { useState, useEffect } from 'react';
import { Lock, Eye, EyeOff, Sparkles, RefreshCw, HelpCircle } from 'lucide-react';

const SlackIcon = ({ size = 16, style }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} style={{ fill: 'currentColor', ...style }} xmlns="http://www.w3.org/2000/svg">
    <path d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523 2.528 2.528 0 0 1-2.522-2.523 2.528 2.528 0 0 1 2.522-2.52h2.52v2.52zm1.261 0a2.528 2.528 0 0 1 2.52-2.52h5.043a2.528 2.528 0 0 1 2.522 2.52v5.042a2.528 2.528 0 0 1-2.522 2.52H8.824a2.528 2.528 0 0 1-2.52-2.52v-5.042zM8.824 5.043a2.528 2.528 0 0 1 2.52-2.52 2.528 2.528 0 0 1 2.522 2.52v2.52h-2.522a2.528 2.528 0 0 1-2.52-2.52zm0 1.261a2.528 2.528 0 0 1 2.52 2.52v5.043a2.528 2.528 0 0 1-2.52 2.522H3.782a2.528 2.528 0 0 1-2.52-2.522V8.824a2.528 2.528 0 0 1 2.52-2.52h5.042zm10.134 3.761a2.528 2.528 0 0 1 2.52-2.52 2.528 2.528 0 0 1 2.522 2.52 2.528 2.528 0 0 1-2.522 2.52h-2.52v-2.52zm-1.262 0a2.528 2.528 0 0 1-2.52 2.52H10.13a2.528 2.528 0 0 1-2.52-2.52V5.043a2.528 2.528 0 0 1 2.52-2.52h5.043a2.528 2.528 0 0 1 2.52 2.52v5.043zm-3.76 10.134a2.528 2.528 0 0 1-2.52 2.52 2.528 2.528 0 0 1-2.522-2.52v-2.52h2.522a2.528 2.528 0 0 1 2.52 2.52zm0-1.262a2.528 2.528 0 0 1-2.52-2.52v-5.043a2.528 2.528 0 0 1 2.52-2.522h5.043a2.528 2.528 0 0 1 2.52 2.522v5.043a2.528 2.528 0 0 1-2.52 2.52h-5.043z" />
  </svg>
);

export default function SetupScreen({ onStartAnalysis }) {
  const [slackToken, setSlackToken] = useState('');
  const [channels, setChannels] = useState([]);
  const [selectedChannel, setSelectedChannel] = useState('');
  const [timeRange, setTimeRange] = useState('past_24h');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const [showSlackToken, setShowSlackToken] = useState(false);
  const [loadingChannels, setLoadingChannels] = useState(false);
  const [channelError, setChannelError] = useState('');
  const [validationError, setValidationError] = useState('');
  const [aiMode, setAiMode] = useState(false);
  const [aiEndpoint, setAiEndpoint] = useState('');

  // Load saved credentials from localStorage on mount
  useEffect(() => {
    const savedSlackToken = localStorage.getItem('slack_token') || '';
    setSlackToken(savedSlackToken);

    if (savedSlackToken) {
      fetchChannels(savedSlackToken);
    }

    // Check server configuration
    fetch('/api/config')
      .then(res => res.json())
      .then(data => {
        setAiMode(data.aiEnabled);
        setAiEndpoint(data.baseUrl);
      })
      .catch(err => console.error('Error loading config:', err));
  }, []);

  const fetchChannels = async (tokenToUse) => {
    const token = tokenToUse || slackToken;
    if (!token) return;

    setLoadingChannels(true);
    setChannelError('');
    try {
      const response = await fetch('/api/channels', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to fetch channels');
      }

      const data = await response.json();
      setChannels(data);
      if (data.length > 0) {
        setSelectedChannel(data[0].id);
      }

      // Save token to localStorage
      localStorage.setItem('slack_token', token);
    } catch (err) {
      console.error(err);
      setChannelError(err.message || 'Error communicating with server. Make sure the backend is running.');
      setChannels([]);
    } finally {
      setLoadingChannels(false);
    }
  };

  const handleSlackTokenChange = (e) => {
    const val = e.target.value;
    setSlackToken(val);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setValidationError('');

    if (!slackToken) {
      setValidationError('Slack Bot Token is required.');
      return;
    }
    if (!selectedChannel) {
      setValidationError('Please select a Slack channel to scan.');
      return;
    }
    if (timeRange === 'custom' && (!customStart || !customEnd)) {
      setValidationError('Please specify start and end dates for custom timeframe.');
      return;
    }

    onStartAnalysis({
      slackToken,
      channelId: selectedChannel,
      timeRange,
      customRange: timeRange === 'custom' ? { start: customStart, end: customEnd } : null
    });
  };

  return (
    <div className="setup-container fade-in" style={{
      maxWidth: '1200px',
      margin: '40px auto',
      padding: '0 24px',
      display: 'grid',
      gridTemplateColumns: '1.2fr 0.8fr',
      gap: '32px'
    }}>

      {/* Configuration Form Panel */}
      <div className="glass-panel pulse-glow" style={{ padding: '36px' }}>
        <h1 style={{
          fontSize: '2.2rem',
          marginBottom: '8px',
          background: 'linear-gradient(135deg, #ffffff, var(--primary))',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <img src="/logo.svg" alt="Logo" style={{ width: '38px', height: '38px' }} />
          Channel Summarizer
        </h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>
          Fetch presentation details, slides, and structured conversation logs from your Slack channel.
        </p>

        <div style={{ marginBottom: '32px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {aiMode ? (
            <span className="badge badge-public" style={{ padding: '4px 10px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#00f0ff', display: 'inline-block' }}></span>
              LiteLLM Gateway Active
            </span>
          ) : (
            <span className="badge badge-private" style={{ padding: '4px 10px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.1)' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--text-dim)', display: 'inline-block' }}></span>
              Local Compilation Mode
            </span>
          )}
          <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', fontFamily: 'monospace' }}>
            {aiMode ? `Target: ${aiEndpoint}` : 'Key not set (compiling timeline locally)'}
          </span>
        </div>

        {validationError && (
          <div style={{
            background: 'rgba(255, 56, 56, 0.1)',
            border: '1px solid var(--accent-red)',
            color: '#ff8a8a',
            padding: '12px 16px',
            borderRadius: '8px',
            marginBottom: '24px',
            fontSize: '0.95rem'
          }}>
            {validationError}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

          {/* Slack Credentials */}
          <div className="form-group">
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Slack Bot Token (xoxb-*)</span>
              <button
                type="button"
                onClick={() => fetchChannels()}
                disabled={loadingChannels || !slackToken}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--primary)',
                  fontSize: '0.75rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <RefreshCw size={12} className={loadingChannels ? 'spin-anim' : ''} />
                {loadingChannels ? 'Loading...' : 'Fetch Channels'}
              </button>
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showSlackToken ? 'text' : 'password'}
                className="form-control"
                placeholder="xoxb-your-bot-token..."
                value={slackToken}
                onChange={handleSlackTokenChange}
                style={{ paddingRight: '44px' }}
              />
              <button
                type="button"
                onClick={() => setShowSlackToken(!showSlackToken)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer'
                }}
              >
                {showSlackToken ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Channels Selection */}
          <div className="form-group">
            <label>Slack Source Channel</label>
            <select
              className="form-control"
              value={selectedChannel}
              onChange={(e) => setSelectedChannel(e.target.value)}
              disabled={loadingChannels || channels.length === 0}
              style={{ cursor: channels.length > 0 ? 'pointer' : 'not-allowed' }}
            >
              {channels.length === 0 ? (
                <option value="">
                  {loadingChannels ? 'Retrieving Slack channels...' : 'No channels loaded. Fetch channels above.'}
                </option>
              ) : (
                channels.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.is_private ? '🔒' : '💬'} #{ch.name}
                  </option>
                ))
              )}
            </select>
            {channelError && (
              <span style={{ color: '#ff8a8a', fontSize: '0.8rem', marginTop: '4px' }}>
                {channelError}
              </span>
            )}
          </div>

          {/* Timeframe Picker */}
          <div className="form-group">
            <label>Scan Timeframe</label>
            <select
              className="form-control"
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              style={{ cursor: 'pointer' }}
            >
              <option value="past_24h">Past 24 Hours</option>
              <option value="past_7d">Past 7 Days</option>
              <option value="custom">Custom Date Range</option>
            </select>
          </div>

          {/* Custom Timeframe Inputs */}
          {timeRange === 'custom' && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '16px',
              animation: 'fadeIn 0.2s ease forwards',
              padding: '16px',
              background: 'rgba(0, 0, 0, 0.2)',
              borderRadius: '8px',
              border: '1px solid var(--border)'
            }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Start Date & Time</label>
                <input
                  type="datetime-local"
                  className="form-control"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>End Date & Time</label>
                <input
                  type="datetime-local"
                  className="form-control"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Submit Action */}
          <button
            type="submit"
            className="btn-primary"
            style={{ width: '100%', padding: '14px', marginTop: '12px' }}
          >
            <Sparkles size={20} />
            Generate Workspace Document
          </button>

        </form>
      </div>

      {/* Guide Panel */}
      <div className="glass-panel" style={{ padding: '36px', height: 'fit-content' }}>
        <h2 style={{
          fontSize: '1.5rem',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          borderBottom: '1px solid var(--border)',
          paddingBottom: '12px'
        }}>
          <HelpCircle size={22} style={{ color: 'var(--primary)' }} />
          Setup Guide
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          <div>
            <h3 style={{ fontSize: '1rem', color: '#ffffff', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <SlackIcon size={16} style={{ color: '#e57cff' }} />
              1. Get a Slack Bot Token
            </h3>
            <p style={{ marginBottom: '8px' }}>
              Since your workspace uses <strong>Okta SSO</strong>, you must register a custom Slack App to authenticate.
            </p>
            <ol style={{ paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <li>Open <a href="https://api.slack.com/apps" target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', textDecoration: 'none' }}>api.slack.com/apps</a> (log in via Okta if prompted).</li>
              <li>Click <strong>Create New App</strong> &rarr; Select <strong>From Scratch</strong>.</li>
              <li>Navigate to <strong>OAuth & Permissions</strong> in the sidebar.</li>
              <li>Under <em>Scopes</em> &rarr; <strong>Bot Token Scopes</strong>, add:
                <code style={{ display: 'block', margin: '4px 0', background: 'rgba(0,0,0,0.3)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75rem', color: 'var(--primary)', lineHeight: '1.4' }}>
                  channels:history, groups:history, files:read, users:read, channels:read, groups:read
                </code>
              </li>
              <li>Scroll up and click <strong>Install to Workspace</strong>.</li>
              <li>Copy the <strong>Bot User OAuth Token</strong> (starts with <code style={{ color: '#e57cff' }}>xoxb-</code>).</li>
            </ol>
          </div>

          <div>
            <h3 style={{ fontSize: '1rem', color: '#ffffff', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Lock size={16} style={{ color: 'var(--primary)' }} />
              2. Scope Access to Your Channel
            </h3>
            <p style={{ marginBottom: '8px' }}>
              Because a Bot token is strictly sandboxed, it <strong>cannot read</strong> any messages until you explicitly invite it to the channel.
            </p>
            <p>
              Open the Slack channel you want to import, and type:
              <code style={{ display: 'block', margin: '6px 0', background: 'rgba(0,0,0,0.4)', padding: '6px', borderRadius: '4px', fontFamily: 'monospace', color: '#ffffff', fontSize: '0.8rem' }}>
                /invite @YourAppName
              </code>
            </p>
          </div>
        </div>
      </div>

      <style>{`
        .spin-anim {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>

    </div>
  );
}
