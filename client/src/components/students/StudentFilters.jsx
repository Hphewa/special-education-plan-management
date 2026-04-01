import {
  ENROLMENT_FILTER_OPTIONS,
  PAYMENT_STATUS_FILTER_OPTIONS,
} from "../../lib/studentProfile.js";
import { Button, Field, Input, Select } from "../ui.jsx";

export default function StudentFilters({
  query,
  enrolmentStatus,
  paymentStatus,
  onChange,
  onReset,
}) {
  return (
    <div className="grid gap-4 rounded-[26px] border border-[color:var(--line)] bg-white/74 p-4 md:grid-cols-[minmax(0,1.3fr)_minmax(180px,0.7fr)_minmax(180px,0.7fr)_auto] md:items-end">
      <Field
        label="Search students"
        hint="Search by student code, name, class, category, teacher, or parent."
      >
        <Input
          value={query}
          onChange={(event) => onChange("query", event.target.value)}
          placeholder="Search students"
        />
      </Field>

      <Field label="Enrolment">
        <Select
          value={enrolmentStatus}
          onChange={(event) => onChange("enrolmentStatus", event.target.value)}
        >
          {ENROLMENT_FILTER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Payment">
        <Select
          value={paymentStatus}
          onChange={(event) => onChange("paymentStatus", event.target.value)}
        >
          {PAYMENT_STATUS_FILTER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </Field>

      <div className="flex justify-start md:justify-end">
        <Button variant="secondary" onClick={onReset}>
          Clear filters
        </Button>
      </div>
    </div>
  );
}
