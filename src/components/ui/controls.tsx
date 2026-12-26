import type { ComponentProps } from "react";
import styles from "./controls.module.css";
type Variant = "primary" | "secondary" | "quiet";
export function buttonStyle(variant: Variant = "primary") {
  return [styles.button, styles[variant]].join(" ");
}
export function Button({
  variant,
  type = "button",
  ...props
}: Omit<ComponentProps<"button">, "className"> & { variant?: Variant }) {
  return <button type={type} className={buttonStyle(variant)} {...props} />;
}
export function TextField({
  label,
  ...props
}: Omit<ComponentProps<"input">, "className" | "type"> & { label: string }) {
  return (
    <label className="grid gap-2 font-label">
      {label}
      <input type="text" className={styles.input} {...props} />
    </label>
  );
}
