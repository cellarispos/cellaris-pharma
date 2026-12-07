import React from "react";
import { Icon, type IconName } from "./Icon";

type Variant = "primary" | "soft" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: Variant;
  readonly size?: Size;
  readonly icon?: IconName;
  readonly shortcut?: string;
  readonly isBlock?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ variant = "soft", size = "md", icon, shortcut, isBlock = false, className = "", children, type = "button", ...rest }) => {
  const classes = ["btn", `btn-${variant}`, size !== "md" ? `btn-${size}` : "", isBlock ? "btn-block" : "", className].filter(Boolean).join(" ");
  return (
    <button type={type} className={classes} {...rest}>
      {icon && <Icon name={icon} size={size === "sm" ? 14 : 16} />}
      {children}
      {shortcut && <span className="kbd">{shortcut}</span>}
    </button>
  );
};
