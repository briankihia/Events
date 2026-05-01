"use client";
import { useState, useEffect, useRef, useCallback } from "react";

// ─────────────────────────────────────────────────────────────────
// DESIGN TOKENS
// ─────────────────────────────────────────────────────────────────
const T = {
  obsidian:       "#0A0A0A",
  charcoal:       "#111214",
  surface:        "#161a1e",
  surface2:       "#1d2229",
  surface3:       "#252c35",
  glass:          "rgba(255,255,255,0.04)",
  glassBorder:    "rgba(255,255,255,0.08)",
  glassHover:     "rgba(255,255,255,0.13)",
  emerald:        "#10B981",
  emeraldDim:     "#059669",
  emeraldBg:      "rgba(16,185,129,0.08)",
  emeraldBorder:  "rgba(16,185,129,0.2)",
  gold:           "#F59E0B",
  goldBg:         "rgba(245,158,11,0.08)",
  goldBorder:     "rgba(245,158,11,0.22)",
  slate:          "#64748B",
  slateBg:        "rgba(100,116,139,0.08)",
  slateBorder:    "rgba(100,116,139,0.2)",
  red:            "#F87171",
  redBg:          "rgba(248,113,113,0.08)",
  redBorder:      "rgba(248,113,113,0.2)",
  blue:           "#60A5FA",
  blueBg:         "rgba(96,165,250,0.08)",
  blueBorder:     "rgba(96,165,250,0.18)",
  violet:         "#A78BFA",
  violetBg:       "rgba(167,139,250,0.08)",
  violetBorder:   "rgba(167,139,250,0.18)",
  textPrimary:    "#F0F4F8",
  textSec:        "#7E8B99",
  textMuted:      "#3D4A57",
};

const MONO = { fontFamily:"'JetBrains Mono','Fira Code',monospace", letterSpacing:"0.04em" };
const DISPLAY = { fontFamily:"'Cabinet Grotesk','Syne',sans-serif" };
const GLASS = {
  background: T.glass,
  border: `1px solid ${T.glassBorder}`,
  backdropFilter: "blur(35px)",
  WebkitBackdropFilter: "blur(35px)",
  borderRadius: 12,
};

// ─────────────────────────────────────────────────────────────────
// MOCK DATA
// ─────────────────────────────────────────────────────────────────
const EVENTS = [
  {
    id: "EVT-001",
    name: "Neon Veritas Festival",
    organizer: "Apex Live Events",
    category: "Music",
    date: "Aug 14, 2025",
    venue: "Obsidian Arena, Lagos",
    price: 8500,
    currency: "KES",
    totalTickets: 3200,
    sold: 2841,
    palette: ["#0d1f3c","#0a2e1a"],
    accentColor: T.emerald,
    gradient: "linear-gradient(135deg,#0d1f3c 0%,#0a2e1a 100%)",
    verified: true,
    tags: ["Live Music","EDM","Outdoor"],
    securityTier: "Biometric + Hardware",
  },
  {
    id: "EVT-002",
    name: "Lattice Summit 2025",
    organizer: "Helix Corp",
    category: "Tech",
    date: "Sep 3, 2025",
    venue: "Helix Convention Ctr, Nairobi",
    price: 15000,
    currency: "KES",
    totalTickets: 800,
    sold: 611,
    palette: ["#1a1030","#0d1f3c"],
    accentColor: T.violet,
    gradient: "linear-gradient(135deg,#1a1030 0%,#0d1f3c 100%)",
    verified: true,
    tags: ["AI","Developer","Conference"],
    securityTier: "Biometric + Hardware",
  },
  {
    id: "EVT-003",
    name: "Strata Rugby Cup",
    organizer: "Kenya Rugby Union",
    category: "Sports",
    date: "Oct 11, 2025",
    venue: "Nyayo National Stadium",
    price: 2000,
    currency: "KES",
    totalTickets: 12000,
    sold: 4300,
    palette: ["#2d1010","#1a1a10"],
    accentColor: T.gold,
    gradient: "linear-gradient(135deg,#2d1010 0%,#1a1a10 100%)",
    verified: true,
    tags: ["Rugby","Sports","National"],
    securityTier: "Biometric + Hardware",
  },
  {
    id: "EVT-004",
    name: "Chroma Art Biennale",
    organizer: "Nairobi Art House",
    category: "Arts",
    date: "Nov 2, 2025",
    venue: "The Foundry, Nairobi",
    price: 3500,
    currency: "KES",
    totalTickets: 500,
    sold: 189,
    palette: ["#1f1020","#0d1a20"],
    accentColor: T.blue,
    gradient: "linear-gradient(135deg,#1f1020 0%,#0d1a20 100%)",
    verified: false,
    tags: ["Art","Exhibition","Culture"],
    securityTier: "Biometric + Hardware",
  },
];

const ORGANIZER_STATS = {
  totalRevenue: 14_820_500,
  revenueChange: +18.4,
  ticketsSold: 7941,
  soldChange: +12.2,
  transferVelocity: 2.3,
  tvChange: -0.4,
  boundToDevice: 6102,
  unassigned: 1839,
  sparkline: [40,52,48,65,70,58,80,95,88,105,98,120,115,130,142],
  transferHistory: [8,12,9,15,11,18,14,22,19,25,21,28,24,30,23],
};

const CATEGORIES = ["All","Music","Tech","Sports","Arts","Comedy","Food"];

// ─────────────────────────────────────────────────────────────────
// PRIMITIVES
// ─────────────────────────────────────────────────────────────────
function Badge({ children, variant="neutral", size="sm" }) {
  const V = {
    neutral:  { bg: T.glass,       border: T.glassBorder,   color: T.textSec },
    success:  { bg: T.emeraldBg,   border: T.emeraldBorder, color: T.emerald },
    warning:  { bg: T.goldBg,      border: T.goldBorder,    color: T.gold },
    danger:   { bg: T.redBg,       border: T.redBorder,     color: T.red },
    info:     { bg: T.blueBg,      border: T.blueBorder,    color: T.blue },
    slate:    { bg: T.slateBg,     border: T.slateBorder,   color: T.slate },
    violet:   { bg: T.violetBg,    border: T.violetBorder,  color: T.violet },
  };
  const v = V[variant] || V.neutral;
  return (
    <span style={{
      display:"inline-flex", alignItems:"center", gap:4,
      padding: size==="xs" ? "2px 7px" : "3px 9px",
      borderRadius:20, fontSize: size==="xs" ? 9 : 10,
      fontWeight:600, letterSpacing:"0.08em", textTransform:"uppercase",
      background:v.bg, border:`1px solid ${v.border}`, color:v.color, whiteSpace:"nowrap",
    }}>{children}</span>
  );
}

function Btn({ children, variant="ghost", onClick, disabled, full, style={} }) {
  const [h,setH]=useState(false);
  const V = {
    ghost:    { bg:h?"rgba(255,255,255,0.07)":"transparent", border:h?T.glassHover:T.glassBorder, color:h?T.textPrimary:T.textSec },
    emerald:  { bg:h?"rgba(16,185,129,0.18)":T.emeraldBg,   border:T.emeraldBorder, color:T.emerald },
    gold:     { bg:h?"rgba(245,158,11,0.18)":T.goldBg,      border:T.goldBorder,    color:T.gold },
    danger:   { bg:h?"rgba(248,113,113,0.18)":T.redBg,      border:T.redBorder,     color:T.red },
    solid:    { bg:h?"#0d9e6e":T.emerald, border:"transparent", color:"#fff" },
    violet:   { bg:h?"rgba(167,139,250,0.18)":T.violetBg,   border:T.violetBorder,  color:T.violet },
  };
  const v = V[variant]||V.ghost;
  return (
    <button onClick={onClick} disabled={disabled}
      onMouseEnter={()=>setH(true)} onMouseLeave={()=>setH(false)}
      style={{
        padding:"9px 16px", borderRadius:8, border:`1px solid ${v.border}`,
        background:v.bg, color:v.color, fontSize:12, fontWeight:500,
        fontFamily:"'Cabinet Grotesk','Syne',sans-serif",
        cursor:disabled?"not-allowed":"pointer", opacity:disabled?0.4:1,
        transition:"all 0.15s ease", whiteSpace:"nowrap",
        width:full?"100%":"auto", display:"inline-flex", alignItems:"center",
        justifyContent:"center", gap:7,
        ...style,
      }}
    >{children}</button>
  );
}

