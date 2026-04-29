import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import {
  toPercent,
  localDateTimeInputToIsoInstant,
  dateTimeDisplay,
  nowIsoInstant,
  initials,
} from "./utils" // Adjust path as necessary
import { Temporal } from "temporal-polyfill"

describe("Utility Functions", () => {
  describe("toPercent", () => {
    it("formats numbers to one decimal place with % sign", () => {
      expect(toPercent(10)).toBe("10.0%")
      expect(toPercent(10.55)).toBe("10.6%")
    })

    it("returns 0.0% for non-finite values", () => {
      expect(toPercent(Infinity)).toBe("0.0%")
      // @ts-expect-error testing runtime robustness
      expect(toPercent(null)).toBe("0.0%")
    })
  })

  describe("initials", () => {
    it("returns initials from email prefix and domain", () => {
      expect(initials("john.doe@example.com")).toBe("JE")
      expect(initials("alice@work.co")).toBe("AW")
    })

    it("returns first two letters if no @ is present", () => {
      expect(initials("admin")).toBe("AD")
    })

    it("returns ? for empty strings", () => {
      expect(initials("   ")).toBe("?")
    })
  })

  describe("Temporal Date Utilities", () => {
    // We mock the TimeZone and Instant to keep tests consistent
    const mockNow = "2026-04-29T10:00:00Z"
    const mockTZ = "UTC"

    beforeEach(() => {
      vi.useFakeTimers()
      // Mocking Temporal.Now specifically
      vi.spyOn(Temporal.Now, "timeZoneId").mockReturnValue(mockTZ)
      vi.spyOn(Temporal.Now, "instant").mockReturnValue(Temporal.Instant.from(mockNow))
    })

    afterEach(() => {
      vi.useRealTimers()
      vi.restoreAllMocks()
    })

    describe("nowIsoInstant", () => {
      it("returns the current mocked instant string", () => {
        expect(nowIsoInstant()).toBe(mockNow)
      })
    })

    describe("localDateTimeInputToIsoInstant", () => {
      it("converts a local string to an ISO Instant based on system TZ", () => {
        // Input like from an <input type="datetime-local">
        const input = "2026-05-01T12:00:00"
        const result = localDateTimeInputToIsoInstant(input)

        // Since we mocked TZ to UTC, it should append Z
        expect(result).toBe("2026-05-01T12:00:00Z")
      })

      it("throws error for empty input", () => {
        expect(() => localDateTimeInputToIsoInstant(" ")).toThrow("Invalid datetime input")
      })
    })

    describe("dateTimeDisplay", () => {
      it('returns "-" for null, undefined, or empty values', () => {
        expect(dateTimeDisplay(null)).toBe("-")
        expect(dateTimeDisplay(undefined)).toBe("-")
        expect(dateTimeDisplay("")).toBe("-")
      })

      it("returns a formatted locale string for valid instants", () => {
        const iso = "2026-04-29T10:00:00Z"
        const result = dateTimeDisplay(iso)
        // Note: exact string depends on the test environment's locale
        expect(result).not.toBe("-")
        expect(result.length).toBeGreaterThan(5)
      })

      it('returns "-" for invalid date strings', () => {
        expect(dateTimeDisplay("not-a-date")).toBe("-")
      })
    })
  })
})
