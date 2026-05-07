import React from 'react';

const TopBar = ({ syncCount, onShowStats, onSync, onLogout, title }) => {
  const syncing = syncCount > 0;

  return (
    <div id="topbar" style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '13px 16px',
      borderBottom: '1px solid rgba(0,255,136,.15)',
      flexShrink: 0,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '15px', fontWeight: '700', color: '#00ff88', letterSpacing: '3px' }}>NEXUS</span>
          <span style={{ fontSize: '8px', color: 'rgba(0,255,136,.38)', letterSpacing: '2px', marginTop: '2px' }}>SCANNER</span>
        </div>
        {title && (
          <div style={{ 
            fontSize: '9px', 
            color: 'rgba(255,255,255,0.4)', 
            paddingLeft: '12px', 
            borderLeft: '1px solid rgba(255,255,255,0.1)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            maxWidth: '120px',
            textTransform: 'uppercase',
            letterSpacing: '1px'
          }}>
            {title}
          </div>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button 
          onClick={onLogout}
          style={{
            background: 'rgba(255,50,50,0.1)',
            border: '1px solid rgba(255,50,50,0.3)',
            borderRadius: '4px',
            color: '#ff6666',
            fontSize: '9px',
            letterSpacing: '1px',
            cursor: 'pointer',
            padding: '4px 8px',
            marginRight: '8px'
          }}
        >
          LOGOUT
        </button>
        <button 
          onClick={onShowStats}
          style={{
            background: 'none',
            border: '1px solid rgba(255,255,255,.12)',
            borderRadius: '6px',
            padding: '4px 10px',
            color: 'rgba(255,255,255,.45)',
            fontSize: '9px',
            letterSpacing: '1px',
            cursor: 'pointer'
          }}
        >
          {import.meta.env.VITE_GATE_ID || 'MAIN GATE'}
        </button>
        <div 
          onClick={onSync}
          id="syncbadge" 
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            padding: '5px 10px',
            borderRadius: '20px',
            background: syncing ? 'rgba(255,208,96,.1)' : 'rgba(0,255,136,.08)',
            border: `1px solid ${syncing ? 'rgba(255,208,96,.4)' : 'rgba(0,255,136,.35)'}`,
            transition: 'all 0.3s ease',
            cursor: 'pointer'
          }}
        >
          <div id="syncdot" style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            background: syncing ? '#ffd060' : '#00ff88',
            animation: syncing ? 'pulseGlow 1s ease infinite' : 'none'
          }}></div>
          <span id="synctxt" style={{
            fontSize: '9px',
            letterSpacing: '1px',
            color: syncing ? '#ffd060' : '#00ff88'
          }}>
            {syncing ? 'SYNCING...' : 'ONLINE'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default TopBar;
