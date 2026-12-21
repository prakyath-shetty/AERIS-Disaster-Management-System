import { useState } from "react";
import type { FormEvent } from "react";
import {
  Activity, ArrowLeft, Car, CheckCircle2, Clock3, Droplets, Flame,
  HeartPulse, LocateFixed, MapPin, MapPinned, Mountain, ShieldCheck, Siren,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import LanguageSelect from "../components/LanguageSelect";
import LocationPicker, { type Coordinates } from "../components/LocationPicker";
import { useLanguage } from "../context/useLanguage";
import { createSOS } from "../services/incidentService";

const emergencyOptions: Array<{ type: string; icon: LucideIcon }> = [
  { type: "fire", icon: Flame },
  { type: "flood", icon: Droplets },
  { type: "medical", icon: HeartPulse },
  { type: "earthquake", icon: Activity },
  { type: "landslide", icon: Mountain },
  { type: "accident", icon: Car },
  { type: "other", icon: Siren },
];

const SOSPage = () => {
  const { t } = useLanguage();
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [locating, setLocating] = useState(false);
  const [sending, setSending] = useState(false);
  const [disasterType, setDisasterType] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [reportId, setReportId] = useState("");
  const [mapOpen, setMapOpen] = useState(false);

  const captureLocation = () => {
    setError("");
    if (!navigator.geolocation) {
      setError(t("locationUnsupported"));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoordinates({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setLocating(false);
      },
      (reason) => {
        setLocating(false);
        setError(reason.code === reason.PERMISSION_DENIED
          ? t("locationDenied")
          : t("locationUnavailable"));
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 15_000 },
    );
  };

  const getDeviceId = () => {
    let deviceId = localStorage.getItem("deviceId");
    if (!deviceId) {
      deviceId = crypto.randomUUID();
      localStorage.setItem("deviceId", deviceId);
    }
    return deviceId;
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setReportId("");
    if (!coordinates) {
      setError(t("captureLocationFirst"));
      return;
    }
    setSending(true);
    try {
      const response = await createSOS({
        ...coordinates,
        disasterType,
        description: description.trim(),
        source: "app",
        deviceId: getDeviceId(),
      });
      setSuccess(t("reportSent"));
      setReportId(response.data.incidentId);
      setDescription("");
      setDisasterType("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("reportFailed"));
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="sos-page">
      <div className="sos-shell fade-up">
        <header className="public-nav sos-nav">
          <Link className="brand" to="/" aria-label={t("brand")}>
            <span className="brand-mark"><Siren size={20} /></span>
            <span className="brand-copy"><strong>{t("brand")}</strong><small>{t("subtitle")}</small></span>
          </Link>
          <div className="public-nav-actions">
            <span className="portal-badge"><ShieldCheck size={14} />{t("citizenPortal")}</span>
            <LanguageSelect />
            <Link className="button button-secondary" to="/admin-login">{t("authorityPortal")}</Link>
          </div>
        </header>

        <section className="sos-intro">
          <div>
            <span className="eyebrow"><span className="status-dot" />{t("emergencyReport")}</span>
            <h1>{t("sosTitle")}</h1>
            <p>{t("sosHelp")} {t("authorizedResponders")}</p>
          </div>
          <Link to="/" className="button button-quiet"><ArrowLeft size={15} />{t("backHome")}</Link>
        </section>

        <div className="sos-workspace">
          <form className="sos-form sos-form-card" onSubmit={submit}>
            <div className="sos-section-heading">
              <span className="sos-step-number">01</span>
              <div><span className="eyebrow">{t("incidentDetails")}</span><h2>{t("reportDetails")}</h2></div>
            </div>

            <fieldset className="sos-type-fieldset">
              <legend>{t("chooseEmergencyType")}</legend>
              <div className="emergency-type-grid">
                {emergencyOptions.map(({ type, icon: Icon }) => (
                  <label className="emergency-type-option" key={type}>
                    <input
                      type="radio"
                      name="disasterType"
                      value={type}
                      checked={disasterType === type}
                      onChange={() => setDisasterType(type)}
                    />
                    <span className="emergency-type-card">
                      <Icon size={18} aria-hidden="true" />
                      <strong>{t(type)}</strong>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="form-label sos-description-label">{t("description")}
              <textarea
                className="form-control sos-description-input"
                rows={4}
                maxLength={5000}
                required
                placeholder={t("sosDescriptionPlaceholder")}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
              <span className="sos-character-count">{description.length}/5000</span>
            </label>

            <section className="sos-location-section" aria-labelledby="sos-location-title">
              <div className="sos-section-heading">
                <span className="sos-step-number">02</span>
                <div><span className="eyebrow">{t("locationStep")}</span><h2 id="sos-location-title">{t("incidentLocation")}</h2></div>
              </div>

              {coordinates ? (
                <div className="location-confirmed">
                  <CheckCircle2 size={18} />
                  <span><strong>{t("locationReady")}</strong><small>{coordinates.latitude.toFixed(5)}, {coordinates.longitude.toFixed(5)}</small></span>
                  <button className="button button-secondary location-refresh" type="button" onClick={captureLocation} disabled={locating}>
                    <LocateFixed size={14} />{locating ? t("loading") : t("updateLocation")}
                  </button>
                </div>
              ) : (
                <div className="location-empty">
                  <MapPin size={18} />
                  <span><strong>{t("locationNeeded")}</strong><small>{t("locationFallback")}</small></span>
                  <button className="button button-secondary location-refresh" type="button" onClick={captureLocation} disabled={locating}>
                    <LocateFixed size={14} />{locating ? t("loading") : t("useMyLocation")}
                  </button>
                </div>
              )}

              <details className="location-map-details" onToggle={(event) => setMapOpen(event.currentTarget.open)}>
                <summary><MapPinned size={15} />{t("pickLocationOnMap")}</summary>
                <p>{t("mapPinInstructions")}</p>
                {mapOpen && <LocationPicker location={coordinates} onChange={(location) => {
                    setCoordinates(location);
                    setError("");
                  }} />}
              </details>
            </section>

            {error && <p className="form-error" role="alert">{error}</p>}
            {success && (
              <div className="sos-success" role="status">
                <CheckCircle2 size={20} />
                <span><strong>{success}</strong><small>{t("incidentReference")}: {reportId}</small></span>
              </div>
            )}
            <button className="button button-danger sos-submit" type="submit"
              disabled={sending || locating || !coordinates || !disasterType || !description.trim()}>
              <Siren size={18} />{sending ? t("sending") : t("submitSos")}
            </button>
            <p className="sos-advisory"><ShieldCheck size={14} />{t("humanReviewDisclaimer")}</p>
          </form>

          <aside className="sos-guidance">
            <div className="sos-guidance-icon"><Siren size={22} /></div>
            <span className="eyebrow">{t("citizenPortal")}</span>
            <h2>{t("whatHappensNext")}</h2>
            <div className="sos-guidance-step">
              <span><CheckCircle2 size={15} /></span>
              <p><strong>{t("reportReceived")}</strong><small>{t("reportReceivedDescription")}</small></p>
            </div>
            <div className="sos-guidance-step">
              <span><Clock3 size={15} /></span>
              <p><strong>{t("authorityReview")}</strong><small>{t("authorityReviewDescription")}</small></p>
            </div>
            <p className="emergency-caution"><ShieldCheck size={15} />{t("emergencyServicesCaution")}</p>
          </aside>
        </div>
      </div>
    </main>
  );
};

export default SOSPage;
