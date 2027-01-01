import React from "react";
import MuiChip from "@mui/material/Chip";

/** Shared chip coloured from surface/accent tokens. */
export function Chip({ sx, ...props }) {
  return (
    <MuiChip
      sx={{
        backgroundColor: "var(--fl-surface-2)",
        color: "var(--fl-text)",
        border: "1px solid var(--fl-border)",
        borderRadius: "var(--fl-radius-pill)",
        ...sx,
      }}
      {...props}
    />
  );
}

export default Chip;
