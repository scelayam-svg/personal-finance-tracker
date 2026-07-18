import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware";
import { list, create } from "./categories.controller";

const router = Router();

router.use(requireAuth);

router.get("/", list);
router.post("/", create);

export default router;
