import dotenv from "dotenv";
import app from "./app.js";
import connectDB from "./config/db.js";
dotenv.config();
console.log("MONGO URI EXISTS:", !!process.env.MONGO_URI);
await connectDB();
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`AERIS Server Running On Port ${PORT}`);
});
//# sourceMappingURL=server.js.map