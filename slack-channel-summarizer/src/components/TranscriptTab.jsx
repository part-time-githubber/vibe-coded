import React, { useState } from 'react';
import { Search, Image as ImageIcon, MessageSquare, CornerDownRight, ExternalLink } from 'lucide-react';

export default function TranscriptTab({ transcript }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterAttachmentsOnly, setFilterAttachmentsOnly] = useState(false);

  // Helper to highlight search matching text
  const renderMessageText = (text) => {
    if (!text) return '';
    if (!searchQuery) {
      // Split by newlines to render paragraphs/brs
      return text.split('\n').map((line, idx) => (
        <span key={idx}>
          {line}
          {idx < text.split('\n').length - 1 && <br />}
        </span>
      ));
    }

    const regex = new RegExp(`(${searchQuery.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);

    return parts.map((part, idx) => 
      regex.test(part) ? (
        <mark key={idx} style={{ 
          background: 'rgba(0, 240, 255, 0.3)', 
          color: '#ffffff', 
          borderRadius: '2px', 
          padding: '0 2px' 
        }}>
          {part}
        </mark>
      ) : (
        part.split('\n').map((line, lIdx) => (
          <span key={`${idx}-${lIdx}`}>
            {line}
            {lIdx < part.split('\n').length - 1 && <br />}
          </span>
        ))
      )
    );
  };

  // Check if a message matches search query
  const messageMatchesSearch = (msg) => {
    const textMatch = msg.text.toLowerCase().includes(searchQuery.toLowerCase());
    const userMatch = msg.username.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Check files
    const fileMatch = msg.files.some(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()));

    // Check replies
    const replyMatch = msg.replies.some(r => 
      r.text.toLowerCase().includes(searchQuery.toLowerCase()) || 
      r.username.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return textMatch || userMatch || fileMatch || replyMatch;
  };

  // Check if message has image attachments
  const messageHasImage = (msg) => {
    const parentHasImage = msg.files.some(f => f.mimetype && f.mimetype.startsWith('image/'));
    const repliesHaveImage = msg.replies.some(r => r.files.some(f => f.mimetype && f.mimetype.startsWith('image/')));
    return parentHasImage || repliesHaveImage;
  };

  // Filter messages
  const filteredTranscript = transcript.filter(msg => {
    const searchPass = searchQuery ? messageMatchesSearch(msg) : true;
    const attachmentPass = filterAttachmentsOnly ? messageHasImage(msg) : true;
    return searchPass && attachmentPass;
  });

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px', height: 'calc(100vh - 200px)' }}>
      
      {/* Search & Filter Bar */}
      <div className="glass-panel" style={{ 
        padding: '16px 24px', 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        gap: '16px',
        flexWrap: 'wrap'
      }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '280px' }}>
          <Search size={18} style={{ 
            position: 'absolute', 
            left: '14px', 
            top: '50%', 
            transform: 'translateY(-50%)', 
            color: 'var(--text-dim)' 
          }} />
          <input
            type="text"
            className="form-control"
            placeholder="Search transcript by keyword, username, or file..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '44px' }}
          />
        </div>

        <label style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '8px', 
          cursor: 'pointer',
          userSelect: 'none',
          fontSize: '0.9rem',
          color: 'var(--text-muted)'
        }}>
          <input
            type="checkbox"
            checked={filterAttachmentsOnly}
            onChange={(e) => setFilterAttachmentsOnly(e.target.checked)}
            style={{ width: '16px', height: '16px', accentColor: 'var(--primary)' }}
          />
          Show only messages with images
        </label>
      </div>

      {/* Messages Timeline */}
      <div className="glass-panel" style={{ 
        flex: 1, 
        overflowY: 'auto', 
        padding: '24px 32px',
        background: 'rgba(7, 14, 27, 0.8)',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px'
      }}>
        {filteredTranscript.length === 0 ? (
          <div style={{ padding: '60px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
            No messages matching the active filter criteria.
          </div>
        ) : (
          filteredTranscript.map((msg) => (
            <div key={msg.ts} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              
              {/* Main message bubble */}
              <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
                {/* Avatar */}
                <div style={{ 
                  width: '40px', 
                  height: '40px', 
                  borderRadius: '8px', 
                  overflow: 'hidden', 
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.05)',
                  flexShrink: 0 
                }}>
                  {msg.avatar ? (
                    <img src={msg.avatar} alt={msg.username} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifySelf: 'center', fontSize: '1rem', fontWeight: '600', color: 'var(--primary)', justifyContent: 'center' }}>
                      {msg.username.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>

                {/* Message Content */}
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontWeight: '600', color: '#ffffff', fontSize: '0.95rem' }}>{msg.username}</span>
                    <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>{msg.timestamp}</span>
                  </div>

                  <div style={{ 
                    color: '#e2e8f0', 
                    fontSize: '0.95rem', 
                    lineHeight: '1.5',
                    wordBreak: 'break-word' 
                  }}>
                    {renderMessageText(msg.text)}
                  </div>

                  {/* Inline attachments */}
                  {msg.files.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
                      {msg.files.map(file => (
                        <div key={file.id} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          {file.mimetype && file.mimetype.startsWith('image/') ? (
                            <div style={{
                              maxWidth: '320px',
                              borderRadius: '6px',
                              overflow: 'hidden',
                              border: '1px solid var(--border)',
                              background: '#020617'
                            }}>
                              <a href={file.url_proxy} target="_blank" rel="noreferrer">
                                <img src={file.url_proxy} alt={file.name} style={{ width: '100%', maxHeight: '200px', objectFit: 'contain', display: 'block' }} />
                              </a>
                            </div>
                          ) : null}
                          <a 
                            href={file.url_private} 
                            target="_blank" 
                            rel="noreferrer"
                            style={{ 
                              display: 'inline-flex', 
                              alignItems: 'center', 
                              gap: '6px', 
                              color: 'var(--primary)', 
                              fontSize: '0.8rem',
                              textDecoration: 'none',
                              width: 'fit-content'
                            }}
                          >
                            <ExternalLink size={12} />
                            {file.name}
                          </a>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Thread replies (indented) */}
              {msg.replies.length > 0 && (
                <div style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '16px', 
                  marginLeft: '40px',
                  paddingLeft: '16px',
                  borderLeft: '2px solid rgba(255, 255, 255, 0.05)',
                  position: 'relative'
                }}>
                  {msg.replies.map((reply) => (
                    <div key={reply.ts} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', position: 'relative' }}>
                      
                      {/* Tree line connector */}
                      <CornerDownRight size={14} style={{
                        position: 'absolute',
                        left: '-22px',
                        top: '4px',
                        color: 'rgba(255, 255, 255, 0.15)'
                      }} />

                      {/* Reply Avatar */}
                      <div style={{ 
                        width: '32px', 
                        height: '32px', 
                        borderRadius: '6px', 
                        overflow: 'hidden', 
                        background: 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.05)',
                        flexShrink: 0 
                      }}>
                        {reply.avatar ? (
                          <img src={reply.avatar} alt={reply.username} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifySelf: 'center', fontSize: '0.8rem', fontWeight: '600', color: 'var(--primary)', justifyContent: 'center' }}>
                            {reply.username.charAt(0).toUpperCase()}
                          </div>
                        )}
                      </div>

                      {/* Reply Content */}
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '2px' }}>
                          <span style={{ fontWeight: '600', color: '#ffffff', fontSize: '0.9rem' }}>{reply.username}</span>
                          <span style={{ color: 'var(--text-dim)', fontSize: '0.7rem' }}>{reply.timestamp}</span>
                        </div>

                        <div style={{ 
                          color: '#cbd5e1', 
                          fontSize: '0.9rem', 
                          lineHeight: '1.4',
                          wordBreak: 'break-word' 
                        }}>
                          {renderMessageText(reply.text)}
                        </div>

                        {/* Reply attachments */}
                        {reply.files.length > 0 && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
                            {reply.files.map(file => (
                              <div key={file.id} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                {file.mimetype && file.mimetype.startsWith('image/') ? (
                                  <div style={{
                                    maxWidth: '240px',
                                    borderRadius: '6px',
                                    overflow: 'hidden',
                                    border: '1px solid var(--border)',
                                    background: '#020617'
                                  }}>
                                    <a href={file.url_proxy} target="_blank" rel="noreferrer">
                                      <img src={file.url_proxy} alt={file.name} style={{ width: '100%', maxHeight: '160px', objectFit: 'contain', display: 'block' }} />
                                    </a>
                                  </div>
                                ) : null}
                                <a 
                                  href={file.url_private} 
                                  target="_blank" 
                                  rel="noreferrer"
                                  style={{ 
                                    display: 'inline-flex', 
                                    alignItems: 'center', 
                                    gap: '6px', 
                                    color: 'var(--primary)', 
                                    fontSize: '0.75rem',
                                    textDecoration: 'none',
                                    width: 'fit-content'
                                  }}
                                >
                                  <ExternalLink size={10} />
                                  {file.name}
                                </a>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

            </div>
          ))
        )}
      </div>

    </div>
  );
}
