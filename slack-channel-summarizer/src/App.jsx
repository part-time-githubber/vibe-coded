import React, { useState } from 'react';
import SetupScreen from './components/SetupScreen';
import LoadingScreen from './components/LoadingScreen';
import Workspace from './components/Workspace';
import { AlertCircle } from 'lucide-react';

export default function App() {
  const [screen, setScreen] = useState('setup'); // 'setup' | 'loading' | 'workspace'
  const [slackToken, setSlackToken] = useState('');
  const [channelId, setChannelId] = useState('');
  const [workspaceData, setWorkspaceData] = useState(null);
  const [error, setError] = useState(null);

  const handleStartAnalysis = async (config) => {
    setScreen('loading');
    setError(null);
    setSlackToken(config.slackToken);
    setChannelId(config.channelId);

    try {
      const response = await fetch('/api/process-channel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.slackToken}`
        },
        body: JSON.stringify({
          channelId: config.channelId,
          timeRange: config.timeRange,
          customRange: config.customRange
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to process Slack channel');
      }

      const data = await response.json();
      setWorkspaceData(data);
      setScreen('workspace');
    } catch (err) {
      console.error(err);
      setError(err.message || 'An unexpected error occurred during note compilation.');
      setScreen('setup');
    }
  };

  const handleReset = () => {
    setScreen('setup');
    setWorkspaceData(null);
    setError(null);
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      
      {/* Error banner shown on the setup screen if a process fails */}
      {error && screen === 'setup' && (
        <div style={{
          background: 'rgba(255, 56, 56, 0.15)',
          borderBottom: '1px solid var(--accent-red)',
          color: '#ff8a8a',
          padding: '12px 24px',
          fontSize: '0.95rem',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          maxWidth: '1200px',
          width: 'calc(100% - 48px)',
          margin: '20px auto 0 auto',
          borderRadius: '8px'
        }}>
          <AlertCircle size={18} style={{ color: 'var(--accent-red)', flexShrink: 0 }} />
          <span><strong>Analysis Failed:</strong> {error}</span>
        </div>
      )}

      {/* Screen Router */}
      {screen === 'setup' && (
        <SetupScreen onStartAnalysis={handleStartAnalysis} />
      )}

      {screen === 'loading' && (
        <LoadingScreen />
      )}

      {screen === 'workspace' && workspaceData && (
        <Workspace 
          data={workspaceData} 
          slackToken={slackToken} 
          channelId={channelId} 
          onReset={handleReset} 
        />
      )}
      
    </div>
  );
}
