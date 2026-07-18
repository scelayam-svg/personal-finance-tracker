import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware";
import { create, list, getOne, update, remove, exportCsv } from "./transactions.controller";

const router = Router();

router.use(requireAuth);

router.get("/export", exportCsv);
router.post("/", create);
router.get("/", list);
router.get("/:id", getOne);
router.patch("/:id", update);
router.delete("/:id", remove);

export default router;