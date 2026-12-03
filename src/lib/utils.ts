import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatDistanceToNow } from "date-fns";
import { bs } from "date-fns/locale";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number) {
  return `${new Intl.NumberFormat("bs-BA").format(price)} KM`;
}

export function timeAgo(date: Date | string) {
  return formatDistanceToNow(new Date(date), { addSuffix: true, locale: bs });
}

export function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Samo putanja na ovom sajtu ("/x"), ne "//evil.com" ni "/\evil.com" (open redirect) */
export function safeNext(next: unknown, fallback = "/moj-ormar") {
  return typeof next === "string" && /^\/(?![/\\])/.test(next) ? next : fallback;
}

/** Bosanski množinski oblik: plural(1, ["artikal","artikla","artikala"]) → "artikal" (21 artikal, 3 artikla, 5/12 artikala) */
export function plural(n: number, [one, few, many]: [string, string, string]) {
  const d = n % 10, dd = n % 100;
  if (d === 1 && dd !== 11) return one;
  if (d >= 2 && d <= 4 && (dd < 12 || dd > 14)) return few;
  return many;
}
