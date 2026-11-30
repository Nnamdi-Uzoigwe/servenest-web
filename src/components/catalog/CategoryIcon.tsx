import {
  Bug,
  Droplets,
  Fuel,
  Hammer,
  Package,
  PaintRoller,
  Snowflake,
  Sparkles,
  WashingMachine,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { IconKey } from "@/lib/types";

const ICONS: Record<IconKey, LucideIcon> = {
  plumbing: Droplets,
  electrical: Zap,
  ac: Snowflake,
  cleaning: Sparkles,
  generator: Fuel,
  painting: PaintRoller,
  appliance: WashingMachine,
  carpentry: Hammer,
  pest: Bug,
  maintenance: Wrench,
  other: Package,
};

export function CategoryIcon({ iconKey, className }: { iconKey: IconKey; className?: string }) {
  const Icon = ICONS[iconKey] ?? Package;
  return <Icon className={className} aria-hidden />;
}