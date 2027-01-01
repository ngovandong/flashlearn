import React from "react";
import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";

/** Labelled form-field wrapper (label + control + optional hint). */
export function Field({
  label,
  hint,
  children,
}: {
  label?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={{ gap: 6 }}>
      {label ? (
        <AppText variant="bodySm" bold>
          {label}
        </AppText>
      ) : null}
      {children}
      {hint ? (
        <AppText variant="caption" color="textMuted">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}
