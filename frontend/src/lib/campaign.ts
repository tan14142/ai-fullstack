import { Campaign, CampaignStatus } from "../../../types/shared"

export type StatusFilter = "all" | CampaignStatus

export type CampaignActionsVisibility = {
  canDelete: boolean
  canSchedule: boolean
  canSend: boolean
}

export function normalizeStatus(status: string): CampaignStatus {
  if (status === "scheduled" || status === "sending" || status === "sent" || status === "failed") {
    return status
  }
  return "draft"
}

export function filterCampaigns(campaigns: Campaign[], filter: StatusFilter): Campaign[] {
  if (filter === "all") {
    return campaigns
  }

  return campaigns.filter(campaign => normalizeStatus(campaign.status) === filter)
}

export function canEditOrDelete(status: CampaignStatus): boolean {
  return status === "draft"
}

export function getCampaignActionsVisibility(status: CampaignStatus): CampaignActionsVisibility {
  if (status === "draft") {
    return {
      canDelete: true,
      canSchedule: true,
      canSend: true,
    }
  }

  if (status === "scheduled" || status === "sending") {
    return {
      canDelete: false,
      canSchedule: false,
      canSend: true,
    }
  }

  return {
    canDelete: false,
    canSchedule: false,
    canSend: false,
  }
}

export function paginateCampaigns(
  campaigns: Campaign[],
  page: number,
  pageSize: number,
): Campaign[] {
  if (page < 1 || pageSize < 1) {
    return []
  }

  const start = (page - 1) * pageSize
  return campaigns.slice(start, start + pageSize)
}
