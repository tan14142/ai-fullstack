import { Badge } from "./ui/badge"
import { normalizeStatus } from "../lib/campaign"
import { CampaignStatus } from "../../../types/shared"

type StatusBadgeProps = {
  status: string
}

function variantForStatus(status: CampaignStatus): "neutral" | "info" | "success" | "danger" {
  if (status === "scheduled" || status === "sending") {
    return "info"
  }

  if (status === "sent") {
    return "success"
  }

  if (status === "failed") {
    return "danger"
  }

  return "neutral"
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const normalized = normalizeStatus(status)

  return <Badge variant={variantForStatus(normalized)}>{normalized}</Badge>
}
