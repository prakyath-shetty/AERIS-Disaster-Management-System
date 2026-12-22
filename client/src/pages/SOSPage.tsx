import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity, ArrowLeft, ArrowRight, Car, CheckCircle2, Flame, HeartPulse,
  LocateFixed, MapPin, MapPinned, Mic, Siren, Waves,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import HoldToSOSButton from "../components/HoldToSOSButton";
import LanguageSelect from "../components/LanguageSelect";
import LocationPicker, { type Coordinates } from "../components/LocationPicker";
import SOSTimeline from "../components/SOSTimeline";
import { useLanguage } from "../context/useLanguage";
import { useCitizenIncidentUpdates } from "../hooks/useCitizenIncidentUpdates";
import { createSOS, getMyIncidents } from "../services/incidentService";
import type { Incident } from "../services/incidentService";

type EmergencyType = "fire" | "medical" | "flood" | "accident" | "earthquake" | "other";
type Screen = "hold" | "choose" | "track";
type GpsState = "checking" | "on" | "off" | "denied" | "unsupported";
type LocationSource = "gps" | "map";

const getInitialGpsState = (): GpsState => {
  if (typeof navigator === "undefined" || !navigator.geolocation) return "unsupported";
  return navigator.permissions ? "checking" : "off";
};

const emergencyOptions: Array<{
  type: EmergencyType;
  labelKey: string;
  icon: LucideIcon;
  color: string;
}> = [
  { type: "fire", labelKey: "fire", icon: Flame, color: "fire" },
  { type: "medical", labelKey: "medicalEmergency", icon: HeartPulse, color: "medical" },
  { type: "flood", labelKey: "flood", icon: Waves, color: "flood" },
  { type: "accident", labelKey: "vehicleAccident", icon: Car, color: "accident" },
  { type: "earthquake", labelKey: "earthquake", icon: Activity, color: "earthquake" },
  { type: "other", labelKey: "otherIncident", icon: Siren, color: "other" },
];

interface SpeechResultItem {
  transcript: string;
}

interface SpeechResult extends ArrayLike<SpeechResultItem> {
  isFinal?: boolean;
}

interface SpeechEvent {
  results: ArrayLike<SpeechResult>;
}

