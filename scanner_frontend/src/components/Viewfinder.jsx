import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';

const Viewfinder = ({ 
  scannedCount, 
  groupInfo, 
  flash, 
  onScan 
}) => {
  const [cameraStatus, setCameraStatus] = useState('idle'); // idle, starting, running, error
  const [errorMessage, setErrorMessage] = useState(null);
  const scannerRef = useRef(null);

  const startCamera = async () => {
    setCameraStatus('starting');
    setErrorMessage(null);
    try {
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode("qr-reader");
      }

      const qrConfig = {
        fps: 10,
        qrbox: { width: 250, height: 250 },
      };

      await scannerRef.current.start(
        { facingMode: "environment" },
        qrConfig,
        (decodedText) => {
          onScan(decodedText);
        },
        (errorMessage) => {
          // Normal scanning noise, ignore
        }
      );
      setCameraStatus('running');
    } catch (err) {
      console.error("Camera start failed:", err);
      setCameraStatus('error');
      setErrorMessage(err.message || "Could not access camera. Check permissions.");
    }
  };

  const stopCamera = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      await scannerRef.current.stop();
      setCameraStatus('idle');
    }
  };

  useEffect(() => {
    // Attempt to start camera on mount
    startCamera();

    return () => {
      stopCamera();
    };
  }, []);

  return (
    <div id="viewfinder" style={{
      flex: 1,
      position: 'relative',
      overflow: 'hidden',
      background: '#000',
      animation: flash?.type === 'ok' ? 'flashGreen .65s ease' : flash?.type === 'fail' ? 'flashRed .65s ease' : 'none'
    }}>
      {/* Real Camera Feed Container */}
      <div id="qr-reader" style={{ width: '100%', height: '100%', objectFit: 'cover' }}></div>

      {/* Overlay UI when camera is not running */}
      {cameraStatus !== 'running' && (
        <div style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10,
          background: 'rgba(0,0,0,0.8)',
          padding: '20px',
          textAlign: 'center'
        }}>
          {cameraStatus === 'starting' ? (
            <div style={{ color: '#00ff88', fontSize: '14px', letterSpacing: '2px' }}>INITIALIZING OPTICS...</div>
          ) : (
            <>
              <div style={{ color: '#ff2244', fontSize: '12px', marginBottom: '16px' }}>{errorMessage || "CAMERA OFFLINE"}</div>
              <button 
                onClick={startCamera}
                style={{
                  background: '#00ff88',
                  color: '#000',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '12px 24px',
                  fontSize: '11px',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                ENABLE CAMERA
              </button>
            </>
          )}
        </div>
      )}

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
          background: flash.type === 'ok' ? 'rgba(0,255,136,0.15)' : 'rgba(255,40,70,0.15)',
          backdropFilter: 'blur(4px)'
        }}>
          <div style={{
              width: '100px',
              height: '100px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(0,0,0,0.85)',
              border: `2px solid ${flash.type === 'ok' ? '#00ff88' : '#ff2244'}`,
              animation: 'popIn .35s cubic-bezier(.34,1.56,.64,1)',
              boxShadow: flash.type === 'ok' ? '0 0 30px rgba(0,255,136,0.2)' : '0 0 30px rgba(255,40,70,0.2)'
          }}>
            <svg width="52" height="52" viewBox="0 0 52 52" fill="none">
              {flash.type === 'ok' ? (
                <path d="M12 26L22 36L40 16" stroke="#00ff88" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              ) : (
                <path d="M14 14L34 34M34 14L14 34" stroke="#ff2244" strokeWidth="4" strokeLinecap="round" />
              )}
            </svg>
          </div>
          <span style={{ fontSize: '24px', fontWeight: '900', letterSpacing: '8px', color: flash.type === 'ok' ? '#00ff88' : '#ff2244', marginTop: '20px', textShadow: '0 0 10px rgba(0,0,0,0.5)' }}>
            {flash.type === 'ok' ? 'VERIFIED' : 'FAILED'}
          </span>
          <span style={{ fontSize: '11px', marginTop: '12px', letterSpacing: '1px', color: '#fff', background: 'rgba(0,0,0,0.7)', padding: '6px 14px', borderRadius: '4px', maxWidth: '80%', textAlign: 'center' }}>
            {flash.message}
          </span>
        </div>
      )}
    </div>
  );
};

export default Viewfinder;
