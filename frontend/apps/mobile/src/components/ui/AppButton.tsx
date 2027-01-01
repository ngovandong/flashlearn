import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Text } from "react-native-paper";
import { MaterialIcons } from "@expo/vector-icons";
import { PressableScale } from "@/components/PressableScale";
import { useTokens } from "@/theme/tokens";

interface Props {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Secondary button primitive: surface fill with a border, shaped by the
 * active design tokens. Primary gradient CTAs use `GradientButton`.
 */
export function AppButton({ label, onPress, disabled = false, icon, style }: Props) {
  const t = useTokens();
  const labelColor = disabled ? t.neutral.textMuted : t.neutral.text;

  return (
    <PressableScale
      onPress={disabled ? undefined : onPress}
      style={[
        styles.base,
        {
          borderRadius: t.buttonRadius,
          height: t.buttonHeight,
          backgroundColor: disabled ? t.neutral.surface2 : t.neutral.surface,
          borderWidth: 1,
          borderColor: t.neutral.borderStrong,
        },
        style,
      ]}
    >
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
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: { overflow: "hidden" },
  inner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 20,
    height: "100%",
  },
});