interface SpeechErrorEvent {
  error?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: SpeechErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

const isSignedInCitizen = () => {
  if (!localStorage.getItem("token")) return false;
  try {
    const user = JSON.parse(localStorage.getItem("user") ?? "{}") as { role?: string };
    return user.role?.toUpperCase() === "CITIZEN";
  } catch {
    return false;
  }
};

const getSpeechRecognition = () => {
  if (typeof window === "undefined") return undefined;
  const speechWindow = window as Window & {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
};

const SOSPage = () => {
  const { language, t } = useLanguage();
  const [screen, setScreen] = useState<Screen>("hold");
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [locationSource, setLocationSource] = useState<LocationSource | null>(null);
  const [gpsState, setGpsState] = useState<GpsState>(getInitialGpsState);
  const [locating, setLocating] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [disasterType, setDisasterType] = useState<EmergencyType | "">("");
  const [description, setDescription] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [incident, setIncident] = useState<Incident | null>(null);
  const [trackingError, setTrackingError] = useState("");
  const [voiceRecording, setVoiceRecording] = useState(false);
  const [citizenSession] = useState(isSignedInCitizen);
  const submissionLock = useRef(false);
  const incidentRef = useRef<Incident | null>(null);
  const speechRecognition = useRef<SpeechRecognitionLike | null>(null);

  const captureLocation = useCallback(() => {
    setError("");
    if (!navigator.geolocation) {
      setGpsState("unsupported");
      setError(t("locationUnsupported"));
      return;
    }

    setLocating(true);
    setGpsState("checking");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoordinates({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setLocationSource("gps");
        setGpsState("on");
        setLocating(false);
      },
      (reason) => {
        setLocating(false);
        if (reason.code === reason.PERMISSION_DENIED) {
          setGpsState("denied");
          setError(t("locationDenied"));
        } else {
          setGpsState("off");
          setError(t("locationUnavailable"));
        }
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 15_000 },
    );
  }, [t]);

  useEffect(() => {
    if (!navigator.geolocation || !navigator.permissions) return;

    let active = true;
    let permissionStatus: PermissionStatus | undefined;
    const updatePermission = () => {
      if (!permissionStatus || !active) return;
      if (permissionStatus.state === "denied") {
        setGpsState("denied");
      } else if (permissionStatus.state === "granted") {
        captureLocation();
      } else {
        setGpsState("off");
      }
    };

    void navigator.permissions.query({ name: "geolocation" }).then((status) => {
      if (!active) return;
      permissionStatus = status;
      status.addEventListener("change", updatePermission);
      updatePermission();
    }).catch(() => {
      if (active) setGpsState("off");
    });

    return () => {
      active = false;
      permissionStatus?.removeEventListener("change", updatePermission);
    };
  }, [captureLocation]);

  useEffect(() => () => {
    speechRecognition.current?.stop();
  }, []);

  const refreshTracking = useCallback(async () => {
    const currentIncident = incidentRef.current;
    if (!currentIncident || !citizenSession) return;
    setTrackingError("");
    try {
      const response = await getMyIncidents();
      const latest = response.data.find((item) =>
        item._id === currentIncident._id
        || item.id === currentIncident.id
        || item.incidentId === currentIncident.incidentId);
      if (!latest) {
        setTrackingError(t("trackingReportUnavailable"));
        return;
      }
      incidentRef.current = latest;
      setIncident(latest);
    } catch {
      setTrackingError(t("trackingRefreshFailed"));
    }
  }, [citizenSession, t]);

  const connection = useCitizenIncidentUpdates(
    refreshTracking,
    screen === "track" && citizenSession,
  );

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active && screen === "track" && citizenSession) void refreshTracking();
    });
    return () => { active = false; };
  }, [screen, citizenSession, refreshTracking]);

  const getDeviceId = () => {
    let deviceId = localStorage.getItem("deviceId");
    if (!deviceId) {
      deviceId = crypto.randomUUID();
      localStorage.setItem("deviceId", deviceId);
    }
    return deviceId;
  };

  const submitSOS = async () => {
    if (submissionLock.current || sending) return;
    if (!coordinates || !disasterType) {
      setError(!coordinates ? t("locationRequiredForSending") : t("chooseEmergencyType"));
      return;
    }

    submissionLock.current = true;
    setSending(true);
    setError("");
    try {
      const response = await createSOS({
        ...coordinates,
        disasterType,
        description: description.trim(),
        source: "app",
        deviceId: getDeviceId(),
      });
      incidentRef.current = response.data;
      setIncident(response.data);
      setDescription("");
      setScreen("track");
    } catch {
      setError(t("alertNotConfirmed"));
    } finally {
      submissionLock.current = false;
      setSending(false);
    }
  };

  const startVoiceInput = () => {
    const Recognition = getSpeechRecognition();
    if (!Recognition) {
      setError(t("voiceInputUnavailable"));
      return;
    }

    setError("");
    const recognition = new Recognition();
    speechRecognition.current = recognition;
    recognition.lang = language === "kn" ? "kn-IN" : language === "hi" ? "hi-IN" : "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? "")
        .join(" ")
        .trim();
      if (transcript) {
        setDescription((current) => `${current}${current.trim() ? " " : ""}${transcript}`.slice(0, 5000));
      }
    };
    recognition.onerror = () => {
      setVoiceRecording(false);
      setError(t("voiceInputFailed"));
    };
    recognition.onend = () => setVoiceRecording(false);
    try {
      recognition.start();
      setVoiceRecording(true);
    } catch {
      setVoiceRecording(false);
      setError(t("voiceInputFailed"));
    }
  };

  const resetFlow = () => {
    incidentRef.current = null;
    setIncident(null);
    setDisasterType("");
    setDescription("");
    setError("");
    setTrackingError("");
    setScreen("hold");
  };

  const gpsStatusKey: Record<GpsState, string> = {
    checking: "locationChecking",
    on: "locationGpsOn",
    off: "locationGpsOff",
    denied: "locationGpsDenied",
    unsupported: "locationUnsupported",
  };
  const gpsStatusClass = `gps-state-${gpsState}`;
  const selectedEmergency = emergencyOptions.find((option) => option.type === disasterType);
  const speechAvailable = Boolean(getSpeechRecognition());

  return (
    <main className="sos-page sos-redesign">
      <div className="sos-mobile-shell">
        <header className="sos-redesign-header">
          <Link className="sos-brand" to="/" aria-label={t("brandHome")}>
            <span className="sos-brand-mark"><Siren size={19} aria-hidden="true" /></span>
            <span className="sos-brand-name">AERIS</span>
          </Link>
          <LanguageSelect />
        </header>

        <nav className="sos-screen-progress" aria-label={t("sosProgress")}>
          {(["hold", "choose", "track"] as const).map((step, index) => {
            const activeStep = screen === step;
            const completeStep = (screen === "choose" && step === "hold")
              || (screen === "track" && step !== "track");
            return (
              <span
                className={`sos-screen-step${activeStep ? " is-active" : ""}${completeStep ? " is-complete" : ""}`}
                aria-current={activeStep ? "step" : undefined}
                key={step}
              >
                <span>{completeStep ? <CheckCircle2 size={13} /> : index + 1}</span>
                <small>{t(`screen${index + 1}`)}</small>
              </span>
            );
          })}
        </nav>

        {screen === "hold" && (
          <section className="sos-screen sos-hold-screen" aria-labelledby="hold-screen-title">
            <div className={`sos-location-card ${gpsStatusClass}`}>
              <span className="sos-location-icon"><MapPin size={17} aria-hidden="true" /></span>
              <span className="sos-location-copy">
                <strong>{locationSource === "map" ? t("locationMapSelected") : t(gpsStatusKey[gpsState])}</strong>
                <small>
                  {coordinates
                    ? `${coordinates.latitude.toFixed(5)}, ${coordinates.longitude.toFixed(5)}`
                    : t("locationShareHint")}
                </small>
              </span>
              <button
                className="sos-location-action"
                type="button"
                onClick={captureLocation}
                disabled={locating}
              >
                <LocateFixed size={15} aria-hidden="true" />
                {locating ? t("locationChecking") : t("enableLocation")}
              </button>
            </div>

            {error && <p className="sos-inline-error" role="alert">{error}</p>}

            <details className="sos-map-details" open={mapOpen} onToggle={(event) => setMapOpen(event.currentTarget.open)}>
              <summary><MapPinned size={16} aria-hidden="true" />{t("pickLocationOnMap")}</summary>
              <p>{t("mapPinInstructions")}</p>
              {mapOpen && (
                <LocationPicker
                  location={coordinates}
                  onChange={(location) => {
                    setCoordinates(location);
                    setLocationSource("map");
                    setError("");
                  }}
                />
              )}
            </details>

            <div className="sos-hold-copy">
              <span className="sos-eyebrow">{t("citizenPortal")}</span>
              <h1 id="hold-screen-title">{t("needHelp")}</h1>
              <p>{t("holdForThreeSeconds")}</p>
            </div>
            <HoldToSOSButton onComplete={() => { setError(""); setScreen("choose"); }} />
            <a className="sos-call-button" href="tel:112">
              <Siren size={17} aria-hidden="true" />{t("call112")}
            </a>
          </section>
        )}

        {screen === "choose" && (
          <section className="sos-screen sos-choose-screen" aria-labelledby="choose-screen-title">
            <button className="sos-back-button" type="button" onClick={() => { setError(""); setScreen("hold"); }}>
              <ArrowLeft size={17} aria-hidden="true" />{t("backToHold")}
            </button>
            <span className="sos-eyebrow">{t("screen2")}</span>
            <h1 id="choose-screen-title">{t("chooseEmergencyTitle")}</h1>
            <p className="sos-screen-description">{t("chooseEmergencyHelp")}</p>

            <fieldset className="sos-emergency-fieldset">
              <legend className="sr-only">{t("chooseEmergencyType")}</legend>
              <div className="sos-emergency-grid" role="radiogroup" aria-label={t("chooseEmergencyType")}>
                {emergencyOptions.map(({ type, labelKey, icon: Icon, color }) => (
                  <label className={`sos-emergency-option emergency-${color}`} key={type}>
                    <input
                      type="radio"
                      name="sos-emergency-type"
                      value={type}
                      checked={disasterType === type}
                      onChange={() => { setDisasterType(type); setError(""); }}
                    />
                    <span className="sos-emergency-card">
                      <Icon size={24} aria-hidden="true" />
                      <strong>{t(labelKey)}</strong>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="sos-message-label" htmlFor="sos-description">{t("optionalMessage")}</label>
            <div className="sos-message-box">
              <textarea
                id="sos-description"
                className="sos-message-input"
                rows={3}
                maxLength={5000}
                placeholder={t("sosDescriptionPlaceholder")}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
              <div className="sos-message-tools">
                <span>{description.length}/5000</span>
                {speechAvailable && (
                  <button
                    className={`sos-mic-button${voiceRecording ? " is-recording" : ""}`}
                    type="button"
                    onClick={voiceRecording ? () => speechRecognition.current?.stop() : startVoiceInput}
                    aria-label={voiceRecording ? t("stopVoiceInput") : t("startVoiceInput")}
                    aria-pressed={voiceRecording}
                  >
                    <Mic size={18} aria-hidden="true" />{voiceRecording ? t("listening") : t("voiceInput")}
                  </button>
                )}
              </div>
            </div>

            {!coordinates && (
              <div className="sos-location-required" role="status">
                <MapPin size={16} aria-hidden="true" />
                <span>{t("locationRequiredForSending")}</span>
                <button type="button" onClick={() => setScreen("hold")}>{t("setLocation")}</button>
              </div>
            )}
            {error && (
              <div className="sos-send-error" role="alert">
                <strong>{t("alertNotConfirmedTitle")}</strong>
                <p>{error}</p>
                <button type="button" onClick={() => void submitSOS()} disabled={sending || !coordinates || !disasterType}>
                  {t("retrySend")}
                </button>
              </div>
            )}

            <button
              className="sos-send-button"
              type="button"
              disabled={sending || !coordinates || !disasterType}
              onClick={() => void submitSOS()}
            >
              <Siren size={19} aria-hidden="true" />
              {sending
                ? t("sending")
                : `${t("send")} ${selectedEmergency ? `${t(selectedEmergency.labelKey)} ` : ""}${t("alert")}`.toUpperCase()}
            </button>
            <a className="sos-call-button" href="tel:112">
              <Siren size={17} aria-hidden="true" />{t("call112")}
            </a>
          </section>
        )}

        {screen === "track" && incident && (
          <section className="sos-screen sos-track-screen" aria-labelledby="track-screen-title">
            <div className="sos-track-success-icon"><CheckCircle2 size={34} aria-hidden="true" /></div>
            <span className="sos-eyebrow">{t("screen3")}</span>
            <h1 id="track-screen-title">{incident.assignedTo ? t("teamAssigned") : t("alertSent")}</h1>
            <p className="sos-track-type">
              {selectedEmergency ? t(selectedEmergency.labelKey) : t(incident.disasterType)}
              {" · "}{t("incidentReference")}: {incident.incidentId}
            </p>

            <SOSTimeline incident={incident} />

            {citizenSession ? (
              <div className={`sos-live-status live-${connection}`} role="status" aria-live="polite">
                <span className="sos-live-dot" />
                {connection === "connected" ? t("liveUpdatesConnected")
                  : connection === "reconnecting" ? t("liveUpdatesReconnecting")
                    : t("liveUpdatesConnecting")}
              </div>
            ) : (
              <p className="sos-anonymous-note" role="status">{t("anonymousTrackingUnavailable")}</p>
            )}

            {trackingError && (
              <div className="sos-send-error" role="alert">
                <p>{trackingError}</p>
                <button type="button" onClick={() => void refreshTracking()}>{t("retry")}</button>
              </div>
            )}

            {citizenSession && (
              <button className="sos-refresh-button" type="button" onClick={() => void refreshTracking()}>
                <ArrowRight size={16} aria-hidden="true" />{t("refreshTracking")}
              </button>
            )}
            <a className="sos-call-button" href="tel:112">
              <Siren size={17} aria-hidden="true" />{t("call112")}
            </a>
            <button className="sos-new-report-button" type="button" onClick={resetFlow}>
              {t("startAnotherReport")}
            </button>
          </section>
        )}
      </div>
    </main>
  );
};

export default SOSPage;
