import mongoose from "mongoose";

const meetingSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },

    meetingType: {
      type: String,
      enum: [
        "SCHOOL_PARENT_MEETING",
        "REVIEW",
        "ONLINE_TEACHING",
        "THERAPY_SESSION",
        "PARENT_CONSULTATION",
      ],
      required: true,
    },

    reviewLinks: {
      type: [
        {
          studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Student",
            required: true,
          },
          iepPlanIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "IEPPlan" }],
        },
      ],
      default: [],
    },

    objectives: { type: String, default: "" },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    students: [{ type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true }],

    parentUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", default: [] }],

    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },

    platform: {
      type: String,
      enum: ["ZOOM", "TEAMS", "GOOGLE_MEET"],
      required: true,
    },

    meetingLink: { type: String, default: "" },

    agendaNotes: { type: String, default: "" },

    reminderOption: {
      type: String,
      enum: ["NONE", "BEFORE_24H", "BEFORE_1H"],
      default: "NONE",
    },

    reminderSent: { type: Boolean, default: false },
    reminderSentAt: { type: Date, default: null },
    // google Calendar integration
    googleEventId: { type: String, default: "" },
    googleEventLink: { type: String, default: "" },

    //  NEW: Recording (YouTube) — only after completed
    recordingUrl: { type: String, default: "" },
    recordingTitle: { type: String, default: "" },
    recordingNotes: { type: String, default: "" },
    recordingAddedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    recordingAddedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

meetingSchema.index({ title: "text", agendaNotes: "text" });
meetingSchema.index({ startAt: 1 });
meetingSchema.index({ parentUsers: 1 });

export default mongoose.model("Meeting", meetingSchema);