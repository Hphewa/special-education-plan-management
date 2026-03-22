import { Button, Field, Input, Select, Textarea } from "../../components/ui.jsx";
import {
  createGoal,
  createPriorityArea,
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
}) {
  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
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

  return (
    <form className="mt-5 space-y-6" onSubmit={onSubmit}>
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
        <Field label="Start date">
          <Input type="date" value={form.startDate} onChange={(e) => updateField("startDate", e.target.value)} required />
        </Field>
        <Field label="End date">
          <Input type="date" value={form.endDate} onChange={(e) => updateField("endDate", e.target.value)} required />
        </Field>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Strengths" hint="Comma separated">
          <Textarea rows={3} value={form.strengths} onChange={(e) => updateField("strengths", e.target.value)} />
        </Field>
        <Field label="Challenges" hint="Comma separated">
          <Textarea rows={3} value={form.challenges} onChange={(e) => updateField("challenges", e.target.value)} />
        </Field>
      </div>

      <div className="space-y-4">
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

      <div className="space-y-4">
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
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-lg font-bold text-slate-900">Goal {index + 1}</h4>
              <Button variant="ghost" onClick={() => removeGoal(index)}>
                Remove goal
              </Button>
            </div>
            <div className="mt-4 space-y-4">
              <Field label="Goal title">
                <Input value={goal.goalTitle} onChange={(e) => updateGoal(index, "goalTitle", e.target.value)} />
              </Field>
              <Field label="Goal description">
                <Textarea rows={3} value={goal.goalDescription} onChange={(e) => updateGoal(index, "goalDescription", e.target.value)} />
              </Field>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Goal category">
                  <Select value={goal.goalCategory} onChange={(e) => updateGoal(index, "goalCategory", e.target.value)}>
                    {goalCategories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Review date">
                  <Input type="date" value={goal.reviewDate} onChange={(e) => updateGoal(index, "reviewDate", e.target.value)} />
                </Field>
                <Field label="Baseline value">
                  <Input type="number" min="0" value={goal.baselineValue} onChange={(e) => updateGoal(index, "baselineValue", e.target.value)} />
                </Field>
                <Field label="Target value" hint="Must be greater than baseline">
                  <Input type="number" min="0" value={goal.targetValue} onChange={(e) => updateGoal(index, "targetValue", e.target.value)} />
                </Field>
                <Field label="Measurement unit">
                  <Select value={goal.measurementUnit} onChange={(e) => updateGoal(index, "measurementUnit", e.target.value)}>
                    {measurementUnits.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Measurement method">
                  <Select value={goal.measurementMethod} onChange={(e) => updateGoal(index, "measurementMethod", e.target.value)}>
                    {measurementMethods.map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={submitting || loadingStudents}>
          {submitting ? "Saving..." : submitLabel}
        </Button>
        {onCancel}
      </div>
    </form>
  );
}
