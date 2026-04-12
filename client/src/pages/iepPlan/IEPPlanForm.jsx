import { Button, Field, Input, Select, Textarea } from "../../components/ui.jsx";
import {
  createActivityAssignment,
  createGoal,
  createPriorityArea,
  getTodayDateInput,
  goalCategories,
  measurementMethods,
  measurementUnits,
  priorityAreaCategories,
} from "./iepPlanFormHelpers.js";

export default function IEPPlanForm({
  form,
  setForm,
  students,
  submitting,
  loadingStudents,
  submitLabel,
  onSubmit,
  onCancel,
  statusOptions,
  enableActivityAssignments = false,
  activities = [],
  loadingActivities = false,
  lockedGoalIds = new Set(),
  isActivePlan = false,
}) {
  function updateField(name, value) {
    setForm((current) => {
      if (name === "startDate") {
        const nextStartDate = value;
        return {
          ...current,
          startDate: nextStartDate,
          endDate:
            current.endDate && nextStartDate && current.endDate < nextStartDate ? nextStartDate : current.endDate,
          goals: current.goals.map((goal) => ({
            ...goal,
            reviewDate:
              goal.reviewDate && nextStartDate && goal.reviewDate < nextStartDate ? nextStartDate : goal.reviewDate,
            linkedActivities: (goal.linkedActivities || []).map((assignment) => ({
              ...assignment,
              dueDate:
                assignment.dueDate && nextStartDate && assignment.dueDate < nextStartDate
                  ? nextStartDate
                  : assignment.dueDate,
            })),
          })),
        };
      }

      if (name === "endDate") {
        return {
          ...current,
          endDate: value,
          goals: current.goals.map((goal) => ({
            ...goal,
            reviewDate: goal.reviewDate && value && goal.reviewDate > value ? value : goal.reviewDate,
            linkedActivities: (goal.linkedActivities || []).map((assignment) => ({
              ...assignment,
              dueDate:
                assignment.dueDate && value && assignment.dueDate > value ? value : assignment.dueDate,
            })),
          })),
        };
      }

      return { ...current, [name]: value };
    });
  }

  function updatePriorityArea(index, name, value) {
    setForm((current) => ({
      ...current,
      priorityAreas: current.priorityAreas.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [name]: value } : item
      ),
    }));
  }

  function addPriorityArea() {
    setForm((current) => ({
      ...current,
      priorityAreas: [...current.priorityAreas, createPriorityArea()],
    }));
  }

  function removePriorityArea(index) {
    setForm((current) => ({
      ...current,
      priorityAreas:
        current.priorityAreas.length === 1
          ? [createPriorityArea()]
          : current.priorityAreas.filter((_, itemIndex) => itemIndex !== index),
    }));
  }

  function updateGoal(index, name, value) {
    setForm((current) => ({
      ...current,
      goals: current.goals.map((goal, goalIndex) =>
        goalIndex === index ? { ...goal, [name]: value } : goal
      ),
    }));
  }

  function addGoal() {
    setForm((current) => ({
      ...current,
      goals: [...current.goals, createGoal()],
    }));
  }

  function removeGoal(index) {
    setForm((current) => ({
      ...current,
      goals: current.goals.length === 1 ? [createGoal()] : current.goals.filter((_, goalIndex) => goalIndex !== index),
    }));
  }

  function updateGoalActivity(goalIndex, assignmentIndex, name, value) {
    setForm((current) => ({
      ...current,
      goals: current.goals.map((goal, currentGoalIndex) =>
        currentGoalIndex === goalIndex
          ? {
              ...goal,
              linkedActivities: (goal.linkedActivities || []).map((assignment, currentAssignmentIndex) =>
                currentAssignmentIndex === assignmentIndex ? { ...assignment, [name]: value } : assignment
              ),
            }
          : goal
      ),
    }));
  }

  function addGoalActivity(goalIndex) {
    setForm((current) => ({
      ...current,
      goals: current.goals.map((goal, currentGoalIndex) =>
        currentGoalIndex === goalIndex
          ? {
              ...goal,
              linkedActivities: [...(goal.linkedActivities || []), createActivityAssignment()],
            }
          : goal
      ),
    }));
  }

  function removeGoalActivity(goalIndex, assignmentIndex) {
    setForm((current) => ({
      ...current,
      goals: current.goals.map((goal, currentGoalIndex) =>
        currentGoalIndex === goalIndex
          ? {
              ...goal,
              linkedActivities: (goal.linkedActivities || []).filter(
                (_, currentAssignmentIndex) => currentAssignmentIndex !== assignmentIndex
              ),
            }
          : goal
      ),
    }));
  }

  const today = getTodayDateInput();
  const startDateMin = form.startDate && form.startDate < today ? form.startDate : today;
  const endDateMin = form.startDate || today;

  return (
    <form className="mt-5 space-y-6" onSubmit={onSubmit}>
      <>
      <div className="rounded-[28px] bg-white/72 p-5 md:p-6">
        <div className="mb-5">
          <h3 className="section-title text-xl font-bold text-slate-900">Plan overview</h3>
          <p className="mt-2 text-sm text-slate-600">
            Start with the student, academic year, and plan dates before adding support details below.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Plan title">
            <Input value={form.planTitle} onChange={(e) => updateField("planTitle", e.target.value)} required />
          </Field>
          <Field label="Student">
            <Select value={form.studentId} onChange={(e) => updateField("studentId", e.target.value)} required disabled={loadingStudents}>
              <option value="">Select student</option>
              {students.map((student) => (
                <option key={student._id} value={student._id}>
                  {student.fullName}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Academic year" hint="Backend format: 2025/2026">
            <Input
              value={form.academicYear}
              onChange={(e) => updateField("academicYear", e.target.value)}
              placeholder="2025/2026"
              required
            />
          </Field>
          <Field label="Plan status">
            <Select value={form.planStatus} onChange={(e) => updateField("planStatus", e.target.value)}>
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Start date"
            hint={isActivePlan ? "Locked — cannot be changed after activation" : undefined}
          >
            <Input
              type="date"
              min={startDateMin}
              value={form.startDate}
              onChange={(e) => updateField("startDate", e.target.value)}
              required
              disabled={isActivePlan}
            />
          </Field>
          <Field label="End date">
            <Input
              type="date"
              min={endDateMin}
              value={form.endDate}
              onChange={(e) => updateField("endDate", e.target.value)}
              required
            />
          </Field>
        </div>
      </div>

      <div className="rounded-[28px] bg-white/72 p-5 md:p-6">
        <div className="mb-5">
          <h3 className="section-title text-xl font-bold text-slate-900">Learner profile notes</h3>
          <p className="mt-2 text-sm text-slate-600">
            Use simple comma-separated notes to keep strengths and current challenges easy to scan.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Strengths" hint="Comma separated">
            <Textarea rows={3} value={form.strengths} onChange={(e) => updateField("strengths", e.target.value)} />
          </Field>
          <Field label="Challenges" hint="Comma separated">
            <Textarea rows={3} value={form.challenges} onChange={(e) => updateField("challenges", e.target.value)} />
          </Field>
        </div>
      </div>

      <div className="rounded-[28px] bg-white/72 p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="section-title text-xl font-bold">Priority areas</h3>
            <p className="text-sm text-slate-500">These are saved into the backend `priorityAreas` array.</p>
          </div>
          <Button variant="secondary" onClick={addPriorityArea}>
            Add priority area
          </Button>
        </div>
        {form.priorityAreas.map((item, index) => (
          <div key={`priority-${index}`} className="rounded-[24px] bg-white/70 p-5">
            <div className="grid gap-4 md:grid-cols-[0.8fr_1.2fr_auto]">
              <Field label={`Category ${index + 1}`}>
                <Select value={item.category} onChange={(e) => updatePriorityArea(index, "category", e.target.value)}>
                  {priorityAreaCategories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Description">
                <Input
                  value={item.description}
                  onChange={(e) => updatePriorityArea(index, "description", e.target.value)}
                  placeholder="Describe the key area that needs support"
                />
              </Field>
              <div className="flex items-end">
                <Button variant="ghost" className="w-full" onClick={() => removePriorityArea(index)}>
                  Remove
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-[28px] bg-white/72 p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="section-title text-xl font-bold">Goals</h3>
            <p className="text-sm text-slate-500">Each goal needs category, baseline, target, measurement method, and review date.</p>
          </div>
          <Button variant="secondary" onClick={addGoal}>
            Add goal
          </Button>
        </div>
        {form.goals.map((goal, index) => (
          <div key={`goal-${index}`} className="rounded-[24px] bg-white/70 p-5">
            {(() => {
              const isLockedGoal = lockedGoalIds.has(String(goal.goalId || goal._id || ""));
              return (
                <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-lg font-bold text-slate-900">Goal {index + 1}</h4>
              <Button variant="ghost" onClick={() => removeGoal(index)} disabled={isLockedGoal}>
                Remove goal
              </Button>
            </div>
            <div className="mt-4 space-y-4">
              {isLockedGoal ? (
                <p className="rounded-[18px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  Progress has already started for this goal. You can edit only the title, description, and review date.
                </p>
              ) : null}
              <Field label="Goal title">
                <Input value={goal.goalTitle} onChange={(e) => updateGoal(index, "goalTitle", e.target.value)} />
              </Field>
              <Field label="Goal description">
                <Textarea rows={3} value={goal.goalDescription} onChange={(e) => updateGoal(index, "goalDescription", e.target.value)} />
              </Field>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Goal category">
                  <Select
                    value={goal.goalCategory}
                    onChange={(e) => updateGoal(index, "goalCategory", e.target.value)}
                    disabled={isLockedGoal}
                  >
                    {goalCategories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Review date">
                  <Input
                    type="date"
                    min={form.startDate || today}
                    max={form.endDate || undefined}
                    value={goal.reviewDate}
                    onChange={(e) => updateGoal(index, "reviewDate", e.target.value)}
                  />
                </Field>
                <Field label="Baseline value">
                  <Input
                    type="number"
                    min="0"
                    value={goal.baselineValue}
                    onChange={(e) => updateGoal(index, "baselineValue", e.target.value)}
                    disabled={isLockedGoal}
                  />
                </Field>
                <Field label="Target value" hint="Must be greater than baseline">
                  <Input
                    type="number"
                    min="0"
                    value={goal.targetValue}
                    onChange={(e) => updateGoal(index, "targetValue", e.target.value)}
                    disabled={isLockedGoal}
                  />
                </Field>
                <Field label="Measurement unit">
                  <Select
                    value={goal.measurementUnit}
                    onChange={(e) => updateGoal(index, "measurementUnit", e.target.value)}
                    disabled={isLockedGoal}
                  >
                    {measurementUnits.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Measurement method">
                  <Select
                    value={goal.measurementMethod}
                    onChange={(e) => updateGoal(index, "measurementMethod", e.target.value)}
                    disabled={isLockedGoal}
                  >
                    {measurementMethods.map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </Select>
                </Field>
                </div>

              {enableActivityAssignments ? (
                <div className="rounded-[20px] border border-[color:var(--line)] bg-white/60 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h5 className="text-base font-bold text-slate-900">Assign activities</h5>
                      <p className="text-sm text-slate-500">
                        These are sent right after the IEP plan is created and linked to this goal.
                      </p>
                    </div>
                    <Button variant="secondary" onClick={() => addGoalActivity(index)}>
                      Add activity
                    </Button>
                  </div>

                  {loadingActivities ? (
                    <p className="mt-4 text-sm text-slate-500">Loading activities...</p>
                  ) : goal.linkedActivities?.length ? (
                    <div className="mt-4 space-y-3">
                      {goal.linkedActivities.map((assignment, assignmentIndex) => (
                        <div
                          key={`goal-${index}-activity-${assignmentIndex}`}
                          className="grid gap-4 rounded-[20px] bg-white/80 p-4 md:grid-cols-[1.3fr_0.8fr_0.8fr_auto]"
                        >
                          <Field label="Activity">
                            <Select
                              value={assignment.activityId}
                              onChange={(e) => updateGoalActivity(index, assignmentIndex, "activityId", e.target.value)}
                            >
                              <option value="">Select activity</option>
                              {activities.map((activity) => (
                                <option key={activity._id} value={activity._id}>
                                  {activity.title}
                                </option>
                              ))}
                            </Select>
                          </Field>
                          <Field label="Due date">
                            <Input
                              type="date"
                              min={form.startDate || today}
                              max={form.endDate || undefined}
                              value={assignment.dueDate}
                              onChange={(e) => updateGoalActivity(index, assignmentIndex, "dueDate", e.target.value)}
                            />
                          </Field>
                          <Field label="Mode">
                            <Select
                              value={assignment.activityMode}
                              onChange={(e) => updateGoalActivity(index, assignmentIndex, "activityMode", e.target.value)}
                            >
                              <option value="HOMEWORK">Homework</option>
                              <option value="SCHOOL">School</option>
                            </Select>
                          </Field>
                          <div className="flex items-end">
                            <Button
                              variant="ghost"
                              className="w-full"
                              onClick={() => removeGoalActivity(index, assignmentIndex)}
                            >
                              Remove
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-4 text-sm text-slate-500">No activities linked to this goal yet.</p>
                  )}
                </div>
              ) : null}
            </div>
                </>
              );
            })()}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={submitting || loadingStudents}>
          {submitting ? "Saving..." : submitLabel}
        </Button>
        {onCancel}
      </div>
      </>
    </form>
  );
}
