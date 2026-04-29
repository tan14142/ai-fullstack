import {
  ApiError,
  AuthResponse,
  Campaign,
  CampaignFilterStatus,
  CampaignRecipient as SharedCampaignRecipient,
  CampaignStats,
  PaginatedResponse,
  Recipient,
} from "../../../types/shared"

type PaginatedCampaignsResponse = PaginatedResponse<Campaign>

export interface CampaignRecipient extends SharedCampaignRecipient {
  recipient?: Recipient
}

export interface CampaignDetails extends Campaign {
  campaignRecipients?: CampaignRecipient[]
  stats?: CampaignStats
}

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:3001"

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE"
  body?: unknown
  token?: string
}

function extractErrorMessage(value: unknown): string | null {
  if (!value) {
    return null
  }

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown
      if (Array.isArray(parsed) && parsed.length > 0) {
        const first = parsed[0] as { message?: unknown }
        if (typeof first?.message === "string" && first.message.trim()) {
          return first.message
        }
      }
    } catch {
      // Keep original message when it's not JSON.
    }

    return value
  }

  if (Array.isArray(value) && value.length > 0) {
    const first = value[0] as { message?: unknown }
    if (typeof first?.message === "string" && first.message.trim()) {
      return first.message
    }
  }

  if (typeof value === "object") {
    const obj = value as { error?: unknown; message?: unknown; details?: unknown }
    return (
      extractErrorMessage(obj.error) ??
      extractErrorMessage(obj.message) ??
      extractErrorMessage(obj.details)
    )
  }

  return null
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  }

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  })

  if (!response.ok) {
    let message = "Request failed"

    try {
      const data = (await response.json()) as ApiError
      message = extractErrorMessage(data) ?? message
    } catch {
      message = response.statusText || message
    }

    throw new Error(message)
  }

  if (response.status === 204) {
    return null as T
  }

  return (await response.json()) as T
}

export const api = {
  register(payload: { email: string; password: string; name: string }) {
    return request<AuthResponse>("/auth/register", {
      method: "POST",
      body: payload,
    })
  },

  login(payload: { email: string; password: string }) {
    return request<AuthResponse>("/auth/login", {
      method: "POST",
      body: payload,
    })
  },

  getCampaigns(
    token: string,
    options: { pageSize: number; cursor?: string; status?: CampaignFilterStatus } = {
      pageSize: 10,
    },
  ) {
    const params = new URLSearchParams()
    params.set("page_size", String(options.pageSize))
    if (options.cursor) {
      params.set("cursor", options.cursor)
    }
    if (options.status && options.status !== "all") {
      params.set("status", options.status)
    }

    return request<PaginatedCampaignsResponse>(`/campaigns?${params.toString()}`, { token })
  },

  createCampaign(token: string, payload: { title: string; subject: string; body: string }) {
    return request<Campaign>("/campaigns", {
      method: "POST",
      token,
      body: payload,
    })
  },

  getCampaignDetails(token: string, campaignId: string) {
    return request<CampaignDetails>(`/campaigns/${campaignId}`, { token })
  },

  getCampaignStats(token: string, campaignId: string) {
    return request<CampaignStats>(`/campaigns/${campaignId}/stats`, { token })
  },

  updateCampaign(
    token: string,
    campaignId: string,
    payload: Partial<{ title: string; subject: string; body: string }>,
  ) {
    return request<Campaign>(`/campaigns/${campaignId}`, {
      method: "PATCH",
      token,
      body: payload,
    })
  },

  replaceCampaignRecipients(token: string, campaignId: string, emails: string[]) {
    return request<CampaignDetails>(`/campaigns/${campaignId}/recipients`, {
      method: "PATCH",
      token,
      body: { emails },
    })
  },

  deleteCampaign(token: string, campaignId: string) {
    return request<null>(`/campaigns/${campaignId}`, {
      method: "DELETE",
      token,
    })
  },

  scheduleCampaign(token: string, campaignId: string, scheduledAt: string) {
    return request<Campaign>(`/campaigns/${campaignId}/schedule`, {
      method: "POST",
      token,
      body: { scheduled_at: scheduledAt },
    })
  },

  sendCampaign(token: string, campaignId: string) {
    return request<Campaign>(`/campaigns/${campaignId}/send`, {
      method: "POST",
      token,
    })
  },

  getRecipients(token: string) {
    return request<Recipient[]>("/recipients", { token })
  },

  createRecipient(token: string, payload: { email: string; name?: string }) {
    return request<Recipient>("/recipient", {
      method: "POST",
      token,
      body: payload,
    })
  },
}
