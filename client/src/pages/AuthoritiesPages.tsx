import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, BriefcaseBusiness, CheckCircle2, LoaderCircle, Shield, UserPlus, Users } from "lucide-react";
import { Link } from "react-router-dom";
import LanguageSelect from "../components/LanguageSelect";
import { useLanguage } from "../context/useLanguage";
import {
  createAuthority, getAuthorities, getUsers, setAuthorityAvailability,
  type AuthUser,
} from "../services/authService";

const AuthoritiesPage = () => {
  const { t } = useLanguage();
  const [authorities, setAuthorities] = useState<AuthUser[]>([]);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [department, setDepartment] = useState("disaster");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");

  const refresh = useCallback(async () => {
    try {
      const [authorityResponse, userResponse] = await Promise.all([getAuthorities(), getUsers()]);
      setAuthorities(authorityResponse.data);
      setUsers(userResponse.data);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load accounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([getAuthorities(), getUsers()])
      .then(([authorityResponse, userResponse]) => {
        if (!active) return;
        setAuthorities(authorityResponse.data);
        setUsers(userResponse.data);
        setError("");
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Unable to load accounts.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);
    try {
      await createAuthority({ name: name.trim(), phone: phone.trim(), email: email.trim(), password, department });
      setName(""); setPhone(""); setEmail(""); setPassword("");
      setNotice(t("authorityCreated"));
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to create authority.");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleAvailability = async (user: AuthUser) => {
    const id = user._id ?? user.id;
    if (!id) return;
    try {
      await setAuthorityAvailability(id, !user.availability);
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update authority availability.");
    }
  };

  const filteredUsers = users.filter((user) =>
    `${user.name} ${user.email} ${user.role} ${user.department ?? ""}`
      .toLowerCase().includes(search.toLowerCase()));
  const adminUser = (() => {
    try { return JSON.parse(localStorage.getItem("user") ?? "{}"); }
    catch { return {}; }
  })();

  return (
    <div className="ops-layout ops-redesign">
      <aside className="ops-sidebar">
        <Link className="brand" to="/dashboard">
          <span className="brand-mark"><Shield size={19} /></span>
          <span className="brand-copy"><strong>{t("brand")}</strong><small>{t("subtitle")}</small></span>
        </Link>
        <div className="side-section-label">{t("overview")}</div>
        <nav className="side-nav">
          <Link className="side-link" to="/dashboard"><ArrowLeft size={16} />{t("dashboard")}</Link>
          <Link className="side-link active" to="/authorities"><Users size={16} />{t("authorities")}</Link>
        </nav>
        <div className="sidebar-bottom"><div className="sidebar-user">
          <span className="avatar">{adminUser.name?.slice(0, 1)?.toUpperCase() || "A"}</span>
          <span><strong>{adminUser.name || t("admin")}</strong><small>{t("admin")}</small></span>
        </div></div>
      </aside>
      <div className="ops-main">
        <header className="ops-topbar">
          <div className="ops-page-title"><span className="brand-mark" style={{ width: 34, height: 34, borderRadius: 11 }}><Users size={17} /></span>
            <div><h1>{t("authorities")}</h1><p>{t("manageAuthorityAccess")}</p></div></div>
          <LanguageSelect />
        </header>
        <main className="ops-content">
          <section className="welcome-row"><div><span className="eyebrow"><span className="status-dot" /> {t("accountAdministration")}</span>
            <h2>{t("teamsPeople")}</h2><p>{users.length} {t("accounts")} · {authorities.length} {t("authorityAdminAccounts")}</p></div></section>
          {error && <p className="form-error" role="alert" style={{ marginBottom: 14 }}>{error}</p>}
          {notice && <p className="form-success" role="status" style={{ marginBottom: 14 }}>{notice}</p>}
          <div className="dashboard-grid">
            <section className="panel">
              <div className="panel-header"><div><h3>{t("registerAuthority")}</h3><p>{t("secureAuthorityAccount")}</p></div><UserPlus size={17} color="#4380e9" /></div>
              <form onSubmit={submit} style={{ padding: 18 }}>
                <label className="form-label">{t("fullName")}<input className="form-control" required maxLength={200} value={name} onChange={(event) => setName(event.target.value)} /></label>
                <div className="form-row">
                  <label className="form-label">{t("phone")}<input className="form-control" required maxLength={30} value={phone} onChange={(event) => setPhone(event.target.value)} /></label>
                  <label className="form-label">{t("department")}
                    <select className="form-control" value={department} onChange={(event) => setDepartment(event.target.value)}>
                      <option value="fire">{t("fireServices")}</option><option value="police">{t("police")}</option>
                      <option value="medical">{t("medical")}</option><option value="disaster">{t("disasterResponse")}</option>
                    </select>
                  </label>
                </div>
                <label className="form-label">{t("email")}<input className="form-control" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
                <label className="form-label">{t("password")}<input className="form-control" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
                <button className="button button-primary" type="submit" disabled={submitting}>
                  {submitting ? <LoaderCircle size={15} /> : <UserPlus size={15} />}{t("createAuthority")}
                </button>
              </form>
            </section>
            <section className="panel">
              <div className="panel-header"><div><h3>{t("accountDirectory")}</h3><p>{t("reviewAvailability")}</p></div><BriefcaseBusiness size={16} color="#7b89a0" /></div>
              <div className="filter-row">
                <input className="form-control" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("searchAccounts")} />
              </div>
              {loading ? <div className="empty-state">{t("loading")}</div> : filteredUsers.length === 0 ?
                <div className="empty-state">{t("noAccounts")}</div> :
                <div className="incident-list">{filteredUsers.map((user) => {
                  const authority = user.role.toUpperCase() === "AUTHORITY";
                  return <article className="incident-row" key={user._id ?? user.id}>
                    <div className="incident-top"><span className="incident-id"><span className="avatar" style={{ width: 28, height: 28 }}>{user.name.slice(0, 1).toUpperCase()}</span>{user.name}</span>
                      <span className={`status-pill ${authority && user.availability === false ? "status-pending" : "status-resolved"}`}>
                        {authority ? user.availability === false ? t("unavailable") : t("available") : user.role}</span></div>
                    <div className="incident-meta"><span>{user.email}</span><span>{user.department ?? "—"}</span><span>{user.role}</span></div>
                    {authority && <button className="tiny-button" style={{ marginTop: 10, background: user.availability === false ? "#13866f" : "#7e8ba0" }}
                      onClick={() => void toggleAvailability(user)}>
                      {user.availability === false ? <><CheckCircle2 size={12} />{t("enableDispatch")}</> : t("setUnavailable")}</button>}
                  </article>;
                })}</div>}
            </section>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AuthoritiesPage;
