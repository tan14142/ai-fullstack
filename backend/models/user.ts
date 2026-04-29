import {
  DataTypes,
  Model,
  type ModelStatic,
  type CreationOptional,
  type InferAttributes,
  type InferCreationAttributes,
  type Sequelize,
} from "sequelize"

export default class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
  declare id: CreationOptional<string>
  declare email: string | null
  declare name: string | null
  declare password_hash: string | null
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  static associate(models: { Campaign: ModelStatic<Model> }) {
    User.hasMany(models.Campaign, {
      foreignKey: "user_id",
      as: "campaigns",
    })
  }

  static initModel(sequelize: Sequelize): typeof User {
    return User.init(
      {
        id: {
          allowNull: false,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
          type: DataTypes.UUID,
        },
        email: DataTypes.STRING,
        name: DataTypes.STRING,
        password_hash: DataTypes.STRING,
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      {
        sequelize,
        modelName: "User",
        tableName: "Users",
      },
    )
  }
}
