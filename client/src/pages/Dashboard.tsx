import { useEffect, useState } from "react";

import { getTimeline } from "../services/timelineService";import {
  getIncidents,
  updateIncidentStatus,
} from "../services/incidentService";
import IncidentMap from "../components/IncidentMap";
import {
  useNavigate,
  Link,
} from "react-router-dom";
import {
  getDashboardStats
} from "../services/dashboardService";
import { io } from "socket.io-client";
const socket = io("http://localhost:5000");
/* ─────────────────────────────────────────────
   Injected global styles (animations + fonts)
───────────────────────────────────────────── */
const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap');

    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: 'Inter', system-ui, sans-serif;
      background: #080E1F;
      color: #E2E8F0;
    }

    /* Scrollbar */
    ::-webkit-scrollbar { width: 6px; }
    ::-webkit-scrollbar-track { background: #0F1629; }
    ::-webkit-scrollbar-thumb { background: #1E2D52; border-radius: 4px; }

    /* Sidebar nav item */
    .nav-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 11px 16px;
      border-radius: 10px;
      color: #94A3B8;
      text-decoration: none;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.2s, color 0.2s, transform 0.15s;
      position: relative;
      overflow: hidden;
      border: none;
      background: transparent;
      width: 100%;
      text-align: left;
    }
    .nav-item:hover {
      background: rgba(59,130,246,0.1);
      color: #60A5FA;
      transform: translateX(3px);
    }
    .nav-item.active {
      background: rgba(59,130,246,0.15);
      color: #3B82F6;
      font-weight: 600;
    }
    .nav-item::after {
      content: '';
      position: absolute;
      left: 0; top: 50%;
      transform: translateY(-50%) scaleY(0);
      width: 3px; height: 70%;
      background: #3B82F6;
      border-radius: 0 3px 3px 0;
      transition: transform 0.2s;
    }
    .nav-item.active::after,
    .nav-item:hover::after { transform: translateY(-50%) scaleY(1); }

    /* Stat card hover */
    .stat-card {
      transition: transform 0.2s, box-shadow 0.2s;
    }
    .stat-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 16px 40px rgba(0,0,0,0.4);
    }

    /* Incident card */
    .incident-card {
      transition: transform 0.2s, box-shadow 0.2s;
    }
    .incident-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 12px 32px rgba(0,0,0,0.4);
    }

    /* Animated primary button */
    .btn-primary {
      position: relative;
      overflow: hidden;
      background: linear-gradient(135deg, #1D4ED8, #3B82F6);
      color: white;
      border: none;
      padding: 10px 20px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.15s, box-shadow 0.15s;
      font-family: 'Inter', system-ui, sans-serif;
    }
    .btn-primary:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(59,130,246,0.4);
    }
    .btn-primary:active { transform: translateY(0); }
    .btn-primary::after {
      content: '';
      position: absolute;
      top: 50%; left: 50%;
      width: 0; height: 0;
      background: rgba(255,255,255,0.2);
      border-radius: 50%;
      transform: translate(-50%,-50%);
      transition: width 0.4s, height 0.4s, opacity 0.4s;
      opacity: 0;
    }
    .btn-primary:active::after {
      width: 200px; height: 200px; opacity: 0;
    }

    /* Danger button */
    .btn-danger {
      position: relative;
      overflow: hidden;
      background: transparent;
      color: #F87171;
      border: 1px solid #F87171;
      padding: 9px 18px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.2s, transform 0.15s, box-shadow 0.15s;
      font-family: 'Inter', system-ui, sans-serif;
    }
    .btn-danger:hover {
      background: rgba(239,68,68,0.12);
      transform: translateY(-2px);
      box-shadow: 0 4px 16px rgba(239,68,68,0.25);
    }

    /* Save note button */
    .btn-save {
      background: linear-gradient(135deg, #064E3B, #10B981);
      color: white;
      border: none;
      padding: 8px 16px;
      border-radius: 7px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: transform 0.15s, box-shadow 0.15s, opacity 0.15s;
      font-family: 'Inter', system-ui, sans-serif;
      margin-top: 8px;
    }
    .btn-save:hover {
      transform: translateY(-2px);
      box-shadow: 0 4px 16px rgba(16,185,129,0.35);
    }

    /* Status badge pulse for pending */
    @keyframes pulse-amber {
      0%, 100% { box-shadow: 0 0 0 0 rgba(245,158,11,0.4); }
      50% { box-shadow: 0 0 0 6px rgba(245,158,11,0); }
    }
    .badge-pending { animation: pulse-amber 2s infinite; }

    /* Select */
    .status-select {
      appearance: none;
      background: #0F1629;
      border: 1px solid #1E2D52;
      color: #E2E8F0;
      padding: 8px 36px 8px 12px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      outline: none;
      font-family: 'Inter', system-ui, sans-serif;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%2394A3B8' d='M6 8L1 3h10z'/%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: right 12px center;
      transition: border-color 0.2s, box-shadow 0.2s;
    }
    .status-select:hover { border-color: #3B82F6; }
    .status-select:focus { border-color: #3B82F6; box-shadow: 0 0 0 3px rgba(59,130,246,0.2); }

    /* Textarea */
    .note-textarea {
      width: 100%;
      background: #0F1629;
      border: 1px solid #1E2D52;
      color: #E2E8F0;
      padding: 10px 12px;
      border-radius: 8px;
      font-size: 13px;
      font-family: 'Inter', system-ui, sans-serif;
      resize: vertical;
      outline: none;
      transition: border-color 0.2s, box-shadow 0.2s;
      min-height: 80px;
    }
    .note-textarea:focus {
      border-color: #3B82F6;
      box-shadow: 0 0 0 3px rgba(59,130,246,0.15);
    }
    .note-textarea::placeholder { color: #475569; }

    /* Map container */
    .map-container {
      border-radius: 14px;
      overflow: hidden;
      border: 1px solid #1E2D52;
      box-shadow: 0 8px 32px rgba(0,0,0,0.3);
    }

    /* Divider */
    .divider {
      border: none;
      border-top: 1px solid #1E2D52;
      margin: 6px 0;
    }

    /* Fade-in animation for content */
    @keyframes fadeInUp {
      from { opacity: 0; transform: translateY(12px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .fade-in { animation: fadeInUp 0.35s ease forwards; }

    /* Responsive */
    @media (max-width: 768px) {
      .sidebar { width: 64px !important; }
      .sidebar .nav-label { display: none; }
      .sidebar .brand-text { display: none; }
      .main-content { margin-left: 64px !important; }
    }
  `}</style>
);

/* ─────────────────────────────────────────────
   Status helpers
───────────────────────────────────────────── */
const STATUS_CONFIG: Record<string, { color: string; bg: string; border: string; label: string; icon: string }> = {
  pending: {
    color: "#F59E0B",
    bg: "rgba(245,158,11,0.12)",
    border: "rgba(245,158,11,0.4)",
    label: "Pending",
    icon: "⏳",
  },
  responding: {
    color: "#06B6D4",
    bg: "rgba(6,182,212,0.12)",
    border: "rgba(6,182,212,0.4)",
    label: "Responding",
    icon: "🚨",
  },
  resolved: {
    color: "#10B981",
    bg: "rgba(16,185,129,0.12)",
    border: "rgba(16,185,129,0.4)",
    label: "Resolved",
    icon: "✅",
  },
};

const DISASTER_ICONS: Record<string, string> = {
  flood: "🌊", fire: "🔥", earthquake: "🌍", cyclone: "🌀",
  landslide: "⛰️", drought: "☀️", tsunami: "🌊", storm: "⛈️",
};

const getDisasterIcon = (type: string) =>
  DISASTER_ICONS[type?.toLowerCase()] ?? "⚠️";

/* ─────────────────────────────────────────────
   Sidebar
───────────────────────────────────────────── */
const Sidebar = ({ onLogout }: { onLogout: () => void }) => {
  const currentPath = window.location.pathname;

  return (
    <aside
      className="sidebar"
      style={{
        position: "fixed",
        left: 0, top: 0,
        width: 220,
        height: "100vh",
        background: "#0F1629",
        borderRight: "1px solid #1E2D52",
        display: "flex",
        flexDirection: "column",
        zIndex: 100,
        padding: "0 12px",
      }}
    >
      {/* Brand */}
      <div style={{ padding: "24px 8px 20px", borderBottom: "1px solid #1E2D52" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 36, height: 36,
            background: "linear-gradient(135deg, #1D4ED8, #3B82F6)",
            borderRadius: 9,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 18, flexShrink: 0,
            boxShadow: "0 4px 12px rgba(59,130,246,0.4)",
          }}>🛡️</div>
          <div className="brand-text">
            <div style={{ fontWeight: 800, fontSize: 16, letterSpacing: "0.05em", color: "#F1F5F9" }}>AERIS</div>
            <div style={{ fontSize: 10, color: "#475569", fontWeight: 500, letterSpacing: "0.08em", textTransform: "uppercase" }}>Emergency Response</div>
          </div>
        </div>
      </div>

      {/* Live indicator */}
      <div style={{ padding: "12px 8px", borderBottom: "1px solid #1E2D52" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{
            width: 8, height: 8, borderRadius: "50%",
            background: "#10B981",
            boxShadow: "0 0 0 3px rgba(16,185,129,0.25)",
            display: "inline-block",
            animation: "pulse-amber 2s infinite",
          }} />
          <span style={{ fontSize: 11, color: "#64748B", fontWeight: 500 }}>LIVE — AUTO REFRESH 10s</span>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, paddingTop: 12 }}>
        <div style={{ fontSize: 10, color: "#334155", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", padding: "4px 8px 8px" }}>Operations</div>
        <Link to="/dashboard" className={`nav-item${currentPath === "/dashboard" ? " active" : ""}`}>
          <span>📊</span><span className="nav-label">Dashboard</span>
        </Link>
        <Link to="/authorities" className={`nav-item${currentPath === "/authorities" ? " active" : ""}`}>
          <span>👮</span><span className="nav-label">Authorities</span>
        </Link>
      </nav>

      {/* Bottom: logout */}
      <div style={{ padding: "12px 0 20px", borderTop: "1px solid #1E2D52" }}>
        <button onClick={onLogout} className="nav-item btn-danger" style={{
          width: "100%", color: "#F87171",
          border: "none", background: "transparent",
          transition: "background 0.2s, color 0.2s, transform 0.15s",
        }}>
          <span>🚪</span><span className="nav-label">Logout</span>
        </button>
      </div>
    </aside>
  );
};

/* ─────────────────────────────────────────────
   Stat card
───────────────────────────────────────────── */
const StatCard = ({
  label, value, accent, icon, sub,
}: { label: string; value: number; accent: string; icon: string; sub?: string }) => (
  <div
    className="stat-card"
    style={{
      background: "#161E3A",
      border: `1px solid ${accent}33`,
      borderRadius: 14,
      padding: "20px 24px",
      flex: "1 1 160px",
      minWidth: 140,
      position: "relative",
      overflow: "hidden",
    }}
  >
    {/* Glow blob */}
    <div style={{
      position: "absolute", top: -24, right: -24,
      width: 80, height: 80,
      background: accent,
      opacity: 0.08,
      borderRadius: "50%",
      filter: "blur(20px)",
    }} />
    <div style={{ fontSize: 22, marginBottom: 8 }}>{icon}</div>
    <div style={{ fontSize: 32, fontWeight: 800, color: accent, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{value}</div>
    <div style={{ fontSize: 12, color: "#64748B", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", marginTop: 4 }}>{label}</div>
    {sub && <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>{sub}</div>}
  </div>
);

/* ─────────────────────────────────────────────
   Status badge
───────────────────────────────────────────── */
const StatusBadge = ({ status }: { status: string }) => {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;
  return (
    <span
      className={status === "pending" ? "badge-pending" : ""}
      style={{
        display: "inline-flex", alignItems: "center", gap: 5,
        background: cfg.bg,
        border: `1px solid ${cfg.border}`,
        color: cfg.color,
        borderRadius: 20,
        padding: "3px 10px",
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: "0.06em",
        textTransform: "uppercase",
      }}
    >
      {cfg.icon} {cfg.label}
    </span>
  );
};

/* ─────────────────────────────────────────────
   Incident card
───────────────────────────────────────────── */
const IncidentCard = ({
  incident,
  timeline,
  noteValue,
  onNoteChange,
  onStatusChange,
}: {
  incident: any;
  timeline: any[];
  noteValue: string;
  onNoteChange: (v: string) => void;
  onStatusChange: (id: string, status: string, note?: string) => void;
}) => {
  const cfg = STATUS_CONFIG[incident.status] ?? STATUS_CONFIG.pending;

  return (
    <div
      className="incident-card fade-in"
      style={{
        background: "#161E3A",
        borderRadius: 14,
        border: "1px solid #1E2D52",
        borderLeft: `3px solid ${cfg.color}`,
        overflow: "hidden",
      }}
    >
      {/* Card header */}
      <div style={{
        padding: "16px 20px",
        background: "rgba(15,22,41,0.6)",
        borderBottom: "1px solid #1E2D52",
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 22 }}>{getDisasterIcon(incident.disasterType)}</span>
          <div>
            <div style={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 13, fontWeight: 600,
              color: "#60A5FA", letterSpacing: "0.05em",
            }}>
              {incident.incidentId}
            </div>
            <div style={{ fontSize: 13, color: "#CBD5E1", fontWeight: 500, textTransform: "capitalize" }}>
              {incident.disasterType}
            </div>
          </div>
        </div>
        <StatusBadge status={incident.status} />
        <div
  style={{
    background:
      incident.priorityScore >= 90
        ? "#DC2626"
        : incident.priorityScore >= 70
        ? "#EA580C"
        : incident.priorityScore >= 50
        ? "#CA8A04"
        : "#16A34A",

    color: "white",
    padding: "4px 10px",
    borderRadius: "999px",
    fontSize: "12px",
    fontWeight: "bold",
  }}
>
  🔥 Priority: {incident.priorityScore}
</div>
      </div>

      {/* Card body */}
      <div style={{ padding: "16px 20px" }}>
        {/* Description */}
        <p style={{ fontSize: 13, color: "#94A3B8", lineHeight: 1.6, marginBottom: 16 }}>
          {incident.description}
        </p>
        {/* 🤖 AI Summary */}
{incident.aiSummary && (
  <div
    style={{
      marginBottom: "12px",
      padding: "12px",
      background: "#0F172A",
      borderRadius: "10px",
      border: "1px solid #334155",
    }}
  >
    <strong
      style={{
        color: "#60A5FA",
      }}
    >
      🤖 AI Summary
    </strong>

    <p
      style={{
        marginTop: "8px",
        color: "#CBD5E1",
        whiteSpace: "pre-line",
      }}
    >
      {incident.aiSummary}
    </p>
  </div>
)}{incident.verification && (
  <div
    style={{
      marginBottom: "12px",
      padding: "8px",
      borderRadius: "8px",
      background:
        incident.verification.verified
          ? "#14532D"
          : "#7F1D1D",
      color: "white",
    }}
  >
    🤖 Verification:
    {" "}
    {incident.verification.verified
      ? "Verified"
      : "Suspicious"}
    {" "}
    ({incident.verification.confidence}%)
  </div>
)}
        {incident.reportCount && (
  <div
    style={{
      marginBottom: "12px",
      padding: "8px",
      background: "#7C2D12",
      borderRadius: "8px",
      color: "white",
      fontWeight: "bold",
    }}
  >
    👥 Reports Received: {incident.reportCount}
  </div>
)}
        {/* 🤖 AI Recommended Resources */}
{incident.recommendedResources?.length > 0 && (
  <div
    style={{
      marginBottom: 16,
      padding: "12px",
      background: "#1E293B",
      borderRadius: "10px",
      border: "1px solid #334155",
    }}
  >
    <strong
      style={{
        color: "#60A5FA",
      }}
    >
      🤖 AI Recommended Resources
    </strong>
{incident.dispatchAuthorities?.length > 0 && (
  <div
    style={{
      marginBottom: 16,
      padding: "12px",
      background: "#0F172A",
      borderRadius: "10px",
      border: "1px solid #334155",
    }}
  >
    <strong style={{ color: "#F97316" }}>
      🚨 Dispatch Recommendation
    </strong>

    <div
      style={{
        marginTop: 8,
        color:
          incident.dispatchPriority === "CRITICAL"
            ? "#EF4444"
            : incident.dispatchPriority === "HIGH"
            ? "#F97316"
            : incident.dispatchPriority === "MEDIUM"
            ? "#EAB308"
            : "#22C55E",
        fontWeight: "bold",
      }}
    >
      Priority: {incident.dispatchPriority}
    </div>

    <ul
      style={{
        marginTop: 8,
        paddingLeft: 20,
      }}
    >
      {incident.dispatchAuthorities.map(
        (authority: string, index: number) => (
          <li key={index}>
            ✅ {authority}
          </li>
        )
      )}
    </ul>
  </div>
)}
    <ul
  style={{
    marginTop: "8px",
    paddingLeft: "20px",
    textAlign: "left",
  }}
>
      {incident.recommendedResources.map(
        (
          resource: string,
          index: number
        ) => (
          <li
  key={index}
  style={{
    marginBottom: "6px",
  }}
>
            {resource}
          </li>
        )
      )}
    </ul>
  </div>
)}
{incident.dispatchAuthorities?.length > 0 && (
  <div
    style={{
      marginBottom: 16,
      padding: "12px",
      background: "#0F172A",
      borderRadius: "10px",
      border: "1px solid #334155",
    }}
  >
    <strong
      style={{
        color: "#F97316",
        fontSize: "16px",
      }}
    >
      🚨 Dispatch Recommendation
    </strong>

    <div
      style={{
        marginTop: 10,
        fontWeight: "bold",
        color:
          incident.dispatchPriority === "CRITICAL"
            ? "#EF4444"
            : incident.dispatchPriority === "HIGH"
            ? "#F97316"
            : incident.dispatchPriority === "MEDIUM"
            ? "#EAB308"
            : "#22C55E",
      }}
    >
      Priority: {incident.dispatchPriority}
    </div>

    <div style={{ marginTop: 10 }}>
      {incident.dispatchAuthorities.map(
        (authority: string, index: number) => (
          <div key={index}>
            ✅ {authority}
          </div>
        )
      )}
    </div>
  </div>
)}
<div
  style={{
    marginTop: "15px",
    padding: "12px",
    border: "1px solid #334155",
    borderRadius: "10px",
    background: "#0F172A",
  }}
>
  <h4 style={{ color: "#38BDF8" }}>
    📍 Nearest Emergency Resources
  </h4>

  <p>
    🏥 <strong>Hospital:</strong>{" "}
    {incident.nearestHospital
      ? `${incident.nearestHospital.name} (${incident.nearestHospital.distance} km)`
      : "Not Available"}
  </p>

  <p>
    🚒 <strong>Fire Station:</strong>{" "}
    {incident.nearestFireStation
      ? `${incident.nearestFireStation.name} (${incident.nearestFireStation.distance} km)`
      : "Not Available"}
  </p>

  <p>
    👮 <strong>Police Station:</strong>{" "}
    {incident.nearestPoliceStation
      ? `${incident.nearestPoliceStation.name} (${incident.nearestPoliceStation.distance} km)`
      : "Not Available"}
  </p>

  <p>
    🏫 <strong>Shelter:</strong>{" "}
    {incident.nearestShelter
      ? `${incident.nearestShelter.name} (${incident.nearestShelter.distance} km)`
      : "Not Available"}
  </p>
</div>

        {/* Incident Timeline */}

<div
  style={{
    marginTop: 20,
    padding: 16,
    background: "#111827",
    borderRadius: 10,
    border: "1px solid #334155",
  }}
>
  <h4
    style={{
      color: "#38BDF8",
      marginBottom: 12,
    }}
  >
    🕒 Incident Timeline
  </h4>

  {timeline.length === 0 ? (
    <p style={{ color: "#94A3B8" }}>
      No timeline available.
    </p>
  ) : (
    timeline.map((event: any) => (
      <div
        key={event._id}
        style={{
          marginBottom: 14,
          paddingBottom: 10,
          borderBottom:
            "1px solid #334155",
        }}
      >
        <strong
          style={{
            color: "#22C55E",
          }}
        >
          {event.title}
        </strong>

        <p
          style={{
            color: "#CBD5E1",
            marginTop: 4,
          }}
        >
          {event.description}
        </p>

        <small
          style={{
            color: "#94A3B8",
          }}
        >
          {new Date(
            event.createdAt
          ).toLocaleString()}
        </small>
      </div>
    ))
  )}
</div>

        {/* Meta grid */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
          gap: "10px 20px",
          marginBottom: 16,
        }}>
          <MetaItem icon="👤" label="Assigned To" value={incident.assignedTo || "Unassigned"} muted={!incident.assignedTo} />
          <MetaItem icon="✏️" label="Updated By" value={incident.updatedBy || "Unknown"} muted={!incident.updatedBy} />
          <MetaItem
  icon="📍"
  label="Location"
  value={
    incident.locationName ||
    `${incident.latitude.toFixed(5)}, ${incident.longitude.toFixed(5)}`
  }
/>
          <MetaItem icon="🕒" label="Reported" value={new Date(incident.createdAt).toLocaleString()} />
        </div>

        <hr className="divider" />

        {/* Controls */}
        <div style={{ marginTop: 14, display: "flex", gap: 16, flexWrap: "wrap" }}>
          {/* Status selector */}
          <div style={{ flex: "0 0 auto" }}>
            <label style={{ fontSize: 11, color: "#64748B", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", display: "block", marginBottom: 5 }}>
              Update Status
            </label>
            <select
              className="status-select"
              value={incident.status}
              onChange={(e) => onStatusChange(incident._id, e.target.value, noteValue)}
            >
              <option value="pending">⏳ Pending</option>
              <option value="responding">🚨 Responding</option>
              <option value="resolved">✅ Resolved</option>
            </select>
          </div>

          {/* Note */}
          <div style={{ flex: "1 1 240px" }}>
            <label style={{ fontSize: 11, color: "#64748B", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", display: "block", marginBottom: 5 }}>
              Authority Note
            </label>
            <textarea
              className="note-textarea"
              placeholder="Add an operational note for field officers…"
              value={noteValue}
              onChange={(e) => onNoteChange(e.target.value)}
            />
            <button
              className="btn-save"
              onClick={() => onStatusChange(incident._id, incident.status, noteValue)}
            >
              💾 Save Note
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────
   MetaItem helper
───────────────────────────────────────────── */
const MetaItem = ({ icon, label, value, muted, mono }: {
  icon: string; label: string; value: string; muted?: boolean; mono?: boolean;
}) => (
  <div>
    <div style={{ fontSize: 10, color: "#475569", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 2 }}>
      {icon} {label}
    </div>
    <div style={{
      fontSize: 12,
      color: muted ? "#475569" : "#CBD5E1",
      fontFamily: mono ? "'JetBrains Mono', monospace" : undefined,
      fontStyle: muted ? "italic" : undefined,
    }}>
      {value}
    </div>
  </div>
);

/* ─────────────────────────────────────────────
   Main Dashboard
───────────────────────────────────────────── */
const Dashboard = () => {
  const [incidents, setIncidents] = useState<any[]>([]);
  const [hotspots, setHotspots] =
  useState<any[]>([]);

  const [notes, setNotes] = useState<{ [key: string]: string }>({});
  const [timelines, setTimelines] = useState<{
  [key: string]: any[];
}>({});
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/admin/login");
  };
const [stats, setStats] = useState<any>(null);

useEffect(() => {
  fetchIncidents();
  
  loadStats();

  socket.on("newIncident", () => {
    console.log(
      "🚨 New Incident Received"
    );

    fetchIncidents();
    loadStats();
  });

  return () => {
    socket.off("newIncident");
  };
}, []);
const loadStats = async () => {
  try {
    const data = await getDashboardStats();
    setStats(data);
  } catch (error) {
    console.error(error);
  }
};
  const fetchIncidents = async () => {
    try {
      const response = await getIncidents();
      setIncidents(response.data);
      response.data.forEach(
  (incident: any) => {
    fetchTimeline(incident._id);
  }
);
      detectHotspots(response.data);
    } catch (error) {
      console.error(error);
    }
  };
  const fetchTimeline = async (
  incidentId: string
) => {
  try {
    const token =
      localStorage.getItem("token");

    if (!token) return;

    const timeline =
      await getTimeline(
        incidentId,
        token
      );
      console.log("Timeline:",incidentId,timeline);

    setTimelines((prev) => ({
      ...prev,
      [incidentId]: timeline,
    }));
  } catch (error) {
    console.error(error);
  }
};

const handleStatusChange = async (
  id: string,
  status: string,
  authorityNote?: string
) => {
  try {
    await updateIncidentStatus(
      id,
      status,
      authorityNote
    );

    await fetchIncidents();

    await fetchTimeline(id);
  } catch (error) {
    console.error(error);
  }
};

  const filtered = filterStatus === "all"
    ? incidents
    : incidents.filter((i) => i.status === filterStatus);
const detectHotspots = (incidents: any[]) => {
  const grouped: any = {};

  incidents.forEach((incident) => {
    const key =
      `${incident.latitude.toFixed(2)}-${incident.longitude.toFixed(2)}`;

    if (!grouped[key]) {
      grouped[key] = {
        count: 0,
        location:
  incident.locationName &&
  incident.locationName !== "Location Unknown"
    ? incident.locationName
    : `${incident.latitude}, ${incident.longitude}`
      };
    }

    grouped[key].count++;
  });

  const result = Object.values(grouped).filter(
    (spot: any) => spot.count >= 2
  );

  setHotspots(result);
};
  return (
    <>
      <GlobalStyles />
      <div style={{ display: "flex", minHeight: "100vh", background: "#080E1F" }}>
        {/* Sidebar */}
        <Sidebar onLogout={handleLogout} />

        {/* Main content */}
        <main
          className="main-content"
          style={{
            marginLeft: 220,
            flex: 1,
            padding: "28px 28px 40px",
            minHeight: "100vh",
            overflowX: "hidden",
          }}
        >
          {/* Page header */}
          <div style={{ marginBottom: 28 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
              <div>
                <h1 style={{ fontSize: 22, fontWeight: 800, color: "#F1F5F9", letterSpacing: "-0.02em" }}>
                  Operations Dashboard
                </h1>
                <p style={{ fontSize: 13, color: "#475569", marginTop: 2 }}>
                  Monitoring {incidents.length} active incident{incidents.length !== 1 ? "s" : ""} across all zones
                </p>
              </div>
              {/* Quick time */}
              <div style={{
                background: "#161E3A",
                border: "1px solid #1E2D52",
                borderRadius: 10,
                padding: "8px 14px",
                fontSize: 12,
                color: "#64748B",
                fontFamily: "'JetBrains Mono', monospace",
              }}>
                🕒 {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </div>
            </div>
          </div>

          {/* Stat cards */}
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 28 }}>
           <StatCard
  label="Total"
  value={stats?.totalIncidents || 0}
  accent="#3B82F6"
  icon="📋"
  sub="All incidents"
/>

<StatCard
  label="Pending"
  value={stats?.pending || 0}
  accent="#F59E0B"
  icon="⏳"
  sub="Awaiting dispatch"
/>

<StatCard
  label="Responding"
  value={stats?.responding || 0}
  accent="#06B6D4"
  icon="🚨"
  sub="Units deployed"
/>

<StatCard
  label="Resolved"
  value={stats?.resolved || 0}
  accent="#10B981"
  icon="✅"
  sub="Cleared"
/>

<StatCard
  label="High Priority"
  value={stats?.highPriority || 0}
  accent="#EF4444"
  icon="🔥"
  sub="Critical incidents"
/>
          </div>
{/* Critical Incident */}

{stats?.highestPriority && (
  <div
    style={{
      background: "#7F1D1D",
      border: "1px solid #DC2626",
      borderRadius: "14px",
      padding: "20px",
      marginBottom: "20px",
      color: "white",
    }}
  >
    <h2
      style={{
        marginBottom: "10px",
        color: "#FCA5A5",
      }}
    >
      🔥 Critical Incident
    </h2>

    <p>
      <strong>Type:</strong>{" "}
      {stats.highestPriority.disasterType}
    </p>

    <p>
      <strong>Priority:</strong>{" "}
      {stats.highestPriority.priorityScore}
    </p>

    <p>
      <strong>Reports:</strong>{" "}
      {stats.highestPriority.reportCount}
    </p>

    <p>
      <strong>Status:</strong>{" "}
      {stats.highestPriority.status}
    </p>

    <p>
      <strong>Description:</strong>{" "}
      {stats.highestPriority.description}
    </p>
  </div>
)}
          {/* Map */}
          <div className="map-container" style={{ marginBottom: 28, height: 340 }}>
            <IncidentMap incidents={incidents} />
          </div>
          
{/* AI Hotspot Detection */}
<h2
  style={{
    color: "#ff4444",
    marginBottom: "12px",
  }}
>
  🚨 AI Hotspot Detection
</h2>

{hotspots.map((spot: any, index) => (
  <div
    key={index}
    style={{
      background: "#ff4444",
      color: "white",
      padding: "12px",
      borderRadius: "10px",
      marginBottom: "12px",
    }}
  >
    <strong>Hotspot Detected</strong>

    <br />

    📍 {spot.location}

    <br />

    🚨 Incidents: {spot.count}
  </div>
))}
          {/* Incident list header + filter */}
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            flexWrap: "wrap", gap: 12, marginBottom: 16,
          }}>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: "#E2E8F0" }}>Incident Reports</h2>
              <p style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>
                {filtered.length} of {incidents.length} shown
              </p>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              {(["all", "pending", "responding", "resolved"] as const).map((s) => {
                const cfg = s === "all"
                  ? { color: "#3B82F6", label: "All" }
                  : { color: STATUS_CONFIG[s].color, label: STATUS_CONFIG[s].label };
                const active = filterStatus === s;
                return (
                  <button
                    key={s}
                    onClick={() => setFilterStatus(s)}
                    style={{
                      padding: "6px 14px",
                      borderRadius: 8,
                      border: `1px solid ${active ? cfg.color : "#1E2D52"}`,
                      background: active ? `${cfg.color}20` : "transparent",
                      color: active ? cfg.color : "#64748B",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                      transition: "all 0.2s",
                      fontFamily: "'Inter', system-ui, sans-serif",
                    }}
                  >
                    {s === "all" ? "All" : STATUS_CONFIG[s].icon + " " + STATUS_CONFIG[s].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Incident cards */}
          {filtered.length === 0 ? (
            <div style={{
              textAlign: "center", padding: "60px 20px",
              background: "#161E3A", borderRadius: 14, border: "1px solid #1E2D52",
            }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>🎉</div>
              <p style={{ color: "#64748B", fontSize: 14 }}>No incidents with this status</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div
  style={{
    display: "flex",
    gap: "10px",
    marginBottom: "20px",
    flexWrap: "wrap",
  }}
>
  {["all", "pending", "responding", "resolved"].map(
    (status) => (
      <button
        key={status}
        onClick={() =>
          setFilterStatus(status)
        }
        style={{
          padding: "8px 16px",
          borderRadius: "8px",
          border: "none",
          cursor: "pointer",
          fontWeight: "600",
          background:
            filterStatus === status
              ? "#3B82F6"
              : "#161E3A",
          color: "white",
        }}
      >
        {status.toUpperCase()}
      </button>
    )
  )}
</div>
              {filtered.map((incident) => (
               <IncidentCard
  key={incident._id}
  incident={incident}
  timeline={timelines[incident._id] || []}
  noteValue={notes[incident._id] ?? incident.authorityNote ?? ""}
  onNoteChange={(v) =>
    setNotes({
      ...notes,
      [incident._id]: v,
    })
  }
  onStatusChange={handleStatusChange}
/>
        
        ))}
            </div>
          )}
        </main>
      </div>
    </>
  );
};

export default Dashboard;