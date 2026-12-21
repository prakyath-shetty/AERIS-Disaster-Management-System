import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ShieldCheck, Siren } from "lucide-react";
import LanguageSelect from "../components/LanguageSelect";
import { useLanguage } from "../context/useLanguage";
import { loginAuthority, registerCitizen } from "../services/authService";

const CitizenAuthPage = () => {
  const [params] = useSearchParams();
  const [registering, setRegistering] = useState(params.get("mode") === "register");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { t } = useLanguage();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      if (registering) {
        await registerCitizen({ name: name.trim(), phone: phone.trim(), email: email.trim(), password });
        setSuccess(t("accountCreated"));
        setRegistering(false);
      } else {
        const response = await loginAuthority(email.trim(), password);
        localStorage.setItem("token", response.token);
        localStorage.setItem("user", JSON.stringify(response.user));
        navigate(response.user.role.toUpperCase() === "CITIZEN" ? "/my-incidents" : "/dashboard");
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("invalidCredentials"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-card fade-up">
        <aside className="auth-aside">
          <Link className="brand" to="/">
            <span className="brand-mark"><Siren size={20} /></span>
            <span className="brand-copy"><strong>{t("brand")}</strong><small>{t("subtitle")}</small></span>
          </Link>
          <div>
            <span className="eyebrow" style={{ color: "#a9d8fa" }}><ShieldCheck size={14} /> {t("citizenSupport")}</span>
            <h1>{t("citizenHeroTitle")}</h1>
            <p>{t("citizenHeroDescription")}</p>
          </div>
          <span style={{ color: "#93abc5", fontSize: 10 }}>{t("accountDataProtection")}</span>
        </aside>
        <section className="auth-form">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
            <Link to="/" className="button button-quiet" style={{ paddingLeft: 0 }}><ArrowLeft size={15} />{t("backHome")}</Link>
            <LanguageSelect />
          </div>
          <h2>{registering ? t("createAccount") : t("loginTitle")}</h2>
          <p>{t("citizenNetworkAccess")}</p>
          <form onSubmit={submit}>
            {registering && <>
              <label className="form-label">{t("fullName")}
                <input className="form-control" required maxLength={200} value={name} onChange={(event) => setName(event.target.value)} />
              </label>
              <label className="form-label">{t("phone")}
                <input className="form-control" type="tel" required maxLength={30} autoComplete="tel"
                  value={phone} onChange={(event) => setPhone(event.target.value)} />
              </label>
            </>}
            <label className="form-label">{t("email")}
              <input className="form-control" type="email" required autoComplete="email" value={email}
                onChange={(event) => setEmail(event.target.value)} />
            </label>
            <label className="form-label">{t("password")}
              <input className="form-control" type="password" required minLength={8}
                autoComplete={registering ? "new-password" : "current-password"}
                value={password} onChange={(event) => setPassword(event.target.value)} />
              {registering && <small style={{ color: "#8a96a8", fontWeight: 400 }}>{t("passwordLengthHint")}</small>}
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            {success && <p className="form-success" role="status">{success}</p>}
            <button className="button button-primary" type="submit" disabled={submitting} style={{ width: "100%", marginTop: 6 }}>
              {submitting ? t("loading") : registering ? t("register") : t("signIn")}<ArrowRight size={15} />
            </button>
          </form>
          <div className="auth-footer">
            {registering ? t("haveAccount") : t("noAccount")}{" "}
            <button className="button-quiet" style={{ padding: 0, border: 0, color: "#2f6fed", fontWeight: 700, fontSize: 12 }}
              type="button" onClick={() => { setRegistering(!registering); setError(""); setSuccess(""); }}>
              {registering ? t("signIn") : t("register")}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
};

export default CitizenAuthPage;
