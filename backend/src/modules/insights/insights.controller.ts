import { Response } from "express";
import { AuthRequest } from "../../middlewares/auth.middleware";
import { generateInsights } from "./insights.service";

export async function getInsights(req: AuthRequest, res: Response) {
  const insights = await generateInsights(req.user!.userId);
  return res.status(200).json({ insights });
}