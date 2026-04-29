import { describe, it, expect } from "vitest"
import {
  normalizeStatus,
  filterCampaigns,
  canEditOrDelete,
  getCampaignActionsVisibility,
  paginateCampaigns,
} from "./campaign" // Adjust path as necessary
import { Campaign } from "../../../types/shared"

describe("Campaign Utilities", () => {
  describe("normalizeStatus", () => {
    it("returns the status if it is a valid CampaignStatus", () => {
      expect(normalizeStatus("scheduled")).toBe("scheduled")
      expect(normalizeStatus("sending")).toBe("sending")
      expect(normalizeStatus("sent")).toBe("sent")
      expect(normalizeStatus("failed")).toBe("failed")
    })

    it('returns "draft" for unknown or invalid statuses', () => {
      expect(normalizeStatus("archived")).toBe("draft")
      expect(normalizeStatus("")).toBe("draft")
      // @ts-expect-error - testing runtime resilience
      expect(normalizeStatus(null)).toBe("draft")
    })
  })

  describe("filterCampaigns", () => {
    const mockCampaigns = [
      { id: "1", status: "draft" },
      { id: "2", status: "sent" },
      { id: "3", status: "scheduled" },
    ] as Campaign[]

    it('returns all campaigns when filter is "all"', () => {
      expect(filterCampaigns(mockCampaigns, "all")).toHaveLength(3)
    })

    it("filters campaigns by a specific status", () => {
      const filtered = filterCampaigns(mockCampaigns, "sent")
      expect(filtered).toHaveLength(1)
      expect(filtered[0].id).toBe("2")
    })

    it("returns an empty array if no campaigns match the status", () => {
      expect(filterCampaigns(mockCampaigns, "failed")).toHaveLength(0)
    })
  })

  describe("canEditOrDelete", () => {
    it("returns true only for draft status", () => {
      expect(canEditOrDelete("draft")).toBe(true)
      expect(canEditOrDelete("sent")).toBe(false)
      expect(canEditOrDelete("scheduled")).toBe(false)
    })
  })

  describe("getCampaignActionsVisibility", () => {
    it("shows all actions for draft status", () => {
      expect(getCampaignActionsVisibility("draft")).toEqual({
        canDelete: true,
        canSchedule: true,
        canSend: true,
      })
    })

    it("allows only sending for scheduled or sending statuses", () => {
      const expected = { canDelete: false, canSchedule: false, canSend: true }
      expect(getCampaignActionsVisibility("scheduled")).toEqual(expected)
      expect(getCampaignActionsVisibility("sending")).toEqual(expected)
    })

    it("disables all actions for terminal statuses (sent/failed)", () => {
      const expected = { canDelete: false, canSchedule: false, canSend: false }
      expect(getCampaignActionsVisibility("sent")).toEqual(expected)
      expect(getCampaignActionsVisibility("failed")).toEqual(expected)
    })
  })

  describe("paginateCampaigns", () => {
    const list = Array.from({ length: 10 }, (_, i) => ({ id: `${i + 1}` })) as Campaign[]

    it("returns the correct slice for the first page", () => {
      const result = paginateCampaigns(list, 1, 3)
      expect(result).toHaveLength(3)
      expect(result[0].id).toBe("1")
      expect(result[2].id).toBe("3")
    })

    it("returns the correct slice for middle pages", () => {
      const result = paginateCampaigns(list, 2, 3)
      expect(result).toHaveLength(3)
      expect(result[0].id).toBe("4")
    })

    it("returns empty array for invalid page or pageSize", () => {
      expect(paginateCampaigns(list, 0, 5)).toEqual([])
      expect(paginateCampaigns(list, 1, 0)).toEqual([])
    })

    it("handles requests beyond the list length", () => {
      const result = paginateCampaigns(list, 5, 5)
      expect(result).toEqual([])
    })
  })
})
