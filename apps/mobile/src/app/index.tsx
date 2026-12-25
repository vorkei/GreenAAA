import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Composer } from '../components/Composer';
import { TurnView } from '../components/TurnView';
import { API_BASE_URL } from '../lib/config';
import { colors } from '../lib/theme';
import { useAgentChat } from '../lib/useAgentChat';

const SUGGESTIONS = ['Sledovanie výdavkov', 'Minimalistický Pomodoro časovač', 'SaaS landing page'];

export default function HomeScreen() {
  const { turns, streaming, send, stop, reset } = useAgentChat(API_BASE_URL);
  const [draft, setDraft] = useState('');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const lastModel = [...turns].reverse().find(turn => turn.model)?.model;

  const submit = (text: string) => {
    if (!text.trim() || streaming) return;
    setDraft('');
    void send(text);
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.screen} behavior="padding">
        <View style={styles.topBar}>
          <View style={styles.brand}>
            <Text style={styles.brandText}>VORKEI</Text>
            {lastModel ? <Text style={styles.model} numberOfLines={1}>{lastModel}</Text> : null}
          </View>
          {turns.length > 0 ? (
            <Pressable onPress={reset} style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Nový chat">
              <Text style={styles.iconText}>+</Text>
            </Pressable>
          ) : null}
        </View>

        {turns.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.logo}><Text style={styles.logoText}>V</Text></View>
            <Text style={styles.heading} accessibilityRole="header">Čo chceš postaviť?</Text>
            <View style={styles.suggestions}>
              {SUGGESTIONS.map(item => (
                <Pressable key={item} onPress={() => submit(item)} style={styles.suggestion} accessibilityRole="button">
                  <Text style={styles.suggestionText}>{item}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          <ScrollView
            ref={scroll}
            style={styles.list}
            contentContainerStyle={styles.listContent}
            onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
            keyboardShouldPersistTaps="handled"
          >
            {turns.map(turn => <TurnView key={turn.id} turn={turn} />)}
          </ScrollView>
        )}

        <View style={styles.composer}>
          <Composer value={draft} onChangeText={setDraft} onSend={() => submit(draft)} onStop={stop} streaming={streaming} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  topBar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  brand: { flexDirection: 'row', alignItems: 'baseline', gap: 10, flexShrink: 1 },
  brandText: { color: colors.text, fontSize: 17, fontWeight: '700', letterSpacing: 1 },
  model: { color: colors.muted, fontSize: 13, flexShrink: 1 },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconText: { color: colors.text, fontSize: 24, lineHeight: 26 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, paddingHorizontal: 16 },
  logo: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { color: colors.accent, fontSize: 26, fontWeight: '800' },
  heading: { color: colors.text, fontSize: 24, fontWeight: '600', letterSpacing: -0.4 },
  suggestions: { alignSelf: 'stretch', gap: 10 },
  suggestion: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  suggestionText: { color: colors.text, fontSize: 15, fontWeight: '500' },
  list: { flex: 1 },
  listContent: { padding: 16, gap: 24 },
  composer: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
});
