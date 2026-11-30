import type { IconKey } from "@/lib/types";

export const ICON_KEYS = [
  "plumbing",
  "electrical",
  "ac",
  "cleaning",
  "generator",
  "painting",
  "appliance",
  "carpentry",
  "pest",
  "maintenance",
  "other",
] as const satisfies readonly IconKey[];

export const ICON_OPTIONS: { value: IconKey; label: string }[] = [
  { value: "plumbing", label: "Plumbing" },
  { value: "electrical", label: "Electrical" },
  { value: "ac", label: "Air conditioning" },
  { value: "cleaning", label: "Cleaning" },
  { value: "generator", label: "Generator" },
  { value: "painting", label: "Painting" },
  { value: "appliance", label: "Appliances" },
  { value: "carpentry", label: "Carpentry" },
  { value: "pest", label: "Pest control" },
  { value: "maintenance", label: "Maintenance" },
  { value: "other", label: "Other" },
];

export const DEFAULT_PRICING_NOTE =
  "Final price is confirmed in your quote after we review the request.";