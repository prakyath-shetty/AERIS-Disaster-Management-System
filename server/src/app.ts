import express from "express";
import cors from "cors";
import incidentRoutes from "./routes/incidentRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import timelineRoutes from "./routes/timelineRoutes.js";
import EscalationRoutes from "./routes/EscalationRoutes.js";
import emergencyResourceRoutes from "./routes/emergencyResourceRoutes.js";
const app = express();
app.use(cors());
app.use(express.json());
app.use("/api/incident", incidentRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/timeline", timelineRoutes);
import smsRoutes from "./routes/smsRoutes.js";
app.use("/api/sms", smsRoutes);
app.use("/api/Escalation",EscalationRoutes);
app.use("/api/resources",emergencyResourceRoutes);
app.use(
  "/api/dashboard",
  dashboardRoutes
);
app.get("/", (req, res) => {
  res.send("AERIS Backend Running 🚀");
});

app.use("/api/incident", incidentRoutes);

export default app