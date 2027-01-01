import React from "react";
import { Text } from "react-native-paper";
import type { TextProps as RNTextProps } from "react-native";
import { useTokens } from "@/theme/tokens";

export type AppTextVariant =
  | "caption"
  | "bodySm"
  | "body"
  | "bodyLg"
  | "title"
  | "headline"
  | "display";

export type AppTextColor = "text" | "textMinor" | "textMuted" | "primary" | "onPrimary";

const VARIANT_PX: Record<AppTextVariant, string> = {
  caption: "12",
  bodySm: "13",
  body: "15",
  bodyLg: "17",
  title: "20",
  headline: "24",
  display: "32",
};

/**
 * Token-driven text: sizes come from the active design's type scale and the
 * colour from neutral/brand tokens, so switching designs re-types the app.
 */
export function AppText({
  variant = "body",
  color = "text",
  bold = false,
  style,
  children,
  ...props
}: {
  variant?: AppTextVariant;
  color?: AppTextColor;
  bold?: boolean;
} & RNTextProps) {
  const t = useTokens();
  const colorValue =
    color === "text"
      ? t.neutral.text
      : color === "textMinor"
        ? t.neutral.textMinor
        : color === "textMuted"
          ? t.neutral.textMuted
          : color === "primary"
            ? t.palette.primary
            : t.palette.onPrimary;
  return (
    <Text
      {...props}
      style={[
        {
          fontFamily:
            (variant === "display" || variant === "headline") && t.fontFamilySerif
              ? t.fontFamilySerif
              : t.fontFamily,
          fontSize: t.type[VARIANT_PX[variant]] ?? 15,
          fontWeight: bold ? "800" : "400",
          color: colorValue,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
