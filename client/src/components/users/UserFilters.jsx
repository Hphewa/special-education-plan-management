import { Field, Input, Select } from "../ui.jsx";
import { ACTIVE_FILTER_OPTIONS, ROLE_OPTIONS } from "../../lib/accountValidation.js";

export default function UserFilters({ filters, onChange }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_220px_220px]">
      <Field label="Search">
        <Input
          value={filters.q}
          onChange={(event) => onChange("q", event.target.value)}
          placeholder="Search by name or email"
        />
      </Field>

      <Field label="Role">
        <Select value={filters.role} onChange={(event) => onChange("role", event.target.value)}>
          <option value="ALL">All roles</option>
          {ROLE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Status">
        <Select value={filters.isActive} onChange={(event) => onChange("isActive", event.target.value)}>
          {ACTIVE_FILTER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}
