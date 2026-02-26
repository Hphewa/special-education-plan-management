// server/src/utils/overdue.js
import StudentActivity from "../models/studentActivityModel.js";

export async function markOverdueByIEP(iepId) {
  const now = new Date();

  await StudentActivity.updateMany(
    {
      iepId,
      dueDate: { $lt: now },
      status: { $in: ["ASSIGNED", "IN_PROGRESS", "SUBMITTED"] },
    },
    { $set: { status: "OVERDUE" } }
  );
}