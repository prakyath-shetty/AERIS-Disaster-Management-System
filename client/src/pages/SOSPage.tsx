import { useState, useEffect } from "react";
import { createSOS } from "../services/incidentService";

const SOSPage = () => {
  const [message, setMessage] = useState("");
  const [locationEnabled, setLocationEnabled] =
  useState(false);
  const [sending, setSending] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [statusText, setStatusText] = useState("");
useEffect(() => {
  navigator.geolocation.getCurrentPosition(
    () => {
      setLocationEnabled(true);
    },
    () => {
      setLocationEnabled(false);
    }
  );
}, []);
let deviceId =
  localStorage.getItem("deviceId");

if (!deviceId) {
  deviceId = crypto.randomUUID();

  localStorage.setItem(
    "deviceId",
    deviceId
  );
}

console.log(
  "DEVICE ID:",
  deviceId
);
  const handleSOS = async () => {
    if (sending) return;

    setSending(true);
    setMessage("");
    setCountdown(3);
setStatusText("📍 Capturing Location...");
    let count = 3;

const timer = setInterval(() => {
  count--;

  if (count === 2) {
    setStatusText("📍 Capturing Location...");
  }

  if (count === 1) {
    setStatusText("📝 Preparing Emergency Report...");
  }

  if (count === 0) {
    setStatusText("🚨 Contacting Authorities...");
  }

  if (count > 0) {
    setCountdown(count);
  } else {
        clearInterval(timer);

        navigator.geolocation.getCurrentPosition(
          async (position) => {
            try {
              const data = {
  latitude: position.coords.latitude,
  longitude: position.coords.longitude,
  disasterType: "other",
  description: "Emergency SOS Triggered",
  source: "app",
  deviceId,
};
console.log("DATA SENT:", data);
              await createSOS(data);

              setStatusText("");
setMessage("🚨 SOS Sent Successfully");
            } catch (error) {
              console.error(error);
              setStatusText("");
setMessage("❌ Failed To Send SOS");
            }

            setSending(false);
            setCountdown(null);
          },
          () => {
            setMessage("❌ Location Permission Denied");
            setSending(false);
            setCountdown(null);
          }
        );
      }
    }, 1000);
  };

return (
  <div
    style={{
      height: "100vh",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      flexDirection: "column",
      background: "#0b1020",
    }}
  >

    <h3
      style={{
        color: locationEnabled
          ? "#00ff88"
          : "#ff4444",
        marginBottom: "20px",
      }}
    >
      {locationEnabled
        ? "✅ Location Enabled"
        : "⚠️ Location Permission Required"}
    </h3>

    <button
  onClick={handleSOS}
        style={{
          width: "220px",
          height: "220px",
          borderRadius: "50%",
          fontSize: "48px",
          background: !locationEnabled
  ? "#ff6600"
  : "red",
          color: "white",
          border: "none",
          cursor: "pointer",
          transition: "all 0.3s ease",
          boxShadow: "0 0 40px rgba(255,0,0,0.5)",
        }}
      >
        {countdown ? countdown : "SOS"}
      </button>
      <h3
  style={{
    color: "#00ffcc",
    marginTop: "20px",
    textAlign: "center",
  }}
>
  {statusText}
</h3>
      <h2
        style={{
          marginTop: "30px",
          color: "white",
        }}
      >
        {message}
      </h2>
    </div>
  );
};

export default SOSPage;