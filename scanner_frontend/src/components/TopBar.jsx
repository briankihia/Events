import React from 'react';

const TopBar = ({ syncCount, onShowStats }) => {
  const online = syncCount === 0;

  return (
    <div id="topbar" style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '13px 16px',
      borderBottom: '1px solid rgba(0,255,136,.15)',
      flexShrink: 0,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ fontSize: '15px', fontWeight: '700', color: '#00ff88', letterSpacing: '3px' }}>NEXUS</span>
        <span style={{ fontSize: '8px', color: 'rgba(0,255,136,.38)', letterSpacing: '2px', marginTop: '2px' }}>SCANNER</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <button 
          onClick={onShowStats}
          style={{
            background: 'none',
            border: '1px solid rgba(255,255,255,.12)',
            borderRadius: '6px',
            padding: '4px 10px',
            color: 'rgba(255,255,255,.45)',
            fontSize: '9px',
            letterSpacing: '1px'
          }}
        >
          GATE A
        </button>
        <div id="syncbadge" style={{
          display: 'flex',
          alignItems: 'center',
          gap: '5px',
          padding: '5px 10px',
          borderRadius: '20px',
          background: online ? 'rgba(0,255,136,.08)' : 'rgba(255,208,96,.1)',
          border: `1px solid ${online ? 'rgba(0,255,136,.35)' : 'rgba(255,208,96,.4)'}`,
          transition: 'all 0.3s ease'
        }}>
          <div id="syncdot" style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            background: online ? '#00ff88' : '#ffd060',
            animation: online ? 'none' : 'pulseGlow 1s ease infinite'
          }}></div>
          <span id="synctxt" style={{
            fontSize: '9px',
            letterSpacing: '1px',
            color: online ? '#00ff88' : '#ffd060'
          }}>
            {online ? 'ONLINE' : `SYNC ${syncCount}`}
          </span>
        </div>
      </div>
    </div>
  );
};

export default TopBar;
