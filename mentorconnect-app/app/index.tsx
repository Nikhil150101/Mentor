import React from 'react';
import { Redirect } from 'expo-router';
import { useAuthStore } from '../src/store/authStore';

export default function Index() {
  const { isAuthenticated, user } = useAuthStore();
  
  if (!isAuthenticated) return <Redirect href="/(auth)/login" />;
  
  if (user?.role === 'MENTOR') {
    return <Redirect href="/(tabs)/dashboard" />;
  }
  
  return <Redirect href="/(tabs)/home" />;
}
