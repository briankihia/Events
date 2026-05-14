import React from 'react';

const StatsView = ({ isOpen, onClose, scannedCount, recentScans, manifest }) => {
  if (!isOpen) return null;

  const totalExpected = manifest ? manifest.length : 0;
  const pct = totalExpected > 0 ? Math.min(100, Math.round((scannedCount / totalExpected) * 100)) : 0;
  
  // Use manifest for recent scans if none provided, or just use provided recentScans
  const displayScans = recentScans.length > 0 ? recentScans : (manifest ? manifest.filter(t => t.status === 'checked_in' || t.status === 'CHECKED_IN').slice(0, 5) : []);

  return (
    <div id="statsview" style={{
      position: 'absolute',
      inset: 0,
      background: '#000',
      zIndex: 25,
      display: 'flex',
      flexDirection: 'column',
    }}>
      <div style={{
        padding: '15px 16px',
        borderBottom: '1px solid rgba(0,255,136,.12)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexShrink: 0,
      }}>
        <span style={{ fontSize: '10px', letterSpacing: '2px', color: '#00ff88' }}>GATE A — OVERVIEW</span>
        <button 
          onClick={onClose}
          style={{
            background: 'none',
            border: '1px solid rgba(255,255,255,.12)',
            borderRadius: '6px',
            padding: '4px 12px',
            color: 'rgba(255,255,255,.4)',
            fontSize: '9px',
            letterSpacing: '1px'
          }}
        >
          CLOSE
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '18px 16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '7px' }}>
            <span style={{ fontSize: '8px', color: 'rgba(255,255,255,.28)', letterSpacing: '2px' }}>GATE FILL</span>
            <span id="pctlabel" style={{ fontSize: '9px', fontWeight: '700', color: '#00ff88' }}>{pct}%</span>
          </div>
          <div style={{ height: '5px', background: 'rgba(255,255,255,.07)', borderRadius: '3px', overflow: 'hidden', position: 'relative' }}>
            <div id="fillbar" style={{
              height: '100%',
              background: 'linear-gradient(90deg,#00cc6a,#00ff88)',
              borderRadius: '3px',
              width: `${pct}%`,
              transition: 'width .8s ease',
              position: 'relative',
              overflow: 'hidden'
            }}>
              <div style={{ position: 'absolute', top: 0, bottom: 0, width: '40%', background: 'linear-gradient(90deg,transparent,rgba(255,255,255,.25),transparent)', animation: 'shimBar 2s ease infinite' }}></div>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div style={{ background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.07)', borderRadius: '10px', padding: '14px 13px' }}>
            <div style={{ fontSize: '8px', letterSpacing: '2px', color: 'rgba(255,255,255,.28)', marginBottom: '7px' }}>SCANNED</div>
            <div style={{ fontSize: '28px', fontWeight: '700', color: '#00ff88' }}>{scannedCount}</div>
          </div>
          <div style={{ background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.07)', borderRadius: '10px', padding: '14px 13px' }}>
            <div style={{ fontSize: '8px', letterSpacing: '2px', color: 'rgba(255,255,255,.28)', marginBottom: '7px' }}>EXPECTED</div>
            <div style={{ fontSize: '28px', fontWeight: '700', color: 'rgba(255,255,255,.5)' }}>{totalExpected}</div>
          </div>
          <div style={{ background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.07)', borderRadius: '10px', padding: '14px 13px' }}>
            <div style={{ fontSize: '8px', letterSpacing: '2px', color: 'rgba(255,255,255,.28)', marginBottom: '7px' }}>REMAINING</div>
            <div style={{ fontSize: '28px', fontWeight: '700', color: '#ffd060' }}>{totalExpected - scannedCount}</div>
          </div>
          <div style={{ background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.07)', borderRadius: '10px', padding: '14px 13px' }}>
            <div style={{ fontSize: '8px', letterSpacing: '2px', color: 'rgba(255,255,255,.28)', marginBottom: '7px' }}>CAPACITY</div>
            <div style={{ 
              fontSize: '28px', 
              fontWeight: '700', 
              color: pct > 90 ? '#ff2244' : pct > 70 ? '#ffd060' : '#00ff88' 
            }}>
              {pct}%
            </div>
          </div>
        </div>

        <div style={{ background: 'rgba(0,255,136,.04)', border: '1px solid rgba(0,255,136,.1)', borderRadius: '10px', padding: '14px' }}>
          <div style={{ fontSize: '8px', letterSpacing: '2px', color: 'rgba(0,255,136,.45)', marginBottom: '12px' }}>RECENT SCANS</div>
          <div id="recentlist">
            {displayScans.map((t, i) => (
              <div key={`${t.ticket_id || i}`} style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '9px 0',
                borderBottom: i < displayScans.length - 1 ? '1px solid rgba(255,255,255,.05)' : 'none'
              }}>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: '600', color: '#fff' }}>{t.name || t.full_name || `Ticket #${t.id}`}</div>
                  <div style={{ fontSize: '9px', color: 'rgba(255,255,255,.28)', marginTop: '2px' }}>{t.email || t.id} · {t.time || 'ALREADY IN'}</div>
                </div>
                <div style={{
                  width: '22px',
                  height: '22px',
                  borderRadius: '50%',
                  background: 'rgba(0,255,136,.1)',
                  border: '1px solid #00ff88',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '11px',
                  color: '#00ff88'
                }}>✓</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatsView;
