import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import type { StepState, Turn } from '../lib/chatState';
import { colors } from '../lib/theme';

const ACTION_LABEL = { create: 'nový', modify: 'úprava', delete: 'zmazaný' } as const;

function StepDot({ state }: { state: StepState }) {
  if (state === 'running') return <ActivityIndicator size="small" color={colors.warning} style={styles.dotBox} />;
  return (
    <View style={styles.dotBox}>
      <View style={[styles.dot, state === 'done' ? styles.dotDone : styles.dotPending]} />
    </View>
  );
}

export function TurnView({ turn }: { turn: Turn }) {
  return (
    <View style={styles.turn}>
      <View style={styles.userBubble}>
        <Text style={styles.userText}>{turn.prompt}</Text>
      </View>

      <View style={styles.answer}>
        {turn.model ? <Text style={styles.meta}>Model: {turn.model}</Text> : null}
        {turn.notice ? <Text style={styles.notice}>{turn.notice}</Text> : null}

        {turn.plan ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Plán</Text>
            <Text style={styles.body}>{turn.plan.summary}</Text>
            {turn.plan.steps.map(step => (
              <View key={step.id} style={styles.stepRow}>
                <StepDot state={turn.steps[step.id] ?? 'pending'} />
                <Text style={[styles.body, styles.stepText]}>{step.title}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {turn.files.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Súbory</Text>
            {turn.files.map(file => (
              <View key={file.path} style={styles.fileRow}>
                <Text style={styles.filePath} numberOfLines={1}>{file.path}</Text>
                <Text style={styles.fileMeta}>
                  {file.state === 'writing' ? 'píšem…' : `${ACTION_LABEL[file.action]} · ${formatBytes(file.bytes)}`}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {turn.text ? <Text style={styles.body}>{turn.text}</Text> : null}

        {turn.validationErrors.length > 0 ? (
          <View style={[styles.card, styles.errorCard]}>
            <Text style={styles.cardTitle}>Kontrola súborov našla chyby</Text>
            {turn.validationErrors.map(line => <Text key={line} style={styles.errorText}>{line}</Text>)}
          </View>
        ) : null}

        {turn.status === 'streaming' && !turn.plan && turn.files.length === 0 && !turn.text ? (
          <View style={styles.stepRow}>
            <ActivityIndicator size="small" color={colors.accent} />
            <Text style={styles.meta}>Premýšľam…</Text>
          </View>
        ) : null}
        {turn.status === 'done' && turn.summary ? <Text style={styles.done}>✓ {turn.summary}</Text> : null}
        {turn.status === 'error' ? <Text style={styles.errorText}>{turn.error ?? 'Generovanie zlyhalo.'}</Text> : null}
        {turn.status === 'cancelled' ? <Text style={styles.meta}>Generovanie si zastavil.</Text> : null}
      </View>
    </View>
  );
}

function formatBytes(bytes = 0): string {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} kB`;
}

const styles = StyleSheet.create({
  turn: { gap: 12 },
  userBubble: {
    alignSelf: 'flex-end',
    maxWidth: '85%',
    backgroundColor: colors.surfaceRaised,
    borderRadius: 18,
    borderBottomRightRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  userText: { color: colors.text, fontSize: 15, lineHeight: 21 },
  answer: { gap: 10 },
  meta: { color: colors.muted, fontSize: 13 },
  notice: { color: colors.warning, fontSize: 13 },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 8,
  },
  errorCard: { borderColor: colors.danger },
  cardTitle: { color: colors.text, fontSize: 14, fontWeight: '600' },
  body: { color: colors.text, fontSize: 15, lineHeight: 22 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepText: { flex: 1 },
  dotBox: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  dotPending: { backgroundColor: colors.border },
  dotDone: { backgroundColor: colors.accent },
  fileRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  filePath: { flex: 1, color: colors.text, fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), fontSize: 13 },
  fileMeta: { color: colors.muted, fontSize: 12 },
  done: { color: colors.accent, fontSize: 14, lineHeight: 20 },
  errorText: { color: colors.danger, fontSize: 14, lineHeight: 20 },
});
