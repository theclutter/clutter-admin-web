const TZ = "Africa/Lagos";

export const naira = (kobo: number | null | undefined) =>
  `₦${Math.round((kobo ?? 0) / 100).toLocaleString("en-NG")}`;

export const number = (value: number | null | undefined) => (value ?? 0).toLocaleString("en-NG");

export const percent = (value: number | null | undefined, digits = 0) => (value === null || value === undefined ? "—" : `${(value * 100).toFixed(digits)}%`);

export function dateTime(value: string | Date | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: TZ });
}

export function date(value: string | Date | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
}

export function shortDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString("en-NG", { day: "numeric", month: "short" });
}

export function ago(value: string | Date | null | undefined) {
  if (!value) return "never";
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);
  const future = seconds < 0;
  const abs = Math.abs(seconds);
  const unit = abs < 60 ? [abs, "s"] : abs < 3600 ? [Math.round(abs / 60), "m"] : abs < 86400 ? [Math.round(abs / 3600), "h"] : [Math.round(abs / 86400), "d"];
  if (abs < 30) return "just now";
  return future ? `in ${unit[0]}${unit[1]}` : `${unit[0]}${unit[1]} ago`;
}

export function duration(seconds: number) {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}

export const titleCase = (value: string) => value.replace(/[_.-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
