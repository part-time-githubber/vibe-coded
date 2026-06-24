import React, { useState } from 'react';
import { Image as ImageIcon, FileText, Shield, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';

export default function SlidesTab({ slides, slackToken }) {
  const [activeIdx, setActiveIdx] = useState(0);

  if (!slides || slides.length === 0) {
    return (
      <div className="glass-panel fade-in" style={{ 
        padding: '60px 24px', 
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '16px'
      }}>
        <div style={{
          background: 'rgba(255, 255, 255, 0.05)',
          padding: '20px',
          borderRadius: '50%',
          color: 'var(--text-dim)'
        }}>
          <ImageIcon size={48} />
        </div>
        <div>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '4px' }}>No Images Detected</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', maxWidth: '400px' }}>
            We couldn't find any image attachments uploaded in this channel during the selected timeframe.
          </p>
        </div>
      </div>
    );
  }

  const activeSlide = slides[activeIdx];

  const handlePrev = () => {
    setActiveIdx((prev) => (prev > 0 ? prev - 1 : slides.length - 1));
  };

  const handleNext = () => {
    setActiveIdx((prev) => (prev < slides.length - 1 ? prev + 1 : 0));
  };

  // Convert array takeaways or string into elements
  const renderTakeaways = (takeaways) => {
    if (!takeaways) return <p>N/A</p>;
    if (Array.isArray(takeaways)) {
      return (
        <ul style={{ paddingLeft: '20px' }}>
          {takeaways.map((t, i) => <li key={i} style={{ marginBottom: '6px', color: '#cbd5e1' }}>{t}</li>)}
        </ul>
      );
    }
    // If it's a string, split by newlines or bullets
    const bulletList = takeaways.split('\n')
      .map(item => item.replace(/^[-*]\s+/, '').trim())
      .filter(item => item.length > 0);

    return (
      <ul style={{ paddingLeft: '20px' }}>
        {bulletList.map((t, i) => (
          <li key={i} style={{ marginBottom: '6px', color: '#cbd5e1', fontSize: '0.95rem' }}>{t}</li>
        ))}
      </ul>
    );
  };

  return (
    <div className="fade-in" style={{
      display: 'grid',
      gridTemplateColumns: '320px 1fr',
      gap: '24px',
      height: 'calc(100vh - 200px)',
      minHeight: '600px'
    }}>
      
      {/* Left Pane - Slides Sidebar */}
      <div className="glass-panel" style={{
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        overflowY: 'auto'
      }}>
        <h3 style={{
          fontSize: '1rem',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          color: 'var(--text-muted)',
          marginBottom: '8px',
          paddingBottom: '8px',
          borderBottom: '1px solid var(--border)'
        }}>
          Detected Images ({slides.length})
        </h3>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {slides.map((slide, idx) => (
            <button
              key={slide.fileId}
              onClick={() => setActiveIdx(idx)}
              style={{
                width: '100%',
                background: idx === activeIdx ? 'rgba(0, 240, 255, 0.08)' : 'rgba(255, 255, 255, 0.02)',
                border: idx === activeIdx ? '1px solid var(--primary)' : '1px solid var(--border)',
                borderRadius: '8px',
                padding: '10px',
                textAlign: 'left',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                gap: '12px',
                alignItems: 'center'
              }}
            >
              {/* Thumbnail preview using the proxy URL */}
              <div style={{
                width: '64px',
                height: '48px',
                borderRadius: '4px',
                overflow: 'hidden',
                background: 'rgba(0,0,0,0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid rgba(255,255,255,0.05)',
                flexShrink: 0
              }}>
                <img 
                  src={`${slide.url_proxy}`} 
                  alt="thumbnail" 
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  onError={(e) => {
                    e.target.style.display = 'none';
                  }}
                />
              </div>
              <div style={{ overflow: 'hidden' }}>
                <div style={{
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  color: idx === activeIdx ? 'var(--primary)' : '#ffffff',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}>
                  Image #{idx + 1}
                </div>
                <div style={{
                  fontSize: '0.75rem',
                  color: 'var(--text-muted)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}>
                  {slide.fileName}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Right Pane - Active Slide Viewer */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        overflow: 'hidden'
      }}>
        
        {/* Slide Previewer Panel */}
        <div className="glass-panel" style={{
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          background: 'rgba(5, 10, 20, 0.9)',
          position: 'relative'
        }}>
          {/* Navigation overlay */}
          <div style={{
            position: 'absolute',
            top: '50%',
            transform: 'translateY(-50%)',
            width: 'calc(100% - 32px)',
            display: 'flex',
            justifyContent: 'space-between',
            pointerEvents: 'none',
            zIndex: 10
          }}>
            <button 
              onClick={handlePrev}
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                background: 'rgba(0, 0, 0, 0.6)',
                border: '1px solid var(--border)',
                color: '#ffffff',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                pointerEvents: 'auto',
                transition: 'all 0.2s ease'
              }}
              className="btn-hover-glow"
            >
              <ChevronLeft size={20} />
            </button>
            <button 
              onClick={handleNext}
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                background: 'rgba(0, 0, 0, 0.6)',
                border: '1px solid var(--border)',
                color: '#ffffff',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                pointerEvents: 'auto',
                transition: 'all 0.2s ease'
              }}
              className="btn-hover-glow"
            >
              <ChevronRight size={20} />
            </button>
          </div>

          <div style={{
            maxWidth: '100%',
            maxHeight: '380px',
            borderRadius: '8px',
            overflow: 'hidden',
            border: '1px solid var(--border)',
            boxShadow: 'var(--shadow-md)',
            background: '#020617',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center'
          }}>
            <img 
              src={`${activeSlide.url_proxy}`} 
              alt={activeSlide.fileName} 
              style={{ maxWidth: '100%', maxHeight: '380px', objectFit: 'contain' }} 
            />
          </div>
          <div style={{
            marginTop: '16px',
            fontSize: '0.85rem',
            color: 'var(--text-muted)'
          }}>
            Filename: <span style={{ color: '#ffffff', fontFamily: 'monospace' }}>{activeSlide.fileName}</span>
          </div>
        </div>

        {/* Tabular Analysis Content */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1.2fr 0.8fr',
          gap: '20px',
          flex: 1,
          overflowY: 'auto',
          paddingBottom: '20px'
        }}>
          
          {/* Detailed Security & Takeaway Card */}
          <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h4 style={{
              fontSize: '1.1rem',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              borderBottom: '1px solid var(--border)',
              paddingBottom: '8px'
            }}>
              <Shield size={18} />
              Discussion Takeaways & Insights
            </h4>
            
            <div style={{ 
              background: 'rgba(0, 240, 255, 0.03)',
              border: '1px solid rgba(0, 240, 255, 0.1)',
              padding: '16px',
              borderRadius: '8px',
              color: '#e2e8f0',
              lineHeight: '1.6'
            }}>
              {renderTakeaways(activeSlide.takeaways)}
            </div>

            <h4 style={{
              fontSize: '1rem',
              color: '#ffffff',
              marginTop: '8px'
            }}>
              Image Overview
            </h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: '1.6' }}>
              {activeSlide.summary}
            </p>
          </div>

          {/* OCR / Transcribed text Card */}
          <div className="glass-panel" style={{ 
            padding: '24px', 
            background: 'rgba(0, 0, 0, 0.3)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <h4 style={{
              fontSize: '1.1rem',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              borderBottom: '1px solid var(--border)',
              paddingBottom: '8px'
            }}>
              <FileText size={18} style={{ color: 'var(--text-muted)' }} />
              Transcribed Image Text (OCR)
            </h4>
            <pre style={{
              flex: 1,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              fontFamily: 'monospace',
              fontSize: '0.85rem',
              color: 'var(--text-muted)',
              lineHeight: '1.5',
              overflowY: 'auto',
              background: 'rgba(0,0,0,0.5)',
              padding: '12px',
              borderRadius: '6px',
              border: '1px solid rgba(255,255,255,0.03)'
            }}>
              {activeSlide.ocrText || 'No text extracted.'}
            </pre>
          </div>

        </div>

      </div>

      <style>{`
        .btn-hover-glow:hover {
          background: rgba(0, 240, 255, 0.2) !important;
          border-color: var(--primary) !important;
          box-shadow: 0 0 10px var(--primary);
        }
      `}</style>

    </div>
  );
}
