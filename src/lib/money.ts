// The API stores money as whole kobo (100 kobo = 1 naira), so the maths is always exact

export function formatNaira(kobo: number): string {
  const whole = kobo % 100 === 0;
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(kobo / 100);
}

// "8,500" or "8500.50" becomes kobo. Anything else returns null.
export function nairaToKobo(input: string): number | null {
  const cleaned = input.replace(/[,\s\u20A6]/g, "");
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(cleaned)) return null;

  const [whole, fraction = ""] = cleaned.split(".");
  const kobo = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return kobo <= 1_000_000_000 ? kobo : null;
}

// 850000 becomes "8500", and 850050 becomes "8500.50"
export function koboToInput(kobo: number): string {
  return kobo % 100 === 0 ? String(kobo / 100) : (kobo / 100).toFixed(2);
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`;
}