import { api } from "./api";

export interface Insight {
  type: "warning" | "info" | "positive";
  message: string;
}

export async function getInsights(): Promise<Insight[]> {
  const response = await api.get<{ insights: Insight[] }>("/insights");
  return response.data.insights;
}