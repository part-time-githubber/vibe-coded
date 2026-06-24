import React, { useState } from 'react';
import { FileText, Image, MessageSquare, Download, LogOut } from 'lucide-react';
import SummaryTab from './SummaryTab';
import SlidesTab from './SlidesTab';
import TranscriptTab from './TranscriptTab';
import ExportTab from './ExportTab';

export default function Workspace({ data, slackToken, channelId, onReset }) {
  const [activeTab, setActiveTab] = useState('summary');

  // Find channel details from transcript
  const getChannelHeader = () => {
    // Standard slack channel formatting
    return `Notes`;
  };

  return (
    <div className="fade-in" style={{
      maxWidth: '1300px',
      width: '100%',
      margin: '0 auto',
      padding: '24px',
      display: 'flex',
      flexDirection: 'column',
      gap: '20px',
      height: '100vh',
      overflow: 'hidden'
    }}>

      {/* Workspace Header */}
      <div className="glass-panel" style={{
        padding: '16px 28px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexShrink: 0
      }}>
        <div>
          <h1 style={{
            fontSize: '1.6rem',
            fontWeight: '700',
            background: 'linear-gradient(135deg, #ffffff, var(--primary))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <img src="/logo.svg" alt="Logo" style={{ width: '28px', height: '28px' }} />
            Workspace
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '2px' }}>
            Source Channel ID: <span style={{ fontFamily: 'monospace', color: '#ffffff' }}>{channelId}</span>
          </p>
        </div>

        <button
          onClick={onReset}
          className="btn-secondary"
          style={{ padding: '8px 16px', fontSize: '0.85rem', height: '38px', gap: '6px' }}
        >
          <LogOut size={14} />
          New Search
        </button>
      </div>

      {/* Navigation Tabs Bar */}
      <div style={{ flexShrink: 0 }}>
        <ul className="nav-tabs" style={{ margin: 0, paddingLeft: '8px' }}>
          <li className={activeTab === 'summary' ? 'active' : ''}>
            <button onClick={() => setActiveTab('summary')} className="nav-tab-btn">
              <FileText size={18} />
              Compiled Notes
            </button>
          </li>
          <li className={activeTab === 'slides' ? 'active' : ''}>
            <button onClick={() => setActiveTab('slides')} className="nav-tab-btn">
              <Image size={18} />
              Shared Images
            </button>
          </li>
          <li className={activeTab === 'transcript' ? 'active' : ''}>
            <button onClick={() => setActiveTab('transcript')} className="nav-tab-btn">
              <MessageSquare size={18} />
              Interactive Transcript
            </button>
          </li>
          <li className={activeTab === 'export' ? 'active' : ''}>
            <button onClick={() => setActiveTab('export')} className="nav-tab-btn">
              <Download size={18} />
              Export Document
            </button>
          </li>
        </ul>
      </div>

      {/* Active Tab Panel */}
      <div style={{
        flex: 1,
        overflowY: activeTab === 'slides' || activeTab === 'transcript' ? 'hidden' : 'auto',
        paddingRight: '4px'
      }}>
        {activeTab === 'summary' && (
          <SummaryTab summaryText={data.summary} />
        )}

        {activeTab === 'slides' && (
          <SlidesTab slides={data.images} slackToken={slackToken} />
        )}

        {activeTab === 'transcript' && (
          <TranscriptTab transcript={data.transcript} />
        )}

        {activeTab === 'export' && (
          <ExportTab
            summary={data.summary}
            slides={data.images}
            transcript={data.transcript}
          />
        )}
      </div>

    </div>
  );
}
