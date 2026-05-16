import React, { useState, useEffect } from 'react';

const ManualDrawer = ({ isOpen, onClose, onSelect, manifest }) => {
  const [searchTab, setSearchTab] = useState('name');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);

  useEffect(() => {
    if (!query.trim() || !manifest) {
      setResults([]);
      return;
    }

    const q = query.toLowerCase().trim();
    const found = manifest.filter(a => 
      searchTab === 'name' 
        ? a.full_name?.toLowerCase().includes(q) 
        : a.phone_number?.includes(q)
    );
    setResults(found);
  }, [query, searchTab, manifest]);

  if (!isOpen) return null;

  return (
    <div id="drawer" style={{
      position: 'absolute',
      inset: 0,
      background: 'rgba(0,0,0,.75)',
      zIndex: 30,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'flex-end',
    }}>
      <div style={{
        background: '#0c0c0c',
        borderTop: '1px solid rgba(0,255,136,.2)',
        borderRadius: '16px 16px 0 0',
        padding: '18px 16px',
        maxHeight: '78%',
        display: 'flex',
        flexDirection: 'column',
        gap: '13px',
        animation: 'slideUp .3s cubic-bezier(.34,1.56,.64,1)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '10px', letterSpacing: '2px', color: '#00ff88' }}>MANUAL LOOKUP</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,.35)', fontSize: '22px', lineHeight: 1 }}>✕</button>
        </div>
        
        <div style={{ display: 'flex', border: '1px solid rgba(255,255,255,.08)', borderRadius: '8px', overflow: 'hidden' }}>
          <button 
            onClick={() => setSearchTab('name')} 
            style={{
              flex: 1,
              padding: '9px',
              background: searchTab === 'name' ? 'rgba(0,255,136,.1)' : 'transparent',
              color: searchTab === 'name' ? '#00ff88' : 'rgba(255,255,255,.3)',
              fontSize: '9px',
              letterSpacing: '1px',
              borderRight: '1px solid rgba(255,255,255,.08)'
            }}
          >
            BY NAME
          </button>
          <button 
            onClick={() => setSearchTab('phone')} 
            style={{
              flex: 1,
              padding: '9px',
              background: searchTab === 'phone' ? 'rgba(0,255,136,.1)' : 'transparent',
              color: searchTab === 'phone' ? '#00ff88' : 'rgba(255,255,255,.3)',
              fontSize: '9px',
              letterSpacing: '1px'
            }}
          >
            BY PHONE
          </button>
        </div>

        <div style={{ position: 'relative' }}>
          <input 
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchTab === 'name' ? "Search attendee name…" : "Enter phone number…"} 
            style={{
              width: '100%',
              background: 'rgba(255,255,255,.05)',
              border: '1px solid rgba(0,255,136,.2)',
              borderRadius: '8px',
              padding: '11px 12px 11px 38px',
              color: '#fff',
              fontSize: '12px'
            }}
            autoFocus
          />
          <span style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(0,255,136,.45)', fontSize: '17px', pointerEvents: 'none' }}>⌕</span>
        </div>

        <div id="searchresults" style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '220px' }}>
          {results.length > 0 ? (
            results.map(t => (
              <div 
                key={t.ticket_id}
                onClick={() => onSelect(t)}
                style={{
                  background: 'rgba(255,255,255,.04)',
                  border: '1px solid rgba(255,255,255,.07)',
                  borderRadius: '10px',
                  padding: '12px 14px',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  opacity: (t.status === 'checked_in' || t.status === 'CHECKED_IN') ? 0.6 : 1
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(0,255,136,.07)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,.04)'}
              >
                <div>
                  <div style={{ fontSize: '13px', fontWeight: '600', marginBottom: '4px', color: '#fff' }}>{t.full_name}</div>
                  <div style={{ fontSize: '10px', color: 'rgba(255,255,255,.32)' }}>
                    #{t.ticket_id} · {t.phone_number || 'No Phone'}
                    {(t.status === 'checked_in' || t.status === 'CHECKED_IN') && <span style={{ color: '#00ff88', marginLeft: '8px' }}>[IN]</span>}
                  </div>
                </div>
                <span style={{ color: '#00ff88', fontSize: '18px' }}>→</span>
              </div>
            ))
          ) : query.trim() ? (
            <div style={{ textAlign: 'center', padding: '24px 0', color: 'rgba(255,255,255,.22)', fontSize: '11px', letterSpacing: '1px' }}>NO RESULTS FOUND</div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default ManualDrawer;
