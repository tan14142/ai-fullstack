import { DataTypes, type QueryInterface } from "sequelize"

const tableName = "Campaigns"

export default {
  async up(queryInterface: QueryInterface) {
    await queryInterface.createTable(tableName, {
      id: {
        allowNull: false,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        type: DataTypes.UUID,
      },
      user_id: {
        type: DataTypes.UUID,
      },
      title: {
        type: DataTypes.STRING,
      },
      subject: {
        type: DataTypes.STRING,
      },
      body: {
        type: DataTypes.TEXT,
      },
      status: {
        type: DataTypes.STRING,
      },
      scheduled_at: {
        type: DataTypes.DATE,
      },
      sent_at: {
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
  },

  async down(queryInterface: QueryInterface) {
    await queryInterface.dropTable(tableName)
  },
}
