import {
  BOOLEAN_SELECT_OPTIONS,
  COMMUNICATION_MODE_OPTIONS,
  PREFERRED_SEATING_OPTIONS,
  REINFORCEMENT_TYPE_OPTIONS,
  SPEECH_LEVEL_OPTIONS,
  STUDENT_CATEGORY_OPTIONS,
  STUDENT_GENDER_OPTIONS,
  THERAPY_FREQUENCY_OPTIONS,
} from "../../lib/studentProfile.js";
import { Button, Field, Input, Notice, Select, Textarea } from "../ui.jsx";

function ErrorText({ children }) {
  if (!children) return null;
  return <span className="mt-2 block text-xs leading-5 text-[#a04d66]">{children}</span>;
}

function Section({ title, description, children }) {
  return (
    <section className="rounded-[24px] border border-[color:var(--line)] bg-white/72 p-4 md:p-5">
      <div className="mb-4">
        <p className="text-lg font-bold text-slate-900">{title}</p>
        {description ? <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p> : null}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export default function StudentForm({
  mode = "create",
  form,
  errors = {},
  formError = "",
  notice = "",
  submitting = false,
  teachers = [],
  parents = [],
  currentEmergencyUploads = [],
  onChange,
  onEmergencyFilesChange,
  onSubmit,
  onCancel,
}) {
  const isEdit = mode === "edit";

  return (
    <form className="space-y-5" onSubmit={onSubmit}>
      <Section
        title="Basic student profile"
        description="Enter the core learner information exactly as the backend expects."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Student full name">
            <Input
              value={form.fullName}
              onChange={(event) => onChange("fullName", event.target.value)}
              placeholder="Enter the student's full name"
              required
            />
            <ErrorText>{errors.fullName}</ErrorText>
          </Field>
          <Field label="Date of birth">
            <Input
              type="date"
              value={form.dob}
              onChange={(event) => onChange("dob", event.target.value)}
              required
            />
            <ErrorText>{errors.dob}</ErrorText>
          </Field>
          <Field label="Gender">
            <Select value={form.gender} onChange={(event) => onChange("gender", event.target.value)}>
              {STUDENT_GENDER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <ErrorText>{errors.gender}</ErrorText>
          </Field>
          <Field label="Class" hint="Example: Grade 4-A">
            <Input
              value={form.studentClass}
              onChange={(event) => onChange("studentClass", event.target.value)}
              placeholder="Enter class"
              required
            />
            <ErrorText>{errors.studentClass}</ErrorText>
          </Field>
        </div>
      </Section>

      <Section
        title="Teacher assignment"
        description="Assign one active teacher account and keep any admin-only notes in one place."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Assigned teacher">
            <Select
              value={form.assignedTeacher}
              onChange={(event) => onChange("assignedTeacher", event.target.value)}
              required
            >
              <option value="">Select teacher</option>
              {teachers.map((teacher) => (
                <option key={teacher._id} value={teacher._id}>
                  {teacher.fullName} {teacher.username ? `(${teacher.username})` : ""}
                </option>
              ))}
            </Select>
            <ErrorText>{errors.assignedTeacher}</ErrorText>
          </Field>
          <Field label="Term fee amount" hint="Optional. The backend stores this on the student profile.">
            <Input
              type="number"
              min="0"
              step="0.01"
              value={form.termFeeAmount}
              onChange={(event) => onChange("termFeeAmount", event.target.value)}
              placeholder="0.00"
            />
            <ErrorText>{errors.termFeeAmount}</ErrorText>
          </Field>
        </div>
        <Field label="Admin notes for teacher assignment">
          <Textarea
            rows={3}
            value={form.adminTeacherNotes}
            onChange={(event) => onChange("adminTeacherNotes", event.target.value)}
            placeholder="Add any planning notes or assignment context"
          />
        </Field>
      </Section>

      <Section
        title="Parent or guardian information"
        description="Link the active parent account and store the profile fields already required by the backend."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Linked parent account">
            <Select
              value={form.parentUserId}
              onChange={(event) => onChange("parentUserId", event.target.value)}
              required
            >
              <option value="">Select parent account</option>
              {parents.map((parent) => (
                <option key={parent._id} value={parent._id}>
                  {parent.fullName} {parent.username ? `(${parent.username})` : ""}
                </option>
              ))}
            </Select>
            <ErrorText>{errors.parentUserId}</ErrorText>
          </Field>
          <Field label="Parent or guardian name">
            <Input
              value={form.parentName}
              onChange={(event) => onChange("parentName", event.target.value)}
              placeholder="Enter parent name"
              required
            />
            <ErrorText>{errors.parentName}</ErrorText>
          </Field>
          <Field label="Parent email">
            <Input
              type="email"
              value={form.parentEmail}
              onChange={(event) => onChange("parentEmail", event.target.value)}
              placeholder="parent@example.com"
              required
            />
            <ErrorText>{errors.parentEmail}</ErrorText>
          </Field>
          <Field label="Parent phone">
            <Input
              value={form.parentPhone}
              onChange={(event) => onChange("parentPhone", event.target.value)}
              placeholder="0771234567"
              required
            />
            <ErrorText>{errors.parentPhone}</ErrorText>
          </Field>
          <Field label="Parent NIC">
            <Input
              value={form.parentNIC}
              onChange={(event) => onChange("parentNIC", event.target.value)}
              placeholder="123456789V"
              required
            />
            <ErrorText>{errors.parentNIC}</ErrorText>
          </Field>
          <Field label="Parent job">
            <Input
              value={form.parentJob}
              onChange={(event) => onChange("parentJob", event.target.value)}
              placeholder="Enter occupation"
              required
            />
            <ErrorText>{errors.parentJob}</ErrorText>
          </Field>
        </div>
        <Field label="Parent address">
          <Textarea
            rows={3}
            value={form.parentAddress}
            onChange={(event) => onChange("parentAddress", event.target.value)}
            placeholder="Enter the primary address"
            required
          />
          <ErrorText>{errors.parentAddress}</ErrorText>
        </Field>
      </Section>

      <Section
        title="Special education profile"
        description="Capture the support category, key strengths, and the main challenges clearly."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Category">
            <Select value={form.category} onChange={(event) => onChange("category", event.target.value)}>
              {STUDENT_CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <ErrorText>{errors.category}</ErrorText>
          </Field>
          {form.category === "OTHER" ? (
            <Field label="Other category details">
              <Input
                value={form.categoryOther}
                onChange={(event) => onChange("categoryOther", event.target.value)}
                placeholder="Describe the category"
              />
              <ErrorText>{errors.categoryOther}</ErrorText>
            </Field>
          ) : (
            <div />
          )}
        </div>

        <Field label="Primary challenges">
          <Textarea
            rows={4}
            value={form.primaryChallenges}
            onChange={(event) => onChange("primaryChallenges", event.target.value)}
            placeholder="Describe the student's main challenges"
            required
          />
          <ErrorText>{errors.primaryChallenges}</ErrorText>
        </Field>

        <Field label="Strengths">
          <Textarea
            rows={4}
            value={form.strengths}
            onChange={(event) => onChange("strengths", event.target.value)}
            placeholder="Highlight the student's strengths"
            required
          />
          <ErrorText>{errors.strengths}</ErrorText>
        </Field>

        <Field label="Medical notes">
          <Textarea
            rows={3}
            value={form.medicalNotes}
            onChange={(event) => onChange("medicalNotes", event.target.value)}
            placeholder="Add medical notes if needed"
          />
        </Field>
      </Section>

      <Section
        title="Category-specific support details"
        description="Only the fields relevant to the selected category are shown."
      >
        {form.category === "AUTISM_SPECTRUM_DISORDER_ASD" ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Communication mode">
              <Select
                value={form.communicationMode}
                onChange={(event) => onChange("communicationMode", event.target.value)}
              >
                {COMMUNICATION_MODE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
              <ErrorText>{errors.communicationMode}</ErrorText>
            </Field>
            <Field label="Preferred routine">
              <Input
                value={form.preferredRoutine}
                onChange={(event) => onChange("preferredRoutine", event.target.value)}
                placeholder="Describe preferred routines"
              />
            </Field>
            <Field label="Sensory triggers">
              <Textarea
                rows={3}
                value={form.sensoryTriggers}
                onChange={(event) => onChange("sensoryTriggers", event.target.value)}
                placeholder="List known sensory triggers"
              />
              <ErrorText>{errors.sensoryTriggers}</ErrorText>
            </Field>
          </div>
        ) : null}

        {form.category === "ADHD" ? (
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Attention span (minutes)">
              <Input
                type="number"
                min="1"
                value={form.attentionSpanMinutes}
                onChange={(event) => onChange("attentionSpanMinutes", event.target.value)}
                placeholder="10"
              />
              <ErrorText>{errors.attentionSpanMinutes}</ErrorText>
            </Field>
            <Field label="Preferred seating">
              <Select
                value={form.preferredSeating}
                onChange={(event) => onChange("preferredSeating", event.target.value)}
              >
                {PREFERRED_SEATING_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Reinforcement type">
              <Select
                value={form.reinforcementType}
                onChange={(event) => onChange("reinforcementType", event.target.value)}
              >
                {REINFORCEMENT_TYPE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
              <ErrorText>{errors.reinforcementType}</ErrorText>
            </Field>
          </div>
        ) : null}

        {form.category === "SPEECH_LANGUAGE_DISORDERS" ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Speech level">
              <Select value={form.speechLevel} onChange={(event) => onChange("speechLevel", event.target.value)}>
                {SPEECH_LEVEL_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
              <ErrorText>{errors.speechLevel}</ErrorText>
            </Field>
            <Field label="Therapy frequency">
              <Select
                value={form.therapyFrequency}
                onChange={(event) => onChange("therapyFrequency", event.target.value)}
              >
                {THERAPY_FREQUENCY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
              <ErrorText>{errors.therapyFrequency}</ErrorText>
            </Field>
            <Field label="Key words to practice">
              <Textarea
                rows={3}
                value={form.keyWordsToPractice}
                onChange={(event) => onChange("keyWordsToPractice", event.target.value)}
                placeholder="Add target sounds or key words"
              />
            </Field>
          </div>
        ) : null}

        {form.category === "SPECIFIC_LEARNING_DISABILITIES" ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Reading level">
              <Input
                value={form.readingLevel}
                onChange={(event) => onChange("readingLevel", event.target.value)}
                placeholder="Describe current reading level"
              />
              <ErrorText>{errors.readingLevel}</ErrorText>
            </Field>
            <div />
            <Field label="Writing difficulty">
              <Select
                value={form.writingDifficulty}
                onChange={(event) => onChange("writingDifficulty", event.target.value)}
              >
                {BOOLEAN_SELECT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Writing difficulty notes">
              <Textarea
                rows={3}
                value={form.writingDifficultyNotes}
                onChange={(event) => onChange("writingDifficultyNotes", event.target.value)}
                placeholder="Add any writing support notes"
              />
            </Field>
            <Field label="Math difficulty">
              <Select
                value={form.mathDifficulty}
                onChange={(event) => onChange("mathDifficulty", event.target.value)}
              >
                {BOOLEAN_SELECT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Math difficulty notes">
              <Textarea
                rows={3}
                value={form.mathDifficultyNotes}
                onChange={(event) => onChange("mathDifficultyNotes", event.target.value)}
                placeholder="Add any maths support notes"
              />
            </Field>
          </div>
        ) : null}

        {form.category === "OTHER" ? (
          <p className="text-sm leading-6 text-slate-600">
            No category-specific fields are required for the selected category.
          </p>
        ) : null}
      </Section>

      <Section
        title="Emergency notes and uploads"
        description={
          isEdit
            ? "Existing uploaded files stay visible here. New emergency file uploads are supported by the backend during student creation."
            : "Upload PDF emergency documents if needed."
        }
      >
        <Field label="Emergency notes">
          <Textarea
            rows={3}
            value={form.emergencyNotes}
            onChange={(event) => onChange("emergencyNotes", event.target.value)}
            placeholder="Add emergency contacts, allergies, or urgent care notes"
          />
        </Field>

        {!isEdit ? (
          <Field label="Emergency PDF uploads" hint="Upload one or more PDF files.">
            <Input
              type="file"
              accept="application/pdf"
              multiple
              onChange={(event) => onEmergencyFilesChange?.(event.target.files)}
            />
            <ErrorText>{errors.emergencyFiles}</ErrorText>
          </Field>
        ) : null}

        {form.emergencyFiles && form.emergencyFiles.length > 0 ? (
          <div className="rounded-[18px] bg-slate-50 px-4 py-3 text-sm text-slate-600">
            Selected files:{" "}
            <span className="font-medium text-slate-900">
              {Array.from(form.emergencyFiles)
                .map((file) => file.name)
                .join(", ")}
            </span>
          </div>
        ) : null}

        {currentEmergencyUploads.length > 0 ? (
          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-800">Existing emergency files</p>
            <div className="flex flex-wrap gap-2">
              {currentEmergencyUploads.map((file) => (
                <a
                  key={`${file.url}-${file.name}`}
                  href={file.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex rounded-full border border-[color:var(--line-strong)] bg-white px-4 py-2 text-sm font-semibold text-[color:var(--accent-deep)]"
                >
                  {file.name || "Open file"}
                </a>
              ))}
            </div>
          </div>
        ) : null}
      </Section>

      {notice ? <Notice tone="success">{notice}</Notice> : null}
      {formError ? <Notice tone="error">{formError}</Notice> : null}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {onCancel ? (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving..." : isEdit ? "Save changes" : "Create student"}
        </Button>
      </div>
    </form>
  );
}
