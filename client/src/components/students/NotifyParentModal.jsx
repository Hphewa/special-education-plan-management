import { useState } from "react";
import ConfirmDialog from "../ConfirmDialog.jsx";
import { Field, Input, Notice, Textarea } from "../ui.jsx";

export default function NotifyParentModal({
  open,
  studentName = "",
  busy = false,
  error = "",
  onSubmit,
  onCancel,
}) {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [fieldError, setFieldError] = useState("");

  async function handleSubmit() {
    if (!message.trim()) {
      setFieldError("Please enter a message.");
      return;
    }
    setFieldError("");
    const ok = await onSubmit?.({
      subject: subject.trim(),
      message: message.trim(),
    });
    if (ok) {
      setSubject("");
      setMessage("");
      setFieldError("");
    }
  }

  function handleCancel() {
    setSubject("");
    setMessage("");
    setFieldError("");
    onCancel?.();
  }

  return (
    <ConfirmDialog
      open={open}
      title="Notify parent"
      message={`Send an email update about ${studentName || "this student"} using the existing backend mail flow.`}
      confirmLabel="Send message"
      onConfirm={handleSubmit}
      onCancel={handleCancel}
      busy={busy}
    >
      <div className="space-y-4">
        <Field label="Subject" hint="Optional. If left blank, the backend will generate one.">
          <Input
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            placeholder="Emergency notice"
          />
        </Field>
        <Field label="Message">
          <Textarea
            rows={5}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Write the message for the parent"
          />
        </Field>
        {fieldError ? <Notice tone="error">{fieldError}</Notice> : null}
        {error ? <Notice tone="error">{error}</Notice> : null}
      </div>
    </ConfirmDialog>
  );
}
