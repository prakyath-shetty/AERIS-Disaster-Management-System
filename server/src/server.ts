import dotenv from "dotenv";
import app from "./app.js";
import connectDB from "./config/db.js";

import { createServer } from "http";
import { Server } from "socket.io";

dotenv.config();

console.log(
  "MONGO URI EXISTS:",
  !!process.env.MONGO_URI
);

await connectDB();

const PORT = process.env.PORT || 5000;

const httpServer = createServer(app);

export const io = new Server(httpServer, {
  cors: {
    origin: "*",
  },
});

io.on("connection", (socket) => {
  console.log(
    "⚡ Client Connected:",
    socket.id
  );

  socket.on("disconnect", () => {
    console.log(
      "❌ Client Disconnected:",
      socket.id
    );
  });
});

httpServer.listen(PORT, () => {
  console.log(
    `AERIS Server Running On Port ${PORT}`
  );
});