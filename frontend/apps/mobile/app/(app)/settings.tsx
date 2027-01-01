import React, { useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, View, Pressable } from "react-native";
import {
  Button,
  SegmentedButtons,
  Switch,
  Text,
  TextInput,
  Snackbar,
} from "react-native-paper";
import { MaterialIcons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CATEGORY_ORDER,
  DESIGN_META,
  PALETTE_CATEGORIES,
  type Palette,
  type ThemeMode,
  type ThemeSurface,
} from "@flashlearn/core";
import { userSettingsApi, type UserSettings } from "@/api/services";
import { useAppTheme } from "@/theme/ThemeProvider";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { logoutUser, selectUser } from "@/store/authSlice";
import { AppCard } from "@/components/ui/AppCard";
import { AppButton } from "@/components/ui/AppButton";
import { GradientButton } from "@/components/ui/GradientButton";
import { GradientSurface } from "@/components/ui/GradientSurface";
import { useFloatingTabBarHeight } from "@/components/ui/FloatingTabBar";
import { useTokens, type Tokens } from "@/theme/tokens";
import { ASSISTANT_NAME } from "@/features/assistant/constants";
import { assistantPrefs, useAssistantPrefs } from "@/features/assistant/prefs";

function formatSnooze(until: number): string {
  const d = new Date(until);
  const sameDay = d.toDateString() === new Date().toDateString();
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return sameDay ? time : `${d.toLocaleDateString([], { weekday: "short" })} ${time}`;
}

function PaletteSwatch({
  palette,
  selected,
  onSelect,
  t,
}: {
  palette: Palette;
  selected: boolean;
  onSelect: (id: string) => void;
  t: Tokens;
}) {
  return (
    <Pressable
      onPress={() => onSelect(palette.id)}
      style={[
        styles.swatchItem,
        {
          borderRadius: t.radii.md,
          borderColor: selected ? t.palette.primary : t.neutral.border,
          backgroundColor: selected ? t.primaryAlpha(0.08) : "transparent",
        },
      ]}
    >
      <GradientSurface colors={palette.gradient} style={styles.chip}>
        {selected ? (
          <MaterialIcons name="check" size={16} color={palette.onPrimary} />
        ) : null}
      </GradientSurface>
      <Text
        numberOfLines={1}
        style={{
          flex: 1,
          color: selected ? t.palette.primary : t.neutral.text,
          fontWeight: selected ? "800" : "600",
        }}
      >
        {palette.name}
      </Text>
    </Pressable>
  );
}

