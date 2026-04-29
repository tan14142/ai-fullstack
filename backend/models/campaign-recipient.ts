import {
  DataTypes,
  Model,
  type ModelStatic,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from "sequelize"
import type { CampaignRecipientStatus } from "../../types/shared.js"

export default class CampaignRecipient extends Model<
  InferAttributes<CampaignRecipient>,
  InferCreationAttributes<CampaignRecipient>
> {
  declare id: CreationOptional<string>
  declare campaign_id: string | null
  declare recipient_id: string | null
  declare status: CampaignRecipientStatus | null
  declare sent_at: Date | null
  declare opened_at: Date | null
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static associate(models: { Campaign: ModelStatic<Model>; Recipient: ModelStatic<Model> }) {
    CampaignRecipient.belongsTo(models.Campaign, {
      foreignKey: "campaign_id",
      as: "campaign",
    })

    CampaignRecipient.belongsTo(models.Recipient, {
      foreignKey: "recipient_id",
      as: "recipient",
    })
  }

  static initModel(sequelize: Sequelize): typeof CampaignRecipient {
    return CampaignRecipient.init(
      {
        id: {
          allowNull: false,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
          type: DataTypes.UUID,
        },
        campaign_id: DataTypes.UUID,
        recipient_id: DataTypes.UUID,
        status: DataTypes.STRING,
        sent_at: DataTypes.DATE,
        opened_at: DataTypes.DATE,
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      {
        sequelize,
        modelName: "CampaignRecipient",
        tableName: "CampaignRecipients",
      },
    )
  }
}
