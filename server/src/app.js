import express from "express";
import cors from "cors";
import incidentRoutes from "./routes/incidentRoutes.js";
import authRoutes from "./routes/authRoutes.js";
const app = express();
app.use(cors());
app.use(express.json());
app.use("/api/incident", incidentRoutes);
app.use("/api/auth", authRoutes);
app.get("/", (req, res) => {
    res.send("AERIS Backend Running 🚀");
});
app.use("/api/incident", incidentRoutes);
export default app;
//# sourceMappingURL=app.js.map