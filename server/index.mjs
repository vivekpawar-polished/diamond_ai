import express from "express";
import cors from "cors";
import { PORT } from "../config/index.mjs";
import router from "./routes/index.mjs";

const app = express();
app.use(cors({ origin: /^http:\/\/localhost(:\d+)?$/ }));  // dev only
app.use(express.json());

app.use("/api", router);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message ?? "Internal server error" });
});

app.listen(PORT, () => console.log(`API server running on http://localhost:${PORT}`));
