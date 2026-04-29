import { DataTypes, type QueryInterface } from "sequelize"

const tableName = "CampaignRecipients"

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.createTable(tableName, {
      id: {
        allowNull: false,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        type: DataTypes.UUID,
      },
      campaign_id: {
        type: DataTypes.UUID,
      },
      recipient_id: {
        type: DataTypes.UUID,
      },
      status: {
        type: DataTypes.STRING,
      },
      sent_at: {
        type: DataTypes.DATE,
      },
      opened_at: {
        type: DataTypes.DATE,
      },
      createdAt: {
        allowNull: false,
        type: DataTypes.DATE,
      },
      updatedAt: {
        allowNull: false,
        type: DataTypes.DATE,
      },
    })

    await queryInterface.addIndex(tableName, ["campaign_id", "status"], {
      name: "campaign_recipients_campaign_status_idx",
    })
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.removeIndex(tableName, "campaign_recipients_campaign_status_idx")
    await queryInterface.dropTable(tableName)
  },
}
