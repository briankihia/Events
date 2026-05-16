import React, { useState, useEffect, useCallback } from 'react';
import './index.css';
import TopBar from './components/TopBar';
import Viewfinder from './components/Viewfinder';
import BottomBar from './components/BottomBar';
import ManualDrawer from './components/ManualDrawer';
import StatsView from './components/StatsView';
import Login from './components/Login';
import EventSelector from './components/EventSelector';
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
  const [user, setUser] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [isHandshaking, setIsHandshaking] = useState(false);

  const triggerFlash = useCallback((type, message) => {
    setFlash({ type, message });
    if (type === 'ok') {
      if (navigator.vibrate) navigator.vibrate(80);
    } else {
      if (navigator.vibrate) navigator.vibrate([220, 110, 220]);
    }
    setTimeout(() => setFlash(null), 2500); // Longer flash for better feedback
  }, []);

  const syncData = useCallback(async (authToken, eventId) => {
    if (!authToken || !eventId) return;
    setSyncStatus('syncing');
    try {
      const data = await api.fetchManifest(eventId, authToken);
      setManifest(data.tickets);
      
      const checkedIn = data.tickets.filter(t => t.status === 'checked_in' || t.status === 'CHECKED_IN').length;
      setScannedCount(checkedIn);
      
      setSyncStatus('idle');
    } catch (err) {
      console.error('Sync failed:', err);
      setSyncStatus('error');
    }
  }, []);

  const performHandshake = useCallback(async (authToken) => {
    setIsHandshaking(true);
    try {
      const data = await api.handshake(authToken);
      setUser({ id: data.user_id, name: data.full_name, role: data.role });
      setAssignments(data.assignments);
      
      // Auto-select if only one active assignment
      const active = data.assignments.filter(a => a.is_active_now);
      if (active.length === 1) {
        setSelectedEvent(active[0]);
      }
    } catch (err) {
      console.error('Handshake failed:', err);
    } finally {
      setIsHandshaking(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      performHandshake(token);
    }
  }, [token, performHandshake]);

  useEffect(() => {
    if (token && selectedEvent) {
      syncData(token, selectedEvent.event_id);
    }
  }, [token, selectedEvent, syncData]);

  const handleLoginSuccess = (newToken) => {
    setToken(newToken);
    localStorage.setItem('ns_token', newToken);
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setAssignments([]);
    setSelectedEvent(null);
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
      triggerFlash('ok', `${result.buyer_name || 'TICKET'} VERIFIED`);
      setScannedCount(prev => prev + 1);
      setRecentScans(prev => [{ 
        id: payload.ticket_id, 
        name: result.buyer_name,
        email: result.buyer_email,
        time: new Date().toLocaleTimeString() 
      }, ...prev].slice(0, 10));
      
      // Refresh manifest in background
      syncData(token, selectedEvent.event_id);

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
  }, [token, flash, triggerFlash, syncData, selectedEvent]);

  // 1. If not logged in, show Login screen
  if (!token) {
    return (
      <div id="ns">
        <Login onLoginSuccess={handleLoginSuccess} />
      </div>
    );
  }

  // 1.5. If logged in but role is unauthorized
  const authorizedRoles = ['usher', 'staff', 'organizer'];
  if (user && !authorizedRoles.includes(user.role)) {
    return (
      <div id="ns" style={{ 
        height: '100vh', display: 'flex', flexDirection: 'column', 
        alignItems: 'center', justifyContent: 'center', background: '#050505', color: '#fff', textAlign: 'center', padding: '20px' 
      }}>
        <div style={{ fontSize: '48px', marginBottom: '20px' }}>🔐</div>
        <h2 style={{ color: '#ff2244', marginBottom: '10px' }}>Unauthorized Terminal</h2>
        <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '13px', marginBottom: '30px' }}>
          This device is restricted to event staff only. <br/> Your account ({user.role}) is not authorized for gate ops.
        </p>
        <button 
          onClick={handleLogout}
          style={{ 
            background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', 
            color: '#fff', padding: '12px 24px', borderRadius: '8px', cursor: 'pointer' 
          }}
        >
          Return to Identity Provider
        </button>
      </div>
    );
  }

  // 2. If no event selected, show Event Selector
  if (!selectedEvent) {
    return (
      <div id="ns">
        <EventSelector 
          assignments={assignments} 
          onSelect={(event) => setSelectedEvent(event)} 
          onLogout={handleLogout}
        />
      </div>
    );
  }

  return (
    <div id="ns">
      <TopBar 
        syncCount={syncStatus === 'syncing' ? 1 : 0} 
        onShowStats={() => setIsStatsOpen(true)} 
        onSync={() => syncData(token, selectedEvent.event_id)}
        onLogout={handleLogout}
        title={selectedEvent.event_title}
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
        manifest={manifest}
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
        manifest={manifest}
      />
    </div>
  );
}

export default App;
