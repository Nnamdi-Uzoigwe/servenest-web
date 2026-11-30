import clsx from "clsx";
import Link from "next/link";

const TABS = [
  { key: "services", label: "Services", href: "/admin/services" },
  { key: "categories", label: "Categories", href: "/admin/services/categories" },
] as const;

export function SectionTabs({ active }: { active: "services" | "categories" }) {
  return (
    <nav aria-label="Catalogue sections" className="flex gap-1 border-b border-line">
      {TABS.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          aria-current={tab.key === active ? "page" : undefined}
          className={clsx(
            "-mb-px border-b-2 px-3 pb-3 text-sm font-medium transition-colors",
            tab.key === active
              ? "border-ink text-ink"
              : "border-transparent text-muted hover:text-ink"
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}