export default function SettingsScreen() {
  const t = useTokens();
  const tabBarHeight = useFloatingTabBarHeight();
  const { mode, palette, surface, design, designMeta, setMode, setPalette, setSurface, setDesign } =
    useAppTheme();
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector(selectUser);
  const isAdmin = !!currentUser?.is_superuser;
  const queryClient = useQueryClient();
  const assistant = useAssistantPrefs();
  const assistantSnoozed =
    assistant.snoozeUntil != null && Date.now() < assistant.snoozeUntil;

  const {
    data: settings,
    isLoading: settingsLoading,
    isError: settingsError,
  } = useQuery({
    queryKey: ["my-settings"],
    queryFn: () => userSettingsApi.getSettings(),
  });

  const [dailyReminder, setDailyReminder] = useState(false);
  const [reminderEmail, setReminderEmail] = useState("");
  const [snack, setSnack] = useState<string | null>(null);

  useEffect(() => {
    if (settings) {
      setDailyReminder(!!settings.daily_reminder);
      setReminderEmail(settings.reminder_email ?? "");
    }
  }, [settings]);

  useEffect(() => {
    if (settingsError) setSnack("Couldn't load settings");
  }, [settingsError]);

  const mutation = useMutation({
    mutationFn: (data: Partial<UserSettings>) => userSettingsApi.updateSettings(data),
    onSuccess: (updated) => {
      queryClient.setQueryData(["my-settings"], updated);
      setSnack("Settings saved");
    },
    onError: () => setSnack("Couldn't save settings"),
  });

  const save = () => {
    mutation.mutate({
      daily_reminder: dailyReminder,
      reminder_email: reminderEmail,
    });
  };

  // Mirrors web's themeContext `persist`: appearance changes apply instantly
  // to the UI (via useAppTheme/AsyncStorage) and are pushed to the server in
  // the background, independent of the reminders "Save settings" button, so
  // the choice follows the user across devices even if they never tap Save.
  const persistTheme = (data: Partial<UserSettings>) => {
    userSettingsApi.updateSettings(data).catch(() => {});
  };

  const handleMode = (v: ThemeMode) => {
    setMode(v);
    persistTheme({ theme_mode: v });
  };

  const handleSurface = (v: ThemeSurface) => {
    setSurface(v);
    persistTheme({ theme_surface: v });
  };

  const handlePalette = (id: string) => {
    setPalette(id);
    persistTheme({ theme_palette: id });
  };

  const handleDesign = (id: string) => {
    setDesign(id);
    persistTheme({ theme_design: id });
  };

  // Admin-only: push the appearance selected above to every user. The server
  // queues a background job (202), so this resolves as soon as the job is
  // queued rather than waiting for the whole user base to be updated.
  const overrideMutation = useMutation({
    mutationFn: () =>
      userSettingsApi.overrideThemeForAllUsers({
        theme_design: design,
        theme_mode: mode,
        theme_palette: palette,
        theme_surface: surface,
      }),
    onSuccess: (res) =>
      setSnack(
        res.total_users
          ? `Applying this theme to all ${res.total_users} users in the background…`
          : "Applying this theme to all users in the background…"
      ),
    onError: () => setSnack("Couldn't apply theme to all users"),
  });

  const confirmApplyToAll = () => {
    const hidesPaletteOrSurface = !designMeta.supports.palettes || !designMeta.supports.surfaces;
    Alert.alert(
      "Apply this theme to all users?",
      "This overwrites the design, color mode, palette, and surface of every user with the appearance selected above. It runs in the background — users will pick up the new theme the next time they open the app." +
        (hidesPaletteOrSurface
          ? " This also replaces each user's saved Classic color theme and surface style with yours."
          : ""),
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Apply to all users",
          style: "destructive",
          onPress: () => overrideMutation.mutate(),
        },
      ]
    );
  };

  const handleLogout = () => {
    queryClient.clear();
    dispatch(logoutUser());
  };

  return (
    <View style={[styles.flex, { backgroundColor: t.neutral.bg }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight }]} showsVerticalScrollIndicator={false}>
        <Text variant="headlineMedium" style={{ color: t.neutral.text, fontWeight: "800" }}>
          Settings
        </Text>

        <AppCard padding={16} style={styles.card}>
          <Text variant="titleMedium" style={[styles.cardTitle, { color: t.neutral.text }]}>
            Appearance
          </Text>
          <Text variant="bodySmall" style={{ color: t.neutral.textMinor }}>
            Design
          </Text>
          <SegmentedButtons
            value={design}
            onValueChange={(v) => handleDesign(v)}
            style={{ marginTop: 6, marginBottom: 14 }}
            buttons={DESIGN_META.map((d) => ({ value: d.id, label: d.name }))}
          />

          <SegmentedButtons
            value={mode}
            onValueChange={(v) => handleMode(v as ThemeMode)}
            buttons={[
              { value: "light", label: "Light", icon: "white-balance-sunny" },
              { value: "dark", label: "Dark", icon: "weather-night" },
              { value: "system", label: "System", icon: "cellphone" },
            ]}
          />

          {designMeta.supports.surfaces ? (
            <>
          <Text variant="bodySmall" style={{ color: t.neutral.textMinor, marginTop: 14 }}>
            Surface style
          </Text>
          <SegmentedButtons
            value={surface}
            onValueChange={(v) => handleSurface(v as ThemeSurface)}
            style={{ marginTop: 6 }}
            buttons={[
              { value: "solid", label: "Solid", icon: "square-rounded" },
              { value: "glass", label: "Liquid Glass", icon: "blur" },
            ]}
          />
            </>
          ) : null}

          {designMeta.supports.palettes ? (
            <>
          <Text variant="bodySmall" style={{ color: t.neutral.textMinor, marginTop: 14 }}>
            Color theme
          </Text>
          <Text variant="bodySmall" style={{ color: t.neutral.textMuted, marginTop: 2 }}>
            Pick an accent palette — it applies across the whole app instantly.
          </Text>

          {CATEGORY_ORDER.map((category) => (
            <View key={category} style={styles.group}>
              <Text style={[styles.groupTitle, { color: t.neutral.textMuted }]}>
                {category.toUpperCase()}
              </Text>
              <View style={styles.grid}>
                {(PALETTE_CATEGORIES[category] ?? []).map((p) => (
                  <PaletteSwatch
                    key={p.id}
                    palette={p}
                    selected={p.id === palette}
                    onSelect={handlePalette}
                    t={t}
                  />
                ))}
              </View>
            </View>
          ))}
            </>
          ) : null}

          {isAdmin ? (
            <View>
              <Text variant="bodySmall" style={{ color: t.neutral.textMinor, marginTop: 14 }}>
                Admin override
              </Text>
              <Text
                variant="bodySmall"
                style={{ color: t.neutral.textMuted, marginTop: 2, marginBottom: 10 }}
              >
                Apply the appearance selected above to every user. This runs in the background, so
                it can reach a large user base without timing out. Users can change their own
                appearance afterwards.
              </Text>
              <AppButton
                label={
                  overrideMutation.isPending ? "Queuing…" : "Apply this theme to all users"
                }
                icon="group"
                disabled={overrideMutation.isPending}
                onPress={confirmApplyToAll}
              />
            </View>
          ) : null}
        </AppCard>

        <AppCard padding={16} style={styles.card}>
          <Text variant="titleMedium" style={[styles.cardTitle, { color: t.neutral.text }]}>
            Daily reminders
          </Text>
          <View style={styles.switchRow}>
            <Text style={{ color: t.neutral.text, flex: 1 }}>
              Email me a daily study reminder
            </Text>
            <Switch value={dailyReminder} onValueChange={setDailyReminder} />
          </View>
          <TextInput
            mode="outlined"
            label="Reminder email"
            autoCapitalize="none"
            keyboardType="email-address"
            value={reminderEmail}
            onChangeText={setReminderEmail}
            disabled={!dailyReminder}
            style={{ marginTop: 12 }}
          />
          <GradientButton
            label="Save settings"
            loading={mutation.isPending}
            disabled={settingsLoading}
            onPress={save}
            style={styles.save}
          />
        </AppCard>

        <AppCard padding={16} style={styles.card}>
          <Text variant="titleMedium" style={[styles.cardTitle, { color: t.neutral.text }]}>
            Study buddy
          </Text>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.neutral.text }}>Show {ASSISTANT_NAME} assistant</Text>
              <Text variant="bodySmall" style={{ color: t.neutral.textMuted, marginTop: 2 }}>
                Drag it anywhere; long-press it to snooze.
              </Text>
            </View>
            <Switch
              value={!assistant.hidden}
              onValueChange={(v) => assistantPrefs.set({ hidden: !v })}
            />
          </View>

          {!assistant.hidden && assistantSnoozed && (
            <View style={styles.switchRow}>
              <Text style={{ color: t.neutral.textMinor, flex: 1 }}>
                Snoozed until {formatSnooze(assistant.snoozeUntil!)}
              </Text>
              <Button compact onPress={() => assistantPrefs.set({ snoozeUntil: null })}>
                Show now
              </Button>
            </View>
          )}

          {!assistant.hidden && assistant.position && (
            <Button
              mode="text"
              icon="restart"
              compact
              onPress={() => assistantPrefs.set({ position: null })}
              style={{ alignSelf: "flex-start", marginTop: 4 }}
            >
              Reset position
            </Button>
          )}
        </AppCard>

        <AppCard padding={16} style={styles.card}>
          <Text variant="titleMedium" style={[styles.cardTitle, { color: t.neutral.text }]}>
            Account
          </Text>
          <AppButton label="Log out" icon="logout" onPress={handleLogout} />
        </AppCard>
      </ScrollView>

      <Snackbar visible={!!snack} onDismiss={() => setSnack(null)} duration={2500}>
        {snack}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, gap: 14, paddingBottom: 110 },
  card: { gap: 4 },
  cardTitle: { fontWeight: "800", marginBottom: 10 },
  group: { marginTop: 12 },
  groupTitle: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 8,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 8,
  },
  swatchItem: {
    width: "48%",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 8,
    borderWidth: 1.5,
  },
  chip: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  switchRow: { flexDirection: "row", alignItems: "center" },
  save: { marginTop: 14 },
});
