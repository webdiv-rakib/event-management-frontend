import {
  Code2,
  Dumbbell,
  Laugh,
  Mic2,
  Music,
  PartyPopper,
  Presentation,
  Users,
  Wrench,
  Ticket,
  type LucideIcon,
} from "lucide-react";

export interface CategoryStyle {
  icon: LucideIcon;
  /** CSS colour (design token) used for the icon and decorative shapes. */
  color: string;
}

const FALLBACK: CategoryStyle = { icon: Ticket, color: "var(--es-primary)" };

const STYLES: Record<string, CategoryStyle> = {
  conferences: { icon: Presentation, color: "var(--es-blue)" },
  concerts: { icon: Music, color: "var(--es-link)" },
  workshops: { icon: Wrench, color: "var(--es-purple)" },
  hackathons: { icon: Code2, color: "var(--es-emerald)" },
  festivals: { icon: PartyPopper, color: "var(--es-amber)" },
  networking: { icon: Users, color: "var(--es-teal)" },
  comedy: { icon: Laugh, color: "var(--es-primary)" },
  sports: { icon: Dumbbell, color: "var(--es-blue)" },
  "live-music": { icon: Mic2, color: "var(--es-link)" },
};

export function getCategoryStyle(slug: string): CategoryStyle {
  return STYLES[slug] ?? FALLBACK;
}

/** Soft tint of a token colour, so no extra hardcoded hex values are needed. */
export function softTint(color: string, percent = 12): string {
  return `color-mix(in srgb, ${color} ${percent}%, white)`;
}
