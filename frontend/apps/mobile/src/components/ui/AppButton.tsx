import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Text } from "react-native-paper";
import { MaterialIcons } from "@expo/vector-icons";
import { PressableScale } from "@/components/PressableScale";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { useTokens } from "@/theme/tokens";

export type AppButtonVariant = "primary" | "secondary" | "ghost" | "danger";

interface Props {
  label: string;
  onPress: () => void;
  variant?: AppButtonVariant;
  disabled?: boolean;
  icon?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Shared button primitive. Shape (radius/height/weight) and colours come
 * from the active design tokens; "primary" is the gradient CTA.
 */
export function AppButton({
  label,
  onPress,
  variant = "primary",
  disabled = false,
  icon,
  style,
}: Props) {
  const t = useTokens();
  const isGhost = variant === "ghost";
  const isSecondary = variant === "secondary";
  const isDanger = variant === "danger";

  const labelColor = disabled
    ? t.neutral.textMuted
    : variant === "primary" || isDanger
      ? t.palette.onPrimary
      : isGhost
        ? t.palette.primary
        : t.neutral.text;

  const inner = (
    <View style={styles.inner}>
      {icon ? <MaterialIcons name={icon as any} size={18} color={labelColor} /> : null}
      <Text
        style={{
          color: labelColor,
          fontFamily: t.fontFamily,
          fontWeight: t.buttonFontWeight,
          fontSize: t.type["15"] ?? 15,
        }}
      >
        {label}
      </Text>
    </View>
  );

  const shellStyle: StyleProp<ViewStyle> = [
    styles.base,
    { borderRadius: t.buttonRadius, height: t.buttonHeight },
    disabled
      ? { backgroundColor: t.neutral.surface2 }
      : isDanger
        ? { backgroundColor: t.semantic.error }
        : isSecondary
          ? { backgroundColor: t.neutral.surface, borderWidth: 1, borderColor: t.neutral.borderStrong }
          : isGhost
            ? { backgroundColor: "transparent" }
            : null,
    style,
  ];

  const content = (
    <>
      {inner}
    </>
  );

  if (variant === "primary" && !disabled) {
    return (
      <PressableScale onPress={onPress} style={[shellStyle, t.shadow]}>
        <GradientSurface style={[styles.fill, { borderRadius: t.buttonRadius }]}>{content}</GradientSurface>
      </PressableScale>
    );
  }

  return (
    <PressableScale onPress={disabled ? undefined : onPress} style={shellStyle}>
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: { overflow: "hidden" },
  fill: { alignItems: "center", justifyContent: "center", flex: 1 },
  inner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 20,
    height: "100%",
  },
});
