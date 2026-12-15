// The API stores money as whole kobo (100 kobo = 1 naira), so the maths is always exact
export function formatKobo(kobo: number): string {
  const naira = Math.floor(kobo / 100);
  const rest = kobo % 100;
  const grouped = String(naira).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return rest === 0 ? `\u20a6${grouped}` : `\u20a6${grouped}.${String(rest).padStart(2, "0")}`;
}

// "25,000" or "1500.50" to whole kobo. Returns null when it is not a valid amount.
export function nairaToKobo(input: string): number | null {
  const cleaned = input.replace(/[,\s\u20a6]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;

  const [whole, fraction = ""] = cleaned.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}