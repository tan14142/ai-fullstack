import Campaign from "../models/campaign.js"
import Recipient from "../models/recipient.js"
import CampaignRecipient from "../models/campaign-recipient.js"
import { Op, type WhereOptions } from "sequelize"
import type {
  CampaignFilterStatus,
  CampaignStatus,
  CampaignStats,
  CursorPointer,
  PaginatedResponse,
} from "../../types/shared.js"

export type CampaignUpdateInput = {
  title?: string
  subject?: string
  body?: string
}

export type CampaignListPointer = CursorPointer<"createdAt">

export interface CampaignService {
  createCampaign(userId: string, title: string, subject: string, body: string): Promise<Campaign>
  listCampaigns(userId: string): Promise<Campaign[]>
  listCampaignsPaginated(
    userId: string,
    options: { pageSize: number; cursor?: string; status?: CampaignFilterStatus },
  ): Promise<PaginatedResponse<Campaign>>
  getCampaignById(campaignId: string, userId: string): Promise<Campaign | null>
  updateCampaign(campaignId: string, userId: string, data: CampaignUpdateInput): Promise<Campaign>
  replaceCampaignRecipients(campaignId: string, userId: string, emails: string[]): Promise<void>
  deleteCampaign(campaignId: string, userId: string): Promise<void>
  scheduleCampaign(campaignId: string, userId: string, scheduled_at: string): Promise<Campaign>
  sendCampaign(campaignId: string, userId: string): Promise<Campaign>
  getCampaignStats(campaignId: string, userId: string): Promise<CampaignStats>
}

const encodeCursor = (pointer: CampaignListPointer): string => {
  return Buffer.from(JSON.stringify(pointer)).toString("base64url")
}

const decodeCursor = (cursor: string): CampaignListPointer => {
  try {
    const decoded = JSON.parse(
      Buffer.from(cursor, "base64url").toString("utf8"),
    ) as CampaignListPointer
    if (!decoded.createdAt || !decoded.id) {
      throw new Error("Invalid cursor")
    }
    return decoded
  } catch {
    throw new Error("Invalid cursor")
  }
}

const canEditCampaign = (campaign: Campaign): boolean => {
  if (campaign.status === "draft") {
    return true
  }

  if (
    campaign.status === "scheduled" &&
    campaign.scheduled_at &&
    campaign.scheduled_at > new Date()
  ) {
    return true
  }

  return false
}

const buildEditableCampaignPatch = (
  data: CampaignUpdateInput,
  campaign: Campaign,
): CampaignUpdateInput & {
  status?: CampaignStatus
  scheduled_at?: Date | null
} => {
  if (campaign.status === "scheduled") {
    return {
      ...data,
      status: "draft",
      scheduled_at: null,
    }
  }

  return data
}

