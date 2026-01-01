# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Unlag is a jet lag solving mobile app built with Expo, React Native, and TypeScript. Users enter flight details (airport codes, date, prep days) and receive a personalized schedule with light exposure, sleep timing, caffeine cutoffs, and melatonin recommendations.

## Development Commands

```bash
# Start the development server
npm start

# Platform-specific development
npm run ios       # Start iOS simulator
npm run android   # Start Android emulator
npm run web       # Start web browser
```

## Architecture

### Directory Structure

```
app/                      # Expo Router screens (file-based routing)
├── _layout.tsx           # Root layout with ThemeProvider
├── index.tsx             # Dashboard screen
├── new-trip.tsx          # Trip creation form (modal)
├── settings.tsx          # User preferences (modal)
└── schedule/[tripId].tsx # Schedule timeline view

src/
├── components/
│   └── ui/               # Reusable UI: Button, Input, Typography, Card, AirportPicker
├── context/
│   └── ThemeContext.tsx  # Theme state (light/dark/system)
├── hooks/                # useTrips, useSchedule, useAirports, useNotifications, useTheme
├── services/
│   ├── storage.ts        # AsyncStorage CRUD operations
│   ├── jetLagAlgorithm.ts # Core schedule generation logic
│   └── notifications.ts  # Expo notifications setup
├── types/index.ts        # TypeScript interfaces (Trip, Schedule, Activity, etc.)
├── data/airports.json    # 100+ airports with IATA codes and timezones
└── theme/colors.ts       # Color tokens for light/dark mode
```

### Key Files

| File | Purpose |
|------|---------|
| `src/services/jetLagAlgorithm.ts` | Core business logic - generates schedule based on timezone shift, direction (eastward/westward), and user preferences |
| `src/types/index.ts` | All TypeScript interfaces: Trip, Schedule, ScheduledActivity, Airport, UserSettings |
| `src/hooks/useTrips.ts` | Trip CRUD with schedule generation on create |
| `src/hooks/useSchedule.ts` | Schedule state, activity completion tracking, progress calculation |

### Data Flow

1. User creates trip via `useTrips.createTrip()` with airport codes, date, prep days
2. `jetLagAlgorithm.generateSchedule()` calculates timezone shift and creates activities
3. Trip and schedule saved to AsyncStorage
4. Schedule view displays day-by-day timeline via `useSchedule()`
5. Activities can be marked complete, persisted to storage

### Jet Lag Algorithm

The algorithm generates activities based on:
- **Direction**: Eastward travel advances sleep (seek morning light), westward delays (seek evening light)
- **Adjustment rate**: 1 hour per day
- **Activities per day**: light_seek, light_avoid, sleep_start, sleep_end, caffeine_cutoff, melatonin

## Design System

Using Bold Typography design system with NativeWind (Tailwind for React Native):

| Token | Dark Mode | Light Mode |
|-------|-----------|------------|
| Background | #0A0A0A | #FAFAFA |
| Foreground | #FAFAFA | #0A0A0A |
| Accent | #FF3D00 | #FF3D00 |
| Border | #262626 | #E5E5E5 |

- **Border radius**: 0px everywhere (sharp corners)
- **Typography**: Large headlines with tight letter-spacing
- **Buttons**: Animated underline effect

## Configuration Files

| File | Purpose |
|------|---------|
| `tailwind.config.js` | NativeWind config with custom colors, typography scale |
| `metro.config.js` | Metro bundler + NativeWind CSS processing |
| `babel.config.js` | Expo preset + NativeWind + Reanimated |
| `app.json` | Expo config with router scheme, notifications plugin |
