import { useState, useEffect } from "react";
import { THEME, CSS, useAuth, api } from "@kiama/shared";
import { EventCard } from "./EventCard";
import { PurchaseModal } from "./PurchaseModal";
import { EventDetails } from "./EventDetails";


const CATEGORIES = ["All", "Concerts", "Tech", "Sports", "Arts"];

export function MarketplaceDashboard({ onOpenAuth }) {
  const [filter, setFilter] = useState("All");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [viewedEvent, setViewedEvent] = useState(null);
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const { user } = useAuth();

  useEffect(() => {
    // ... (same fetch logic as before)
    const fetchEvents = async () => {
      setIsLoading(true);
      try {
        const categoryParam = filter === "All" ? "" : `?category=${filter}`;
        const response = await api.get(`/marketplace/events${categoryParam}`);
        
        const now = new Date();
        const liveCutoff = new Date(now.getTime() - (12 * 60 * 60 * 1000));
        
        const parseEventDate = (dateStr) => {
          if (!dateStr) return new Date();
          if (dateStr instanceof Date) return dateStr;
          const str = String(dateStr).trim();
          const normalized = str.includes(' ') && !str.includes('T') ? str.replace(' ', 'T') : str;
          const withZone = (normalized.endsWith('Z') || normalized.includes('+')) ? normalized : normalized + 'Z';
          const d = new Date(withZone);
          return isNaN(d.getTime()) ? new Date(str) : d;
        };

        // Filter for active/upcoming events only
        const activeOnly = response.data.filter(ev => parseEventDate(ev.date) >= liveCutoff);
        
        const mappedEvents = activeOnly.map(ev => ({
          ...ev,
          name: ev.title,
          price: ev.tiers?.length > 0 ? Math.min(...ev.tiers.map(t => t.price)) : 0,
          totalTickets: ev.tiers?.reduce((acc, t) => acc + (t.capacity || 0), 0) || 0,
          sold: ev.tiers?.reduce((acc, t) => acc + (t.sold_count || 0), 0) || 0,
          accentColor: ev.category === "Music" ? "#8b5cf6" : ev.category === "Tech" ? "#10b981" : "#f59e0b",
          gradient: ev.category === "Music" 
            ? "linear-gradient(135deg, #2e1065 0%, #8b5cf6 100%)" 
            : ev.category === "Tech"
            ? "linear-gradient(135deg, #064e3b 0%, #10b981 100%)"
            : "linear-gradient(135deg, #78350f 0%, #f59e0b 100%)",
          tags: [ev.category, "Secure Protocol"],
          verified: ev.security_policy_accepted,
          date: parseEventDate(ev.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
        }));
        
        setEvents(mappedEvents);
      } catch (err) {
        setError("Failed to load events.");
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchEvents();
  }, [filter]);

  const handleBuy = (event) => {
    if (!user) {
      onOpenAuth();
      return;
    }
    setSelectedEvent(event);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
      {viewedEvent ? (
        <EventDetails 
          event={viewedEvent} 
          onBack={() => setViewedEvent(null)} 
          onBuy={handleBuy}
        />
      ) : (
        <>
          {/* Hero Section */}
          <div style={{ 
            padding: "clamp(20px, 5vw, 40px) 0", 
            borderBottom: `1px solid ${THEME.glassBorder}`,
            display: "flex",
            flexDirection: "column",
            gap: 16
          }}>
            <div className="hero-title" style={{ 
              fontSize: 48, 
              fontWeight: 800, 
              color: THEME.textPrimary, 
              ...CSS.display, 
              letterSpacing: "-0.04em",
              lineHeight: 1.1
            }}>
              Secure the <span style={{ color: THEME.emerald }}>Future</span> of Live Events.
            </div>
            <div style={{ fontSize: "clamp(14px, 2vw, 16px)", color: THEME.textSecondary, maxWidth: 500, lineHeight: 1.6 }}>
              KIAMA Secure Protocol ensures every ticket is bound to your device. 
              Zero fraud. Zero scalping. Just pure experience.
            </div>
          </div>

          {/* Categories & Filter */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, overflowX: "auto", paddingBottom: 8 }}>
            {CATEGORIES.map(c => (
              <button
                key={c}
                onClick={() => setFilter(c)}
                style={{
                  padding: "8px 16px",
                  borderRadius: 20,
                  background: filter === c ? THEME.emeraldBg : THEME.glass,
                  border: `1px solid ${filter === c ? THEME.emeraldBorder : THEME.glassBorder}`,
                  color: filter === c ? THEME.emerald : THEME.textSecondary,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  transition: "all 0.2s"
                }}
              >
                {c}
              </button>
            ))}
          </div>

          {/* Event Grid */}
          {isLoading ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 280px), 1fr))", gap: "clamp(16px, 3vw, 24px)" }}>
              {[1, 2, 3].map(i => (
                <div key={i} style={{ height: 400, background: THEME.surface, borderRadius: 24, animation: "pulse 1.5s infinite" }} />
              ))}
            </div>
          ) : error ? (
            <div style={{ padding: 40, textAlign: "center", color: "#ef4444" }}>{error}</div>
          ) : events.length === 0 ? (
            <div style={{ padding: 40, textAlign: "center", color: THEME.textMuted }}>No events found.</div>
          ) : (
            <div style={{ 
              display: "grid", 
              gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 280px), 1fr))", 
              gap: "clamp(16px, 3vw, 24px)" 
            }}>
              {events.map(event => (
                <EventCard 
                  key={event.id} 
                  event={event} 
                  onBuy={() => handleBuy(event)}
                  onClick={() => setViewedEvent(event)}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Purchase Modal */}
      {selectedEvent && (
        <PurchaseModal 
          event={selectedEvent} 
          onClose={() => setSelectedEvent(null)} 
        />
      )}
    </div>
  );
}
