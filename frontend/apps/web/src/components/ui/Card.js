import React from "react";
import Box from "@mui/material/Box";

/** Shared surface card: surface token, border, card radius/shadow from the design. */
export function Card({ sx, children, ...props }) {
  return (
    <Box
      sx={{
        backgroundColor: "var(--fl-surface)",
        color: "var(--fl-text)",
        border: "1px solid var(--fl-border)",
        borderRadius: "var(--fl-card-radius)",
        boxShadow: "var(--fl-card-shadow)",
        ...sx,
      }}
      {...props}
    >
      {children}
    </Box>
  );
}

export default Card;
