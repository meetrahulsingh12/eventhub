import mongoose from "mongoose";

const registrationSchema = new mongoose.Schema(
  {
    regId: { type: String, required: true, unique: true },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    ticketCategory: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model("Registration", registrationSchema);
