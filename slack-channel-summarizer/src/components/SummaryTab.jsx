import React from 'react';
import { BookOpen, ShieldAlert } from 'lucide-react';

export default function SummaryTab({ summaryText }) {

  // Custom Markdown parser to render clean structured HTML without heavy third-party dependencies
  const renderMarkdown = (text) => {
    if (!text) return <p style={{ color: 'var(--text-muted)' }}>No summary generated yet.</p>;

    const lines = text.split('\n');
    const elements = [];

    // Helper to parse bold (**text**) and code (`code`) inline
    const parseInline = (inlineText) => {
      const regex = /(\*\*.*?\*\*|`.*?`)/g;
      const parts = inlineText.split(regex);

      return parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={idx} style={{ color: '#ffffff', fontWeight: '600' }}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <code key={idx} style={{
              background: 'rgba(0, 0, 0, 0.4)',
              padding: '2px 6px',
              borderRadius: '4px',
              fontFamily: 'monospace',
              fontSize: '0.9em',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              color: '#ff79c6'
            }}>
              {part.slice(1, -1)}
            </code>
          );
        }
        return part;
      });
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      // Empty line
      if (line === '') continue;

      // Headings
      if (line.startsWith('# ')) {
        elements.push(
          <h1 key={i} style={{
            fontSize: '2rem',
            marginTop: '24px',
            marginBottom: '16px',
            borderBottom: '1px solid var(--border)',
            paddingBottom: '8px',
            color: '#ffffff',
            fontWeight: '700'
          }}>
            {parseInline(line.substring(2))}
          </h1>
        );
        continue;
      }

      if (line.startsWith('## ')) {
        elements.push(
          <h2 key={i} style={{
            fontSize: '1.4rem',
            marginTop: '28px',
            marginBottom: '12px',
            color: 'var(--primary)',
            fontWeight: '600',
            borderLeft: '3px solid var(--primary)',
            paddingLeft: '10px'
          }}>
            {parseInline(line.substring(3))}
          </h2>
        );
        continue;
      }

      if (line.startsWith('### ')) {
        elements.push(
          <h3 key={i} style={{
            fontSize: '1.1rem',
            marginTop: '18px',
            marginBottom: '8px',
            color: '#ffffff',
            fontWeight: '600'
          }}>
            {parseInline(line.substring(4))}
          </h3>
        );
        continue;
      }

      // Checkboxes (- [ ] or - [x])
      const checkMatch = line.match(/^[-*]\s+\[([ xX]?)\]\s+(.*)/);
      if (checkMatch) {
        const checked = checkMatch[1].toLowerCase() === 'x';
        const itemText = checkMatch[2];
        elements.push(
          <div key={i} style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '10px',
            marginBottom: '8px',
            paddingLeft: '8px'
          }}>
            <input
              type="checkbox"
              checked={checked}
              readOnly
              style={{
                marginTop: '4px',
                width: '16px',
                height: '16px',
                accentColor: 'var(--primary)',
                cursor: 'default'
              }}
            />
            <span style={{
              color: checked ? 'var(--text-muted)' : 'var(--text-main)',
              textDecoration: checked ? 'line-through' : 'none',
              fontSize: '0.95rem'
            }}>
              {parseInline(itemText)}
            </span>
          </div>
        );
        continue;
      }

      // Bullet lists (- or *)
      if (line.startsWith('- ') || line.startsWith('* ')) {
        elements.push(
          <li key={i} style={{
            marginLeft: '24px',
            marginBottom: '6px',
            color: '#cbd5e1',
            listStyleType: 'disc',
            fontSize: '0.95rem'
          }}>
            {parseInline(line.substring(2))}
          </li>
        );
        continue;
      }

      // Blockquotes
      if (line.startsWith('> ')) {
        elements.push(
          <blockquote key={i} style={{
            borderLeft: '4px solid var(--secondary)',
            background: 'rgba(189, 0, 255, 0.04)',
            padding: '12px 16px',
            margin: '16px 0',
            borderRadius: '0 8px 8px 0',
            color: 'var(--text-muted)',
            fontStyle: 'italic',
            fontSize: '0.95rem'
          }}>
            {parseInline(line.substring(2))}
          </blockquote>
        );
        continue;
      }

      // Default Paragraph
      elements.push(
        <p key={i} style={{
          marginBottom: '16px',
          color: '#cbd5e1',
          lineHeight: '1.7',
          fontSize: '0.95rem'
        }}>
          {parseInline(line)}
        </p>
      );
    }

    return elements;
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

      {/* Overview Card */}
      <div className="glass-panel" style={{
        padding: '24px',
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        borderLeft: '4px solid var(--primary)',
        background: 'linear-gradient(90deg, rgba(0, 240, 255, 0.05), transparent)'
      }}>
        <div style={{
          background: 'rgba(0, 240, 255, 0.1)',
          padding: '12px',
          borderRadius: '12px',
          color: 'var(--primary)'
        }}>
          <BookOpen size={24} />
        </div>
        <div>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '4px', fontWeight: '600' }}>Report Workspace</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            This summary combines the team's Slack conversations and shared images transcribed by Gemini.
          </p>
        </div>
      </div>

      {/* Main Document Body */}
      <div className="glass-panel" style={{
        padding: '40px 48px',
        minHeight: '500px',
        background: 'rgba(7, 14, 27, 0.8)'
      }}>
        <div className="markdown-content">
          {renderMarkdown(summaryText)}
        </div>
      </div>
    </div>
  );
}
