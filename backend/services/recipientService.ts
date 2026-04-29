import Recipient from "../models/recipient.js"

export interface RecipientService {
  createRecipient(email: string, name?: string): Promise<Recipient>
  listRecipients(): Promise<Recipient[]>
}

export const createRecipientService = (RecipientModel: typeof Recipient): RecipientService => ({
  async createRecipient(email: string, name?: string) {
    const existing = await RecipientModel.findOne({ where: { email } })
    if (existing) {
      return existing
    }

    return RecipientModel.create({
      email,
      name: name || null,
    })
  },

  async listRecipients() {
    return RecipientModel.findAll({
      order: [["createdAt", "DESC"]],
    })
  },
})
