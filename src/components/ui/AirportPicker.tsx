import { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  Modal,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { useAirports } from '@/src/hooks/useAirports';
import { Airport } from '@/src/types';
import { AirportSearchSkeleton } from './Skeleton';

interface AirportPickerProps {
  label: string;
  value: Airport | null;
  onSelect: (airport: Airport) => void;
  placeholder?: string;
  error?: string;
}

export function AirportPicker({
  label,
  value,
  onSelect,
  placeholder = 'Search airports...',
  error,
}: AirportPickerProps) {
  const { colors } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [localSearchQuery, setLocalSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const { searchQuery, setSearchQuery, searchResults } = useAirports();
  const debounceTimerRef = useRef<NodeJS.Timeout>();

  // Debounced search
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (localSearchQuery.length >= 2) {
      setIsSearching(true);
      debounceTimerRef.current = setTimeout(() => {
        setSearchQuery(localSearchQuery);
        setIsSearching(false);
      }, 300);
    } else {
      setSearchQuery('');
      setIsSearching(false);
    }

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [localSearchQuery, setSearchQuery]);

  const handleSelect = useCallback(
    (airport: Airport) => {
      onSelect(airport);
      setIsOpen(false);
      setLocalSearchQuery('');
      setSearchQuery('');
    },
    [onSelect, setSearchQuery]
  );

  const handleClose = useCallback(() => {
    setIsOpen(false);
    setLocalSearchQuery('');
    setSearchQuery('');
  }, [setSearchQuery]);

  const renderAirportItem = useCallback(
    ({ item }: { item: Airport }) => (
      <Pressable
        onPress={() => handleSelect(item)}
        style={({ pressed }) => [
          {
            paddingVertical: 16,
            paddingHorizontal: 20,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
            backgroundColor: pressed ? colors.muted : 'transparent',
          },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text
            style={{
              fontSize: 20,
              fontWeight: '700',
              color: colors.accent,
              width: 50,
            }}
          >
            {item.code}
          </Text>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: '500',
                color: colors.foreground,
              }}
              numberOfLines={1}
            >
              {item.city}
            </Text>
            <Text
              style={{
                fontSize: 13,
                color: colors.mutedForeground,
                marginTop: 2,
              }}
              numberOfLines={1}
            >
              {item.name}
            </Text>
          </View>
        </View>
      </Pressable>
    ),
    [colors, handleSelect]
  );

  return (
    <>
      {/* Trigger Button */}
      <View style={{ width: '100%' }}>
        <Text
          style={{
            color: colors.mutedForeground,
            fontSize: 12,
            fontWeight: '500',
            textTransform: 'uppercase',
            letterSpacing: 0.6,
            marginBottom: 8,
          }}
        >
          {label}
        </Text>
        <Pressable
          onPress={() => setIsOpen(true)}
          style={{
            backgroundColor: colors.input,
            borderWidth: 1,
            borderColor: error ? '#EF4444' : colors.border,
            paddingHorizontal: 16,
            paddingVertical: 14,
            height: 52,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}
        >
          {value ? (
            <>
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: '700',
                  color: colors.accent,
                }}
              >
                {value.code}
              </Text>
              <Text
                style={{
                  fontSize: 16,
                  color: colors.foreground,
                  flex: 1,
                }}
                numberOfLines={1}
              >
                {value.city}
              </Text>
            </>
          ) : (
            <Text
              style={{
                fontSize: 16,
                color: colors.mutedForeground,
              }}
            >
              {placeholder}
            </Text>
          )}
        </Pressable>
        {error && (
          <Text
            style={{
              color: '#EF4444',
              fontSize: 12,
              marginTop: 6,
            }}
          >
            {error}
          </Text>
        )}
      </View>

      {/* Modal */}
      <Modal
        visible={isOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={handleClose}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1 }}
          >
            {/* Header */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingHorizontal: 20,
                paddingVertical: 16,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
              }}
            >
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: '600',
                  color: colors.foreground,
                }}
              >
                {label}
              </Text>
              <Pressable onPress={handleClose} style={{ padding: 4 }}>
                <Text style={{ color: colors.mutedForeground, fontSize: 16 }}>
                  Cancel
                </Text>
              </Pressable>
            </View>

            {/* Search Input */}
            <View
              style={{
                paddingHorizontal: 20,
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: colors.border,
              }}
            >
              <View style={{ position: 'relative' }}>
                <TextInput
                  value={localSearchQuery}
                  onChangeText={setLocalSearchQuery}
                  placeholder="Search by city, airport name, or code..."
                  placeholderTextColor={colors.mutedForeground}
                  autoFocus
                  style={{
                    backgroundColor: colors.input,
                    color: colors.foreground,
                    fontSize: 16,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                    paddingRight: isSearching ? 48 : 16,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                />
                {isSearching && (
                  <View
                    style={{
                      position: 'absolute',
                      right: 16,
                      top: '50%',
                      transform: [{ translateY: -10 }],
                    }}
                  >
                    <ActivityIndicator size="small" color={colors.accent} />
                  </View>
                )}
              </View>
            </View>

            {/* Results */}
            {localSearchQuery.length < 2 ? (
              <View
                style={{
                  flex: 1,
                  justifyContent: 'center',
                  alignItems: 'center',
                  paddingHorizontal: 40,
                }}
              >
                <Text
                  style={{
                    color: colors.mutedForeground,
                    fontSize: 16,
                    textAlign: 'center',
                  }}
                >
                  Type at least 2 characters to search
                </Text>
              </View>
            ) : isSearching ? (
              <AirportSearchSkeleton />
            ) : searchResults.length === 0 ? (
              <View
                style={{
                  flex: 1,
                  justifyContent: 'center',
                  alignItems: 'center',
                  paddingHorizontal: 40,
                }}
              >
                <Text
                  style={{
                    color: colors.mutedForeground,
                    fontSize: 16,
                    textAlign: 'center',
                  }}
                >
                  No airports found for "{localSearchQuery}"
                </Text>
              </View>
            ) : (
              <FlatList
                data={searchResults}
                keyExtractor={(item) => item.code}
                renderItem={renderAirportItem}
                keyboardShouldPersistTaps="handled"
              />
            )}
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </>
  );
}
