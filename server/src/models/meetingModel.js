import mongoose from "mongoose";

const meetingSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },

    meetingType: {
      type: String,
      enum: [
        // ✅ ADMIN only
        "SCHOOL_PARENT_MEETING",

        // ✅ TEACHER only
        "REVIEW",
        "ONLINE_TEACHING",
        "THERAPY_SESSION",
        "PARENT_CONSULTATION",
      ],
      required: true,
    },

    // ✅ Link IEP plans to review meeting per student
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

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // ✅ Always store real student ObjectIds here (even if request was ["ALL"])
    students: [{ type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true }],

    parentUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", default: [] }],

    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },

    platform: {
      type: String,
      enum: ["ZOOM", "TEAMS", "GOOGLE_MEET"],
      required: true,
    },

    // ✅ Validated in routes + controller (must be real URL + platform match)
    meetingLink: { type: String, default: "" },

    agendaNotes: { type: String, default: "" },

    reminderOption: {
      type: String,
      enum: ["NONE", "BEFORE_24H", "BEFORE_1H"],
      default: "NONE",
    },

    reminderSent: { type: Boolean, default: false },
    reminderSentAt: { type: Date, default: null },

    //  NEW: Google Calendar integration
    googleEventId: { type: String, default: "" },
    googleEventLink: { type: String, default: "" },
  },
  { timestamps: true }
);

meetingSchema.index({ title: "text", agendaNotes: "text" });
meetingSchema.index({ startAt: 1 });
meetingSchema.index({ parentUsers: 1 });

export default mongoose.model("Meeting", meetingSchema);