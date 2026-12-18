import { Router } from "express";
import { searchDiamonds, askPolicy, handleChat, handleAgent, checkHealth } from "../controllers/diamond.controller.mjs";

const router = Router();

router.post("/search",  searchDiamonds);
router.post("/ask",     askPolicy);
router.post("/chat",    handleChat);
router.post("/agent",   handleAgent);
router.get("/health",   checkHealth);

export default router;
