import mongoose from "mongoose";

const organizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    password: { type: String, required: true },
    logo: {
      type: String,
      default: "https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=200",
    },
    description: { type: String, default: "" },
    isActive: {
  type: Boolean,
  default: true,
},
  },
  { timestamps: true }
);

export default mongoose.model("Organization", organizationSchema);