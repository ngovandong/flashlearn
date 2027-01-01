import React from "react";
import MuiButton from "@mui/material/Button";

/**
 * Shared button primitive. Variants map to design tokens (CSS vars), so the
 * active design controls radius/weight/colours — screens never hardcode them.
 *
 * variant: "primary" | "secondary" | "ghost" | "danger"
 * size: "sm" | "md"
 */
const VARIANT_SX = {
  primary: {
    backgroundColor: "var(--fl-primary)",
    color: "var(--fl-on-primary)",
    "&:hover": { backgroundColor: "var(--fl-primary-dark)" },
    "&.Mui-disabled": {
      backgroundColor: "var(--fl-primary-soft)",
      color: "var(--fl-text-muted)",
    },
  },
  secondary: {
    backgroundColor: "var(--fl-surface)",
    color: "var(--fl-text)",
    border: "1px solid var(--fl-border-strong)",
    "&:hover": { backgroundColor: "var(--fl-surface-2)" },
    "&.Mui-disabled": {
      color: "var(--fl-text-muted)",
      borderColor: "var(--fl-border)",
    },
  },
  ghost: {
    color: "var(--fl-text-minor)",
    "&:hover": { backgroundColor: "var(--fl-surface-2)", color: "var(--fl-text)" },
    "&.Mui-disabled": { color: "var(--fl-text-muted)" },
  },
  danger: {
    backgroundColor: "var(--fl-error-fill)",
    color: "#ffffff",
    "&:hover": { backgroundColor: "var(--fl-error-fill-hover)" },
    "&.Mui-disabled": {
      backgroundColor: "var(--fl-primary-soft)",
      color: "var(--fl-text-muted)",
    },
  },
};

export function Button({
  variant = "primary",
  size = "md",
  sx,
  type = "button",
  children,
  ...props
}) {
  const contained = variant === "primary" || variant === "danger";
  return (
    <MuiButton
      type={type}
      variant={contained ? "contained" : "outlined"}
      disableElevation
      size={size === "sm" ? "small" : "medium"}
      sx={{
        borderRadius: "var(--fl-btn-radius)",
        fontWeight: "var(--fl-btn-weight)",
        textTransform: "none",
        minHeight: size === "sm" ? 36 : 44,
        ...(variant === "ghost" || variant === "secondary"
          ? { borderColor: variant === "ghost" ? "transparent" : undefined }
          : {}),
        ...VARIANT_SX[variant],
        ...sx,
      }}
      {...props}
    >
      {children}
    </MuiButton>
  );
}

export default Button;
