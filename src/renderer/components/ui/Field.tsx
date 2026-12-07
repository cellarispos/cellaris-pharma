import React, { useId } from "react";

interface FieldProps {
  readonly label: string;
  readonly hint?: string;
  readonly error?: string | null;
  readonly className?: string;
  readonly children: (id: string, describedBy: string | undefined) => React.ReactNode;
}

/** Label + control + hint/error, wired with ids so screen readers read them together. */
export const Field: React.FC<FieldProps> = ({ label, hint, error, className = "", children }) => {
  const id = useId();
  const noteId = `${id}-note`;
  const note = error ?? hint;
  return (
    <div className={`field ${className}`}>
      <span><label htmlFor={id}>{label}</label></span>
      {children(id, note ? noteId : undefined)}
      {note && <small id={noteId} className={error ? "error" : undefined}>{note}</small>}
    </div>
  );
};
