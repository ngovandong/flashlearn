import "react-native-gesture-handler";
import React from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Provider as ReduxProvider } from "react-redux";
import { QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Slot } from "expo-router";
import { useFonts } from "expo-font";
import { store } from "@/store";
import { queryClient } from "@/query/queryClient";
import { AppThemeProvider } from "@/theme/ThemeProvider";
import { AuthGate } from "@/components/AuthGate";
import { initSentry, Sentry } from "@/config/sentry";

initSentry();

function RootLayout() {
  // Self-hosted open font substitutes for design faces (Inter / Newsreader
  // for Midnight; Rubik / Space Grotesk for Sentry).
  // Registered under their family names; designs opt in via fontFamily tokens.
  const [fontsLoaded] = useFonts({
    Inter: require("../assets/fonts/Inter-Regular.ttf"),
    "Inter-Medium": require("../assets/fonts/Inter-Medium.ttf"),
    "Inter-SemiBold": require("../assets/fonts/Inter-SemiBold.ttf"),
    "Inter-Bold": require("../assets/fonts/Inter-Bold.ttf"),
    Newsreader: require("../assets/fonts/Newsreader-Regular.ttf"),
    "Newsreader-Medium": require("../assets/fonts/Newsreader-Medium.ttf"),
    Rubik: require("../assets/fonts/Rubik-Regular.ttf"),
    "Rubik-Medium": require("../assets/fonts/Rubik-Medium.ttf"),
    "Rubik-SemiBold": require("../assets/fonts/Rubik-SemiBold.ttf"),
    "Rubik-Bold": require("../assets/fonts/Rubik-Bold.ttf"),
    SpaceGrotesk: require("../assets/fonts/SpaceGrotesk-Medium.ttf"),
    "SpaceGrotesk-Bold": require("../assets/fonts/SpaceGrotesk-Bold.ttf"),
  });
  if (!fontsLoaded) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ReduxProvider store={store}>
        <QueryClientProvider client={queryClient}>
          <SafeAreaProvider>
            <AppThemeProvider>
              <StatusBar style="auto" />
              <AuthGate>
                <Slot />
              </AuthGate>
            </AppThemeProvider>
          </SafeAreaProvider>
        </QueryClientProvider>
      </ReduxProvider>
    </GestureHandlerRootView>
  );
}

export default Sentry.wrap(RootLayout);
