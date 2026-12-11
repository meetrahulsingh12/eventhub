import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    category: { type: String, required: true },
    date: { type: String, required: true },
    time: { type: String, required: true },
    mode: { type: String, default: "Offline" },
    venue: { type: String, required: true },
    organizer: { type: String, required: true },
    seatsLeft: { type: Number, required: true },
    banner: { type: String, required: true },
    description: { type: String, required: true },

    organizationId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Organization",
  default: null
},
  },
  { timestamps: true }
);

export default mongoose.model("Event", eventSchema);