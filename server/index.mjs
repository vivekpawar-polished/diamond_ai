// Express API server — thin layer over existing src/ features
import express from "express";
import cors from "cors";
import { PORT } from "../config/index.mjs";
import searchRouter from "./routes/search.mjs";
import askRouter    from "./routes/ask.mjs";
import healthRouter from "./routes/health.mjs";
import chatRouter   from "./routes/chat.mjs";

const app = express();
app.use(cors({ origin: /^http:\/\/localhost(:\d+)?$/ }));  // dev only
app.use(express.json());

app.use("/api/search", searchRouter);
app.use("/api/ask",    askRouter);
app.use("/api/health", healthRouter);
app.use("/api/chat",   chatRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message ?? "Internal server error" });
});

app.listen(PORT, () => console.log(`API server running on http://localhost:${PORT}`));
