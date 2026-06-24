import React, { useState, useEffect } from 'react';
import { Sparkles, Terminal } from 'lucide-react';

const STATUS_MESSAGES = [
  'Establishing secure proxy session to Slack API...',
  'Resolving user identities and profile avatars...',
  'Fetching channel history and parent posts...',
  'Traversing comment threads and conversation trees...',
  'Filtering attachments to extract slide images...',
  'Transcribing slide text using Gemini 2.5 Multimodal OCR...',
  'Analyzing slide diagrams and shared concepts...',
  'Synthesizing conversation transcript ...',
  'Drafting executive summary and discussion highlights...',
  'Generating engineering action items checklist...',
  'Compiling final Google Doc Workspace tabs...'
];

export default function LoadingScreen() {
  const [currentStep, setCurrentStep] = useState(0);
  const [consoleLogs, setConsoleLogs] = useState([]);

  // Rotate through status messages
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev < STATUS_MESSAGES.length - 1) {
          return prev + 1;
        }
        return prev;
      });
    }, 2500);

    return () => clearInterval(interval);
  }, []);

  // Add mock console logs for a "cybersecurity channel summarizer" feel
  useEffect(() => {
    const logInterval = setInterval(() => {
      const logs = [
        `[INFO] [${new Date().toLocaleTimeString()}] Fetching next block of messages...`,
        `[OK] [${new Date().toLocaleTimeString()}] Successfully resolved U${Math.floor(Math.random() * 900000 + 100000)} identity.`,
        `[GEMINI] [${new Date().toLocaleTimeString()}] Sending payload part for transcription...`,
        `[OK] [${new Date().toLocaleTimeString()}] OCR output extracted (Confidence: ${(Math.random() * 5 + 95).toFixed(2)}%)`,
        `[INFO] [${new Date().toLocaleTimeString()}] Processing attachment image_${Math.floor(Math.random() * 100)}.png`,
        `[OK] [${new Date().toLocaleTimeString()}] Generated summary block.`
      ];

      setConsoleLogs((prev) => {
        const next = [...prev, logs[Math.floor(Math.random() * logs.length)]];
        if (next.length > 5) next.shift(); // Keep only last 5 logs
        return next;
      });
    }, 1200);

    return () => clearInterval(logInterval);
  }, []);

  return (
    <div className="fade-in" style={{
      maxWidth: '600px',
      margin: '80px auto',
      padding: '0 24px',
      textAlign: 'center',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '32px'
    }}>

      {/* Outer Glow Circle */}
      <div style={{
        position: 'relative',
        width: '120px',
        height: '120px',
        borderRadius: '50%',
        background: 'rgba(0, 240, 255, 0.03)',
        border: '2px solid rgba(0, 240, 255, 0.1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: 'var(--shadow-glow)',
        animation: 'pulse-glow 2s infinite ease-in-out'
      }}>
        {/* Spinning Outer Ring */}
        <div style={{
          position: 'absolute',
          width: '100%',
          height: '100%',
          borderRadius: '50%',
          border: '3px solid transparent',
          borderTopColor: 'var(--primary)',
          borderBottomColor: 'var(--secondary)',
          animation: 'spin 2s linear infinite'
        }} />

        <Sparkles size={40} style={{ color: 'var(--primary)', animation: 'pulse-size 2s infinite ease-in-out' }} />
      </div>

      <div>
        <h2 style={{ fontSize: '1.8rem', marginBottom: '8px' }}>
          Generating Workspace
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
          Please wait while Gemini processes the notes...
        </p>
      </div>

      {/* Visual task steps */}
      <div className="glass-panel" style={{
        width: '100%',
        padding: '24px',
        textAlign: 'left',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}>
        <div style={{
          fontSize: '0.9rem',
          fontWeight: '600',
          color: 'var(--primary)',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          marginBottom: '8px',
          display: 'flex',
          justifyContent: 'space-between'
        }}>
          <span>Current Task</span>
          <span>Step {currentStep + 1} of {STATUS_MESSAGES.length}</span>
        </div>

        <div style={{
          fontSize: '1rem',
          color: '#ffffff',
          fontWeight: '500',
          transition: 'all 0.3s ease',
          paddingLeft: '8px',
          borderLeft: '2px solid var(--primary)'
        }}>
          {STATUS_MESSAGES[currentStep]}
        </div>

        {/* Progress Bar */}
        <div style={{
          width: '100%',
          height: '4px',
          background: 'rgba(255, 255, 255, 0.05)',
          borderRadius: '2px',
          marginTop: '8px',
          overflow: 'hidden'
        }}>
          <div style={{
            height: '100%',
            width: `${((currentStep + 1) / STATUS_MESSAGES.length) * 100}%`,
            background: 'linear-gradient(90deg, var(--primary), var(--secondary))',
            borderRadius: '2px',
            transition: 'width 0.5s ease-out'
          }} />
        </div>
      </div>

      {/* Console log view */}
      <div className="glass-panel" style={{
        width: '100%',
        background: 'rgba(0, 0, 0, 0.4)',
        padding: '16px',
        borderRadius: '8px',
        fontFamily: 'monospace',
        textAlign: 'left',
        fontSize: '0.8rem',
        border: '1px solid rgba(0, 240, 255, 0.1)',
        minHeight: '130px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px'
      }}>
        <div style={{ color: 'var(--text-dim)', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
          <Terminal size={12} />
          <span>COMPILER-LOGS</span>
        </div>
        {consoleLogs.map((log, index) => (
          <div key={index} style={{
            color: log.includes('[OK]') ? 'var(--accent-green)' : log.includes('[GEMINI]') ? 'var(--primary)' : 'var(--text-muted)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}>
            {log}
          </div>
        ))}
        {consoleLogs.length === 0 && (
          <div style={{ color: 'var(--text-dim)' }}>[SYSTEM] Initializing stream...</div>
        )}
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes pulse-size {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }
      `}</style>

    </div>
  );
}
