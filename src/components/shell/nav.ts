import {
  CalendarCheck,
  CreditCard,
  Layers,
  LayoutDashboard,
  Truck,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact: boolean;
  // Which count to show next to the item
  badge?: "bookings" | "technicians" | "dispatch" | "payments";
}

// Pages are added here as their backend modules are built
export const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck, exact: false, badge: "bookings" },
  { href: "/admin/dispatch", label: "Dispatch", icon: Truck, exact: false, badge: "dispatch" },
  { href: "/admin/payments", label: "Payments", icon: CreditCard, exact: false, badge: "payments" },
  { href: "/admin/technicians", label: "Technicians", icon: Wrench, exact: false, badge: "technicians" },
  { href: "/admin/services", label: "Services", icon: Layers, exact: false },
];

export type NavBadges = Partial<Record<NonNullable<NavItem["badge"]>, number>>;