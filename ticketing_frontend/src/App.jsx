import { useState, useEffect } from "react";
import { THEME, CSS } from "./constants/theme";
import { Divider } from "./components/common/Divider";
import { MarketplaceDashboard } from "./components/marketplace/MarketplaceDashboard";
import { OrganizerDashboard } from "./components/marketplace/OrganizerDashboard";
import { UserDashboard } from "./components/secure/UserDashboard";
import { AgentDashboard } from "./components/secure/AgentDashboard";
import { CommandPalette } from "./components/secure/CommandPalette";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { AuthModal } from "./components/auth/AuthModal";
import { LogOut, User as UserIcon, Shield } from "lucide-react";

function AppContent() {
  const [activeView, setActiveView] = useState("marketplace");
  const [cmdOpen, setCmdOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  
  const { user, logout, loading } = useAuth();

  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
      if (e.key === "Escape") {
        setCmdOpen(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const navItems = [
    { id: "marketplace", label: "Marketplace", icon: "🌐", roles: ["buyer", "organizer", "agent"] },
    { id: "organizer", label: "Organizer Portal", icon: "📊", roles: ["organizer"] },
    { id: "tickets", label: "My Tickets", icon: "🎟️", roles: ["buyer"] },
    { id: "agent", label: "Agent Ops", icon: "🛡️", roles: ["agent"] },
  ];

  const filteredNav = navItems.filter(item => 
    !user ? item.id === "marketplace" : item.roles.includes(user.role)
  );

  if (loading) return (
    <div style={{ height: "100vh", background: "#0A0A0A", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ color: THEME.emerald, fontSize: 24, fontWeight: 900 }}>NEXUS...</div>
    </div>
  );

  return (
    <div style={{ 
      minHeight: "100vh", 
      background: THEME.obsidian, 
      color: THEME.textPrimary, 
      fontFamily: "'Syne', sans-serif" 
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&family=Cabinet+Grotesk:wght@400;500;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #0A0A0A; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: #222830; border-radius: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
      `}</style>

      {cmdOpen && <CommandPalette onClose={() => setCmdOpen(false)} />}
      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />

      {/* Navigation Bar */}
      <nav style={{
        position: "sticky",
        top: 0,
        zIndex: 100,
        background: THEME.charcoal,
        borderBottom: `1px solid ${THEME.glassBorder}`,
        padding: "0 24px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        height: 64,
        backdropFilter: "blur(20px)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ 
              width: 32, height: 32, borderRadius: 8, 
              background: THEME.emerald, 
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 18, fontWeight: 900, color: "#fff"
            }}>N</div>
            <span style={{ fontSize: 18, fontWeight: 800, letterSpacing: "-0.03em" }}>
              NEXUS<span style={{ color: THEME.emerald }}>TICKETING</span>
            </span>
          </div>

          <div style={{ display: "flex", gap: 4 }}>
            {filteredNav.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                style={{
                  padding: "8px 16px",
                  borderRadius: 8,
                  border: "none",
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: 600,
                  fontFamily: "'Syne', sans-serif",
                  background: activeView === item.id ? THEME.surface3 : "transparent",
                  color: activeView === item.id ? THEME.textPrimary : THEME.textSecondary,
                  transition: "all 0.2s",
                  display: "flex",
                  alignItems: "center",
                  gap: 8
                }}
              >
                <span>{item.icon}</span>
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <button
            onClick={() => setCmdOpen(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "8px 16px",
              background: THEME.glass,
              border: `1px solid ${THEME.glassBorder}`,
              borderRadius: 8,
              cursor: "pointer",
              color: THEME.textMuted,
              fontSize: 12,
              fontFamily: "'Syne', sans-serif",
              transition: "all 0.2s",
            }}
          >
            <span>Search Anything...</span>
            <kbd style={{ 
              background: THEME.surface, 
              border: `1px solid ${THEME.glassBorder}`, 
              borderRadius: 4, 
              padding: "2px 6px", 
              fontSize: 10, 
              ...CSS.mono 
            }}>⌘K</kbd>
          </button>

          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: THEME.textPrimary }}>{user.full_name}</div>
                <div style={{ fontSize: 10, color: THEME.emerald, textTransform: "uppercase", fontWeight: 800 }}>{user.role}</div>
              </div>
              <button
                onClick={logout}
                style={{
                  width: 36, height: 36, borderRadius: 10, border: `1px solid ${THEME.glassBorder}`,
                  background: THEME.surface, color: THEME.textMuted, display: "flex", alignItems: "center", justifyContent: "center",
                  cursor: "pointer", transition: "all 0.2s"
                }}
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setAuthModalOpen(true)}
              style={{
                padding: "8px 20px",
                background: THEME.emerald,
                color: "#fff",
                border: "none",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
                fontFamily: "'Syne', sans-serif"
              }}
            >
              Sign In
            </button>
          )}
        </div>
      </nav>

      {/* Main Content Area */}
      <main style={{ 
        maxWidth: 1200, 
        margin: "0 auto", 
        padding: "40px 24px",
        minHeight: "calc(100vh - 64px)"
      }}>
        {activeView === "marketplace" && <MarketplaceDashboard />}
        {activeView === "organizer" && <OrganizerDashboard />}
        {activeView === "tickets" && (
          <div style={{ maxWidth: 720, margin: "0 auto" }}>
            <UserDashboard />
          </div>
        )}
        {activeView === "agent" && (
          <div style={{ maxWidth: 720, margin: "0 auto" }}>
            <AgentDashboard />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer style={{
        padding: "60px 24px",
        borderTop: `1px solid ${THEME.glassBorder}`,
        background: THEME.charcoal,
        marginTop: 40
      }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 13, color: THEME.textMuted }}>
            © 2025 Nexus Ticketing Protocol. Hardware-Bound Biometric Security.
          </div>
          <div style={{ display: "flex", gap: 24 }}>
            {["Security Policy", "Privacy", "Terms", "Support"].map(l => (
              <a key={l} href="#" style={{ fontSize: 13, color: THEME.textMuted, textDecoration: "none" }}>{l}</a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
