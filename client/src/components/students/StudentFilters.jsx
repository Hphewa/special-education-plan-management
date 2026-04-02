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
    <div className="grid gap-4 rounded-[26px] border border-[color:var(--line)] bg-white/74 p-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(240px,1fr)_minmax(240px,1fr)_auto] lg:items-end">
      <div className="min-w-0">
        <Field label="Search students">
          <Input
            value={query}
            onChange={(event) => onChange("query", event.target.value)}
            placeholder="Search students"
          />
        </Field>
      </div>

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

      <div className="flex justify-start lg:justify-end">
        <Button variant="secondary" onClick={onReset}>
          Clear filters
        </Button>
      </div>
    </div>
  );
}
