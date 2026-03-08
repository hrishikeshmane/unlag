import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { ThemeProvider } from '@/src/context/ThemeContext';
import { AudioProvider } from '@/src/context/AudioContext';

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider>
      <AudioProvider>
        <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: {
              backgroundColor: colorScheme === 'dark' ? '#0A0A0A' : '#FAFAFA',
            },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen
            name="new-trip"
            options={{
              presentation: 'modal',
            }}
          />
          <Stack.Screen name="schedule/[tripId]" />
          <Stack.Screen
            name="settings"
            options={{
              presentation: 'modal',
            }}
          />
          <Stack.Screen
            name="archive"
            options={{
              presentation: 'modal',
            }}
          />
          <Stack.Screen
            name="sleep-sanctuary"
            options={{
              presentation: 'modal',
            }}
          />
        </Stack>
      </AudioProvider>
    </ThemeProvider>
  );
}
