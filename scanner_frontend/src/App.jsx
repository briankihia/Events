import React, { useState, useEffect, useCallback } from 'react';
import './index.css';
import TopBar from './components/TopBar';
import Viewfinder from './components/Viewfinder';
import BottomBar from './components/BottomBar';
import ManualDrawer from './components/ManualDrawer';
import StatsView from './components/StatsView';
import Login from './components/Login';
import * as api from './api';

const EVENT_ID = import.meta.env.VITE_EVENT_ID || 1;
const GATE_ID = import.meta.env.VITE_GATE_ID || 'GATE-MAIN';

function App() {
  const [token, setToken] = useState(localStorage.getItem('ns_token'));
  const [scannedCount, setScannedCount] = useState(0);
  const [manifest, setManifest] = useState([]);
  const [syncStatus, setSyncStatus] = useState('idle');
  const [recentScans, setRecentScans] = useState([]);
  const [flash, setFlash] = useState(null);
  const [isLookupOpen, setIsLookupOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [activeGroup, setActiveGroup] = useState(null);

  const triggerFlash = useCallback((type, message) => {
    setFlash({ type, message });
    if (type === 'ok') {
      if (navigator.vibrate) navigator.vibrate(80);
    } else {
      if (navigator.vibrate) navigator.vibrate([220, 110, 220]);
    }
    setTimeout(() => setFlash(null), 2500); // Longer flash for better feedback
  }, []);

  const syncData = useCallback(async (authToken) => {
    if (!authToken) return;
    setSyncStatus('syncing');
    try {
      const data = await api.fetchManifest(EVENT_ID, authToken);
      setManifest(data.tickets);
      
      const checkedIn = data.tickets.filter(t => t.status === 'checked_in' || t.status === 'CHECKED_IN').length;
      setScannedCount(checkedIn);
      
      setSyncStatus('idle');
    } catch (err) {
      console.error('Sync failed:', err);
      setSyncStatus('error');
    }
  }, []);

  useEffect(() => {
    if (token) {
      syncData(token);
    }
  }, [token, syncData]);

  const handleLoginSuccess = (newToken) => {
    setToken(newToken);
    localStorage.setItem('ns_token', newToken);
  };

  const handleLogout = () => {
    setToken(null);
    localStorage.removeItem('ns_token');
  };

  const doScan = useCallback(async (qrData) => {
    if (!token) return;
    if (flash) return; // Prevent double scanning during flash

    try {
      let payload;
      
      // Parse QR data (Expected to be a JSON string from ticketing frontend)
      try {
        if (typeof qrData === 'string') {
          payload = JSON.parse(qrData);
        } else {
          payload = qrData;
        }
      } catch (e) {
        console.error('QR Parse Error:', e);
        triggerFlash('fail', 'INVALID QR FORMAT');
        return;
      }

      // Add gate_id to payload for tracking
      const finalData = {
        ...payload,
        gate_id: GATE_ID
      };

      // 1. Call Backend Validation
      const result = await api.validateTicket(finalData, token);
      
      // 2. Success Logic
      triggerFlash('ok', `TICKET #${payload.ticket_id} VERIFIED`);
      setScannedCount(prev => prev + 1);
      setRecentScans(prev => [{ id: payload.ticket_id, time: new Date().toLocaleTimeString() }, ...prev].slice(0, 10));
      
      // Refresh manifest in background
      syncData(token);

    } catch (err) {
      console.error('Scan failed:', err);
      const detail = err.detail || 'UNKNOWN ERROR';
      
      if (err.status === 409) {
        triggerFlash('fail', 'ALREADY CHECKED IN');
      } else if (err.status === 400 || err.status === 403) {
        triggerFlash('fail', detail.toUpperCase());
      } else {
        triggerFlash('fail', 'NETWORK ERROR');
      }
    }
  }, [token, flash, triggerFlash, syncData]);

  // If not logged in, show Login screen
  if (!token) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div id="ns">
      <TopBar 
        syncCount={syncStatus === 'syncing' ? 1 : 0} 
        onShowStats={() => setIsStatsOpen(true)} 
        onSync={() => syncData(token)}
        onLogout={handleLogout}
      />
      
      <Viewfinder 
        scannedCount={scannedCount}
        groupInfo={activeGroup}
        flash={flash}
        onScan={(data) => doScan(data)}
      />
      
      <BottomBar 
        onShowLookup={() => setIsLookupOpen(true)}
        onShowStats={() => setIsStatsOpen(true)}
      />

      <ManualDrawer 
        isOpen={isLookupOpen}
        onClose={() => setIsLookupOpen(false)}
        onSelect={(t) => {
            // Manual selection simulates scanning the ticket ID
            // but for real production, it should probably just be a check-in call
            // We'll treat it as a scan with mock signature for staff convenience
            doScan({ 
                ticket_id: t.ticket_id, 
                user_id: 0, 
                timestamp: Math.floor(Date.now()/1000), 
                nonce: 'MANUAL', 
                signature: 'MANUAL_OVERRIDE' 
            });
        }}
      />

      <StatsView 
        isOpen={isStatsOpen}
        onClose={() => setIsStatsOpen(false)}
        scannedCount={scannedCount}
        recentScans={recentScans}
      />
    </div>
  );
}

export default App;
