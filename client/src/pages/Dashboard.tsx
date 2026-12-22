import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, AlertTriangle, Bell, Check, ChevronDown, Clock3, FileText,
  Flame, LayoutDashboard, LogOut, MapPinned, RefreshCw, Search,
  Siren, Users, X,
} from "lucide-react";
import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { Link, useNavigate } from "react-router-dom";
import IncidentMap from "../components/IncidentMap";
import LanguageSelect from "../components/LanguageSelect";
import { useLanguage } from "../context/useLanguage";
import {
  assignIncident, getIncidentHistory, getIncidents, updateIncidentStatus,
} from "../services/incidentService";
import type { Incident } from "../services/incidentService";
import { getAuthorities, type AuthUser } from "../services/authService";
import {
  getDashboardStats, getNotifications, markNotificationRead,
} from "../services/dashboardService";

type Stats = {
  totalIncidents: number;
  pending: number;
  responding: number;
  resolved: number;
  highPriority: number;
  highestPriority?: Incident | null;
};

const Dashboard = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const sessionUser = (() => {
    try { return JSON.parse(localStorage.getItem("user") ?? "{}") as AuthUser; }
    catch { return {} as AuthUser; }
  })();
  const isAdmin = sessionUser.role?.toUpperCase() === "ADMIN";
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [authorities, setAuthorities] = useState<AuthUser[]>([]);
  const [notifications, setNotifications] = useState<Array<Record<string, unknown>>>([]);
  const [historyRecord, setHistoryRecord] = useState<{
    incidentId: string;
    events: Array<Record<string, unknown>>;
  } | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [noteDraft, setNoteDraft] = useState<Record<string, string>>({});
  const [assignmentDraft, setAssignmentDraft] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [connected, setConnected] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const fetchIncidents = useCallback(async () => {
    setError("");
    try {
      const response = await getIncidents({
        status: statusFilter === "all" ? undefined : statusFilter,
        disasterType: typeFilter === "all" ? undefined : typeFilter,
        q: query.trim() || undefined,
      });
      setIncidents(response.data);
      setSelectedId((previous) =>
        response.data.some((incident) => incident._id === previous)
          ? previous : response.data[0]?._id ?? "",
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load incidents.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter, query]);

  const fetchStats = useCallback(async () => {
    try {
      setStats(await getDashboardStats() as Stats);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load dashboard analytics.");
    }
  }, []);

  const refresh = useCallback(() => {
    void fetchIncidents();
    void fetchStats();
    void getNotifications().then(setNotifications).catch(() => undefined);
  }, [fetchIncidents, fetchStats]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void fetchIncidents(); }, 280);
    return () => window.clearTimeout(timer);
  }, [fetchIncidents]);

  useEffect(() => {
    void getDashboardStats().then((data) => setStats(data as Stats)).catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : "Unable to load dashboard analytics.");
    });
    void getNotifications().then(setNotifications).catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : "Unable to load notifications.");
    });
    if (isAdmin) {
      void getAuthorities().then((response) => setAuthorities(response.data))
        .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Unable to load authorities."));
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    void getIncidentHistory(selectedId).then((events) => {
      if (active) setHistoryRecord({ incidentId: selectedId, events });
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "Unable to load incident history.");
    });
    return () => { active = false; };
  }, [selectedId]);

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
    const backendUrl = apiUrl.replace(/\/api\/?$/, "");
    const token = localStorage.getItem("token");
    const client = new Client({
      webSocketFactory: () => new SockJS(`${backendUrl}/ws`),
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
    });
    client.onConnect = () => {
      setConnected(true);
      client.subscribe("/topic/incidents", () => refresh(),
        token ? { Authorization: `Bearer ${token}` } : {});
    };
    client.onWebSocketClose = () => setConnected(false);
    client.onStompError = () => setConnected(false);
    client.activate();
    return () => { void client.deactivate(); };
  }, [refresh]);

  const selectedIncident = incidents.find((incident) => incident._id === selectedId) ?? null;
  const rawAiStatus = selectedIncident?.aiAnalysisStatus?.toUpperCase();
  const selectedAiStatus = selectedIncident && (
    selectedIncident.aiAnalysisAvailable
    || rawAiStatus === "COMPLETED"
    || rawAiStatus === "AI_ANALYSIS_COMPLETE"
  ) ? "COMPLETED"
    : rawAiStatus === "UNAVAILABLE" || rawAiStatus === "AI_ANALYSIS_UNAVAILABLE"
      ? "UNAVAILABLE" : "PENDING";
  const history = historyRecord?.incidentId === selectedId ? historyRecord.events : [];
  const unreadCount = notifications.filter((notification) => !notification.read).length;
  const severityClass = (severity: string) => `severity-pill severity-${severity?.toLowerCase() || "medium"}`;
  const statusClass = (status: string) => `status-pill status-${status?.toLowerCase() || "pending"}`;

  const handleStatusUpdate = async (incident: Incident) => {
    setBusyId(incident._id);
    try {
      const nextStatus = (document.querySelector<HTMLSelectElement>(`[data-status="${incident._id}"]`)?.value)
        ?? incident.status;
      const note = noteDraft[incident._id]?.trim();
      await updateIncidentStatus(incident._id, nextStatus, note || undefined);
      setToast("Incident response updated.");
      setNoteDraft((current) => ({ ...current, [incident._id]: "" }));
      await Promise.all([fetchIncidents(), fetchStats()]);
      if (selectedId) setHistoryRecord({
        incidentId: selectedId,
        events: await getIncidentHistory(selectedId),
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update incident.");
    } finally {
      setBusyId("");
    }
  };

  const handleAssign = async (incident: Incident) => {
    const authorityId = assignmentDraft[incident._id];
    if (!authorityId) return;
    setBusyId(incident._id);
    try {
      await assignIncident(incident._id, authorityId);
      setToast("Incident assigned successfully.");
      await fetchIncidents();
      setHistoryRecord({
        incidentId: incident._id,
        events: await getIncidentHistory(incident._id),
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to assign incident.");
    } finally {
      setBusyId("");
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/admin-login");
  };

  const applyStatusFilter = (status: string) => {
    setStatusFilter(status);
    setTypeFilter("all");
    setQuery("");
    document.getElementById("incident-queue")?.scrollIntoView({ behavior: "smooth" });
  };

  const filtersApplied = statusFilter !== "all" || typeFilter !== "all" || Boolean(query.trim());
  const countBySeverity = useMemo(() => ({
    critical: incidents.filter((incident) => incident.severity?.toLowerCase() === "critical").length,
    high: incidents.filter((incident) => incident.severity?.toLowerCase() === "high").length,
    medium: incidents.filter((incident) => incident.severity?.toLowerCase() === "medium").length,
    low: incidents.filter((incident) => incident.severity?.toLowerCase() === "low").length,
  }), [incidents]);
  const maxSeverity = Math.max(1, ...Object.values(countBySeverity));

  const markRead = async (notification: Record<string, unknown>) => {
    const id = String(notification._id ?? notification.id ?? "");
    if (!id || notification.read) return;
    try {
      await markNotificationRead(id);
      setNotifications((items) => items.map((item) =>
        String(item._id ?? item.id) === id ? { ...item, read: true } : item));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to mark notification read.");
    }
    if (notification.incidentId) setSelectedId(String(notification.incidentId));
  };

  return (
    <div className="ops-layout ops-redesign">
      <aside className="ops-sidebar">
        <Link className="brand" to="/">
          <span className="brand-mark"><Siren size={19} /></span>
          <span className="brand-copy"><strong>{t("brand")}</strong><small>{t("subtitle")}</small></span>
        </Link>
        <div className="side-section-label">{t("authorityWorkspace")}</div>
        <nav className="side-nav" aria-label="Operations navigation">
          <Link className="side-link active" to="/dashboard"><LayoutDashboard size={16} />{t("dashboard")}</Link>
          <button className="side-link" onClick={() => document.getElementById("incident-queue")?.scrollIntoView({ behavior: "smooth" })}>
            <Activity size={16} />{t("incidents")}
          </button>
          {isAdmin && <Link className="side-link" to="/authorities"><Users size={16} />{t("authorities")}</Link>}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <span className="avatar">{sessionUser.name?.slice(0, 1)?.toUpperCase() || "A"}</span>
            <span style={{ flex: 1, minWidth: 0 }}><strong>{sessionUser.name || t("authority")}</strong><small>{sessionUser.role || t("authority")}</small></span>
            <button className="icon-button" aria-label={t("signOut")} title={t("signOut")} onClick={logout}><LogOut size={15} /></button>
          </div>
        </div>
      </aside>

      <div className="ops-main">
        <header className="ops-topbar">
          <div className="ops-page-title">
            <span className="brand-mark" style={{ width: 34, height: 34, borderRadius: 11 }}><LayoutDashboard size={17} /></span>
            <div><h1>{t("dashboard")}</h1><p>{t("subtitle")}</p></div>
          </div>
          <div className="topbar-actions">
            <LanguageSelect />
            <button className="icon-button" aria-label={t("notifications")} onClick={() => setNotificationsOpen(!notificationsOpen)}>
              <Bell size={16} />{unreadCount > 0 && <span className="notification-count">{Math.min(unreadCount, 9)}</span>}
            </button>
            <button className="icon-button" aria-label={t("retry")} onClick={refresh}><RefreshCw size={15} /></button>
          </div>
        </header>

        {notificationsOpen && (
          <section className="notification-drawer" aria-label={t("notifications")}>
            <div className="panel-header"><div><h3>{t("notifications")}</h3><p>{unreadCount} {t("notificationsUnread")}</p></div><button className="icon-button" onClick={() => setNotificationsOpen(false)} aria-label={t("close")}><X size={15} /></button></div>
            {notifications.length === 0 ? <div className="empty-state">{t("noNotifications")}</div> :
              notifications.map((notification) => (
                <button key={String(notification._id ?? notification.id)} className={`notification-item ${notification.read ? "" : "unread"}`}
                  style={{ display: "block", width: "100%", border: 0, textAlign: "left", cursor: "pointer" }} onClick={() => void markRead(notification)}>
                  <strong>{String(notification.title ?? "AERIS update")}</strong>
                  <p>{String(notification.message ?? "")}</p>
                  <time>{notification.createdAt ? new Date(String(notification.createdAt)).toLocaleString() : ""}</time>
                </button>
              ))}
          </section>
        )}

        <main className="ops-content">
          <section className="welcome-row">
            <div><span className="eyebrow"><span className="status-dot" /> {t("live")} {t("responseNetwork")}</span>
              <h2>{t("overview")}</h2><p>{t("dashboardIntro")}</p></div>
            <span className="live-indicator"><span className="status-dot" style={{ width: 6, height: 6 }} />{connected ? t("connected") : t("reconnecting")}</span>
          </section>

          {error && <div className="form-error" role="alert" style={{ marginBottom: 15 }}>{error}</div>}
          {toast && <div className="form-success" role="status" style={{ marginBottom: 15, display: "flex", justifyContent: "space-between" }}>
            {toast}<button className="button-quiet" onClick={() => setToast("")} aria-label={t("dismiss")}><X size={14} /></button></div>}

          <section className="stat-grid" aria-label="Incident statistics">
            <StatCard label={t("total")} value={stats?.totalIncidents ?? incidents.length} icon={<FileText size={16} />} accent="#3478e5" tint="#edf4ff" foot={t("allRecordedReports")} active={!filtersApplied} onClick={() => applyStatusFilter("all")} />
            <StatCard label={t("pending")} value={stats?.pending ?? 0} icon={<Clock3 size={16} />} accent="#d79325" tint="#fff5e3" foot={t("awaitingResponse")} active={statusFilter === "pending" && typeFilter === "all" && !query.trim()} onClick={() => applyStatusFilter("pending")} />
            <StatCard label={t("responding")} value={stats?.responding ?? 0} icon={<Activity size={16} />} accent="#1b9aaf" tint="#e8f8fb" foot={t("responseInProgress")} active={statusFilter === "responding" && typeFilter === "all" && !query.trim()} onClick={() => applyStatusFilter("responding")} />
            <StatCard label={t("resolved")} value={stats?.resolved ?? 0} icon={<Check size={16} />} accent="#1a9b79" tint="#e9f8f2" foot={t("markedResolved")} active={statusFilter === "resolved" && typeFilter === "all" && !query.trim()} onClick={() => applyStatusFilter("resolved")} />
            <StatCard label={t("priority")} value={stats?.highPriority ?? 0} icon={<Flame size={16} />} accent="#db5559" tint="#fff0f0" foot={t("priorityThreshold")} />
          </section>

          {stats?.highestPriority && stats.highestPriority.severity?.toLowerCase() === "critical" && (
            <article className="alert-card">
              <AlertTriangle size={18} />
              <div><h3>{t("criticalIncident")}</h3>
                <p>{stats.highestPriority.incidentId} · {stats.highestPriority.locationName || t("locationPending")} · {t("priorityLabel")} {stats.highestPriority.priorityScore ?? "—"}</p></div>
              <button className="button button-secondary" style={{ marginLeft: "auto", minHeight: 34, fontSize: 10 }}
                onClick={() => { setSelectedId(stats.highestPriority?._id ?? ""); document.getElementById("incident-queue")?.scrollIntoView({ behavior: "smooth" }); }}>{t("review")}</button>
            </article>
          )}

          <div className="dashboard-grid">
            <div>
              <section className="panel map-panel">
                <div className="panel-header"><div><h3>{t("liveMap")}</h3><p>{t("incidentLocationsResources")}</p></div>
                  <span className="status-pill status-responding"><MapPinned size={12} />{incidents.length} {t("mapped")}</span></div>
                <div className="map-wrap"><IncidentMap incidents={incidents} selectedIncidentId={selectedId} onSelectIncident={setSelectedId} /></div>
              </section>

              <section className="panel incident-panel" id="incident-queue">
                <div className="panel-header"><div><h3>{t("recentReports")}</h3><p>{incidents.length} {t("reports")} · {t("prioritizedScore")}</p></div>
                  <button className="icon-button" onClick={refresh} aria-label={t("retry")}><RefreshCw size={14} /></button></div>
                <div className="filter-row">
                  <label className="search-control"><Search size={14} /><input className="form-control" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("search")} /></label>
                  <select className="filter-control" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label={t("status")}>
                    <option value="all">{t("allStatuses")}</option><option value="pending">{t("pending")}</option>
                    <option value="responding">{t("responding")}</option><option value="resolved">{t("resolved")}</option>
                  </select>
                  <select className="filter-control" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} aria-label={t("disasterType")}>
                    <option value="all">{t("allTypes")}</option>
                    {["fire", "flood", "medical", "earthquake", "landslide", "accident", "other"].map((type) => <option value={type} key={type}>{t(type)}</option>)}
                  </select>
                  {filtersApplied && <button className="clear-filters-button" onClick={() => applyStatusFilter("all")}>
                    <X size={13} />{t("clearFilters")}
                  </button>}
                </div>
                {loading ? <div className="empty-state">{t("loading")}</div> :
                  incidents.length === 0 ? <div className="empty-state">{t("noIncidents")}</div> :
                    <div className="incident-list">{incidents.map((incident) => (
                      <article key={incident._id} className={`incident-row ${selectedId === incident._id ? "selected" : ""}`}
                        onClick={() => setSelectedId(incident._id)}>
                        <div className="incident-top">
                          <span className="incident-id"><Siren size={14} />{incident.incidentId}
                            <span className={severityClass(incident.severity)}>{t(incident.severity?.toLowerCase() || "medium")}</span></span>
                          <span className={statusClass(incident.status)}>{t(incident.status?.toLowerCase() || "pending")}</span>
                        </div>
                        <div className="incident-meta">
                          <span><MapPinned size={12} />{incident.locationName || `${incident.latitude.toFixed(4)}, ${incident.longitude.toFixed(4)}`}</span>
                          <span>{t(incident.disasterType || "other")}</span>
                          <span>{t("priorityLabel")} {incident.priorityScore ?? "—"}</span>
                          <span>{incident.createdAt ? new Date(incident.createdAt).toLocaleString() : ""}</span>
                        </div>
                        <p className="incident-description">{incident.description || t("noDescription")}</p>
                        {incident.aiSummary && <p className="incident-description"><strong>{t("summary")}:</strong> {incident.aiSummary}
                          {incident.aiAnalysisAvailable === false && <span className="severity-pill severity-medium" style={{ marginLeft: 7 }}>{t("aiUnavailable")}</span>}</p>}
                        <div className="incident-controls" onClick={(event) => event.stopPropagation()}>
                          <select data-status={incident._id} defaultValue={incident.status?.toLowerCase() || "pending"} aria-label={`${t("updateStatus")} ${incident.incidentId}`}>
                            <option value="pending">{t("pending")}</option><option value="responding">{t("responding")}</option><option value="resolved">{t("resolved")}</option>
                          </select>
                          <input aria-label={t("authorityNote")} placeholder={t("authorityNote")}
                            value={noteDraft[incident._id] ?? ""} onChange={(event) => setNoteDraft((current) => ({ ...current, [incident._id]: event.target.value }))} />
                          <button className="tiny-button" disabled={busyId === incident._id} onClick={() => void handleStatusUpdate(incident)}>
                            {busyId === incident._id ? t("loading") : t("saveUpdate")}
                          </button>
                        </div>
                        {isAdmin && authorities.length > 0 && (
                          <div className="incident-controls" onClick={(event) => event.stopPropagation()}>
                            <select aria-label={t("assignAuthority")} value={assignmentDraft[incident._id] ?? ""}
                              onChange={(event) => setAssignmentDraft((current) => ({ ...current, [incident._id]: event.target.value }))}>
                              <option value="">{t("assignAuthorityPrompt")}</option>
                              {authorities.filter((user) => user.role.toUpperCase() === "AUTHORITY").map((user) =>
                                <option key={user._id ?? user.id} value={user._id ?? user.id}>{user.name} {user.department ? `· ${user.department}` : ""}</option>)}
                            </select>
                            <button className="tiny-button" disabled={!assignmentDraft[incident._id] || busyId === incident._id}
                              onClick={() => void handleAssign(incident)}>{t("assign")}</button>
                          </div>
                        )}
                      </article>
                    ))}</div>}
              </section>
            </div>

            <aside>
              {selectedIncident ? (
                <section className="panel">
                  <div className="panel-header">
                    <div><h3>{t("aiIncidentAnalysis")}</h3></div>
                    <span className={`status-pill ${selectedAiStatus === "COMPLETED"
                      ? "status-responding" : selectedAiStatus === "UNAVAILABLE"
                        ? "status-resolved" : "status-pending"}`}>
                      {selectedAiStatus === "COMPLETED" ? t("aiCompleted")
                        : selectedAiStatus === "UNAVAILABLE" ? t("aiUnavailable")
                          : t("aiPending")}
                    </span>
                  </div>
                  {selectedAiStatus === "COMPLETED" && selectedIncident.aiAnalysis ? (
                    <div className="ai-analysis-content">
                      <div className="ai-analysis-classification">
                        <div><span>{t("reportedType")}</span><strong>{t(selectedIncident.disasterType || "other")}</strong></div>
                        <div><span>{t("aiClassification")}</span><strong>
                          {t(selectedIncident.aiAnalysis.disasterType)} · {t(selectedIncident.aiAnalysis.severity)}
                        </strong></div>
                      </div>
                      <div className="ai-analysis-block">
                        <strong>{t("summary")}</strong><p>{selectedIncident.aiAnalysis.summary}</p>
                      </div>
                      <div className="ai-analysis-block">
                        <strong>{t("descriptionAnalysis")}</strong><p>{selectedIncident.aiAnalysis.descriptionAnalysis}</p>
                      </div>
                      <div className="ai-analysis-block">
                        <strong>{t("priorityRecommendation")}: {t(`priority${selectedIncident.aiAnalysis.priorityRecommendation.level[0]}${selectedIncident.aiAnalysis.priorityRecommendation.level.slice(1).toLowerCase()}`)}</strong>
                        <p>{selectedIncident.aiAnalysis.priorityRecommendation.rationale}</p>
                      </div>
                      <div className="ai-analysis-block">
                        <strong>{t("recommendedResourceTypes")}</strong>
                        <ul>{selectedIncident.aiAnalysis.recommendedResources.map((resource, index) =>
                          <li key={`${resource}-${index}`}>{resource}</li>)}</ul>
                      </div>
                      <div className="ai-analysis-block">
                        <strong>{t("recommendedActions")}</strong>
                        <ul>{selectedIncident.aiAnalysis.suggestedActions.map((action, index) =>
                          <li key={`${action}-${index}`}>{action}</li>)}</ul>
                      </div>
                      <p className="ai-review-note">{t("humanReviewDisclaimer")}</p>
                    </div>
                  ) : selectedAiStatus === "COMPLETED" ? (
                    <div className="ai-analysis-content">
                      <p className="incident-description">{selectedIncident.aiSummary || t("notAvailable")}</p>
                      <p className="ai-review-note">{t("humanReviewDisclaimer")}</p>
                    </div>
                  ) : (
                    <div className="empty-state">
                      {selectedAiStatus === "UNAVAILABLE"
                        ? t("aiUnavailableMessage") : t("aiPending")}
                    </div>
                  )}
                  <div className="panel-header"><div><h3>{t("timeline")}</h3><p>{selectedIncident.incidentId}</p></div><ChevronDown size={15} color="#8693a6" /></div>
                  {history.length === 0 ? <div className="empty-state">{t("noHistory")}</div> :
                    <div className="timeline-list">{history.map((event, index) => (
                      <div className="timeline-event" key={String(event._id ?? event.id ?? index)}>
                        <strong>{String(event.action ?? "Incident updated").replaceAll("_", " ")}</strong>
                        <p>{String(event.details ?? "")}</p>
                        <time>{event.createdAt ? new Date(String(event.createdAt)).toLocaleString() : ""} · {String(event.actorName ?? "System")}</time>
                      </div>
                    ))}</div>}
                  <div className="panel-header" style={{ borderTop: "1px solid #edf0f5" }}><div><h3>{t("resources")}</h3><p>{t("externalResultsOnly")}</p></div></div>
                  {!selectedIncident.nearestResources?.length ? <div className="empty-state">{t("notAvailable")}. {String(selectedIncident.resourceIntegrationStatus ?? t("lookupIncomplete"))}.</div> :
                    selectedIncident.nearestResources.map((resource, index) => (
                      <div className="incident-row" key={`${String(resource.name)}-${index}`}>
                        <div className="incident-id"><MapPinned size={13} />{String(resource.name ?? t("resource"))}</div>
                        <div className="incident-meta"><span>{String(resource.type ?? "resource")}</span>
                          {resource.distanceKm !== undefined && <span>{Number(resource.distanceKm).toFixed(1)} km</span>}</div>
                      </div>
                    ))}
                </section>
              ) : (
                <section className="panel"><div className="empty-state">{t("selectIncidentHistory")}</div></section>
              )}
              <section className="panel analytics-panel">
                <div className="panel-header"><div><h3>{t("severityDistribution")}</h3><p>{t("filteredReports")}</p></div><Activity size={15} color="#7689a4" /></div>
                <div className="analytics-bars">
                  {Object.entries(countBySeverity).map(([key, value]) => (
                    <div className="analytics-line" key={key}><span>{t(key)}</span>
                      <span className="bar-track"><span className="bar-fill" style={{ width: `${Math.max(value ? 5 : 0, value / maxSeverity * 100)}%` }} /></span>
                      <strong>{value}</strong></div>
                  ))}
                </div>
              </section>
            </aside>
          </div>
        </main>
      </div>
    </div>
  );
};

function StatCard({ label, value, icon, accent, tint, foot, active, onClick }: {
  label: string; value: number; icon: React.ReactNode; accent: string; tint: string; foot: string;
  active?: boolean; onClick?: () => void;
}) {
  const card = (
    <>
      <span className="stat-head"><span>{label}</span><span className="stat-icon">{icon}</span></span>
      <strong className="stat-value">{value}</strong>
      <small className="stat-foot">{foot}</small>
    </>
  );
  const className = `stat-card${onClick ? " stat-card-action" : ""}${active ? " stat-card-active" : ""}`;
  if (onClick) {
    return (
      <button type="button" className={className}
        style={{ "--accent": accent, "--tint": tint } as React.CSSProperties}
        onClick={onClick} aria-pressed={Boolean(active)} aria-label={`${label}: ${value}`}>
        {card}
      </button>
    );
  }
  return (
    <article className={className} style={{ "--accent": accent, "--tint": tint } as React.CSSProperties}>
      {card}
    </article>
  );
}

export default Dashboard;
