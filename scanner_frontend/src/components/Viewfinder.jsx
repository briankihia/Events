import React from 'react';

const Viewfinder = ({ 
  scannedCount, 
  groupInfo, 
  flash, 
  onScan 
}) => {
  return (
    <div id="viewfinder" style={{
      flex: 1,
      position: 'relative',
      overflow: 'hidden',
      background: '#000',
      animation: flash?.type === 'ok' ? 'flashGreen .65s ease' : flash?.type === 'fail' ? 'flashRed .65s ease' : 'none'
    }}>
      {/* scanline texture */}
      <div style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        background: 'repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(0,255,136,.013) 3px,rgba(0,255,136,.013) 4px)'
      }}></div>
      {/* vignette */}
      <div style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        background: 'radial-gradient(ellipse at center,transparent 45%,rgba(0,0,0,.7) 100%)'
      }}></div>

      {/* frame */}
      <div id="frame" style={{
        position: 'absolute',
        top: '12%',
        left: '8%',
        right: '8%',
        bottom: '16%',
        border: '1px solid rgba(0,255,136,.18)'
      }}>
        {/* corners */}
        <div style={{ position: 'absolute', top: 0, left: 0, width: '22px', height: '22px', borderTop: '2px solid #00ff88', borderLeft: '2px solid #00ff88' }}></div>
        <div style={{ position: 'absolute', top: 0, right: 0, width: '22px', height: '22px', borderTop: '2px solid #00ff88', borderRight: '2px solid #00ff88' }}></div>
        <div style={{ position: 'absolute', bottom: 0, left: 0, width: '22px', height: '22px', borderBottom: '2px solid #00ff88', borderLeft: '2px solid #00ff88' }}></div>
        <div style={{ position: 'absolute', bottom: 0, right: 0, width: '22px', height: '22px', borderBottom: '2px solid #00ff88', borderRight: '2px solid #00ff88' }}></div>
        {/* laser */}
        <div id="laser" style={{
          position: 'absolute',
          left: 0,
          right: 0,
          height: '1px',
          background: 'linear-gradient(90deg,transparent,rgba(0,255,136,.7) 20%,#00ff88 50%,rgba(0,255,136,.7) 80%,transparent)',
          boxShadow: '0 0 10px 2px rgba(0,255,136,.45)',
          animation: 'scanBeam 2.1s ease-in-out infinite alternate'
        }}></div>
      </div>

      {/* group carousel */}
      {groupInfo && (
        <div id="groupbar" style={{
          position: 'absolute',
          top: '10px',
          left: '10px',
          right: '10px',
          background: 'rgba(0,0,0,.92)',
          border: '1px solid rgba(0,255,136,.3)',
          borderRadius: '10px',
          padding: '11px 14px',
          zIndex: 5
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '7px' }}>
            <span style={{ fontSize: '9px', color: '#00ff88', letterSpacing: '2px' }}>GROUP TICKET</span>
            <span id="grouplabel" style={{ fontSize: '12px', fontWeight: '700', color: '#fff' }}>
              {groupInfo.current}/{groupInfo.total}
            </span>
          </div>
          <div style={{ height: '4px', background: 'rgba(255,255,255,.08)', borderRadius: '2px', overflow: 'hidden', position: 'relative' }}>
            <div id="groupprogress" style={{
              height: '100%',
              background: 'linear-gradient(90deg,#00cc6a,#00ff88)',
              borderRadius: '2px',
              width: `${Math.round((groupInfo.current / groupInfo.total) * 100)}%`,
              transition: 'width .5s cubic-bezier(.34,1.56,.64,1)',
              position: 'relative',
              overflow: 'hidden'
            }}>
              <div style={{ position: 'absolute', top: 0, bottom: 0, width: '50%', background: 'linear-gradient(90deg,transparent,rgba(255,255,255,.3),transparent)', animation: 'shimBar 1.5s ease infinite' }}></div>
            </div>
          </div>
          <div id="groupsub" style={{ marginTop: '5px', fontSize: '10px', color: 'rgba(255,255,255,.32)' }}>
            Person {groupInfo.current} of {groupInfo.total} — keep scanning
          </div>
        </div>
      )}

      {/* scan count badge */}
      <div style={{
        position: 'absolute',
        top: '10px',
        right: '10px',
        background: 'rgba(0,0,0,.8)',
        border: '1px solid rgba(255,255,255,.1)',
        borderRadius: '6px',
        padding: '4px 8px',
        display: 'flex',
        alignItems: 'center',
        gap: '5px',
        zIndex: 4
      }}>
        <span style={{ fontSize: '8px', color: 'rgba(255,255,255,.28)', letterSpacing: '1px' }}>SCANS</span>
        <span id="scancountbadge" style={{ fontSize: '11px', fontWeight: '700', color: '#00ff88' }}>{scannedCount}</span>
      </div>

      {/* flash overlay */}
      {flash && (
        <div id="flashoverlay" style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 15
        }}>
          <div id="flashicon" style={{ position: 'relative', marginBottom: '18px' }}>
            <div id="flashcircle" style={{
              width: '100px',
              height: '100px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: flash.type === 'ok' ? 'rgba(0,255,136,.12)' : 'rgba(255,40,70,.12)',
              border: `2px solid ${flash.type === 'ok' ? '#00ff88' : '#ff2244'}`,
              animation: 'popIn .35s cubic-bezier(.34,1.56,.64,1)'
            }}>
              <svg width="52" height="52" viewBox="0 0 52 52" fill="none">
                {flash.type === 'ok' ? (
                  <path d="M12 26L22 36L40 16" stroke="#00ff88" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="90" strokeDashoffset="90" style={{ animation: 'drawCheck .4s ease .1s forwards' }} />
                ) : (
                  <path d="M14 14L34 34M34 14L14 34" stroke="#ff2244" strokeWidth="3.5" strokeLinecap="round" />
                )}
              </svg>
            </div>
            <div id="flashripple" style={{
              position: 'absolute',
              inset: '-12px',
              borderRadius: '50%',
              border: `2px solid ${flash.type === 'ok' ? 'rgba(0,255,136,.5)' : 'rgba(255,40,70,.5)'}`,
              animation: 'rippleOut .7s ease-out'
            }}></div>
          </div>
          <span id="flashtitle" style={{ fontSize: '22px', fontWeight: '700', letterSpacing: '5px', color: flash.type === 'ok' ? '#00ff88' : '#ff2244' }}>
            {flash.type === 'ok' ? 'VERIFIED' : 'INVALID'}
          </span>
          <span id="flashsub" style={{ fontSize: '10px', marginTop: '8px', letterSpacing: '1px', color: flash.type === 'ok' ? 'rgba(0,255,136,.55)' : 'rgba(255,40,70,.55)' }}>
            {flash.message}
          </span>
        </div>
      )}

      {/* ready indicator */}
      {!flash && (
        <div id="readyind" style={{ position: 'absolute', bottom: '18%', left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '7px' }}>
          <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: '#00ff88', animation: 'pulseGlow 1.2s ease infinite' }}></div>
          <span style={{ fontSize: '9px', color: 'rgba(0,255,136,.55)', letterSpacing: '3px' }}>READY TO SCAN</span>
        </div>
      )}

      {/* big scan button */}
      <div style={{ position: 'absolute', bottom: '10px', left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
        <button 
          onClick={() => onScan()} 
          id="scanbtn" 
          style={{
            width: '70px',
            height: '70px',
            borderRadius: '50%',
            background: 'rgba(0,255,136,.1)',
            border: '2px solid #00ff88',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 26px rgba(0,255,136,.15)',
            transition: 'transform .1s,background .1s',
          }}
          onMouseDown={(e) => e.currentTarget.style.transform = 'scale(.92)'}
          onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
          onTouchStart={(e) => e.currentTarget.style.transform = 'scale(.92)'}
          onTouchEnd={(e) => e.currentTarget.style.transform = 'scale(1)'}
        >
          <div style={{ width: '26px', height: '26px', borderRadius: '50%', background: 'rgba(0,255,136,.25)', border: '2px solid #00ff88' }}></div>
        </button>
      </div>
    </div>
  );
};

export default Viewfinder;
