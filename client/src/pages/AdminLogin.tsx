import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginAuthority } from "../services/authService";

const AdminLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const navigate = useNavigate();

 const handleLogin = async () => {
  try {
    const response =
      await loginAuthority(
        email,
        password
      );

    localStorage.setItem(
      "token",
      response.token
    );

    localStorage.setItem(
      "user",
      JSON.stringify(response.user)
    );

    navigate("/dashboard");
  } catch (error) {
    console.error(error);

    alert("Invalid Credentials");
  }
};

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "#0b1020",
      }}
    >
      <div
        style={{
          background: "#151c35",
          padding: "30px",
          borderRadius: "12px",
          width: "350px",
        }}
      >
        <h2 style={{ color: "white" }}>
          Admin Login
        </h2>

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) =>
            setEmail(e.target.value)
          }
          style={{
            width: "100%",
            padding: "10px",
            marginTop: "10px",
          }}
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) =>
            setPassword(e.target.value)
          }
          style={{
            width: "100%",
            padding: "10px",
            marginTop: "10px",
          }}
        />

        <button
          onClick={handleLogin}
          style={{
            width: "100%",
            padding: "12px",
            marginTop: "15px",
          }}
        >
          Login
        </button>
      </div>
    </div>
  );
};

export default AdminLogin;