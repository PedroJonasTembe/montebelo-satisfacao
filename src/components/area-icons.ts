import type { ComponentType } from "react";
import { BedDouble, UtensilsCrossed, Presentation, Flower2 } from "lucide-react";

const AREA_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  hotel: BedDouble,
  restaurante: UtensilsCrossed,
  eventos: Presentation,
  spa: Flower2,
};

export function areaIcon(slug: string) {
  return AREA_ICONS[slug] ?? BedDouble;
}
