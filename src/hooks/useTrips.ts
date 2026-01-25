import { useState, useEffect, useCallback } from 'react';
import * as Crypto from 'expo-crypto';
import { parseISO } from 'date-fns';
import {
  Trip,
  FlightLeg,
  CreateTripInput,
  CreateLegInput,
  Airport,
  Schedule,
  getTripOrigin,
  getTripFinalDestination,
} from '@/src/types';
import * as storage from '@/src/services/storage';
import { useAirports } from './useAirports';
import { generateSchedule } from '@/src/services/jetLagAlgorithm';
import { getSettings } from '@/src/services/storage';

export function useTrips() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const { getAirportByCode, getTimezoneOffset, getTravelDirection } = useAirports();

  // Load trips on mount
  useEffect(() => {
    loadTrips();
  }, []);

  const loadTrips = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const loadedTrips = await storage.getTrips();
      setTrips(loadedTrips);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load trips'));
    } finally {
      setLoading(false);
    }
  }, []);

  // Convert leg input to FlightLeg
  const createFlightLeg = useCallback(
    (input: CreateLegInput, index: number): FlightLeg | null => {
      const departureAirport = getAirportByCode(input.departureAirportCode);
      const arrivalAirport = getAirportByCode(input.arrivalAirportCode);

      if (!departureAirport || !arrivalAirport) {
        return null;
      }

      return {
        id: Crypto.randomUUID(),
        departureAirport,
        arrivalAirport,
        departureDate: input.departureDate,
        departureTime: input.departureTime,
        arrivalDate: input.arrivalDate,
        arrivalTime: input.arrivalTime,
        stopType: input.stopType,
        stayDuration: input.stayDuration,
        overrides: input.overrides,
      };
    },
    [getAirportByCode]
  );

  const createTrip = useCallback(
    async (input: CreateTripInput): Promise<{ trip: Trip; schedule: Schedule } | null> => {
      try {
        // Get user settings
        const settings = await getSettings();

        // Create flight legs
        const legs: FlightLeg[] = [];
        for (let i = 0; i < input.legs.length; i++) {
          const leg = createFlightLeg(input.legs[i], i);
          if (!leg) {
            throw new Error(`Invalid airport codes in leg ${i + 1}`);
          }
          legs.push(leg);
        }

        if (legs.length === 0) {
          throw new Error('At least one flight leg is required');
        }

        // Check if there's actually a timezone change
        const firstLeg = legs[0];
        const lastLeg = legs[legs.length - 1];
        const totalTimezoneShift = getTimezoneOffset(
          firstLeg.departureAirport.code,
          lastLeg.arrivalAirport.code
        );

        // Create trip ID
        const tripId = Crypto.randomUUID();
        const now = new Date().toISOString();

        // Create trip
        const trip: Trip = {
          id: tripId,
          type: input.type,
          legs,
          prepDays: input.prepDays,
          algorithmMode: input.algorithmMode,
          createdAt: now,
          updatedAt: now,
          status: 'upcoming',
          notificationsEnabled: settings.notificationsEnabled,
        };

        // Generate schedule
        const schedule = generateSchedule({
          tripId,
          legs,
          algorithmMode: input.algorithmMode,
          prepDays: input.prepDays,
          userSleepTime: settings.usualSleepTime,
          userWakeTime: settings.usualWakeTime,
          includeMelatonin: settings.includeMelatonin,
          melatoninDosage: settings.melatoninDosage,
          preFlightBuffer: settings.preFlightBuffer,
          postFlightBuffer: settings.postFlightBuffer,
        });

        // Save trip and schedule
        await storage.addTrip(trip);
        await storage.saveSchedule(schedule);

        // Update local state
        setTrips((prev) => [trip, ...prev]);

        return { trip, schedule };
      } catch (err) {
        console.error('Failed to create trip:', err);
        setError(err instanceof Error ? err : new Error('Failed to create trip'));
        return null;
      }
    },
    [createFlightLeg, getTimezoneOffset]
  );

  const deleteTrip = useCallback(async (tripId: string) => {
    try {
      await storage.deleteTrip(tripId);
      setTrips((prev) => prev.filter((t) => t.id !== tripId));
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to delete trip'));
    }
  }, []);

  const updateTrip = useCallback(
    async (tripId: string, updates: Partial<Trip>) => {
      try {
        await storage.updateTrip(tripId, updates);
        setTrips((prev) =>
          prev.map((t) => (t.id === tripId ? { ...t, ...updates } : t))
        );
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Failed to update trip'));
      }
    },
    []
  );

  const getActiveTrip = useCallback((): Trip | null => {
    // Find a trip that's upcoming or active
    return trips.find((t) => t.status === 'active' || t.status === 'upcoming') || null;
  }, [trips]);

  const getPastTrips = useCallback((): Trip[] => {
    return trips.filter((t) => t.status === 'completed' || t.status === 'cancelled');
  }, [trips]);

  // Helper to get trip summary info
  const getTripSummary = useCallback((trip: Trip) => {
    const origin = getTripOrigin(trip);
    const destination = getTripFinalDestination(trip);

    // Handle old format trips (no legs array)
    if (!trip.legs || trip.legs.length === 0) {
      return {
        origin,
        destination,
        legCount: 1,
        route: `${origin.code} → ${destination.code}`,
      };
    }

    return {
      origin,
      destination,
      legCount: trip.legs.length,
      route: trip.legs.map((l) => l.departureAirport.code).join(' → ') +
        ' → ' + trip.legs[trip.legs.length - 1].arrivalAirport.code,
    };
  }, []);

  return {
    trips,
    loading,
    error,
    createTrip,
    deleteTrip,
    updateTrip,
    refresh: loadTrips,
    getActiveTrip,
    getPastTrips,
    getTripSummary,
  };
}
