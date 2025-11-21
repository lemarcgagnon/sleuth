// models/Settings.js
import mongoose from "mongoose";

const SettingsSchema = new mongoose.Schema(
  {
    // Type of setting (e.g., 'llm', 'app', 'user')
    category: {
      type: String,
      required: true,
      enum: ["llm", "app", "user", "security"],
      default: "app",
    },

    // Unique key for this setting
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    // Human-readable label
    label: {
      type: String,
      required: true,
      trim: true,
    },

    // Setting value (flexible, can be any type)
    value: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },

    // Optional description
    description: {
      type: String,
      trim: true,
    },

    // Is this the active/default setting?
    isActive: {
      type: Boolean,
      default: false,
    },

    // Is this setting encrypted/sensitive?
    isEncrypted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Index for fast lookups
SettingsSchema.index({ category: 1, key: 1 });
SettingsSchema.index({ isActive: 1 });

export default mongoose.models.Settings ||
  mongoose.model("Settings", SettingsSchema);
