import { useEffect, useRef, useState } from "react";
import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import API_URL from "../config/api";

export type CitizenUpdateConnection = "idle" | "connecting" | "connected" | "reconnecting";

interface StoredUser {
  role?: string;
}

const isSignedInCitizen = () => {
  if (!localStorage.getItem("token")) return false;
  try {
    const user = JSON.parse(localStorage.getItem("user") ?? "{}") as StoredUser;
    return user.role?.toUpperCase() === "CITIZEN";
  } catch {
    return false;
  }
};

export function useCitizenIncidentUpdates(
  onUpdate: () => void | Promise<void>,
  enabled = true,
): CitizenUpdateConnection {
  const [connection, setConnection] = useState<CitizenUpdateConnection>("idle");
  const updateRef = useRef(onUpdate);

  useEffect(() => {
    updateRef.current = onUpdate;
  }, [onUpdate]);

  useEffect(() => {
    if (!enabled) return;
    const token = localStorage.getItem("token");
    if (!token || !isSignedInCitizen()) return;

    const backendUrl = API_URL.replace(/\/api\/?$/, "");
    let active = true;
    const client = new Client({
      webSocketFactory: () => new SockJS(`${backendUrl}/ws`),
      connectHeaders: { Authorization: `Bearer ${token}` },
      reconnectDelay: 5000,
    });

    client.onConnect = () => {
      if (!active) return;
      setConnection("connected");
      client.subscribe(
        "/user/queue/incident-updates",
        () => { void updateRef.current(); },
        { Authorization: `Bearer ${token}` },
      );
    };
    client.onWebSocketClose = () => { if (active) setConnection("reconnecting"); };
    client.onWebSocketError = () => { if (active) setConnection("reconnecting"); };
    client.onStompError = () => { if (active) setConnection("reconnecting"); };
    void client.activate();

    return () => {
      active = false;
      void client.deactivate();
    };
  }, [enabled]);

  if (!enabled || !isSignedInCitizen()) return "idle";
  return connection === "idle" ? "connecting" : connection;
}
