import { useState, useEffect, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { parseISO } from 'date-fns';
import { Trip, CreateTripInput, Airport, Schedule } from '@/src/types';
import * as storage from '@/src/services/storage';
import { useAirports } from './useAirports';
import {
  generateSchedule,
  calculateTimezoneShift,
  getTravelDirection,
} from '@/src/services/jetLagAlgorithm';
import { getSettings } from '@/src/services/storage';

export function useTrips() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const { getAirportByCode } = useAirports();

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

  const createTrip = useCallback(
    async (input: CreateTripInput): Promise<{ trip: Trip; schedule: Schedule } | null> => {
      try {
        // Get airport details
        const departureAirport = getAirportByCode(input.departureAirportCode);
        const arrivalAirport = getAirportByCode(input.arrivalAirportCode);

        if (!departureAirport || !arrivalAirport) {
          throw new Error('Invalid airport codes');
        }

        // Get user settings for schedule generation
        const settings = await getSettings();

        // Calculate timezone shift
        const timezoneShiftHours = calculateTimezoneShift(
          departureAirport.utcOffset,
          arrivalAirport.utcOffset
        );

        const direction = getTravelDirection(timezoneShiftHours);

        if (!direction) {
          throw new Error('Origin and destination are in the same timezone');
        }

        const tripId = uuidv4();
        const now = new Date().toISOString();

        // Create trip
        const trip: Trip = {
          id: tripId,
          departureAirport,
          arrivalAirport,
          flightDate: input.flightDate,
          prepDays: input.prepDays,
          createdAt: now,
          updatedAt: now,
          status: 'upcoming',
          notificationsEnabled: settings.notificationsEnabled,
        };

        // Generate schedule
        const schedule = generateSchedule({
          tripId,
          timezoneShiftHours,
          direction,
          prepDays: input.prepDays,
          flightDate: parseISO(input.flightDate),
          userSleepTime: settings.usualSleepTime,
          userWakeTime: settings.usualWakeTime,
          originTimezone: departureAirport.timezone,
          destinationTimezone: arrivalAirport.timezone,
          melatoninDosage: settings.melatoninDosage,
        });

        // Save trip and schedule
        await storage.addTrip(trip);
        await storage.saveSchedule(schedule);

        // Update local state
        setTrips((prev) => [trip, ...prev]);

        return { trip, schedule };
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Failed to create trip'));
        return null;
      }
    },
    [getAirportByCode]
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
  };
}
