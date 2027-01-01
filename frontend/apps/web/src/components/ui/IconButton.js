import React from "react";
import MuiIconButton from "@mui/material/IconButton";

/** Shared icon-button primitive coloured from design tokens. */
export function IconButton({ sx, children, ...props }) {
  return (
    <MuiIconButton
      sx={{
        color: "var(--fl-text-minor)",
        borderRadius: "var(--fl-radius-sm)",
        "&:hover": {
          color: "var(--fl-primary)",
          backgroundColor: "rgba(var(--fl-primary-rgb), 0.1)",
        },
        ...sx,
      }}
      {...props}
    >
      {children}
    </MuiIconButton>
  );
}

export default IconButton;
