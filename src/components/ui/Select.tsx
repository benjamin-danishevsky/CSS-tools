import { useId } from "react";
import type { TermKey } from "../../lib/glossary";
import { isOneOf } from "../../lib/validate";
import { Field } from "./Field";
import { controlStyle } from "./controlStyle";

interface BaseProps<T extends string> {
  /** Visible label. Without one, pass `ariaLabel` so the select has a name. */
  label?: string;
  ariaLabel?: string;
  termKey?: TermKey;
  /** Use a const array such as `ALIGNMENT_VALUES`; it sets the option type. */
  options: readonly T[];
  testId?: string;
  disabled?: boolean;
  /** Short text under the select, linked by `aria-describedby`. */
  hint?: string;
  /** Darker background, for a select inside a tertiary card. */
  inset?: boolean;
  className?: string;
}

interface RequiredProps<T extends string> extends BaseProps<T> {
  allowEmpty?: false;
  value: NoInfer<T>;
  onChange: (value: NoInfer<T>) => void;
}

/** Adds a leading "—" option that stands for "not set" (`undefined`). */
interface OptionalProps<T extends string> extends BaseProps<T> {
  allowEmpty: true;
  value: NoInfer<T> | undefined;
  onChange: (value: NoInfer<T> | undefined) => void;
}

export type SelectProps<T extends string> = RequiredProps<T> | OptionalProps<T>;

const EMPTY = "";

export function Select<T extends string>(props: SelectProps<T>) {
  const {
    label,
    ariaLabel,
    termKey,
    options,
    testId,
    disabled,
    hint,
    inset,
    className = "w-full",
  } = props;
  const id = useId();
  const hintId = `${id}-hint`;

  function handleChange(raw: string) {
    if (props.allowEmpty) {
      if (raw === EMPTY) props.onChange(undefined);
      else if (isOneOf(raw, options)) props.onChange(raw);
    } else if (isOneOf(raw, options)) {
      props.onChange(raw);
    }
  }

  const select = (
    <select
      id={id}
      data-testid={testId}
      aria-label={label ? undefined : ariaLabel}
      aria-describedby={hint ? hintId : undefined}
      value={props.value ?? EMPTY}
      disabled={disabled}
      onChange={(e) => handleChange(e.target.value)}
      className={`${className} rounded-md px-2 py-1 text-xs disabled:opacity-50`}
      style={controlStyle(inset)}
    >
      {props.allowEmpty && <option value={EMPTY}>—</option>}
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );

  const hintText = hint && (
    <span
      id={hintId}
      className="text-[10px]"
      style={{ color: "var(--color-text-secondary)" }}
    >
      {hint}
    </span>
  );

  if (!label) {
    return (
      <>
        {select}
        {hintText}
      </>
    );
  }

  return (
    <Field id={id} label={label} termKey={termKey}>
      {select}
      {hintText}
    </Field>
  );
}