export const createCampaignService = (
  CampaignModel: typeof Campaign,
  RecipientModel: typeof Recipient,
  CampaignRecipientModel: typeof CampaignRecipient,
): CampaignService => ({
  async createCampaign(userId: string, title: string, subject: string, body: string) {
    return CampaignModel.create({
      user_id: userId,
      title,
      subject,
      body,
      status: "draft",
    })
  },

  async listCampaigns(userId: string) {
    return CampaignModel.findAll({
      where: { user_id: userId },
      order: [["createdAt", "DESC"]],
    })
  },

  async listCampaignsPaginated(
    userId: string,
    options: { pageSize: number; cursor?: string; status?: CampaignFilterStatus },
  ) {
    const pageSize = Math.min(50, Math.max(1, options.pageSize))
    const where: WhereOptions = { user_id: userId }
    const whereWithOperators = where as WhereOptions & Record<string, unknown>
    const statusWhere = where as WhereOptions & { status?: CampaignStatus }

    if (options.status && options.status !== "all") {
      statusWhere.status = options.status
    }

    if (options.cursor) {
      const pointer = decodeCursor(options.cursor)
      whereWithOperators[Op.or as unknown as string] = [
        { createdAt: { [Op.lt]: new Date(pointer.createdAt) } },
        {
          createdAt: new Date(pointer.createdAt),
          id: { [Op.lt]: pointer.id },
        },
      ]
    }

    const rows = await CampaignModel.findAll({
      where,
      order: [
        ["createdAt", "DESC"],
        ["id", "DESC"],
      ],
      limit: pageSize + 1,
    })

    const items = rows.slice(0, pageSize)
    const hasMore = rows.length > pageSize
    const last = items[items.length - 1]

    return {
      items,
      next_cursor:
        hasMore && last
          ? encodeCursor({ createdAt: last.createdAt.toISOString(), id: last.id })
          : null,
    }
  },

  async getCampaignById(campaignId: string, userId: string) {
    return CampaignModel.findOne({
      where: { id: campaignId, user_id: userId },
      include: [{ association: "campaignRecipients", include: [{ association: "recipient" }] }],
    })
  },

  async updateCampaign(campaignId: string, userId: string, data: CampaignUpdateInput) {
    const campaign = await CampaignModel.findOne({
      where: { id: campaignId, user_id: userId },
    })

    if (!campaign) {
      throw new Error("Campaign not found")
    }

    if (!canEditCampaign(campaign)) {
      throw new Error(
        "Can only edit campaigns in draft status or scheduled campaigns before send time",
      )
    }

    await campaign.update(buildEditableCampaignPatch(data, campaign))
    return campaign
  },

  async replaceCampaignRecipients(campaignId: string, userId: string, emails: string[]) {
    const campaign = await CampaignModel.findOne({
      where: { id: campaignId, user_id: userId },
    })

    if (!campaign) {
      throw new Error("Campaign not found")
    }

    if (!canEditCampaign(campaign)) {
      throw new Error(
        "Can only edit recipients for campaigns in draft status or scheduled campaigns before send time",
      )
    }

    if (campaign.status === "scheduled") {
      await campaign.update({ status: "draft", scheduled_at: null })
    }

    const normalizedEmails = Array.from(
      new Set(emails.map(email => email.trim().toLowerCase()).filter(Boolean)),
    )

    await CampaignRecipientModel.destroy({ where: { campaign_id: campaignId } })

    if (normalizedEmails.length === 0) {
      return
    }

    const recipients = [] as Recipient[]
    for (const email of normalizedEmails) {
      const existing = await RecipientModel.findOne({ where: { email } })
      if (existing) {
        recipients.push(existing)
        continue
      }

      const created = await RecipientModel.create({ email, name: null })
      recipients.push(created)
    }

    await CampaignRecipientModel.bulkCreate(
      recipients.map(recipient => ({
        campaign_id: campaignId,
        recipient_id: recipient.id,
        status: "pending",
        sent_at: null,
        opened_at: null,
      })),
    )
  },

  async deleteCampaign(campaignId: string, userId: string) {
    const campaign = await CampaignModel.findOne({
      where: { id: campaignId, user_id: userId },
    })

    if (!campaign) {
      throw new Error("Campaign not found")
    }

    if (campaign.status !== "draft") {
      throw new Error("Can only delete campaigns in draft status")
    }

    await CampaignRecipientModel.destroy({ where: { campaign_id: campaignId } })
    await campaign.destroy()
  },

  async scheduleCampaign(campaignId: string, userId: string, scheduled_at: string) {
    const campaign = await CampaignModel.findOne({
      where: { id: campaignId, user_id: userId },
    })

    if (!campaign) {
      throw new Error("Campaign not found")
    }

    const scheduledDate = new Date(scheduled_at)
    const now = new Date()

    if (scheduledDate <= now) {
      throw new Error("scheduled_at must be a future timestamp")
    }

    if (campaign.status === "sent") {
      throw new Error("Sent campaigns cannot be rescheduled")
    }

    await campaign.update({ scheduled_at: scheduledDate, status: "scheduled" })
    return campaign
  },

  async sendCampaign(campaignId: string, userId: string) {
    const campaign = await CampaignModel.findOne({
      where: { id: campaignId, user_id: userId },
    })

    if (!campaign) {
      throw new Error("Campaign not found")
    }

    if (campaign.status === "sent") {
      throw new Error("Sending cannot be undone")
    }

    // Simulate sending - randomly mark recipients as sent or failed
    const campaignRecipients = await CampaignRecipientModel.findAll({
      where: { campaign_id: campaignId, status: "pending" },
    })

    for (const cr of campaignRecipients) {
      const isSuccess = Math.random() > 0.2 // 80% success, 20% failure
      await cr.update({
        status: isSuccess ? "sent" : "failed",
        sent_at: new Date(),
      })
    }

    await campaign.update({ status: "sent", sent_at: new Date() })
    return campaign
  },

  async getCampaignStats(campaignId: string, userId: string) {
    const campaign = await CampaignModel.findOne({
      where: { id: campaignId, user_id: userId },
    })

    if (!campaign) {
      throw new Error("Campaign not found")
    }

    const [total, sent, failed, opened] = await Promise.all([
      CampaignRecipientModel.count({ where: { campaign_id: campaignId } }),
      CampaignRecipientModel.count({ where: { campaign_id: campaignId, status: "sent" } }),
      CampaignRecipientModel.count({ where: { campaign_id: campaignId, status: "failed" } }),
      CampaignRecipientModel.count({ where: { campaign_id: campaignId, status: "opened" } }),
    ])

    const delivered = sent + opened
    const send_rate = total > 0 ? (delivered / total) * 100 : 0
    const open_rate = delivered > 0 ? (opened / delivered) * 100 : 0

    return {
      total,
      sent,
      failed,
      opened,
      open_rate: Math.round(open_rate * 100) / 100,
      send_rate: Math.round(send_rate * 100) / 100,
    }
  },
})
