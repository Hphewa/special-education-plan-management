import { useMemo, useState } from "react";
import api, { extractErrorMessage } from "../../../lib/api";
import SectionCard from "../../../components/common/SectionCard";

const priorityAreaOptions = [
  "Academic",
  "Behavioral",
  "Social",
  "Emotional",
  "Motor Skills",
];

const goalCategoryOptions = ["Reading", "Math", "Behavior", "Communication", "Other"];
const measurementUnitOptions = ["Words per minute", "Minutes", "Percentage", "Score"];
const measurementMethodOptions = ["Observation", "Weekly assessment", "Quiz results"];

const createPriorityArea = () => ({
  category: "Academic",
  description: "",
});

const createGoal = () => ({
  goalTitle: "",
  goalDescription: "",
  goalCategory: "Reading",
  baselineValue: 0,
  targetValue: 1,
  measurementUnit: "Percentage",
  measurementMethod: "Observation",
  reviewDate: "",
});

const createInitialForm = () => ({
  planTitle: "",
  studentId: "",
  academicYear: getDefaultAcademicYear(),
  startDate: "",
  endDate: "",
  planStatus: "DRAFT",
  strengthsText: "",
  challengesText: "",
  priorityAreas: [createPriorityArea()],
  goals: [createGoal()],
});

function getDefaultAcademicYear() {
  const now = new Date();
  const year = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  return `${year}/${year + 1}`;
}

function parseList(text) {
  return text
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function isAcademicYearValid(value) {
  if (!/^\d{4}\/\d{4}$/.test(value)) {
    return false;
  }

  const [first, second] = value.split("/").map(Number);
  return second === first + 1;
}

function validateForm(form) {
  if (!form.planTitle.trim() || !form.studentId || !form.academicYear || !form.startDate || !form.endDate) {
    return "Plan title, student, academic year, start date, and end date are required.";
  }

  if (!isAcademicYearValid(form.academicYear)) {
    return "Academic year must be in the format 2025/2026.";
  }

  const startDate = new Date(form.startDate);
  const endDate = new Date(form.endDate);
  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return "Start date and end date must be valid dates.";
  }

  if (startDate > endDate) {
    return "Start date must be before end date.";
  }

  if (startDate < oneYearAgo) {
    return "Start date is too far in the past.";
  }

  for (const priorityArea of form.priorityAreas) {
    if (!priorityArea.description.trim()) {
      return "Each priority area needs a description.";
    }
  }

  for (const goal of form.goals) {
    if (!goal.goalTitle.trim() || !goal.reviewDate) {
      return "Each goal needs a title and review date.";
    }

    if (Number(goal.targetValue) <= Number(goal.baselineValue)) {
      return "Each goal must have a target value greater than the baseline value.";
    }
  }

  return "";
}

function TextareaListHint({ text }) {
  return <p className="mt-2 text-xs text-muted">{text}</p>;
}

