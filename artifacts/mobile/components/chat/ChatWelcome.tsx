import { Feather } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import type { ChatColors } from './chatTheme';

interface ChatWelcomeProps {
  colors: ChatColors;
  onOpenTools: () => void;
}

/** First-run hero shown until the conversation has a message. */
export function ChatWelcome({ colors, onOpenTools }: ChatWelcomeProps) {
  return (
    <View style={styles.welcome}>
      <View style={[styles.welcomeCard, { borderColor: colors.border, backgroundColor: colors.card }]}>
        <Image
          source={require('../../assets/images/badboy-chat-hero.jpg')}
          resizeMode="cover"
          style={styles.welcomeArt}
          accessibilityLabel="Badboy AI hooded character artwork"
        />
        <View style={styles.welcomeCopy}>
          <View style={styles.welcomeCrown}>
            <Feather name="award" size={19} color="#d946ef" />
            <Text style={[styles.welcomeIntro, { color: colors.foreground }]}>Welcome to</Text>
          </View>
          <Text style={styles.welcomeBrand}>Badboy <Text style={styles.welcomeBrandAccent}>AI</Text></Text>
          <Text style={[styles.welcomeTagline, { color: colors.primary }]}>Smart · Secure · Powerful</Text>
          <Text style={[styles.welcomeText, { color: colors.foreground }]}>Ask anything, explore ideas, get help — I’m here for you!</Text>
          <View style={styles.multiAiPill}>
            <Feather name="zap" size={14} color="#fbbf24" />
            <Text style={styles.multiAiText}>Powered by Multi-AI</Text>
          </View>
          <Text style={[styles.multiAiCaption, { color: colors.mutedForeground }]}>Free · Fast · Reliable</Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open all Badboy AI tools"
        onPress={onOpenTools}
        style={[styles.toolsLauncher, { borderColor: colors.border, backgroundColor: colors.card }]}
      >
        <Feather name="grid" size={18} color={colors.primary} />
        <Text style={{ color: colors.foreground, fontSize: 13, fontWeight: '700', flex: 1 }}>Tools &amp; Features</Text>
        <Text style={{ color: colors.mutedForeground, fontSize: 11 }}>9 tools + more</Text>
        <Feather name="chevron-right" size={17} color={colors.primary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  welcome: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingBottom: 16, gap: 12 },
  welcomeCard: { width: '100%', minHeight: 228, flexDirection: 'row', overflow: 'hidden', borderWidth: 1.5, borderRadius: 20, shadowColor: '#c026ff', shadowOpacity: 0.28, shadowRadius: 14, elevation: 6 },
  welcomeArt: { width: '42%', minHeight: 228, backgroundColor: '#100718' },
  welcomeCopy: { flex: 1, minWidth: 0, justifyContent: 'center', paddingVertical: 13, paddingHorizontal: 10, gap: 5 },
  welcomeCrown: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  welcomeIntro: { fontSize: 17, fontWeight: '800' },
  welcomeBrand: { color: '#f5d0fe', fontSize: 27, fontWeight: '900', fontStyle: 'italic', letterSpacing: -1.2 },
  welcomeBrandAccent: { color: '#ff315e' },
  welcomeTagline: { fontSize: 11, fontWeight: '800', letterSpacing: 0.2 },
  multiAiPill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#8b2cff', borderRadius: 18, paddingHorizontal: 9, paddingVertical: 6, backgroundColor: '#241038', marginTop: 3 },
  multiAiText: { color: '#f5e9ff', fontSize: 10, fontWeight: '800' },
  multiAiCaption: { fontSize: 10, textAlign: 'center' },
  welcomeText: { fontSize: 14, lineHeight: 22, textAlign: 'center', marginTop: 8, maxWidth: 360 },
  toolsLauncher: { minHeight: 48, width: '100%', borderWidth: 1, borderRadius: 14, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 18 },
});
