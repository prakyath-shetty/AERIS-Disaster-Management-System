import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, KeyRound, Siren } from "lucide-react";
import LanguageSelect from "../components/LanguageSelect";
import { useLanguage } from "../context/useLanguage";
import { loginAuthority } from "../services/authService";

const AdminLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { t } = useLanguage();

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const response = await loginAuthority(email.trim(), password);
      localStorage.setItem("token", response.token);
      localStorage.setItem("user", JSON.stringify(response.user));
      navigate(response.user.role.toUpperCase() === "CITIZEN" ? "/my-incidents" : "/dashboard");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("invalidCredentials"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page admin-auth-page">
      <div className="auth-card admin-auth-card fade-up">
        <aside className="auth-aside">
          <Link className="brand" to="/" aria-label="AERIS home">
            <span className="brand-mark"><Siren size={20} /></span>
            <span className="brand-copy"><strong>{t("brand")}</strong><small>{t("subtitle")}</small></span>
          </Link>
          <div>
            <span className="eyebrow" style={{ color: "#a9d8fa" }}>{t("operationsAccess")}</span>
            <h1>{t("loginHeroTitle")}</h1>
            <p>{t("operationsLoginDescription")}</p>
          </div>
          <span style={{ color: "#93abc5", fontSize: 10 }}>{t("authorizedPersonnel")}</span>
        </aside>
        <section className="auth-form">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
            <Link to="/" className="button button-quiet" style={{ paddingLeft: 0 }}><ArrowLeft size={15} />{t("backHome")}</Link>
            <LanguageSelect />
          </div>
          <h2>{t("loginTitle")}</h2>
          <p>{t("authorityAdminSignIn")}</p>
          <form onSubmit={handleLogin}>
            <label className="form-label">{t("email")}
              <input className="form-control" type="email" autoComplete="username" required
                placeholder="name@organization.org" value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            <label className="form-label">{t("password")}
              <input className="form-control" type="password" autoComplete="current-password" required
                value={password} onChange={(event) => setPassword(event.target.value)} />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button button-primary" type="submit" disabled={submitting} style={{ width: "100%", marginTop: 6 }}>
              <KeyRound size={15} />{submitting ? t("loading") : t("signIn")}
            </button>
          </form>
          <div className="auth-footer">{t("noAccount")} <Link to="/citizen-auth">{t("register")}</Link></div>
        </section>
      </div>
    </main>
  );
};

export default AdminLogin;
