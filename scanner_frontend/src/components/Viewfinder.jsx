import React, { useEffect, useRef } from 'react';
import { Html5QrcodeScanner, Html5QrcodeSupportedFormats } from 'html5-qrcode';

const Viewfinder = ({ 
  scannedCount, 
  groupInfo, 
  flash, 
  onScan 
}) => {
  const scannerRef = useRef(null);

  useEffect(() => {
    // Only initialize scanner once
    if (!scannerRef.current) {
        const scanner = new Html5QrcodeScanner(
            "qr-reader", 
            { 
                fps: 10, 
                qrbox: { width: 250, height: 250 },
                aspectRatio: 1.0,
                formatsToSupport: [ Html5QrcodeSupportedFormats.QR_CODE ]
            }, 
            /* verbose= */ false
        );

        scanner.render(
            (decodedText) => {
                // When code is scanned
                onScan(decodedText);
            }, 
            (error) => {
                // Only log unexpected errors
            }
        );
        
        scannerRef.current = scanner;
    }

    return () => {
        // Cleanup is handled by the library usually, 
        // but we keep the ref to prevent multiple initializations
    };
  }, [onScan]);

  return (
    <div id="viewfinder" style={{
      flex: 1,
      position: 'relative',
      overflow: 'hidden',
      background: '#000',
      animation: flash?.type === 'ok' ? 'flashGreen .65s ease' : flash?.type === 'fail' ? 'flashRed .65s ease' : 'none'
    }}>
      {/* Real Camera Feed */}
      <div id="qr-reader" style={{ width: '100%', height: '100%' }}></div>

      {/* scanline texture */}
      <div style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        background: 'repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(0,255,136,.013) 3px,rgba(0,255,136,.013) 4px)',
        zIndex: 2
      }}></div>
      
      {/* vignette */}
      <div style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        background: 'radial-gradient(ellipse at center,transparent 45%,rgba(0,0,0,.7) 100%)',
        zIndex: 2
      }}></div>

      {/* frame UI overlay */}
      <div style={{
        position: 'absolute',
        top: '12%',
        left: '8%',
        right: '8%',
        bottom: '16%',
        border: '1px solid rgba(0,255,136,.18)',
        zIndex: 3,
        pointerEvents: 'none'
      }}>
        <div style={{ position: 'absolute', top: 0, left: 0, width: '22px', height: '22px', borderTop: '2px solid #00ff88', borderLeft: '2px solid #00ff88' }}></div>
        <div style={{ position: 'absolute', top: 0, right: 0, width: '22px', height: '22px', borderTop: '2px solid #00ff88', borderRight: '2px solid #00ff88' }}></div>
        <div style={{ position: 'absolute', bottom: 0, left: 0, width: '22px', height: '22px', borderBottom: '2px solid #00ff88', borderLeft: '2px solid #00ff88' }}></div>
        <div style={{ position: 'absolute', bottom: 0, right: 0, width: '22px', height: '22px', borderBottom: '2px solid #00ff88', borderRight: '2px solid #00ff88' }}></div>
        
        {/* laser beam animation */}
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

      {/* UI Elements */}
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

      {/* Success/Error Feedback Overlay */}
      {flash && (
        <div id="flashoverlay" style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 15,
          background: flash.type === 'ok' ? 'rgba(0,255,136,0.1)' : 'rgba(255,40,70,0.1)'
        }}>
          <div id="flashicon" style={{ position: 'relative', marginBottom: '18px' }}>
            <div style={{
              width: '100px',
              height: '100px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(0,0,0,0.8)',
              border: `2px solid ${flash.type === 'ok' ? '#00ff88' : '#ff2244'}`,
              animation: 'popIn .35s cubic-bezier(.34,1.56,.64,1)'
            }}>
              <svg width="52" height="52" viewBox="0 0 52 52" fill="none">
                {flash.type === 'ok' ? (
                  <path d="M12 26L22 36L40 16" stroke="#00ff88" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                ) : (
                  <path d="M14 14L34 34M34 14L14 34" stroke="#ff2244" strokeWidth="3.5" strokeLinecap="round" />
                )}
              </svg>
            </div>
          </div>
          <span style={{ fontSize: '22px', fontWeight: '700', letterSpacing: '5px', color: flash.type === 'ok' ? '#00ff88' : '#ff2244' }}>
            {flash.type === 'ok' ? 'VERIFIED' : 'INVALID'}
          </span>
          <span style={{ fontSize: '10px', marginTop: '8px', letterSpacing: '1px', color: '#fff', background: 'rgba(0,0,0,0.5)', padding: '4px 10px', borderRadius: '4px' }}>
            {flash.message}
          </span>
        </div>
      )}
    </div>
  );
};

export default Viewfinder;
