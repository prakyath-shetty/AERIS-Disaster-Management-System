import { Link } from "react-router-dom";

const HomePage = () => {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0b1020",
        color: "white",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <h1 style={{ fontSize: "60px" }}>
        AERIS
      </h1>

      <p>
        AI Powered Disaster Management System
      </p>

      <div
        style={{
          marginTop: "30px",
          display: "flex",
          gap: "20px",
        }}
      >
        <Link to="/sos">
          <button
  style={{
    padding: "25px 60px",
    fontSize: "28px",
    background: "red",
    color: "white",
    border: "none",
    borderRadius: "12px",
    cursor: "pointer",
  }}
>
  🚨 SOS
</button>
        </Link>

      </div>
    </div>
  );
};

export default HomePage;