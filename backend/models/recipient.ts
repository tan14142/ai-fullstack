import {
  DataTypes,
  Model,
  type ModelStatic,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from "sequelize"

export default class Recipient extends Model<
  InferAttributes<Recipient>,
  InferCreationAttributes<Recipient>
> {
  declare id: CreationOptional<string>
  declare email: string | null
  declare name: string | null
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static associate(models: {
    CampaignRecipient: ModelStatic<Model>
    Campaign: ModelStatic<Model>
  }) {
    Recipient.hasMany(models.CampaignRecipient, {
      foreignKey: "recipient_id",
      as: "campaignRecipients",
    })

    Recipient.belongsToMany(models.Campaign, {
      through: models.CampaignRecipient,
      foreignKey: "recipient_id",
      otherKey: "campaign_id",
      as: "campaigns",
    })
  }

  static initModel(sequelize: Sequelize): typeof Recipient {
    return Recipient.init(
      {
        id: {
          allowNull: false,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
          type: DataTypes.UUID,
        },
        email: DataTypes.STRING,
        name: DataTypes.STRING,
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      {
        sequelize,
        modelName: "Recipient",
        tableName: "Recipients",
      },
    )
  }
}
