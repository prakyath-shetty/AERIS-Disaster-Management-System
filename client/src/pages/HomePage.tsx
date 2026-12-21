import {
  ArrowRight, BellRing, LocateFixed, MapPinned, ShieldCheck, Siren,
} from "lucide-react";
import { Link } from "react-router-dom";
import LanguageSelect from "../components/LanguageSelect";
import { useLanguage } from "../context/useLanguage";

const HomePage = () => {
  const { t } = useLanguage();
  const signedIn = Boolean(localStorage.getItem("token"));
  const user = (() => {
    try { return JSON.parse(localStorage.getItem("user") ?? "null"); }
    catch { return null; }
  })();
  const dashboardPath = user?.role?.toUpperCase() === "CITIZEN" ? "/my-incidents" : "/dashboard";
  const operationsPath = signedIn && user?.role?.toUpperCase() !== "CITIZEN"
    ? dashboardPath : "/admin-login";

  return (
    <div className="home-page">
      <header className="public-nav">
        <Link className="brand" to="/" aria-label="AERIS home">
          <span className="brand-mark"><Siren size={21} /></span>
          <span className="brand-copy"><strong>{t("brand")}</strong><small>{t("subtitle")}</small></span>
        </Link>
        <div className="public-nav-actions">
          <LanguageSelect />
          {signedIn ? (
            <Link className="button button-primary" to={dashboardPath}>{t("overview")}<ArrowRight size={15} /></Link>
          ) : (
            <>
              <Link className="button button-secondary" to="/admin-login">{t("signIn")}</Link>
              <Link className="button button-primary" to="/citizen-auth">{t("register")}<ArrowRight size={15} /></Link>
            </>
          )}
        </div>
      </header>

      <main>
        <section className="hero-wrap">
          <div className="hero-copy fade-up">
            <span className="eyebrow"><span className="status-dot" /> {t("platformEyebrow")}</span>
            <h1>{t("heroTitleStart")} <span>{t("heroTitleEnd")}</span></h1>
            <p>{t("heroDescription")}</p>
            <div className="hero-actions">
              <Link className="button button-danger" to="/sos"><Siren size={17} />{t("sos")}</Link>
              <Link className="button button-secondary" to={operationsPath}>
                <ShieldCheck size={15} />{t("authorityPortal")}<ArrowRight size={15} />
              </Link>
            </div>
            <div className="hero-assurance"><ShieldCheck size={16} /> {t("locationPrivacy")}</div>
          </div>
          <div className="hero-art fade-up" aria-label="Emergency response network illustration">
            <div className="map-orbit">
              <span className="orbit-ring" /><span className="orbit-ring" /><span className="orbit-ring" />
              <span className="map-pin pin-a"><Siren size={18} /></span>
              <span className="map-pin pin-b"><MapPinned size={18} /></span>
              <span className="map-pin pin-c"><BellRing size={17} /></span>
              <span className="map-center"><ShieldCheck size={38} /></span>
            </div>
            <div className="floating-card float-one">
              <span className="floating-icon"><LocateFixed size={18} /></span>
              <span><strong>{t("locationAware")}</strong><small>{t("coordinatesWithAlert")}</small></span>
            </div>
            <div className="floating-card float-two">
              <span className="floating-icon"><BellRing size={18} /></span>
              <span><strong>{t("teamsConnected")}</strong><small>{t("liveOperationsVisibility")}</small></span>
            </div>
          </div>
        </section>

        <section className="feature-strip" aria-label="Platform capabilities">
          <article className="feature-card">
            <Siren size={20} /><h3>{t("fastSos")}</h3>
            <p>{t("fastSosDescription")}</p>
          </article>
          <article className="feature-card">
            <MapPinned size={20} /><h3>{t("operationalPicture")}</h3>
            <p>{t("operationalPictureDescription")}</p>
          </article>
          <article className="feature-card">
            <BellRing size={20} /><h3>{t("coordinatedResponse")}</h3>
            <p>{t("coordinatedResponseDescription")}</p>
          </article>
        </section>
      </main>
      <footer className="public-footer">
        <span>© {new Date().getFullYear()} AERIS · {t("subtitle")}</span>
        <Link to="/admin-login">{t("operationsPortal")}</Link>
      </footer>
    </div>
  );
};

export default HomePage;
