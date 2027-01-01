import React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

/** Standard page title row with optional subtitle and trailing actions. */
export function PageHeader({ title, subtitle, actions }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 2,
        flexWrap: "wrap",
        mb: 2,
      }}
    >
      <Box>
        <Typography
          variant="h5"
          component="h1"
          sx={{ color: "var(--fl-text)", fontWeight: 700, fontSize: "var(--fl-type-24)" }}
        >
          {title}
        </Typography>
        {subtitle ? (
          <Typography sx={{ color: "var(--fl-text-minor)", fontSize: "var(--fl-type-14)", mt: 0.5 }}>
            {subtitle}
          </Typography>
        ) : null}
      </Box>
      {actions ? <Box sx={{ display: "flex", gap: 1 }}>{actions}</Box> : null}
    </Box>
  );
}

export default PageHeader;
