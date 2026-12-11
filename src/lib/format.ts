export const TZ = "Asia/Jakarta";

export function rupiah(n: number | null | undefined): string {
  const v = Math.round(Number(n ?? 0));
  return `${v < 0 ? "-" : ""}Rp ${Math.abs(v).toLocaleString("id-ID")}`;
}

export function formatDateTime(d: string | Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: TZ,
  })
    .format(new Date(d))
    .replace(/\./g, ":");
}

export function formatTime(d: string | Date): string {
  return (
    new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: TZ,
    })
      .format(new Date(d))
      .replace(/\./g, ":") + " WIB"
  );
}

export function formatDateShort(d: string | Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: TZ,
  }).format(new Date(d));
}

export function longDate(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TZ,
  }).format(d);
}

/** Tanggal hari ini (WIB) format YYYY-MM-DD */
export function todayWIB(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function startOfDayWIB(date: string): Date {
  return new Date(`${date}T00:00:00+07:00`);
}

/** Rentang [start, end) dari tanggal YYYY-MM-DD (WIB); hari "to" ikut terhitung. */
export function dayRange(from?: string | null, to?: string | null) {
  const valid = (s?: string | null) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
  const start = valid(from) ? startOfDayWIB(from as string) : undefined;
  const end = valid(to)
    ? new Date(startOfDayWIB(to as string).getTime() + DAY_MS)
    : undefined;
  return { start, end };
}

export function addDays(date: string, days: number): string {
  return todayWIB(new Date(startOfDayWIB(date).getTime() + days * DAY_MS));
}
