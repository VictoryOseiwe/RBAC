import { db } from "../config/db.js";
import { DataTypes } from "sequelize";

export const Admin = db.define(
  "Admin",
  {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      unique: true,
      allowNull: false,
      defaultValue: DataTypes.UUIDV4,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    role: {
      defaultValue: "admin",
      type: DataTypes.STRING,
    },
    refreshToken: {
      type: DataTypes.JSONB,
      defaultValue: [],
    },
  },
  {
    tableName: "admin",
  }
);
