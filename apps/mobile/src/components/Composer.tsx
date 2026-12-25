import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, neonGradient } from '../lib/theme';

interface Props {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  onStop: () => void;
  streaming: boolean;
}

export function Composer({ value, onChangeText, onSend, onStop, streaming }: Props) {
  const canSend = value.trim().length > 0 && !streaming;
  return (
    <LinearGradient
      colors={neonGradient}
      start={{ x: 0, y: 0.5 }}
      end={{ x: 1, y: 0.5 }}
      style={styles.neon}
    >
      <View style={styles.inner}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder="Opíš svoj nápad…"
          placeholderTextColor={colors.muted}
          style={styles.input}
          multiline
          maxLength={4000}
          editable={!streaming}
          accessibilityLabel="Zadanie pre AI"
        />
        {streaming ? (
          <Pressable onPress={onStop} style={[styles.button, styles.stop]} accessibilityRole="button" accessibilityLabel="Zastaviť generovanie">
            <View style={styles.stopSquare} />
          </Pressable>
        ) : (
          <Pressable
            onPress={onSend}
            disabled={!canSend}
            style={[styles.button, canSend ? styles.send : styles.sendDisabled]}
            accessibilityRole="button"
            accessibilityLabel="Odoslať"
            accessibilityState={{ disabled: !canSend }}
          >
            <Text style={[styles.arrow, !canSend && styles.arrowDisabled]}>↑</Text>
          </Pressable>
        )}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  neon: {
    borderRadius: 24,
    padding: 1.5,
    boxShadow: '0 0 18px rgba(255, 106, 26, 0.30)',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    borderRadius: 22.5,
    backgroundColor: colors.field,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    minHeight: 44,
    maxHeight: 140,
    paddingTop: 11,
    paddingBottom: 11,
  },
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  send: { backgroundColor: colors.accent },
  sendDisabled: { backgroundColor: colors.surfaceRaised },
  stop: { backgroundColor: colors.text },
  stopSquare: { width: 14, height: 14, borderRadius: 3, backgroundColor: colors.background },
  arrow: { color: colors.accentText, fontSize: 22, fontWeight: '700', marginTop: -2 },
  arrowDisabled: { color: colors.muted },
});
