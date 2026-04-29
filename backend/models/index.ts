import type { Sequelize } from "sequelize"
import Campaign from "./campaign.js"
import CampaignRecipient from "./campaign-recipient.js"
import Recipient from "./recipient.js"
import User from "./user.js"

export type AppModels = {
  User: typeof User
  Campaign: typeof Campaign
  Recipient: typeof Recipient
  CampaignRecipient: typeof CampaignRecipient
}

const initModels = (sequelize: Sequelize): AppModels => {
  const models: AppModels = {
    User: User.initModel(sequelize),
    Campaign: Campaign.initModel(sequelize),
    Recipient: Recipient.initModel(sequelize),
    CampaignRecipient: CampaignRecipient.initModel(sequelize),
  }

  models.User.associate(models)
  models.Campaign.associate(models)
  models.Recipient.associate(models)
  models.CampaignRecipient.associate(models)

  return models
}

export { User, Campaign, Recipient, CampaignRecipient, initModels }