function IEPPlanCreateSection({ students, onCreated }) {
  const [form, setForm] = useState(createInitialForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const sortedStudents = useMemo(
    () => [...students].sort((left, right) => left.fullName.localeCompare(right.fullName)),
    [students]
  );

  const updateField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
  };

  const updatePriorityArea = (index, field, value) => {
    setForm((current) => ({
      ...current,
      priorityAreas: current.priorityAreas.map((priorityArea, priorityIndex) =>
        priorityIndex === index ? { ...priorityArea, [field]: value } : priorityArea
      ),
    }));
  };

  const updateGoal = (index, field, value) => {
    setForm((current) => ({
      ...current,
      goals: current.goals.map((goal, goalIndex) =>
        goalIndex === index ? { ...goal, [field]: value } : goal
      ),
    }));
  };

  const addPriorityArea = () => {
    setForm((current) => ({
      ...current,
      priorityAreas: [...current.priorityAreas, createPriorityArea()],
    }));
  };

  const removePriorityArea = (index) => {
    setForm((current) => ({
      ...current,
      priorityAreas:
        current.priorityAreas.length === 1
          ? current.priorityAreas
          : current.priorityAreas.filter((_, priorityIndex) => priorityIndex !== index),
    }));
  };

  const addGoal = () => {
    setForm((current) => ({
      ...current,
      goals: [...current.goals, createGoal()],
    }));
  };

  const removeGoal = (index) => {
    setForm((current) => ({
      ...current,
      goals: current.goals.length === 1 ? current.goals : current.goals.filter((_, goalIndex) => goalIndex !== index),
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const validationError = validateForm(form);
    if (validationError) {
      setError(validationError);
      return;
    }

    const payload = {
      planTitle: form.planTitle.trim(),
      studentId: form.studentId,
      academicYear: form.academicYear.trim(),
      startDate: form.startDate,
      endDate: form.endDate,
      planStatus: form.planStatus,
      strengths: parseList(form.strengthsText),
      challenges: parseList(form.challengesText),
      priorityAreas: form.priorityAreas.map((priorityArea) => ({
        category: priorityArea.category,
        description: priorityArea.description.trim(),
      })),
      goals: form.goals.map((goal) => ({
        goalTitle: goal.goalTitle.trim(),
        goalDescription: goal.goalDescription.trim(),
        goalCategory: goal.goalCategory,
        baselineValue: Number(goal.baselineValue),
        targetValue: Number(goal.targetValue),
        measurementUnit: goal.measurementUnit,
        measurementMethod: goal.measurementMethod,
        reviewDate: goal.reviewDate,
      })),
    };

    setSubmitting(true);

    try {
      await api.post("/iep-plans", payload);
      setSuccess("IEP plan created successfully.");
      setForm(createInitialForm());
      onCreated();
    } catch (submitError) {
      setError(extractErrorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SectionCard
      title="Create IEP plan"
      subtitle="Teacher-friendly plan builder aligned with the current backend create rules."
    >
      <form className="space-y-8" onSubmit={handleSubmit}>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-text">Plan title</span>
            <input
              className="input"
              type="text"
              value={form.planTitle}
              onChange={(event) => updateField("planTitle", event.target.value)}
              placeholder="Grade 3 reading improvement plan"
              required
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-text">Student</span>
            <select
              className="input"
              value={form.studentId}
              onChange={(event) => updateField("studentId", event.target.value)}
              required
            >
              <option value="">Select assigned student</option>
              {sortedStudents.map((student) => (
                <option key={student._id} value={student._id}>
                  {student.fullName} - {student.studentCode}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-text">Academic year</span>
            <input
              className="input"
              type="text"
              value={form.academicYear}
              onChange={(event) => updateField("academicYear", event.target.value)}
              placeholder="2025/2026"
              required
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-text">Start date</span>
            <input
              className="input"
              type="date"
              value={form.startDate}
              onChange={(event) => updateField("startDate", event.target.value)}
              required
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-text">End date</span>
            <input
              className="input"
              type="date"
              value={form.endDate}
              onChange={(event) => updateField("endDate", event.target.value)}
              required
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-text">Plan status</span>
            <select
              className="input"
              value={form.planStatus}
              onChange={(event) => updateField("planStatus", event.target.value)}
            >
              <option value="DRAFT">DRAFT</option>
              <option value="ACTIVE">ACTIVE</option>
            </select>
          </label>
        </div>

        <div className="grid gap-4 xl:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-text">Strengths</span>
            <textarea
              className="input min-h-36"
              value={form.strengthsText}
              onChange={(event) => updateField("strengthsText", event.target.value)}
              placeholder={"Enter one strength per line\nGood verbal recall\nResponds well to routine"}
            />
            <TextareaListHint text="Each line becomes one item in the strengths array." />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-medium text-text">Challenges</span>
            <textarea
              className="input min-h-36"
              value={form.challengesText}
              onChange={(event) => updateField("challengesText", event.target.value)}
              placeholder={"Enter one challenge per line\nNeeds support with comprehension\nGets distracted during long tasks"}
            />
            <TextareaListHint text="Each line becomes one item in the challenges array." />
          </label>
        </div>

        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-text">Priority areas</h3>
              <p className="text-sm text-muted">Add focus areas for the plan.</p>
            </div>
            <button className="btn-support" type="button" onClick={addPriorityArea}>
              Add priority area
            </button>
          </div>

          <div className="space-y-4">
            {form.priorityAreas.map((priorityArea, index) => (
              <div
                key={`priority-${index}`}
                className="rounded-3xl border border-primary/10 bg-background p-4 shadow-card"
              >
                <div className="grid gap-4 md:grid-cols-[220px_1fr_auto] md:items-end">
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-text">Category</span>
                    <select
                      className="input"
                      value={priorityArea.category}
                      onChange={(event) => updatePriorityArea(index, "category", event.target.value)}
                    >
                      {priorityAreaOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-text">Description</span>
                    <input
                      className="input"
                      type="text"
                      value={priorityArea.description}
                      onChange={(event) => updatePriorityArea(index, "description", event.target.value)}
                      placeholder="Describe the main focus area"
                    />
                  </label>

                  <button
                    className="btn-secondary"
                    type="button"
                    onClick={() => removePriorityArea(index)}
                    disabled={form.priorityAreas.length === 1}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-text">Goals</h3>
              <p className="text-sm text-muted">
                Backend rule: each goal must have a target value greater than baseline.
              </p>
            </div>
            <button className="btn-support" type="button" onClick={addGoal}>
              Add goal
            </button>
          </div>

          <div className="space-y-4">
            {form.goals.map((goal, index) => (
              <div key={`goal-${index}`} className="rounded-3xl border border-primary/10 bg-background p-5 shadow-card">
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h4 className="text-base font-semibold text-text">Goal {index + 1}</h4>
                    <p className="text-sm text-muted">Define title, metrics, and review date.</p>
                  </div>
                  <button
                    className="btn-secondary"
                    type="button"
                    onClick={() => removeGoal(index)}
                    disabled={form.goals.length === 1}
                  >
                    Remove goal
                  </button>
                </div>

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  <label className="block md:col-span-2 xl:col-span-2">
                    <span className="mb-2 block text-sm font-medium text-text">Goal title</span>
                    <input
                      className="input"
                      type="text"
                      value={goal.goalTitle}
                      onChange={(event) => updateGoal(index, "goalTitle", event.target.value)}
                      placeholder="Improve reading fluency"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-text">Goal category</span>
                    <select
                      className="input"
                      value={goal.goalCategory}
                      onChange={(event) => updateGoal(index, "goalCategory", event.target.value)}
                    >
                      {goalCategoryOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block md:col-span-2 xl:col-span-3">
                    <span className="mb-2 block text-sm font-medium text-text">Goal description</span>
                    <textarea
                      className="input min-h-28"
                      value={goal.goalDescription}
                      onChange={(event) => updateGoal(index, "goalDescription", event.target.value)}
                      placeholder="Describe the expected improvement and classroom support approach."
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-text">Baseline value</span>
                    <input
                      className="input"
                      type="number"
                      min="0"
                      value={goal.baselineValue}
                      onChange={(event) => updateGoal(index, "baselineValue", event.target.value)}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-text">Target value</span>
                    <input
                      className="input"
                      type="number"
                      min="0"
                      value={goal.targetValue}
                      onChange={(event) => updateGoal(index, "targetValue", event.target.value)}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-text">Review date</span>
                    <input
                      className="input"
                      type="date"
                      value={goal.reviewDate}
                      onChange={(event) => updateGoal(index, "reviewDate", event.target.value)}
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-sm font-medium text-text">Measurement unit</span>
                    <select
                      className="input"
                      value={goal.measurementUnit}
                      onChange={(event) => updateGoal(index, "measurementUnit", event.target.value)}
                    >
                      {measurementUnitOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block md:col-span-2">
                    <span className="mb-2 block text-sm font-medium text-text">Measurement method</span>
                    <select
                      className="input"
                      value={goal.measurementMethod}
                      onChange={(event) => updateGoal(index, "measurementMethod", event.target.value)}
                    >
                      {measurementMethodOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>

        {error ? (
          <div className="alert-error">{error}</div>
        ) : null}

        {success ? (
          <div className="alert-success">{success}</div>
        ) : null}

        <div className="flex flex-col gap-3 border-t border-primary/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted">
            Only students assigned to the logged-in teacher are available here, matching the backend access rule.
          </p>
          <button className="btn-primary" type="submit" disabled={submitting || !students.length}>
            {submitting ? "Creating plan..." : "Create IEP plan"}
          </button>
        </div>
      </form>
    </SectionCard>
  );
}

export default IEPPlanCreateSection;
