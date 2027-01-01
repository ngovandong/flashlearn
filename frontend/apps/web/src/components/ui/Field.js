import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

/** Labelled form field wrapper (label + control + optional hint). */
export function Field({ label, hint, children }) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 0.75 }}>
      {label ? (
        <Typography component="label" sx={{ color: "var(--fl-text)", fontWeight: 600, fontSize: "var(--fl-type-14)" }}>
          {label}
        </Typography>
      ) : null}
      {children}
      {hint ? (
        <Typography sx={{ color: "var(--fl-text-muted)", fontSize: "var(--fl-type-12)" }}>{hint}</Typography>
      ) : null}
    </Box>
  );
}

export default Field;
