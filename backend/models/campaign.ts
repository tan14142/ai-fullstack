import {
  DataTypes,
  Model,
  type ModelStatic,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from "sequelize"
import type { CampaignStatus } from "../../types/shared.js"

export default class Campaign extends Model<
  InferAttributes<Campaign>,
  InferCreationAttributes<Campaign>
> {
  declare id: CreationOptional<string>
  declare user_id: string | null
  declare title: string | null
  declare subject: string | null
  declare body: string | null
  declare status: CampaignStatus | null
  declare scheduled_at: Date | null
  declare sent_at: Date | null
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static associate(models: {
    User: ModelStatic<Model>
    CampaignRecipient: ModelStatic<Model>
    Recipient: ModelStatic<Model>
  }) {
    Campaign.belongsTo(models.User, {
      foreignKey: "user_id",
      as: "user",
    })

    Campaign.hasMany(models.CampaignRecipient, {
      foreignKey: "campaign_id",
      as: "campaignRecipients",
    })

    Campaign.belongsToMany(models.Recipient, {
      through: models.CampaignRecipient,
      foreignKey: "campaign_id",
      otherKey: "recipient_id",
      as: "recipients",
    })
  }

  static initModel(sequelize: Sequelize): typeof Campaign {
    return Campaign.init(
      {
        id: {
          allowNull: false,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
          type: DataTypes.UUID,
        },
        user_id: DataTypes.UUID,
        title: DataTypes.STRING,
        subject: DataTypes.STRING,
        body: DataTypes.TEXT,
        status: DataTypes.STRING,
        scheduled_at: DataTypes.DATE,
        sent_at: DataTypes.DATE,
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      {
        sequelize,
        modelName: "Campaign",
        tableName: "Campaigns",
      },
    )
  }
}
