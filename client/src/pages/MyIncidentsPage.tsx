import { useCallback, useEffect, useState } from "react";
import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { ArrowRight, Bell, Clock3, LogOut, MapPinned, RefreshCw, Siren } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import IncidentMap from "../components/IncidentMap";
import LanguageSelect from "../components/LanguageSelect";
import { useLanguage } from "../context/useLanguage";
import { getIncidentHistory, getMyIncidents } from "../services/incidentService";
import type { Incident } from "../services/incidentService";

type HistoryEntry = {
  id?: string;
  _id?: string;
  action: string;
  details: string;
  createdAt: string;
};

const MyIncidentsPage = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [historyRecord, setHistoryRecord] = useState<{
    incidentId: string;
    events: HistoryEntry[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const user = (() => {
    try { return JSON.parse(localStorage.getItem("user") ?? "{}"); }
    catch { return {}; }
  })();

  const refresh = useCallback(async () => {
    try {
      const response = await getMyIncidents();
      setIncidents(response.data);
      setSelectedId((previous) => response.data.some((item) => item._id === previous)
        ? previous : response.data[0]?._id ?? "");
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load your reports.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void getMyIncidents().then((response) => {
      if (!active) return;
      setIncidents(response.data);
      setSelectedId((previous) => response.data.some((item) => item._id === previous)
        ? previous : response.data[0]?._id ?? "");
      setError("");
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "Unable to load your reports.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    void getIncidentHistory(selectedId).then((entries) => {
      if (active) setHistoryRecord({ incidentId: selectedId, events: entries as HistoryEntry[] });
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : "Unable to load response history.");
    });
    return () => { active = false; };
  }, [selectedId]);

  const history = historyRecord?.incidentId === selectedId ? historyRecord.events : [];

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
    const backendUrl = apiUrl.replace(/\/api\/?$/, "");
    const token = localStorage.getItem("token");
    const client = new Client({
      webSocketFactory: () => new SockJS(`${backendUrl}/ws`),
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
      reconnectDelay: 5000,
    });
    client.onConnect = () => {
      client.subscribe("/user/queue/incident-updates", () => { void refresh(); },
        token ? { Authorization: `Bearer ${token}` } : {});
    };
    client.activate();
    return () => { void client.deactivate(); };
  }, [refresh]);

  const selected = incidents.find((incident) => incident._id === selectedId);
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/");
  };

  return (
    <div className="citizen-layout">
      <header className="citizen-header">
        <Link className="brand" to="/">
          <span className="brand-mark"><Siren size={19} /></span>
          <span className="brand-copy"><strong>{t("brand")}</strong><small>{t("subtitle")}</small></span>
        </Link>
        <div className="topbar-actions"><LanguageSelect />
          <button className="icon-button" onClick={() => void refresh()} aria-label={t("retry")}><RefreshCw size={15} /></button>
          <button className="icon-button" onClick={logout} aria-label={t("signOut")}><LogOut size={15} /></button>
        </div>
      </header>
      <main className="citizen-main">
        <section className="citizen-hero">
          <div><span className="eyebrow"><span className="status-dot" /> Citizen portal</span>
            <h1>{t("citizenPortal")}, {user.name || t("citizen")}</h1>
            <p>{t("myIncidentIntro")}</p></div>
          <Link className="button button-danger" to="/sos"><Siren size={16} />{t("sos")}</Link>
        </section>
        {error && <div className="form-error" role="alert" style={{ marginBottom: 15 }}>{error}</div>}
        <section className="dashboard-grid">
          <div>
            <article className="panel map-panel">
              <div className="panel-header"><div><h3>{t("liveMap")}</h3><p>{t("submittedLocations")}</p></div>
                <span className="status-pill status-responding">{incidents.length} reports</span></div>
              <div className="map-wrap"><IncidentMap incidents={incidents} selectedIncidentId={selectedId} onSelectIncident={setSelectedId} /></div>
            </article>
            <section style={{ marginTop: 16 }}>
              <div className="panel-header" style={{ paddingLeft: 2, border: 0 }}><div><h3>{t("recentReports")}</h3></div></div>
              {loading ? <div className="empty-state">{t("loading")}</div> :
                incidents.length === 0 ? <div className="panel empty-state"><Bell size={20} style={{ margin: "0 auto 10px" }} /><p>{t("noReports")}</p><Link className="button button-danger" style={{ marginTop: 15 }} to="/sos">{t("sos")}</Link></div> :
                  <div className="citizen-incident-grid">{incidents.map((incident) => (
                    <button className="citizen-incident" key={incident._id} onClick={() => setSelectedId(incident._id)}
                      style={{ width: "100%", textAlign: "left", cursor: "pointer", borderColor: selectedId === incident._id ? "#96b5f2" : undefined }}>
                      <div className="incident-top"><h3>{incident.incidentId}</h3>
                        <span className={`status-pill status-${incident.status?.toLowerCase()}`}>{t(incident.status?.toLowerCase() || "pending")}</span></div>
                      <p><MapPinned size={12} style={{ display: "inline", marginRight: 5 }} />{incident.locationName || "Location pending"}</p>
                      <p>{t(incident.disasterType || "other")} · {t("severity")}: {t(incident.severity || "medium")}</p>
                      <p><Clock3 size={12} style={{ display: "inline", marginRight: 5 }} />{incident.createdAt ? new Date(incident.createdAt).toLocaleString() : ""}</p>
                      <p>{incident.description || t("noDescription")}</p>
                    </button>
                  ))}</div>}
            </section>
          </div>
          <aside className="panel">
            <div className="panel-header"><div><h3>{t("timeline")}</h3><p>{selected?.incidentId ?? "Select a report"}</p></div></div>
            {!selected ? <div className="empty-state">{t("chooseReport")}</div> :
              <>
                <div className="incident-row">
                  <div className="incident-id"><Siren size={14} />{selected.incidentId}</div>
                  <div className="incident-meta"><span className={`status-pill status-${selected.status?.toLowerCase()}`}>{t(selected.status?.toLowerCase() || "pending")}</span></div>
                  <p className="incident-description">{selected.authorityNote || "Responders have not added a note yet."}</p>
                </div>
                {history.length === 0 ? <div className="empty-state">{t("noHistory")}</div> :
                  <div className="timeline-list">{history.map((event, index) => (
                    <div className="timeline-event" key={event._id ?? event.id ?? index}>
                      <strong>{event.action.replaceAll("_", " ")}</strong><p>{event.details}</p>
                      <time>{event.createdAt ? new Date(event.createdAt).toLocaleString() : ""}</time>
                    </div>
                  ))}</div>}
              </>}
            <div className="incident-row"><Link to="/" className="incident-meta">AERIS {t("subtitle")} <ArrowRight size={12} /></Link></div>
          </aside>
        </section>
      </main>
    </div>
  );
};

export default MyIncidentsPage;
