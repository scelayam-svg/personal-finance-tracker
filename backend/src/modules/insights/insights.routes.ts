import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware";
import { getInsights } from "./insights.controller";

const router = Router();

router.use(requireAuth);

router.get("/", getInsights);

export default router;