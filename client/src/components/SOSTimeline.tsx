import { Check, Circle, Clock3 } from "lucide-react";
import type { Incident } from "../services/incidentService";
import { useLanguage } from "../context/useLanguage";

interface SOSTimelineProps {
  incident: Incident;
}

export default function SOSTimeline({ incident }: SOSTimelineProps) {
  const { t } = useLanguage();
  const teamAssigned = Boolean(incident.assignedTo);
  const steps = [
    { key: "alertSent", description: "alertSentDescription", complete: true },
    { key: "received", description: "receivedDescription", complete: Boolean(incident.status) },
    { key: "teamAssigned", description: "teamAssignedDescription", complete: teamAssigned },
    { key: "helpArrives", description: "arrivalNotReported", complete: false },
  ];

  return (
    <section className="sos-timeline" aria-label={t("trackingTimeline")}>
      <div className="sos-timeline-heading">
        <h2>{teamAssigned ? t("teamAssigned") : t("alertSent")}</h2>
        <p>{t(incident.status || "pending")}</p>
      </div>
      <ol className="sos-timeline-list">
        {steps.map((step, index) => {
          const current = !step.complete && (index === 0 || steps[index - 1].complete);
          return (
            <li
              className={`sos-timeline-step${step.complete ? " is-complete" : ""}${current ? " is-current" : ""}`}
              key={step.key}
            >
              <span className="sos-timeline-marker" aria-hidden="true">
                {step.complete ? <Check size={14} /> : current ? <Clock3 size={14} /> : <Circle size={12} />}
              </span>
              <span className="sos-timeline-copy">
                <strong>{t(step.key)}</strong>
                <small>{t(step.description)}</small>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
