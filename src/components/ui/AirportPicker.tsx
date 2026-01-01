import { useState, useCallback } from 'react';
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
} from 'react-native';
import { useTheme } from '@/src/context/ThemeContext';
import { useAirports } from '@/src/hooks/useAirports';
import { Airport } from '@/src/types';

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
  const { searchQuery, setSearchQuery, searchResults } = useAirports();

  const handleSelect = useCallback(
    (airport: Airport) => {
      onSelect(airport);
      setIsOpen(false);
      setSearchQuery('');
    },
    [onSelect, setSearchQuery]
  );

  const handleClose = useCallback(() => {
    setIsOpen(false);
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
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search by city, airport name, or code..."
                placeholderTextColor={colors.mutedForeground}
                autoFocus
                style={{
                  backgroundColor: colors.input,
                  color: colors.foreground,
                  fontSize: 16,
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              />
            </View>

            {/* Results */}
            {searchQuery.length < 2 ? (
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
                  No airports found for "{searchQuery}"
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
