import { useState } from "react";
import { cls } from "../lib/utils.js";

const baseInputClass =
  "w-full rounded-[22px] border border-[color:var(--line-strong)] bg-white/88 px-4 py-3 pr-24 text-sm text-slate-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] outline-none transition focus:border-[color:var(--focus)] focus:ring-4 focus:ring-[color:var(--focus-ring)]";

export default function PasswordField({
  label,
  value,
  onChange,
  error,
  hint,
  placeholder,
  autoComplete,
  name,
  required,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-800">{label}</span>
      <div className="relative">
        <input
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          name={name}
          required={required}
          className={cls(baseInputClass, error ? "border-[#d68ea0] focus:border-[#d68ea0] focus:ring-[#f7d8df]" : "")}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[color:var(--brand-deep)] transition hover:text-[color:var(--brand)]"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      {error ? <span className="mt-2 block text-xs leading-5 text-[#a04d66]">{error}</span> : null}
      {!error && hint ? <span className="mt-2 block text-xs leading-5 text-slate-500">{hint}</span> : null}
    </label>
  );
}
