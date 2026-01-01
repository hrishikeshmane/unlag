import { useState, useMemo, useCallback } from 'react';
import { Airport } from '@/src/types';
import airportData from '@/src/data/airports.json';

const airports: Airport[] = airportData.airports;

export function useAirports() {
  const [searchQuery, setSearchQuery] = useState('');

  const searchAirports = useCallback((query: string): Airport[] => {
    if (!query || query.length < 2) {
      return [];
    }

    const normalizedQuery = query.toLowerCase().trim();

    // First, find exact code matches
    const exactMatches = airports.filter(
      (airport) => airport.code.toLowerCase() === normalizedQuery
    );

    // Then find code starts with matches
    const codeStartsWith = airports.filter(
      (airport) =>
        airport.code.toLowerCase().startsWith(normalizedQuery) &&
        !exactMatches.includes(airport)
    );

    // Then find city/name matches
    const nameMatches = airports.filter(
      (airport) =>
        (airport.city.toLowerCase().includes(normalizedQuery) ||
          airport.name.toLowerCase().includes(normalizedQuery) ||
          airport.country.toLowerCase().includes(normalizedQuery)) &&
        !exactMatches.includes(airport) &&
        !codeStartsWith.includes(airport)
    );

    return [...exactMatches, ...codeStartsWith, ...nameMatches].slice(0, 10);
  }, []);

  const searchResults = useMemo(() => {
    return searchAirports(searchQuery);
  }, [searchQuery, searchAirports]);

  const getAirportByCode = useCallback((code: string): Airport | null => {
    return airports.find(
      (airport) => airport.code.toLowerCase() === code.toLowerCase()
    ) || null;
  }, []);

  const getTimezoneOffset = useCallback(
    (fromCode: string, toCode: string): number => {
      const fromAirport = getAirportByCode(fromCode);
      const toAirport = getAirportByCode(toCode);

      if (!fromAirport || !toAirport) {
        return 0;
      }

      // Return difference in hours (positive = eastward, negative = westward)
      return (toAirport.utcOffset - fromAirport.utcOffset) / 60;
    },
    [getAirportByCode]
  );

  const getTravelDirection = useCallback(
    (fromCode: string, toCode: string): 'eastward' | 'westward' | null => {
      const offset = getTimezoneOffset(fromCode, toCode);
      if (offset === 0) return null;
      return offset > 0 ? 'eastward' : 'westward';
    },
    [getTimezoneOffset]
  );

  return {
    searchQuery,
    setSearchQuery,
    searchResults,
    searchAirports,
    getAirportByCode,
    getTimezoneOffset,
    getTravelDirection,
    allAirports: airports,
  };
}
