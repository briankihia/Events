import React, { useState, useEffect, useCallback } from 'react';
import './index.css';
import TopBar from './components/TopBar';
import Viewfinder from './components/Viewfinder';
import BottomBar from './components/BottomBar';
import ManualDrawer from './components/ManualDrawer';
import StatsView from './components/StatsView';
import * as api from './api';

const EVENT_ID = import.meta.env.VITE_EVENT_ID || 1;
const GATE_ID = import.meta.env.VITE_GATE_ID || 'GATE-MAIN';

function App() {
  const [scannedCount, setScannedCount] = useState(0);
  const [manifest, setManifest] = useState([]);
  const [token, setToken] = useState(localStorage.getItem('ns_token'));
  const [syncStatus, setSyncStatus] = useState('idle'); // idle, syncing, error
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
    setTimeout(() => setFlash(null), 1200);
  }, []);

  // Sync Manifest
  const syncData = useCallback(async (authToken) => {
    if (!authToken) return;
    setSyncStatus('syncing');
    try {
      const data = await api.fetchManifest(EVENT_ID, authToken);
      setManifest(data.tickets);
      
      // Update scan count from manifest
      const checkedIn = data.tickets.filter(t => t.status === 'checked_in').length;
      setScannedCount(checkedIn);
      
      setSyncStatus('idle');
      console.log(`Synced ${data.tickets.length} tickets`);
    } catch (err) {
      console.error('Sync failed:', err);
      setSyncStatus('error');
    }
  }, []);

  // Initial Auth & Sync (Demo: Auto-login if no token)
  useEffect(() => {
    async function init() {
      let currentToken = token;
      if (!currentToken) {
        try {
          // Demo credentials - in production, this would be a login screen
          const auth = await api.login('usher@nexus.com', 'password123');
          currentToken = auth.access_token;
          setToken(currentToken);
          localStorage.setItem('ns_token', currentToken);
        } catch (err) {
          console.error('Initial login failed:', err);
          return;
        }
      }
      syncData(currentToken);
    }
    init();
  }, [token, syncData]);

  const doScan = useCallback(async (manualData = null) => {
    if (!token) {
      triggerFlash('fail', 'NOT AUTHENTICATED');
      return;
    }

    try {
      // In a real app, 'qrData' comes from the camera scanner.
      // For this demo, we simulate a QR payload.
      let qrPayload;
      
      if (manualData) {
        qrPayload = manualData;
      } else if (import.meta.env.VITE_ENABLE_MOCK_SCAN === 'true' || import.meta.env.DEV) {
        // MOCK SCAN: Create a payload for a random ticket from the manifest
        const validTickets = manifest.filter(t => t.status !== 'checked_in');
        if (validTickets.length === 0) {
          triggerFlash('fail', 'NO ACTIVE TICKETS');
          return;
        }
        
        const target = validTickets[Math.floor(Math.random() * validTickets.length)];
        
        // This is a dummy signature for the demo. 
        qrPayload = {
          ticket_id: target.ticket_id,
          user_id: 101, // Mock user
          timestamp: Math.floor(Date.now() / 1000),
          nonce: Math.random().toString(36).substring(7),
          signature: "MOCK_SIG_" + Math.random().toString(16), 
          gate_id: GATE_ID
        };
      } else {
        // In production without mock enabled, we expect real data from the camera
        triggerFlash('fail', 'NO DATA SCANNED');
        return;
      }

      // 1. Call Backend Validation
      const result = await api.validateTicket(qrPayload, token);
      
      // 2. Success Logic
      triggerFlash('ok', `TICKET #${qrPayload.ticket_id} VERIFIED`);
      setScannedCount(prev => prev + 1);
      setRecentScans(prev => [{ id: qrPayload.ticket_id, time: new Date().toLocaleTimeString() }, ...prev].slice(0, 8));
      
      // Refresh manifest to get latest states
      syncData(token);

    } catch (err) {
      console.error('Scan failed:', err);
      if (err.status === 409) {
        triggerFlash('fail', 'ALREADY CHECKED IN');
      } else if (err.status === 400 || err.status === 403) {
        triggerFlash('fail', 'INVALID SECURITY SEAL');
      } else {
        triggerFlash('fail', 'NETWORK ERROR');
      }
    }
  }, [token, manifest, syncData, triggerFlash]);

  return (
    <div id="ns">
      <TopBar 
        syncCount={syncStatus === 'syncing' ? 1 : 0} 
        onShowStats={() => setIsStatsOpen(true)} 
        onSync={() => syncData(token)}
      />
      
      <Viewfinder 
        scannedCount={scannedCount}
        groupInfo={activeGroup}
        flash={flash}
        onScan={() => doScan()}
      />
      
      <BottomBar 
        onShowLookup={() => setIsLookupOpen(true)}
        onShowStats={() => setIsStatsOpen(true)}
      />

      <ManualDrawer 
        isOpen={isLookupOpen}
        onClose={() => setIsLookupOpen(false)}
        onSelect={(t) => doScan(t)}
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
