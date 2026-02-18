import mongoose from "mongoose";

const meetingSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },

    meetingType: {
      type: String,
      enum: ["REVIEW", "THERAPY", "ONLINE_TEACHING", "PARENT_CONSULTATION"],
      required: true,
    },

    objectives: { type: String, default: "" },

    // who created/scheduled this meeting
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    // selected students
    students: [{ type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true }],

    // automatically included parent user accounts (derived from selected students)
    parentUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", default: [] }],

    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },

    platform: { type: String, enum: ["ZOOM", "TEAMS", "GOOGLE_MEET"], required: true },
    meetingLink: { type: String, default: "" },

    agendaNotes: { type: String, default: "" },

    status: {
      type: String,
      enum: ["UPCOMING", "CANCELLED"],
      default: "UPCOMING",
    },

    cancelReason: { type: String, default: "" },
    cancelledAt: { type: Date, default: null },

    reminderOption: {
      type: String,
      enum: ["NONE", "BEFORE_24H", "BEFORE_1H"],
      default: "NONE",
    },
  },
  { timestamps: true }
);

// Helpful index for listing/searching
meetingSchema.index({ title: "text", agendaNotes: "text" });
meetingSchema.index({ startAt: 1 });
meetingSchema.index({ parentUsers: 1 });

export default mongoose.model("Meeting", meetingSchema);
