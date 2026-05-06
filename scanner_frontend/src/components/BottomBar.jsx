import React from 'react';

const BottomBar = ({ onShowLookup, onShowStats }) => {
  return (
    <div style={{
      padding: '10px 14px',
      borderTop: '1px solid rgba(0,255,136,.1)',
      display: 'flex',
      gap: '10px',
      background: '#000',
      flexShrink: 0,
    }}>
      <button 
        onClick={onShowLookup} 
        style={{
          flex: 1,
          padding: '11px 8px',
          background: 'rgba(255,255,255,.04)',
          border: '1px solid rgba(255,255,255,.1)',
          borderRadius: '10px',
          color: 'rgba(255,255,255,.48)',
          fontSize: '9px',
          letterSpacing: '1px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '7px',
          transition: 'opacity .15s'
        }}
        onMouseDown={(e) => e.currentTarget.style.opacity = '.6'}
        onMouseUp={(e) => e.currentTarget.style.opacity = '1'}
        onTouchStart={(e) => e.currentTarget.style.opacity = '.6'}
        onTouchEnd={(e) => e.currentTarget.style.opacity = '1'}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" />
        </svg>
        LOOKUP
      </button>
      <button 
        onClick={onShowStats} 
        style={{
          flex: 1,
          padding: '11px 8px',
          background: 'rgba(0,255,136,.05)',
          border: '1px solid rgba(0,255,136,.2)',
          borderRadius: '10px',
          color: 'rgba(0,255,136,.7)',
          fontSize: '9px',
          letterSpacing: '1px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '7px',
          transition: 'opacity .15s'
        }}
        onMouseDown={(e) => e.currentTarget.style.opacity = '.6'}
        onMouseUp={(e) => e.currentTarget.style.opacity = '1'}
        onTouchStart={(e) => e.currentTarget.style.opacity = '.6'}
        onTouchEnd={(e) => e.currentTarget.style.opacity = '1'}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 9h18M9 21V9" />
        </svg>
        STATS
      </button>
    </div>
  );
};

export default BottomBar;
