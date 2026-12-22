import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "../context/useLanguage";

const HOLD_DURATION_MS = 3000;

interface HoldToSOSButtonProps {
  disabled?: boolean;
  onComplete: () => void;
}

export default function HoldToSOSButton({ disabled = false, onComplete }: HoldToSOSButtonProps) {
  const { t } = useLanguage();
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const timer = useRef<number | null>(null);
  const startedAt = useRef(0);
  const completed = useRef(false);

  const clearTimer = () => {
    if (timer.current !== null) {
      window.clearInterval(timer.current);
      timer.current = null;
    }
  };

  const cancelHold = useCallback(() => {
    if (!holding) return;
    clearTimer();
    completed.current = false;
    setHolding(false);
    setProgress(0);
    setAnnouncement(t("holdCancelled"));
  }, [holding, t]);

  const finishHold = useCallback(() => {
    if (completed.current) {
      clearTimer();
      completed.current = false;
      setHolding(false);
      onComplete();
      return;
    }
    cancelHold();
  }, [cancelHold, onComplete]);

  const startHold = () => {
    if (disabled || holding || completed.current) return;
    clearTimer();
    startedAt.current = Date.now();
    completed.current = false;
    setHolding(true);
    setProgress(0);
    setAnnouncement(t("holdStarted"));
    timer.current = window.setInterval(() => {
      const nextProgress = Math.min(100, ((Date.now() - startedAt.current) / HOLD_DURATION_MS) * 100);
      setProgress(nextProgress);
      if (nextProgress >= 100) {
        clearTimer();
        completed.current = true;
        setAnnouncement(t("holdComplete"));
      }
    }, 40);
  };

  useEffect(() => clearTimer, []);
  useEffect(() => {
    if (!holding) return;
    window.addEventListener("pointerup", finishHold);
    window.addEventListener("pointercancel", cancelHold);
    return () => {
      window.removeEventListener("pointerup", finishHold);
      window.removeEventListener("pointercancel", cancelHold);
    };
  }, [cancelHold, finishHold, holding]);

  return (
    <div className="hold-sos-control">
      <button
        className={`hold-sos-button${holding ? " is-holding" : ""}`}
        type="button"
        disabled={disabled}
        aria-label={t("holdSosAccessible")}
        aria-describedby="hold-sos-instructions"
        onPointerDown={(event) => {
          if (event.pointerType === "mouse" && event.button !== 0) return;
          event.preventDefault();
          startHold();
        }}
        onKeyDown={(event) => {
          if (event.key !== " " && event.key !== "Enter") return;
          event.preventDefault();
          if (!event.repeat) startHold();
        }}
        onKeyUp={(event) => {
          if (event.key === " " || event.key === "Enter") {
            event.preventDefault();
            finishHold();
          }
        }}
        onBlur={cancelHold}
        onContextMenu={(event) => event.preventDefault()}
      >
        <svg className="hold-sos-progress" viewBox="0 0 120 120" aria-hidden="true">
          <circle className="hold-sos-progress-track" cx="60" cy="60" r="55" />
          <circle
            className="hold-sos-progress-value"
            cx="60"
            cy="60"
            r="55"
            style={{ strokeDashoffset: `${(1 - progress / 100) * 345.58}` }}
          />
        </svg>
        <span className="hold-sos-label">SOS</span>
        <span className="hold-sos-hold-label">{holding ? t("keepHolding") : t("hold")}</span>
        <span className="sr-only" aria-live="polite">{announcement}</span>
      </button>
      <p className="hold-sos-instructions" id="hold-sos-instructions">{t("holdForThreeSeconds")}</p>
    </div>
  );
}
