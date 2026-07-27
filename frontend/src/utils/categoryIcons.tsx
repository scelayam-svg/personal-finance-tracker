import {
  Utensils,
  Car,
  Receipt,
  Film,
  HeartPulse,
  MoreHorizontal,
  type LucideIcon,
} from "lucide-react";

const iconMap: Record<string, LucideIcon> = {
  utensils: Utensils,
  car: Car,
  receipt: Receipt,
  film: Film,
  "heart-pulse": HeartPulse,
  "more-horizontal": MoreHorizontal,
};

export function getCategoryIcon(icon: string | null): LucideIcon {
  if (!icon) return MoreHorizontal;
  return iconMap[icon] ?? MoreHorizontal;
}