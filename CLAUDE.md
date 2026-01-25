# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Unlag is a jet lag solving mobile app built with Expo, React Native, and TypeScript. Users enter flight details (airport codes, dates, times, prep days) and receive a personalized schedule with light exposure, sleep timing, caffeine cutoffs, and melatonin recommendations. Supports multi-leg trips (one-way, round-trip, multi-city) with different algorithm modes.

## Development Commands

```bash
npm start          # Start Expo dev server
npm run ios        # Start iOS simulator
npm run android    # Start Android emulator
npm run web        # Start web browser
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
├── components/ui/        # Reusable UI: Button, Input, Typography, Card, AirportPicker
├── context/ThemeContext.tsx
├── hooks/                # useTrips, useSchedule, useAirports, useNotifications, useTheme
├── services/
│   ├── storage.ts        # AsyncStorage CRUD operations
│   ├── jetLagAlgorithm.ts # Core schedule generation logic
│   └── notifications.ts  # Expo notifications setup
├── types/index.ts        # TypeScript interfaces
└── data/airports.json    # 100+ airports with IATA codes and timezones
```

### Data Flow

1. User creates trip via `useTrips.createTrip()` with `CreateTripInput` (legs array, prep days, algorithm mode)
2. `jetLagAlgorithm.generateSchedule()` calculates timezone shifts and creates activities per leg
3. Trip and schedule saved to AsyncStorage (keyed by `@unlag/*`)
4. Schedule view displays day-by-day timeline via `useSchedule(tripId)`
5. Activity completion tracked automatically based on current time vs scheduled time

### Multi-Leg Trip System

Trips support multiple flight legs with two stop types:
- **layover**: Short stops (<24hrs) - generates minimal rest activities
- **stay**: Longer stops - generates full adjustment activities

Algorithm modes in `src/types/index.ts`:
- `cumulative`: Track total timezone shift across all legs (default)
- `per-leg`: Calculate adjustment separately for each leg
- `final-destination`: Only optimize for the final destination timezone

### Jet Lag Algorithm (`src/services/jetLagAlgorithm.ts`)

Generates activities based on:
- **Direction**: Eastward = advance sleep (morning light), Westward = delay sleep (evening light)
- **Adjustment rate**: 1 hour per day
- **Buffer periods**: Pre/post flight hours mark activities as optional
- **Activity types**: `light_seek`, `light_avoid`, `sleep_start`, `sleep_end`, `caffeine_cutoff`, `melatonin`, `flight`

### Backward Compatibility

The codebase includes helper functions (`getTripOrigin`, `getTripFinalDestination`, `getTripStartDate`, `getTripEndDate` in `src/types/index.ts`) that handle both the old single-airport trip format and the new multi-leg format.

## Design System

Using NativeWind (Tailwind for React Native) with bold typography design:

| Token | Dark | Light |
|-------|------|-------|
| Background | #0A0A0A | #FAFAFA |
| Foreground | #FAFAFA | #0A0A0A |
| Accent | #FF3D00 | #FF3D00 |

- **Border radius**: 0px everywhere (sharp corners)
- **Typography**: Large headlines with tight letter-spacing (`tailwind.config.js`)

## Configuration Files

| File | Purpose |
|------|---------|
| `tailwind.config.js` | NativeWind config with custom colors, typography scale |
| `metro.config.js` | Metro bundler + NativeWind CSS processing |
| `babel.config.js` | Expo preset + NativeWind + Reanimated |
| `app.json` | Expo config with router scheme, notifications plugin |
