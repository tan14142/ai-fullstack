export type CampaignStatus = "draft" | "scheduled" | "sending" | "sent" | "failed"

export type CampaignFilterStatus = CampaignStatus | "all"

export type CampaignRecipientStatus = "pending" | "sent" | "failed" | "opened"

export interface Identifiable {
  id: string
}

export interface Timestamped {
  createdAt: string
  updatedAt: string
}

export interface PaginatedResponse<T> {
  items: T[]
  next_cursor: string | null
}

export type CursorPointer<T extends string = "createdAt"> = {
  id: string
} & Record<T, string>

export interface ApiError<T = unknown> {
  error: string
  details?: T
}

export interface User extends Identifiable {
  email: string
  name: string | null
}

export type AuthResponse = {
  token: string
  user: User
}

export interface Campaign extends Identifiable, Timestamped {
  user_id: string
  title: string
  subject: string
  body: string
  status: CampaignStatus
  scheduled_at: string | null
  sent_at: string | null
}

export interface CampaignRecipient extends Identifiable, Timestamped {
  campaign_id: string
  recipient_id: string
  status: CampaignRecipientStatus
  sent_at: string | null
  opened_at: string | null
}

export interface CampaignStats {
  total: number
  sent: number
  failed: number
  opened: number
  open_rate: number
  send_rate: number
}

export interface Recipient extends Identifiable, Timestamped {
  email: string
  name: string | null
}
