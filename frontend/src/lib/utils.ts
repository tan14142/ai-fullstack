import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { Temporal } from "temporal-polyfill"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function toPercent(value: number): string {
  return `${Number.isFinite(value) ? value.toFixed(1) : "0.0"}%`
}

export function localDateTimeInputToIsoInstant(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) {
    throw new Error("Invalid datetime input")
  }

  const localDateTime = Temporal.PlainDateTime.from(trimmed)
  const zoned = localDateTime.toZonedDateTime(Temporal.Now.timeZoneId())

  return zoned.toInstant().toString()
}

export function dateTimeDisplay(value: string | null | undefined): string {
  if (!value) {
    return "-"
  }

  try {
    const instant = Temporal.Instant.from(value)
    return instant.toLocaleString()
  } catch {
    return "-"
  }
}

export function nowIsoInstant(): string {
  return Temporal.Now.instant().toString()
}

export function initials(email: string): string {
  const trimmed = email.trim()
  if (!trimmed) {
    return "?"
  }

  const [left, right] = trimmed.split("@")
  if (!right) {
    return left.slice(0, 2).toUpperCase()
  }

  return `${left[0] ?? ""}${right[0] ?? ""}`.toUpperCase()
}
