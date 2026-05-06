import React, { useState, useEffect, useCallback } from 'react';
import './index.css';
import TopBar from './components/TopBar';
import Viewfinder from './components/Viewfinder';
import BottomBar from './components/BottomBar';
import ManualDrawer from './components/ManualDrawer';
import StatsView from './components/StatsView';
import { ATTENDEES } from './data/attendees';

function App() {
  const [scannedCount, setScannedCount] = useState(47);
  const [tickIdx, setTickIdx] = useState(0);
  const [syncCount, setSyncCount] = useState(0);
  const [recentScans, setRecentScans] = useState([]);
  const [groupProgress, setGroupProgress] = useState({});
  const [flash, setFlash] = useState(null);
  const [isLookupOpen, setIsLookupOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [activeGroup, setActiveGroup] = useState(null);

  const triggerFlash = useCallback((type, attendee) => {
    setFlash({
      type,
      message: type === 'ok' ? attendee?.name : 'TICKET NOT FOUND'
    });

    if (type === 'ok') {
      if (navigator.vibrate) navigator.vibrate(80);
    } else {
      if (navigator.vibrate) navigator.vibrate([220, 110, 220]);
    }

    setTimeout(() => {
      setFlash(null);
    }, 750);
  }, []);

  const doScan = useCallback((attendee) => {
    const t = attendee || ATTENDEES[tickIdx % ATTENDEES.length];
    setTickIdx(prev => prev + 1);

    const ok = Math.random() > 0.22;
    if (ok) {
      triggerFlash('ok', t);
      setScannedCount(prev => prev + 1);
      setRecentScans(prev => {
        const next = [t, ...prev];
        return next.slice(0, 8);
      });

      if (t.groupSize > 1) {
        const k = t.group;
        setGroupProgress(prev => {
          const currentCount = (prev[k] || 0) + 1;
          setActiveGroup({ current: currentCount, total: t.groupSize });
          
          if (currentCount >= t.groupSize) {
            setTimeout(() => {
              setActiveGroup(null);
              setGroupProgress(p => {
                const copy = { ...p };
                delete copy[k];
                return copy;
              });
            }, 2500);
          }
          
          return { ...prev, [k]: currentCount };
        });
      } else {
        setActiveGroup(null);
      }

      // Random sync simulation
      if (Math.random() > 0.5) {
        setSyncCount(prev => prev + 1);
        setTimeout(() => {
          setSyncCount(prev => Math.max(0, prev - 1));
        }, 3200 + Math.random() * 2400);
      }
    } else {
      triggerFlash('fail', t);
    }
  }, [tickIdx, triggerFlash]);

  const handleSelectAttendee = (attendee) => {
    setIsLookupOpen(false);
    setTimeout(() => doScan(attendee), 200);
  };

  return (
    <div id="ns">
      <h2 className="sr-only">Nexus Scanner — ticket validation tool for event staff</h2>
      
      <TopBar 
        syncCount={syncCount} 
        onShowStats={() => setIsStatsOpen(true)} 
      />
      
      <Viewfinder 
        scannedCount={scannedCount}
        groupInfo={activeGroup}
        flash={flash}
        onScan={doScan}
      />
      
      <BottomBar 
        onShowLookup={() => setIsLookupOpen(true)}
        onShowStats={() => setIsStatsOpen(true)}
      />

      <ManualDrawer 
        isOpen={isLookupOpen}
        onClose={() => setIsLookupOpen(false)}
        onSelect={handleSelectAttendee}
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