function Input({ label, placeholder, value, onChange, type="text", hint, required, mono }) {
  const [focused,setFocused]=useState(false);
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
      {label && (
        <label style={{ fontSize:11, color:T.textSec, letterSpacing:"0.06em", display:"flex", alignItems:"center", gap:5 }}>
          {label}
          {required && <span style={{ color:T.gold, fontSize:9 }}>REQ</span>}
        </label>
      )}
      <input
        type={type} placeholder={placeholder} value={value}
        onChange={e=>onChange(e.target.value)}
        onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
        style={{
          background: focused ? "rgba(255,255,255,0.06)" : T.glass,
          border:`1px solid ${focused ? T.glassHover : T.glassBorder}`,
          borderRadius:8, padding:"10px 13px",
          color:T.textPrimary, fontSize:13,
          fontFamily: mono ? "'JetBrains Mono',monospace" : "'Cabinet Grotesk','Syne',sans-serif",
          outline:"none", transition:"all 0.15s",
          width:"100%",
        }}
      />
      {hint && <span style={{ fontSize:10, color:T.textMuted }}>{hint}</span>}
    </div>
  );
}

function Divider({ style={} }) {
  return <div style={{ height:1, background:T.glassBorder, ...style }} />;
}

function SLabel({ children, style={} }) {
  return (
    <div style={{ fontSize:10, fontWeight:700, letterSpacing:"0.16em", textTransform:"uppercase",
      color:T.textMuted, ...MONO, ...style }}>{children}</div>
  );
}

