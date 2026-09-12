import { useEffect, useState } from "react";
import {
  getAuthorities,
  deleteAuthority,
  createAuthority,
} from "../services/authService";

const AuthoritiesPage = () => {
  const [authorities, setAuthorities] =
    useState<any[]>([]);
    const [name, setName] = useState("");
const [phone, setPhone] = useState("");
const [email, setEmail] = useState("");
const [password, setPassword] =
  useState("");

  const fetchAuthorities = async () => {
    try {
      const response =
        await getAuthorities();

      setAuthorities(response.data);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchAuthorities();
  }, []);
  const handleCreate = async () => {
  try {
    await createAuthority({
      name,
      phone,
      email,
      password,
    });

    setName("");
    setPhone("");
    setEmail("");
    setPassword("");

    fetchAuthorities();
  } catch (error) {
    console.error(error);
  }
};
  const handleDelete = async (
    id: string
  ) => {
    try {
      await deleteAuthority(id);

      fetchAuthorities();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div
      style={{
        padding: "20px",
        background: "#1f42ef",
        minHeight: "100vh",
        color: "white",
      }}
    >
      <h1>Authorities</h1>
       <div
  style={{
    background: "#1f42ef",
    padding: "20px",
    borderRadius: "10px",
    marginBottom: "20px",
  }}
>
  <h3>Create Authority</h3>

  <input
    placeholder="Name"
    value={name}
    onChange={(e) =>
      setName(e.target.value)
    }
  />

  <br /><br />

  <input
    placeholder="Phone"
    value={phone}
    onChange={(e) =>
      setPhone(e.target.value)
    }
  />

  <br /><br />

  <input
    placeholder="Email"
    value={email}
    onChange={(e) =>
      setEmail(e.target.value)
    }
  />

  <br /><br />

  <input
    type="password"
    placeholder="Password"
    value={password}
    onChange={(e) =>
      setPassword(e.target.value)
    }
  />

  <br /><br />

  <button
    onClick={handleCreate}
  >
    Create Authority
  </button>
</div>
      {authorities.map((user) => (
        <div
          key={user._id}
          style={{
            background: "#1f42ef",
            padding: "15px",
            marginTop: "10px",
            borderRadius: "10px",
          }}
        >
          <h3>{user.name}</h3>

          <p>{user.email}</p>

          <p>Role: {user.role}</p>

          {user.role !== "admin" && (
            <button
              onClick={() =>
                handleDelete(user._id)
              }
              style={{
                padding: "8px 15px",
                marginTop: "10px",
              }}
            >
              Delete
            </button>
          )}
        </div>
      ))}
    </div>
  );
};

export default AuthoritiesPage;