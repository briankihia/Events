import React from 'react';

const EventSelector = ({ assignments, onSelect, onLogout }) => {
  return (
    <div className="login-container" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="login-header">
        <h1>KIAMA ASSIGNMENTS</h1>
        <p>SELECT AN ACTIVE EVENT TO BEGIN SCANNING</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {assignments.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', color: 'rgba(255,255,255,0.5)' }}>
            <div style={{ fontSize: '48px', marginBottom: '10px' }}>🚫</div>
            <p>NO ACTIVE ASSIGNMENTS FOUND</p>
            <p style={{ fontSize: '12px', marginTop: '5px' }}>PLEASE CONTACT THE EVENT ORGANIZER</p>
          </div>
        ) : (
          assignments.map((assignment) => (
            <button
              key={assignment.event_id}
              onClick={() => onSelect(assignment)}
              disabled={!assignment.is_active_now}
              style={{
                padding: '20px',
                background: assignment.is_active_now ? 'rgba(255,255,255,0.05)' : 'rgba(255,0,0,0.05)',
                border: `1px solid ${assignment.is_active_now ? 'rgba(0, 255, 170, 0.2)' : 'rgba(255,0,0,0.2)'}`,
                borderRadius: '12px',
                textAlign: 'left',
                cursor: assignment.is_active_now ? 'pointer' : 'not-allowed',
                opacity: assignment.is_active_now ? 1 : 0.6,
                transition: 'all 0.2s'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ margin: 0, color: '#fff', fontSize: '16px' }}>{assignment.event_title}</h3>
                  <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'rgba(255,255,255,0.6)' }}>{assignment.venue}</p>
                </div>
                {assignment.is_active_now ? (
                  <div style={{ color: '#00ffaa', fontSize: '12px', fontWeight: 'bold' }}>ACTIVE</div>
                ) : (
                  <div style={{ color: '#ff4444', fontSize: '12px', fontWeight: 'bold' }}>LOCKED</div>
                )}
              </div>
            </button>
          ))
        )}
      </div>

      <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
        <button 
          onClick={() => window.location.reload()} 
          className="login-btn" 
          style={{ flex: 1, background: 'transparent', border: '1px solid rgba(255,255,255,0.1)' }}
        >
          REFRESH
        </button>
        <button 
          onClick={onLogout} 
          className="login-btn" 
          style={{ flex: 1, background: 'rgba(255,50,50,0.1)', color: '#ff6666', border: '1px solid rgba(255,50,50,0.3)' }}
        >
          LOGOUT
        </button>
      </div>
    </div>
  );
};

export default EventSelector;