// ─────────────────────────────────────────────────────────────────
// SPARKLINE
// ─────────────────────────────────────────────────────────────────
function Sparkline({ data, color=T.emerald, height=36 }) {
  const w = 120, h = height;
  const min = Math.min(...data), max = Math.max(...data);
  const xs = data.map((_,i)=>(i/(data.length-1))*w);
  const ys = data.map(v=>h - ((v-min)/(max-min||1))*(h-4)-2);
  const d = xs.map((x,i)=>`${i===0?"M":"L"}${x},${ys[i]}`).join(" ");
  const fill = `${d} L${w},${h} L0,${h} Z`;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ overflow:"visible" }}>
      <defs>
        <linearGradient id={`sg-${color.replace("#","")}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3"/>
          <stop offset="100%" stopColor={color} stopOpacity="0"/>
        </linearGradient>
      </defs>
      <path d={fill} fill={`url(#sg-${color.replace("#","")})`}/>
      <path d={d} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────
// TICKET TIER ROW (for event creation form)
// ─────────────────────────────────────────────────────────────────
function TierRow({ tier, index, onChange, onRemove }) {
  return (
    <div style={{ ...GLASS, padding:"12px 14px", display:"flex", flexDirection:"column", gap:10 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <SLabel>Tier {index+1}</SLabel>
        {index>0 && (
          <button onClick={onRemove} style={{
            background:"transparent", border:"none", color:T.red, cursor:"pointer", fontSize:12
          }}>Remove</button>
        )}
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10 }}>
        <Input label="Tier Name" placeholder="e.g. Early Bird"
          value={tier.name} onChange={v=>onChange("name",v)} required />
        <Input label="Price (KES)" placeholder="0.00" type="number"
          value={tier.price} onChange={v=>onChange("price",v)} required mono />
        <Input label="Quantity" placeholder="100" type="number"
          value={tier.qty} onChange={v=>onChange("qty",v)} required mono />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// EVENT CREATION STEPPER (B2B)
// ─────────────────────────────────────────────────────────────────
const STEPS = ["Event Details","Media & Venue","Ticket Tiers","Security Policy","Review"];

function EventCreationStepper({ onComplete }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    name:"", description:"", category:"Music", date:"", time:"",
    venue:"", city:"", bannerColor:T.emeraldBg,
    tiers:[{ name:"General Admission", price:"", qty:"" }],
    agreedNoPregeneratedQR: false,
    agreedBiometricOnly: false,
    agreedDeviceBinding: false,
  });

  const set = (k,v) => setForm(f=>({...f,[k]:v}));
  const setTier = (i,k,v) => {
    const tiers = [...form.tiers];
    tiers[i]={...tiers[i],[k]:v};
    set("tiers",tiers);
  };
  const addTier = () => set("tiers",[...form.tiers,{name:"",price:"",qty:""}]);
  const removeTier = (i) => set("tiers",form.tiers.filter((_,idx)=>idx!==i));

  const canAdvance = () => {
    if(step===0) return form.name.trim().length>0 && form.date && form.category;
    if(step===1) return form.venue.trim().length>0;
    if(step===2) return form.tiers.every(t=>t.name&&t.price&&t.qty);
    if(step===3) return form.agreedNoPregeneratedQR && form.agreedBiometricOnly && form.agreedDeviceBinding;
    return true;
  };

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:0 }}>
      {/* Step Progress Bar */}
      <div style={{ display:"flex", alignItems:"center", gap:0, marginBottom:24 }}>
        {STEPS.map((s,i)=>(
          <div key={i} style={{ flex:1, display:"flex", alignItems:"center" }}>
            <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:6, flex:1 }}>
              <div style={{
                width:28, height:28, borderRadius:"50%",
                background: i<step ? T.emeraldBg : i===step ? T.emerald : T.glass,
                border:`1.5px solid ${i<=step ? T.emeraldBorder : T.glassBorder}`,
                display:"flex", alignItems:"center", justifyContent:"center",
                fontSize:11, fontWeight:700, color: i<step ? T.emerald : i===step ? "#fff" : T.textMuted,
                transition:"all 0.2s",
              }}>
                {i<step ? "✓" : i+1}
              </div>
              <span style={{ fontSize:9, color:i===step?T.textPrimary:T.textMuted, letterSpacing:"0.08em",
                textTransform:"uppercase", textAlign:"center", maxWidth:70 }}>{s}</span>
            </div>
            {i<STEPS.length-1 && (
              <div style={{ height:1, flex:0.5, background: i<step ? T.emeraldBorder : T.glassBorder,
                transition:"background 0.2s", marginBottom:20, marginTop:-14 }}/>
            )}
          </div>
        ))}
      </div>

      {/* Step Content */}
      <div style={{ ...GLASS, padding:"24px", minHeight:320 }}>
        {step===0 && (
          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            <SLabel style={{ marginBottom:4 }}>Event Details</SLabel>
            <div style={{ display:"grid", gridTemplateColumns:"2fr 1fr", gap:12 }}>
              <Input label="Event Name" placeholder="e.g. Neon Veritas Festival" required
                value={form.name} onChange={v=>set("name",v)} />
              <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                <label style={{ fontSize:11, color:T.textSec, letterSpacing:"0.06em" }}>Category <span style={{ color:T.gold, fontSize:9 }}>REQ</span></label>
                <select value={form.category} onChange={e=>set("category",e.target.value)} style={{
                  background:T.glass, border:`1px solid ${T.glassBorder}`, borderRadius:8,
                  padding:"10px 13px", color:T.textPrimary, fontSize:13,
                  fontFamily:"'Cabinet Grotesk',sans-serif", outline:"none",
                }}>
                  {CATEGORIES.filter(c=>c!=="All").map(c=><option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
              <Input label="Event Date" type="date" required value={form.date} onChange={v=>set("date",v)} />
              <Input label="Doors Open" type="time" value={form.time} onChange={v=>set("time",v)} />
            </div>
            <div>
              <label style={{ fontSize:11, color:T.textSec, letterSpacing:"0.06em", display:"block", marginBottom:5 }}>
                Event Description
              </label>
              <textarea value={form.description} onChange={e=>set("description",e.target.value)}
                placeholder="Tell attendees what makes this event unmissable…"
                style={{
                  width:"100%", minHeight:90, background:T.glass,
                  border:`1px solid ${T.glassBorder}`, borderRadius:8,
                  padding:"10px 13px", color:T.textPrimary, fontSize:13,
                  fontFamily:"'Cabinet Grotesk',sans-serif",
                  outline:"none", resize:"vertical",
                }}/>
            </div>
          </div>
        )}

        {step===1 && (
          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            <SLabel style={{ marginBottom:4 }}>Media & Venue</SLabel>
            {/* Banner upload mock */}
            <div style={{
              border:`2px dashed ${T.glassBorder}`, borderRadius:10, padding:"28px",
              textAlign:"center", cursor:"pointer", transition:"border-color 0.2s",
              display:"flex", flexDirection:"column", alignItems:"center", gap:10,
            }}>
              <div style={{ fontSize:28 }}>🖼</div>
              <div style={{ fontSize:13, color:T.textSec }}>Drop event banner here or click to upload</div>
              <div style={{ fontSize:11, color:T.textMuted }}>Recommended: 2400×1350px · Max 15MB · JPG/PNG/WEBP</div>
              <Btn variant="ghost" style={{ fontSize:11 }}>Browse Files</Btn>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"2fr 1fr", gap:12 }}>
              <Input label="Venue Name" placeholder="e.g. Obsidian Arena" required
                value={form.venue} onChange={v=>set("venue",v)} />
              <Input label="City" placeholder="Nairobi" required
                value={form.city} onChange={v=>set("city",v)} />
            </div>
            <Input label="Full Address" placeholder="Uhuru Gardens, Langata Rd, Nairobi"
              value={form.address||""} onChange={v=>set("address",v)} />
            {/* Map placeholder */}
            <div style={{
              height:120, borderRadius:10, background:`linear-gradient(135deg, #1a2535, #0d1421)`,
              border:`1px solid ${T.glassBorder}`, display:"flex", alignItems:"center",
              justifyContent:"center", color:T.textMuted, fontSize:12,
            }}>
              📍 Map integration — venue pin will appear here
            </div>
          </div>
        )}

        {step===2 && (
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <SLabel>Ticket Tiers</SLabel>
              <Btn variant="emerald" onClick={addTier} style={{ fontSize:11 }}>+ Add Tier</Btn>
            </div>
            {form.tiers.map((tier,i)=>(
              <TierRow key={i} tier={tier} index={i}
                onChange={(k,v)=>setTier(i,k,v)}
                onRemove={()=>removeTier(i)} />
            ))}
            <div style={{
              ...GLASS, padding:"12px 14px",
              background:T.goldBg, borderColor:T.goldBorder,
              display:"flex", alignItems:"flex-start", gap:10,
            }}>
              <span style={{ fontSize:14, flexShrink:0 }}>⚡</span>
              <div style={{ fontSize:12, color:T.gold, lineHeight:1.6 }}>
                <strong>Tier pricing is final.</strong> Refund policies are enforced by Nexus-Secure escrow.
                Revenue is released to your verified account 48h after event completion.
              </div>
            </div>
          </div>
        )}

        {step===3 && (
          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            <SLabel style={{ marginBottom:4 }}>Security Policy Agreement</SLabel>
            <div style={{
              padding:"14px 16px", background:T.emeraldBg,
              border:`1px solid ${T.emeraldBorder}`, borderRadius:10,
              fontSize:12, color:T.emerald, lineHeight:1.7,
            }}>
              Nexus-Secure uses <strong>hardware-bound biometric ticketing</strong>.
              All attendees must complete a one-time device binding before the event.
              As an organizer, you must confirm these policies apply to your event.
            </div>
            {[
              {
                key:"agreedNoPregeneratedQR",
                title:"No Pre-Generated QR Codes",
                desc:"QR codes are generated dynamically on event day only after successful biometric authentication. Static screenshots cannot be used for entry."
              },
              {
                key:"agreedBiometricOnly",
                title:"Biometric-Only Entry",
                desc:"Entry to your event will require a live fingerprint or face scan matched to the ticket holder's registered identity. No exceptions."
              },
              {
                key:"agreedDeviceBinding",
                title:"Device-Bound Tickets",
                desc:"Each ticket is permanently cryptographically bound to the buyer's device hardware UUID. Transfers are limited to 2 per ticket lifecycle."
              },
            ].map(item=>(
              <div key={item.key} onClick={()=>set(item.key,!form[item.key])}
                style={{
                  ...GLASS, padding:"16px",
                  borderColor: form[item.key] ? T.emeraldBorder : T.glassBorder,
                  background: form[item.key] ? T.emeraldBg : T.glass,
                  cursor:"pointer", transition:"all 0.15s", display:"flex", gap:14,
                }}>
                <div style={{
                  width:22, height:22, borderRadius:6, flexShrink:0,
                  background: form[item.key] ? T.emerald : "transparent",
                  border:`1.5px solid ${form[item.key] ? T.emerald : T.glassBorder}`,
                  display:"flex", alignItems:"center", justifyContent:"center",
                  fontSize:12, color:"#fff", transition:"all 0.15s",
                }}>{form[item.key]&&"✓"}</div>
                <div>
                  <div style={{ fontSize:13, fontWeight:600, color:T.textPrimary, marginBottom:3 }}>{item.title}</div>
                  <div style={{ fontSize:12, color:T.textSec, lineHeight:1.6 }}>{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {step===4 && (
          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            <SLabel style={{ marginBottom:4 }}>Review & Submit</SLabel>
            <div style={{ ...GLASS, padding:"16px" }}>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
                {[
                  ["Event", form.name||"(untitled)"],
                  ["Category", form.category],
                  ["Date", form.date||"—"],
                  ["Time", form.time||"—"],
                  ["Venue", form.venue||"—"],
                  ["City", form.city||"—"],
                  ["Tiers", `${form.tiers.length} tier(s)`],
                  ["Security", "Biometric + Hardware ✓"],
                ].map(([k,v])=>(
                  <div key={k}>
                    <div style={{ fontSize:10, color:T.textMuted, marginBottom:2, letterSpacing:"0.06em" }}>{k}</div>
                    <div style={{ fontSize:13, color:T.textPrimary }}>{v}</div>
                  </div>
                ))}
              </div>
            </div>
            <div style={{
              ...GLASS, padding:"14px",
              background:T.goldBg, borderColor:T.goldBorder,
              fontSize:12, color:T.gold, lineHeight:1.6,
            }}>
              ⏳ Your event will enter the <strong>Agent Review Queue</strong> after submission.
              Approval typically takes 2–4 business hours. You'll receive a notification when your event goes live.
            </div>
            <Btn variant="solid" onClick={onComplete} full style={{ fontSize:14, padding:"14px" }}>
              Submit Event for Review →
            </Btn>
          </div>
        )}
      </div>

      {/* Step Nav */}
      {step < 4 && (
        <div style={{ display:"flex", justifyContent:"space-between", marginTop:14 }}>
          <Btn variant="ghost" onClick={()=>setStep(s=>Math.max(0,s-1))} disabled={step===0}>
            ← Back
          </Btn>
          <Btn variant="emerald" onClick={()=>setStep(s=>Math.min(4,s+1))} disabled={!canAdvance()}>
            {step===3?"Review Submission →":"Continue →"}
          </Btn>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// ORGANIZER STATS (Bento Grid)
// ─────────────────────────────────────────────────────────────────
function OrganizerStats() {
  const S = ORGANIZER_STATS;
  const fmt = n => n.toLocaleString("en-KE");

  const StatCard = ({ label, value, change, spark, sparkColor, sub, wide }) => (
    <div style={{
      ...GLASS, padding:"18px 20px",
      gridColumn: wide ? "span 2" : "span 1",
      display:"flex", flexDirection:"column", gap:10,
      borderColor: change>0 ? T.emeraldBorder : change<0 ? T.redBorder : T.glassBorder,
    }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
        <div>
          <SLabel style={{ marginBottom:6 }}>{label}</SLabel>
          <div style={{ fontSize:26, fontWeight:700, color:T.textPrimary, ...MONO }}>
            {value}
          </div>
          {sub && <div style={{ fontSize:11, color:T.textMuted, marginTop:3 }}>{sub}</div>}
        </div>
        {change!==undefined && (
          <div style={{
            padding:"3px 9px", borderRadius:20, fontSize:11, fontWeight:600,
            background: change>0 ? T.emeraldBg : T.redBg,
            border:`1px solid ${change>0 ? T.emeraldBorder : T.redBorder}`,
            color: change>0 ? T.emerald : T.red,
            ...MONO,
          }}>
            {change>0?"+":""}{change}%
          </div>
        )}
      </div>
      {spark && <Sparkline data={spark} color={sparkColor||T.emerald} height={36} />}
    </div>
  );

  // Donut for distribution
  const total = S.boundToDevice + S.unassigned;
  const pctBound = (S.boundToDevice/total)*100;
  const r=28, circ=2*Math.PI*r;
  const boundDash = (pctBound/100)*circ;

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10 }}>
        <StatCard
          label="Total Revenue" value={`KES ${(S.totalRevenue/1_000_000).toFixed(2)}M`}
          change={S.revenueChange} spark={S.sparkline} sparkColor={T.emerald}
        />
        <StatCard
          label="Tickets Sold" value={fmt(S.ticketsSold)}
          change={S.soldChange} spark={S.sparkline.map(v=>Math.round(v*0.7))} sparkColor={T.blue}
        />
        <StatCard
          label="Transfer Velocity" value={`${S.transferVelocity}x`}
          change={S.tvChange} sub="avg transfers per ticket"
          spark={S.transferHistory} sparkColor={T.gold}
        />
      </div>

      {/* Ticket Distribution */}
      <div style={{ ...GLASS, padding:"18px 20px", display:"flex", alignItems:"center", gap:24 }}>
        <div style={{ flexShrink:0 }}>
          <svg width="72" height="72" viewBox="0 0 72 72">
            <circle cx="36" cy="36" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6"/>
            <circle cx="36" cy="36" r={r} fill="none" stroke={T.emerald} strokeWidth="6"
              strokeDasharray={`${boundDash} ${circ}`} strokeDashoffset={circ/4}
              strokeLinecap="round"/>
            <circle cx="36" cy="36" r={r} fill="none" stroke={T.gold} strokeWidth="6"
              strokeDasharray={`${circ-boundDash} ${circ}`}
              strokeDashoffset={circ/4 - boundDash} strokeLinecap="round"/>
          </svg>
        </div>
        <div style={{ flex:1 }}>
          <SLabel style={{ marginBottom:10 }}>Ticket Distribution</SLabel>
          <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
            {[
              { label:"Bound to Device", val:S.boundToDevice, color:T.emerald, pct:pctBound },
              { label:"Unassigned", val:S.unassigned, color:T.gold, pct:100-pctBound },
            ].map(row=>(
              <div key={row.label} style={{ display:"flex", alignItems:"center", gap:10 }}>
                <div style={{ width:8, height:8, borderRadius:"50%", background:row.color, flexShrink:0 }}/>
                <span style={{ fontSize:12, color:T.textSec, flex:1 }}>{row.label}</span>
                <span style={{ fontSize:12, color:T.textPrimary, ...MONO }}>{fmt(row.val)}</span>
                <span style={{ fontSize:11, color:T.textMuted, ...MONO, minWidth:38, textAlign:"right" }}>
                  {row.pct.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* My Events list */}
      <SLabel style={{ marginTop:4 }}>My Events</SLabel>
      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        {EVENTS.slice(0,3).map(ev=>{
          const soldPct = (ev.sold/ev.totalTickets)*100;
          return (
            <div key={ev.id} style={{
              ...GLASS, padding:"13px 16px", display:"flex", alignItems:"center", gap:14,
            }}>
              <div style={{
                width:40, height:40, borderRadius:9, background:ev.gradient, flexShrink:0,
                border:`1px solid ${ev.accentColor}33`, display:"flex", alignItems:"center",
                justifyContent:"center", fontSize:16,
              }}>
                {ev.category==="Music"?"🎵":ev.category==="Tech"?"⚡":ev.category==="Sports"?"🏆":"🎨"}
              </div>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:13, fontWeight:500, color:T.textPrimary }}>{ev.name}</div>
                <div style={{ display:"flex", alignItems:"center", gap:6, marginTop:5 }}>
                  <div style={{ flex:1, height:3, borderRadius:2, background:"rgba(255,255,255,0.06)" }}>
                    <div style={{ width:`${soldPct}%`, height:"100%", borderRadius:2, background:ev.accentColor, transition:"width 0.5s" }}/>
                  </div>
                  <span style={{ fontSize:10, color:T.textSec, ...MONO, flexShrink:0 }}>
                    {ev.sold}/{ev.totalTickets}
                  </span>
                </div>
              </div>
              <Badge variant={ev.verified?"success":"slate"}>{ev.verified?"Verified":"Pending"}</Badge>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// EVENT CARD (B2C Marketplace)
// ─────────────────────────────────────────────────────────────────
function EventCard({ event, onBuy }) {
  const [hov, setHov] = useState(false);
  const soldPct = (event.sold/event.totalTickets)*100;
  const remaining = event.totalTickets - event.sold;
  const urgency = remaining < 200;

  return (
    <div
      onMouseEnter={()=>setHov(true)}
      onMouseLeave={()=>setHov(false)}
      style={{
        position:"relative", borderRadius:14, overflow:"hidden", cursor:"pointer",
        border:`1px solid ${hov ? event.accentColor+"55" : T.glassBorder}`,
        transition:"all 0.22s ease",
        transform: hov ? "translateY(-3px)" : "translateY(0)",
        boxShadow: hov ? `0 16px 40px ${event.accentColor}18` : "none",
      }}
    >
      {/* Card BG gradient */}
      <div style={{ height:160, background:event.gradient, position:"relative", overflow:"hidden" }}>
        {/* Animated noise overlay */}
        <div style={{
          position:"absolute", inset:0,
          backgroundImage:`radial-gradient(ellipse 80% 60% at 50% 100%, ${event.accentColor}22, transparent)`,
        }}/>
        {/* Category label */}
        <div style={{ position:"absolute", top:12, left:12 }}>
          <Badge variant={event.category==="Music"?"success":event.category==="Tech"?"violet":event.category==="Sports"?"warning":"info"}>
            {event.category}
          </Badge>
        </div>
        {/* Verified badge */}
        {event.verified && (
          <div style={{ position:"absolute", top:12, right:12 }}>
            <Badge variant="success" size="xs">✓ Verified Secure</Badge>
          </div>
        )}

        {/* Hover: security protocol reveal */}
        <div style={{
          position:"absolute", inset:0,
          background:"rgba(10,10,10,0.88)",
          backdropFilter:"blur(12px)",
          opacity: hov ? 1 : 0,
          transition:"opacity 0.2s ease",
          padding:"16px", display:"flex", flexDirection:"column",
          justifyContent:"center", gap:8,
        }}>
          <div style={{ fontSize:11, color:T.emerald, fontWeight:700, letterSpacing:"0.12em", textTransform:"uppercase", marginBottom:4 }}>
            Security Protocol
          </div>
          {[
            "Hardware UUID bound at purchase",
            "Biometric scan required on entry",
            "Max 2 transfers per ticket",
            "TOTP QR — never screenshots",
          ].map(pt=>(
            <div key={pt} style={{ display:"flex", alignItems:"center", gap:8 }}>
              <div style={{ width:5, height:5, borderRadius:"50%", background:T.emerald, flexShrink:0 }}/>
              <span style={{ fontSize:11, color:T.textSec }}>{pt}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Card body */}
      <div style={{ padding:"14px 16px", background:T.charcoal, display:"flex", flexDirection:"column", gap:10 }}>
        <div>
          <div style={{ fontSize:15, fontWeight:700, color:T.textPrimary, ...DISPLAY, letterSpacing:"-0.01em" }}>
            {event.name}
          </div>
          <div style={{ fontSize:11, color:T.textSec, marginTop:3 }}>
            {event.venue} · {event.date}
          </div>
        </div>

        {/* Availability bar */}
        <div>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
            <span style={{ fontSize:10, color:T.textMuted }}>Availability</span>
            <span style={{ fontSize:10, color: urgency ? T.red : T.textSec, ...MONO }}>
              {urgency ? `Only ${remaining} left!` : `${remaining} remaining`}
            </span>
          </div>
          <div style={{ height:3, borderRadius:2, background:"rgba(255,255,255,0.06)" }}>
            <div style={{
              width:`${soldPct}%`, height:"100%", borderRadius:2,
              background: soldPct>85 ? T.red : soldPct>60 ? T.gold : event.accentColor,
              transition:"width 0.5s",
            }}/>
          </div>
        </div>

        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div>
            <div style={{ fontSize:10, color:T.textMuted, marginBottom:2 }}>From</div>
            <div style={{ fontSize:18, fontWeight:700, color:T.textPrimary, ...MONO }}>
              KES {event.price.toLocaleString()}
            </div>
          </div>
          <Btn variant="solid" onClick={()=>onBuy(event)} style={{ fontSize:12 }}>
            Buy Ticket →
          </Btn>
        </div>

        {/* Tags */}
        <div style={{ display:"flex", gap:5, flexWrap:"wrap" }}>
          {event.tags.map(tag=>(
            <span key={tag} style={{
              fontSize:10, padding:"2px 8px", borderRadius:20,
              background:T.glass, border:`1px solid ${T.glassBorder}`,
              color:T.textMuted,
            }}>{tag}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// PURCHASE MODAL with Device Binding Step
// ─────────────────────────────────────────────────────────────────
function PurchaseModal({ event, onClose }) {
  const [step, setStep] = useState(0); // 0=select 1=checkout 2=binding 3=done
  const [selectedTier, setSelectedTier] = useState(null);
  const [qty, setQty] = useState(1);
  const [bindingProgress, setBindingProgress] = useState(0);
  const [bindingDone, setBindingDone] = useState(false);

  const tiers = [
    { name:"General Admission", price:event.price, available:340 },
    { name:"VIP Experience", price:event.price*2.5, available:48 },
    { name:"Early Bird", price:Math.round(event.price*0.7), available:0 },
  ];

  const startBinding = () => {
    setStep(2);
    let p = 0;
    const t = setInterval(()=>{
      p += 2;
      setBindingProgress(Math.min(100,p));
      if(p>=100){ clearInterval(t); setBindingDone(true); }
    }, 40);
  };

  const steps = ["Select Tier","Checkout","Device Binding","Done"];

  return (
    <div style={{
      position:"fixed", inset:0, zIndex:200,
      background:"rgba(0,0,0,0.85)", backdropFilter:"blur(8px)",
      display:"flex", alignItems:"center", justifyContent:"center", padding:20,
    }} onClick={onClose}>
      <div onClick={e=>e.stopPropagation()} style={{
        width:"100%", maxWidth:500,
        background:T.charcoal,
        border:`1px solid ${T.glassBorder}`,
        borderRadius:16, overflow:"hidden",
        display:"flex", flexDirection:"column",
      }}>
        {/* Modal header */}
        <div style={{
          padding:"18px 20px", borderBottom:`1px solid ${T.glassBorder}`,
          display:"flex", alignItems:"center", justifyContent:"space-between",
        }}>
          <div>
            <div style={{ fontSize:15, fontWeight:700, color:T.textPrimary }}>{event.name}</div>
            <div style={{ display:"flex", gap:6, marginTop:5 }}>
              {steps.map((s,i)=>(
                <div key={i} style={{ display:"flex", alignItems:"center", gap:4 }}>
                  <div style={{
                    width:6, height:6, borderRadius:"50%",
                    background: i<step ? T.emerald : i===step ? T.gold : T.textMuted,
                  }}/>
                  <span style={{ fontSize:9, color: i===step?T.textPrimary:T.textMuted, letterSpacing:"0.06em" }}>
                    {s}
                  </span>
                  {i<steps.length-1 && <span style={{ fontSize:9, color:T.textMuted }}>·</span>}
                </div>
              ))}
            </div>
          </div>
          <button onClick={onClose} style={{
            width:28, height:28, background:T.glass, border:`1px solid ${T.glassBorder}`,
            borderRadius:7, cursor:"pointer", color:T.textSec, fontSize:14,
            display:"flex", alignItems:"center", justifyContent:"center",
          }}>✕</button>
        </div>

        <div style={{ padding:"20px", display:"flex", flexDirection:"column", gap:16 }}>
          {step===0 && (
            <>
              <SLabel>Choose Your Tier</SLabel>
              {tiers.map((tier,i)=>(
                <div key={i} onClick={tier.available>0?()=>setSelectedTier(tier):undefined}
                  style={{
                    ...GLASS, padding:"14px 16px", cursor:tier.available>0?"pointer":"not-allowed",
                    borderColor: selectedTier?.name===tier.name ? event.accentColor : T.glassBorder,
                    background: selectedTier?.name===tier.name ? `${event.accentColor}10` : T.glass,
                    opacity: tier.available===0 ? 0.5 : 1, transition:"all 0.15s",
                    display:"flex", alignItems:"center", gap:12,
                  }}>
                  <div style={{
                    width:20, height:20, borderRadius:"50%", flexShrink:0,
                    background: selectedTier?.name===tier.name ? event.accentColor : "transparent",
                    border:`1.5px solid ${selectedTier?.name===tier.name ? event.accentColor : T.glassBorder}`,
                    display:"flex", alignItems:"center", justifyContent:"center",
                    fontSize:10, color:"#fff",
                  }}>{selectedTier?.name===tier.name&&"✓"}</div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:13, fontWeight:500, color:T.textPrimary }}>{tier.name}</div>
                    <div style={{ fontSize:10, color:T.textMuted, marginTop:2 }}>
                      {tier.available===0 ? "Sold out" : `${tier.available} available`}
                    </div>
                  </div>
                  <div style={{ fontSize:14, fontWeight:600, color:T.textPrimary, ...MONO }}>
                    KES {tier.price.toLocaleString()}
                  </div>
                </div>
              ))}
              {selectedTier && (
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <span style={{ fontSize:12, color:T.textSec }}>Quantity</span>
                  <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                    <Btn variant="ghost" onClick={()=>setQty(q=>Math.max(1,q-1))} style={{ padding:"5px 12px" }}>−</Btn>
                    <span style={{ fontSize:14, fontWeight:600, color:T.textPrimary, ...MONO, minWidth:24, textAlign:"center" }}>{qty}</span>
                    <Btn variant="ghost" onClick={()=>setQty(q=>Math.min(5,q+1))} style={{ padding:"5px 12px" }}>+</Btn>
                  </div>
                </div>
              )}
              <Btn variant="solid" onClick={()=>setStep(1)} disabled={!selectedTier} full>
                Continue to Checkout →
              </Btn>
            </>
          )}

          {step===1 && (
            <>
              <SLabel>Order Summary</SLabel>
              <div style={{ ...GLASS, padding:"14px 16px", display:"flex", flexDirection:"column", gap:10 }}>
                {[
                  [`${selectedTier?.name} × ${qty}`, `KES ${((selectedTier?.price||0)*qty).toLocaleString()}`],
                  ["Service Fee", `KES ${Math.round((selectedTier?.price||0)*qty*0.05).toLocaleString()}`],
                  ["Biometric Binding", "Included"],
                ].map(([k,v])=>(
                  <div key={k} style={{ display:"flex", justifyContent:"space-between" }}>
                    <span style={{ fontSize:12, color:T.textSec }}>{k}</span>
                    <span style={{ fontSize:12, color:T.textPrimary, ...MONO }}>{v}</span>
                  </div>
                ))}
                <Divider/>
                <div style={{ display:"flex", justifyContent:"space-between" }}>
                  <span style={{ fontSize:13, fontWeight:600, color:T.textPrimary }}>Total</span>
                  <span style={{ fontSize:16, fontWeight:700, color:T.emerald, ...MONO }}>
                    KES {Math.round((selectedTier?.price||0)*qty*1.05).toLocaleString()}
                  </span>
                </div>
              </div>
              <div style={{
                padding:"12px 14px", background:T.goldBg, border:`1px solid ${T.goldBorder}`,
                borderRadius:8, fontSize:12, color:T.gold, lineHeight:1.6,
              }}>
                ⚡ After payment, you will be prompted to <strong>register this device</strong> as your ticket key. This is a one-time, 15-second process.
              </div>
              {/* Mock payment fields */}
              <Input label="Card Number" placeholder="•••• •••• •••• ••••" value="" onChange={()=>{}} mono />
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
                <Input label="Expiry" placeholder="MM / YY" value="" onChange={()=>{}} mono />
                <Input label="CVV" placeholder="•••" value="" onChange={()=>{}} mono />
              </div>
              <Btn variant="solid" onClick={startBinding} full style={{ fontSize:14, padding:"14px" }}>
                Pay & Bind Device →
              </Btn>
            </>
          )}

          {step===2 && (
            <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:20, padding:"20px 0" }}>
              <div style={{
                width:80, height:80, borderRadius:20,
                background: bindingDone ? T.emeraldBg : T.glass,
                border:`1.5px solid ${bindingDone ? T.emeraldBorder : T.glassBorder}`,
                display:"flex", alignItems:"center", justifyContent:"center",
                fontSize:32, transition:"all 0.3s",
              }}>
                {bindingDone ? "✓" : "📱"}
              </div>
              <div style={{ textAlign:"center" }}>
                <div style={{ fontSize:15, fontWeight:600, color:T.textPrimary, marginBottom:5 }}>
                  {bindingDone ? "Device Bound Successfully" : "Registering Your Device"}
                </div>
                <div style={{ fontSize:12, color:T.textSec, lineHeight:1.6, maxWidth:300 }}>
                  {bindingDone
                    ? "Your ticket is now permanently linked to this device's hardware UUID and biometric profile."
                    : "We're cryptographically binding this ticket to your device's hardware fingerprint. This takes just a moment."}
                </div>
              </div>
              <div style={{ width:"100%", height:4, borderRadius:2, background:"rgba(255,255,255,0.06)" }}>
                <div style={{
                  height:"100%", borderRadius:2,
                  width:`${bindingProgress}%`,
                  background: bindingProgress<100 ? T.gold : T.emerald,
                  transition:"width 0.04s linear, background 0.3s",
                }}/>
              </div>
              <div style={{ fontSize:11, color:T.textMuted, ...MONO }}>
                {bindingDone ? "100% Complete" : `${bindingProgress}% — Binding hardware UUID…`}
              </div>
              {bindingDone && (
                <Btn variant="emerald" onClick={()=>setStep(3)} full>
                  View My Tickets →
                </Btn>
              )}
            </div>
          )}

          {step===3 && (
            <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:16, padding:"16px 0" }}>
              <div style={{ fontSize:40 }}>🎉</div>
              <div style={{ textAlign:"center" }}>
                <div style={{ fontSize:18, fontWeight:700, color:T.textPrimary, ...DISPLAY }}>You're In!</div>
                <div style={{ fontSize:12, color:T.textSec, marginTop:6, lineHeight:1.7 }}>
                  Your {qty} ticket{qty>1?"s":""} for <strong>{event.name}</strong> are now bound to this device.
                  QR codes will unlock on the day of the event after biometric authentication.
                </div>
              </div>
              <div style={{
                ...GLASS, padding:"12px 16px", width:"100%", display:"flex", flexDirection:"column", gap:6,
                borderColor:T.emeraldBorder, background:T.emeraldBg,
              }}>
                {[
                  ["Ticket ID", `TKT-NX-${Math.random().toString(36).slice(2,7).toUpperCase()}`],
                  ["Device Bound", "This device (current)"],
                  ["Entry Method", "Biometric + TOTP QR"],
                  ["Transfers Remaining", "2 of 2"],
                ].map(([k,v])=>(
                  <div key={k} style={{ display:"flex", justifyContent:"space-between" }}>
                    <span style={{ fontSize:11, color:T.textMuted }}>{k}</span>
                    <span style={{ fontSize:11, color:T.textPrimary, ...MONO }}>{v}</span>
                  </div>
                ))}
              </div>
              <Btn variant="solid" onClick={onClose} full>Go to My Tickets →</Btn>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// MARKETPLACE HERO
// ─────────────────────────────────────────────────────────────────
function MarketplaceHero({ featured, onBuy }) {
  const soldPct = (featured.sold/featured.totalTickets)*100;
  return (
    <div style={{
      position:"relative", borderRadius:16, overflow:"hidden", marginBottom:8,
      height:280,
    }}>
      {/* Deep gradient BG */}
      <div style={{ position:"absolute", inset:0, background:featured.gradient }}/>
      <div style={{
        position:"absolute", inset:0,
        backgroundImage:`radial-gradient(ellipse 100% 80% at 50% 120%, ${featured.accentColor}30, transparent 70%),
          radial-gradient(ellipse 60% 60% at 80% 20%, rgba(255,255,255,0.04), transparent)`,
      }}/>

      {/* Content overlay */}
      <div style={{
        position:"absolute", inset:0,
        background:"linear-gradient(135deg, rgba(10,10,10,0.3) 0%, rgba(10,10,10,0.0) 50%, rgba(10,10,10,0.6) 100%)",
        padding:"28px 32px", display:"flex", flexDirection:"column", justifyContent:"flex-end",
      }}>
        <div style={{ display:"flex", alignItems:"flex-end", justifyContent:"space-between", gap:16 }}>
          <div>
            <div style={{ display:"flex", gap:8, marginBottom:10 }}>
              <Badge variant="success">Featured Event</Badge>
              <Badge variant={featured.category==="Music"?"success":featured.category==="Tech"?"violet":"warning"}>
                {featured.category}
              </Badge>
            </div>
            <div style={{
              fontSize:32, fontWeight:800, color:T.textPrimary, lineHeight:1.15,
              ...DISPLAY, letterSpacing:"-0.03em", marginBottom:8,
              textShadow:"0 2px 20px rgba(0,0,0,0.5)",
            }}>
              {featured.name}
            </div>
            <div style={{ fontSize:13, color:"rgba(240,244,248,0.7)" }}>
              {featured.venue} · {featured.date}
            </div>
            <div style={{ marginTop:10, display:"flex", alignItems:"center", gap:12 }}>
              <div style={{ height:3, width:140, borderRadius:2, background:"rgba(255,255,255,0.12)" }}>
                <div style={{ width:`${soldPct}%`, height:"100%", borderRadius:2, background:featured.accentColor }}/>
              </div>
              <span style={{ fontSize:11, color:"rgba(240,244,248,0.6)", ...MONO }}>
                {featured.totalTickets-featured.sold} tickets left
              </span>
            </div>
          </div>
          <div style={{
            ...GLASS, padding:"18px 22px", borderRadius:12, flexShrink:0, textAlign:"center",
            borderColor:`${featured.accentColor}33`, minWidth:160,
          }}>
            <div style={{ fontSize:10, color:T.textMuted, marginBottom:4, letterSpacing:"0.1em" }}>From</div>
            <div style={{ fontSize:26, fontWeight:700, color:T.textPrimary, ...MONO }}>
              KES {featured.price.toLocaleString()}
            </div>
            <Btn variant="solid" onClick={()=>onBuy(featured)}
              style={{ width:"100%", marginTop:12, fontSize:13, padding:"10px" }}>
              Buy Now →
            </Btn>
            <div style={{ marginTop:8, fontSize:10, color:T.textMuted, display:"flex", alignItems:"center", justifyContent:"center", gap:4 }}>
              <span style={{ color:T.emerald }}>✓</span> Hardware-bound security
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// FILTER BAR
// ─────────────────────────────────────────────────────────────────
function FilterBar({ active, onSelect, search, onSearch }) {
  const [focused,setFocused]=useState(false);
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:10, marginBottom:4 }}>
      {/* Search */}
      <div style={{
        display:"flex", alignItems:"center", gap:10, padding:"10px 14px",
        background:T.glass, border:`1px solid ${focused ? T.glassHover : T.glassBorder}`,
        borderRadius:10, transition:"border-color 0.15s",
      }}>
        <span style={{ color:T.textMuted, fontSize:16 }}>⌕</span>
        <input
          value={search} onChange={e=>onSearch(e.target.value)}
          onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
          placeholder="Search events, venues, artists…"
          style={{
            flex:1, background:"transparent", border:"none", outline:"none",
            fontSize:13, color:T.textPrimary,
            fontFamily:"'Cabinet Grotesk','Syne',sans-serif",
          }}
        />
        <kbd style={{
          background:T.surface2, border:`1px solid ${T.glassBorder}`,
          borderRadius:5, padding:"2px 7px", fontSize:10, color:T.textMuted, ...MONO,
        }}>⌘K</kbd>
      </div>

      {/* Category pills */}
      <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
        {CATEGORIES.map(cat=>(
          <button key={cat} onClick={()=>onSelect(cat)} style={{
            padding:"5px 14px", borderRadius:20,
            background: active===cat ? T.emeraldBg : T.glass,
            border:`1px solid ${active===cat ? T.emeraldBorder : T.glassBorder}`,
            color: active===cat ? T.emerald : T.textSec,
            fontSize:12, fontWeight:active===cat?600:400, cursor:"pointer",
            fontFamily:"'Cabinet Grotesk',sans-serif", transition:"all 0.15s",
          }}>{cat}</button>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// MARKETPLACE VIEW
// ─────────────────────────────────────────────────────────────────
function MarketplaceView() {
  const [category,setCategory]=useState("All");
  const [search,setSearch]=useState("");
  const [buyingEvent,setBuyingEvent]=useState(null);

  const filtered = EVENTS.filter(ev=>{
    const matchCat = category==="All" || ev.category===category;
    const matchSearch = !search || ev.name.toLowerCase().includes(search.toLowerCase()) ||
      ev.venue.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <>
      {buyingEvent && <PurchaseModal event={buyingEvent} onClose={()=>setBuyingEvent(null)} />}
      <div style={{ display:"flex", flexDirection:"column", gap:20 }}>
        <MarketplaceHero featured={EVENTS[0]} onBuy={setBuyingEvent} />
        <FilterBar active={category} onSelect={setCategory} search={search} onSearch={setSearch} />

        {filtered.length===0 ? (
          <div style={{
            ...GLASS, padding:"40px", textAlign:"center",
            color:T.textMuted, fontSize:13,
          }}>
            No events match your search. Try a different filter.
          </div>
        ) : (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(260px, 1fr))", gap:12 }}>
            {filtered.map(ev=>(
              <EventCard key={ev.id} event={ev} onBuy={setBuyingEvent} />
            ))}
          </div>
        )}

        {/* Trust bar */}
        <div style={{
          ...GLASS, padding:"16px 20px",
          display:"flex", alignItems:"center", justifyContent:"space-around", gap:12, flexWrap:"wrap",
          borderColor:T.emeraldBorder,
        }}>
          {[
            { icon:"🔐", label:"Hardware-Bound", desc:"Every ticket cryptographically linked" },
            { icon:"👆", label:"Biometric Entry", desc:"Your fingerprint is your pass" },
            { icon:"🔄", label:"Safe Transfers", desc:"2-transfer limit with full audit trail" },
            { icon:"🛡", label:"Agent Backed", desc:"24/7 manual verification team" },
          ].map(item=>(
            <div key={item.label} style={{ display:"flex", alignItems:"center", gap:10, minWidth:160 }}>
              <span style={{ fontSize:20 }}>{item.icon}</span>
              <div>
                <div style={{ fontSize:12, fontWeight:600, color:T.textPrimary }}>{item.label}</div>
                <div style={{ fontSize:10, color:T.textMuted }}>{item.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────
// ORGANIZER PORTAL VIEW
// ─────────────────────────────────────────────────────────────────
function OrganizerPortal() {
  const [orgTab, setOrgTab] = useState("stats"); // stats | create | profile
  const [submitted, setSubmitted] = useState(false);

  const tabs = [
    { id:"stats", label:"Analytics" },
    { id:"create", label:"+ List Event" },
    { id:"profile", label:"Profile" },
  ];

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
      {/* Organizer sub-nav */}
      <div style={{ display:"flex", gap:2, background:T.surface, borderRadius:10, padding:3 }}>
        {tabs.map(t=>(
          <button key={t.id} onClick={()=>{setOrgTab(t.id);setSubmitted(false);}} style={{
            flex:1, padding:"7px 0", borderRadius:8, border:"none", cursor:"pointer",
            fontSize:12, fontWeight:500, fontFamily:"'Cabinet Grotesk',sans-serif",
            background: orgTab===t.id ? T.surface3 : "transparent",
            color: orgTab===t.id ? T.textPrimary : T.textSec,
            transition:"all 0.15s",
          }}>{t.label}</button>
        ))}
      </div>

      {orgTab==="stats" && <OrganizerStats />}

      {orgTab==="create" && (
        submitted ? (
          <div style={{ ...GLASS, padding:"40px", textAlign:"center", display:"flex", flexDirection:"column", alignItems:"center", gap:16 }}>
            <div style={{ fontSize:40 }}>🚀</div>
            <div style={{ fontSize:18, fontWeight:700, color:T.textPrimary, ...DISPLAY }}>Event Submitted!</div>
            <div style={{ fontSize:13, color:T.textSec, maxWidth:340, lineHeight:1.7 }}>
              Your event has entered the Agent Review Queue. You'll receive a notification once approved — typically within 2–4 hours.
            </div>
            <Badge variant="warning">Pending Agent Review</Badge>
            <Btn variant="ghost" onClick={()=>{setSubmitted(false);}}>Submit Another Event</Btn>
          </div>
        ) : (
          <EventCreationStepper onComplete={()=>setSubmitted(true)} />
        )
      )}

      {orgTab==="profile" && (
        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
          <div style={{ ...GLASS, padding:"20px", display:"flex", gap:16, alignItems:"center" }}>
            <div style={{
              width:56, height:56, borderRadius:14, background:T.emeraldBg,
              border:`1px solid ${T.emeraldBorder}`, display:"flex", alignItems:"center",
              justifyContent:"center", fontSize:22, fontWeight:700, color:T.emerald, flexShrink:0,
            }}>AL</div>
            <div>
              <div style={{ fontSize:16, fontWeight:700, color:T.textPrimary }}>Apex Live Events Ltd.</div>
              <div style={{ fontSize:11, color:T.textSec, marginTop:3 }}>apex@liveevents.co.ke · +254 700 000 001</div>
              <div style={{ display:"flex", gap:8, marginTop:8 }}>
                <Badge variant="success">✓ KYC Verified</Badge>
                <Badge variant="success">Organizer Tier 2</Badge>
              </div>
            </div>
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
            {[
              { label:"Account Since", value:"Jan 2024" },
              { label:"Events Hosted", value:"12" },
              { label:"Total Revenue", value:"KES 14.8M" },
              { label:"Rating", value:"4.9 / 5.0" },
            ].map(row=>(
              <div key={row.label} style={{ ...GLASS, padding:"14px 16px" }}>
                <SLabel style={{ marginBottom:5 }}>{row.label}</SLabel>
                <div style={{ fontSize:18, fontWeight:700, color:T.textPrimary, ...MONO }}>{row.value}</div>
              </div>
            ))}
          </div>

          <div style={{ ...GLASS, padding:"14px 16px", borderColor:T.goldBorder, background:T.goldBg }}>
            <div style={{ fontSize:12, color:T.gold, lineHeight:1.7 }}>
              ⚡ <strong>Tier 2 Status</strong> — You can list up to 20 events simultaneously and host up to 50,000 attendees per event.
              Upgrade to Tier 3 for unlimited capacity.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// ROOT — ZONE SWITCHER
// ─────────────────────────────────────────────────────────────────
export default function NexusMarketplace() {
  const [zone, setZone] = useState("market"); // market | organizer
  const [transitioning, setTransitioning] = useState(false);

  const switchZone = useCallback((z) => {
    if(z===zone) return;
    setTransitioning(true);
    setTimeout(()=>{ setZone(z); setTransitioning(false); }, 180);
  }, [zone]);

  useEffect(()=>{
    const h = (e) => {
      if((e.metaKey||e.ctrlKey)&&e.key==="k") e.preventDefault();
    };
    window.addEventListener("keydown",h);
    return ()=>window.removeEventListener("keydown",h);
  },[]);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cabinet+Grotesk:wght@400;500;700;800;900&family=JetBrains+Mono:wght@400;500;600&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        body{background:#0A0A0A;}
        .glass-panel{
          background:rgba(255,255,255,0.04);
          border:1px solid rgba(255,255,255,0.08);
          backdrop-filter:blur(35px);
          -webkit-backdrop-filter:blur(35px);
          border-radius:12px;
        }
        ::-webkit-scrollbar{width:4px;}
        ::-webkit-scrollbar-thumb{background:#252c35;border-radius:4px;}
        ::-webkit-scrollbar-track{background:transparent;}
        input[type=date]::-webkit-calendar-picker-indicator{filter:invert(0.4);}
        select option{background:#1d2229;color:#F0F4F8;}
      `}</style>

      <div style={{ minHeight:"100vh", background:T.obsidian, color:T.textPrimary,
        fontFamily:"'Cabinet Grotesk','Syne',sans-serif" }}>

        {/* Global Nav */}
        <div style={{
          position:"sticky", top:0, zIndex:80,
          background:"rgba(17,18,20,0.95)", backdropFilter:"blur(20px)",
          borderBottom:`1px solid ${T.glassBorder}`,
          padding:"0 24px", height:54,
          display:"flex", alignItems:"center", justifyContent:"space-between",
        }}>
          <div style={{ display:"flex", alignItems:"center", gap:16 }}>
            {/* Logo */}
            <div style={{ display:"flex", alignItems:"center", gap:1 }}>
              <span style={{ fontSize:17, fontWeight:900, color:T.textPrimary, letterSpacing:"-0.04em" }}>NEXUS</span>
              <span style={{ fontSize:17, fontWeight:900, color:T.emerald, letterSpacing:"-0.04em" }}>·</span>
              <span style={{ fontSize:17, fontWeight:900, color:T.textPrimary, letterSpacing:"-0.04em" }}>SECURE</span>
            </div>
            <div style={{ width:1, height:18, background:T.glassBorder }}/>

            {/* Zone switcher */}
            <div style={{ display:"flex", gap:2, background:T.surface, borderRadius:8, padding:3 }}>
              {[
                { id:"market", label:"Discover" },
                { id:"organizer", label:"Organizer Portal" },
              ].map(z=>(
                <button key={z.id} onClick={()=>switchZone(z.id)} style={{
                  padding:"4px 14px", borderRadius:6, border:"none", cursor:"pointer",
                  fontSize:12, fontWeight:500, fontFamily:"'Cabinet Grotesk',sans-serif",
                  background: zone===z.id ? (z.id==="market" ? T.emeraldBg : T.violetBg) : "transparent",
                  color: zone===z.id ? (z.id==="market" ? T.emerald : T.violet) : T.textSec,
                  borderColor: zone===z.id ? (z.id==="market" ? T.emeraldBorder : T.violetBorder) : "transparent",
                  borderWidth: 1, borderStyle:"solid",
                  transition:"all 0.15s",
                }}>{z.label}</button>
              ))}
            </div>
          </div>

          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <div style={{
              padding:"4px 12px", background:T.glass, border:`1px solid ${T.glassBorder}`,
              borderRadius:7, fontSize:11, color:T.textMuted, display:"flex", alignItems:"center", gap:6,
            }}>
              <span>Search</span>
              <kbd style={{ background:T.surface2, border:`1px solid ${T.glassBorder}`,
                borderRadius:4, padding:"1px 5px", fontSize:9, ...MONO }}>⌘K</kbd>
            </div>
            <div style={{
              width:30, height:30, borderRadius:8, background:T.emeraldBg,
              border:`1px solid ${T.emeraldBorder}`, display:"flex", alignItems:"center",
              justifyContent:"center", fontSize:12, fontWeight:700, color:T.emerald, cursor:"pointer",
            }}>AL</div>
          </div>
        </div>

        {/* Page Content with fade transition */}
        <div style={{
          maxWidth:900, margin:"0 auto", padding:"28px 20px",
          opacity: transitioning ? 0 : 1,
          transform: transitioning ? "translateY(6px)" : "translateY(0)",
          transition:"opacity 0.18s ease, transform 0.18s ease",
        }}>
          {/* Zone header */}
          <div style={{ marginBottom:22 }}>
            {zone==="market" ? (
              <div>
                <div style={{ fontSize:28, fontWeight:900, color:T.textPrimary, letterSpacing:"-0.03em", ...DISPLAY }}>
                  Discover Events
                </div>
                <div style={{ fontSize:13, color:T.textSec, marginTop:4 }}>
                  Every ticket is hardware-bound and biometrically secured.
                </div>
              </div>
            ) : (
              <div>
                <div style={{ fontSize:28, fontWeight:900, color:T.textPrimary, letterSpacing:"-0.03em", ...DISPLAY }}>
                  Organizer Portal
                </div>
                <div style={{ fontSize:13, color:T.textSec, marginTop:4 }}>
                  Apex Live Events Ltd. · <span style={{ color:T.emerald }}>Verified Partner</span>
                </div>
              </div>
            )}
          </div>

          {zone==="market" && <MarketplaceView />}
          {zone==="organizer" && <OrganizerPortal />}
        </div>
      </div>
    </>
  );
}
