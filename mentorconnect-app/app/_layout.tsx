import React, { useEffect } from 'react';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useAuthStore } from '../src/store/authStore';
import { COLORS } from '../src/constants';
import ErrorBoundary from '../src/components/ui/ErrorBoundary';
import { 
  useFonts, 
  Inter_400Regular, 
  Inter_500Medium, 
  Inter_700Bold 
} from '@expo-google-fonts/inter';
import * as SplashScreen from 'expo-splash-screen';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { isLoading, loadStoredAuth, isAuthenticated } = useAuthStore();
  
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_700Bold,
  });

  useEffect(() => { loadStoredAuth(); }, []);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated && (fontsLoaded || fontError)) {
      router.replace('/(auth)/login');
    }
  }, [isLoading, isAuthenticated, fontsLoaded, fontError]);

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <StatusBar style="light" />
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <StatusBar style="light" />
      <Stack screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.bgDark },
        animation: 'slide_from_right',
      }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="mentor/[id]" options={{ presentation: 'card' }} />
        <Stack.Screen name="booking/[slotId]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="booking/detail/[id]" options={{ presentation: 'card' }} />
        <Stack.Screen name="session/[id]" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="review/[bookingId]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="dispute/[bookingId]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="interview/[id]" options={{ presentation: 'card' }} />
        <Stack.Screen name="interview/results/[id]" options={{ presentation: 'card' }} />
        <Stack.Screen name="profile/edit" options={{ presentation: 'card' }} />
        <Stack.Screen name="settings" options={{ presentation: 'card' }} />
        <Stack.Screen name="chat/[conversationId]" options={{ presentation: 'card' }} />
        <Stack.Screen name="mentor/availability" options={{ presentation: 'card' }} />
      </Stack>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.bgDark },
});

