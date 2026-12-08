// Nigeria is UTC+1 all year. Dates are plain YYYY-MM-DD text, exactly like the API,
// so the time zone of the server or the browser never changes the day.
const OFFSET_MS = 60 * 60 * 1000;

export function lagosToday(): string {
  return new Date(Date.now() + OFFSET_MS).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const shortDate = new Intl.DateTimeFormat("en-NG", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const longDate = new Intl.DateTimeFormat("en-NG", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

// "Tue 3 Dec"
export function formatDate(date: string): string {
  return shortDate.format(new Date(`${date}T00:00:00Z`));
}

// "Tuesday 3 December 2026"
export function formatDateLong(date: string): string {
  return longDate.format(new Date(`${date}T00:00:00Z`));
}

export const WINDOWS: { value: "morning" | "afternoon" | "evening"; label: string; range: string }[] = [
  { value: "morning", label: "Morning", range: "8:00 AM to 12:00 PM" },
  { value: "afternoon", label: "Afternoon", range: "12:00 PM to 4:00 PM" },
  { value: "evening", label: "Evening", range: "4:00 PM to 7:00 PM" },
];

export const windowLabel = (value: string) => WINDOWS.find((w) => w.value === value)?.label ?? value;

// A label for jobs that are urgent, and nothing for the rest
export function relativeDay(date: string): "Overdue" | "Today" | "Tomorrow" | null {
  const today = lagosToday();

  if (date < today) return "Overdue";
  if (date === today) return "Today";
  if (date === addDays(today, 1)) return "Tomorrow";
  return null;
}