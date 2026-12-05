import { Feather } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';

type TelegramItem = { id: number; chatId: number; sender: string; text: string; date: number };

type Props = {
  colors: any;
  styles: any;
  sectionCard: any;
  telegramConnected: boolean;
  telegramBusy: boolean;
  telegramError: string | null;
  telegramOwnerChatId: number | null;
  telegramItems: TelegramItem[];
  telegramMessage: string;
  botUsername: string;
  botTokenDraft: string;
  onRefresh: () => void;
  onConnect: () => void;
  onDisconnect: () => void;
  onSend: () => void;
  onChangeBotToken: (value: string) => void;
  onChangeMessage: (value: string) => void;
  onBindOwner: (item: TelegramItem) => void;
  onApproveCommand: (item: TelegramItem) => void;
  parseCommand: (text: string) => unknown;
};

export function SettingsTelegramSection({
  colors, styles, sectionCard, telegramConnected, telegramBusy, telegramError, telegramOwnerChatId,
  telegramItems, telegramMessage, botUsername, botTokenDraft, onRefresh, onConnect, onDisconnect, onSend,
  onChangeBotToken, onChangeMessage, onBindOwner, onApproveCommand, parseCommand,
}: Props) {
  return (
    <View style={[styles.section, sectionCard]}>
      <View style={styles.sectionTitleRow}>
        <Feather name="send" size={17} color={colors.primary} />
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Telegram bot</Text>
      </View>
      <Text style={[styles.body, { color: colors.mutedForeground }]}>
        নিজের bot token দিন। Token এই ফোনের Secure Storage-এ থাকবে। এটি bot-এর DM সমর্থন করে—ব্যক্তিগত Telegram chat পড়ে না।
      </Text>
      {telegramConnected ? (
        <>
          <View style={[styles.connectedPill, { backgroundColor: colors.secondary }]}>
            <View style={[styles.dot, { backgroundColor: colors.primary }]} />
            <Text style={{ color: colors.secondaryForeground, fontSize: 13, fontWeight: '600' }}>
              সংযুক্ত {botUsername ? `· @${botUsername}` : '· এই ডিভাইসে'}
            </Text>
          </View>
          <Pressable onPress={onRefresh} disabled={telegramBusy} style={[styles.secondaryButton, { backgroundColor: colors.secondary, marginTop: 12 }]}>
            {telegramBusy ? <ActivityIndicator size="small" color={colors.secondaryForeground} /> : <Feather name="inbox" size={16} color={colors.secondaryForeground} />}
            <Text style={{ color: colors.secondaryForeground, fontWeight: '700' }}>Inbox দেখুন</Text>
          </Pressable>
          <Text style={[styles.smallNote, { color: colors.mutedForeground }]}>
            প্রথমে bot-এ /start পাঠিয়ে Inbox দেখুন। একটি private chat-কে একবার Owner হিসেবে bind করুন। অনুমোদিত command: /badboy ask ... অথবা /badboy youtube ...। অন্য command কোনো কাজ চালাবে না।
          </Text>
          {telegramOwnerChatId ? <Text style={[styles.smallNote, { color: colors.primary }]}>Owner chat bound: {telegramOwnerChatId}</Text> : null}
          {telegramItems.map((item) => {
            const command = parseCommand(item.text);
            const isBoundOwner = telegramOwnerChatId === item.chatId;
            return (
              <View key={item.id} style={[styles.telegramItem, { borderColor: colors.border }]}> 
                <Text style={[styles.messageSender, { color: colors.foreground }]}>{item.sender}</Text>
                <Text style={[styles.body, { color: colors.mutedForeground }]}>{item.text}</Text>
                {!telegramOwnerChatId ? (
                  <Pressable onPress={() => onBindOwner(item)} disabled={telegramBusy} style={[styles.secondaryButton, { backgroundColor: colors.secondary, marginTop: 8 }]}>
                    <Text style={{ color: colors.secondaryForeground, fontWeight: '700' }}>এই private chat-কে Owner bind করুন</Text>
                  </Pressable>
                ) : isBoundOwner && command ? (
                  <Pressable onPress={() => onApproveCommand(item)} disabled={telegramBusy} style={[styles.primaryButton, { backgroundColor: colors.primary, marginTop: 8 }]}>
                    <Text style={{ color: colors.primaryForeground, fontWeight: '700' }}>Request review ও approve করুন</Text>
                  </Pressable>
                ) : null}
              </View>
            );
          })}
          <TextInput value={telegramMessage} onChangeText={onChangeMessage} placeholder="Bot-এ বার্তা লিখুন" placeholderTextColor={colors.mutedForeground} maxLength={4000} style={[styles.telegramInput, { color: colors.foreground, borderColor: colors.input }]} />
          <Pressable onPress={onSend} disabled={!telegramMessage.trim() || telegramBusy} style={[styles.primaryButton, { backgroundColor: colors.primary, opacity: !telegramMessage.trim() || telegramBusy ? 0.5 : 1 }]}> 
            <Feather name="send" size={15} color={colors.primaryForeground} />
            <Text style={{ color: colors.primaryForeground, fontWeight: '700' }}>অনুমতি দিয়ে পাঠান</Text>
          </Pressable>
          <Pressable onPress={onDisconnect} style={styles.textButton}>
            <Text style={{ color: colors.destructive, fontWeight: '600' }}>Bot বিচ্ছিন্ন করুন</Text>
          </Pressable>
        </>
      ) : (
        <>
          <TextInput value={botTokenDraft} onChangeText={onChangeBotToken} placeholder="Bot token" placeholderTextColor={colors.mutedForeground} secureTextEntry autoCapitalize="none" autoCorrect={false} style={[styles.telegramInput, { color: colors.foreground, borderColor: colors.input }]} accessibilityLabel="Telegram bot token" />
          <Pressable onPress={onConnect} disabled={!botTokenDraft.trim() || telegramBusy} style={[styles.primaryButton, { backgroundColor: colors.primary, opacity: !botTokenDraft.trim() || telegramBusy ? 0.5 : 1 }]}> 
            {telegramBusy ? <ActivityIndicator size="small" color={colors.primaryForeground} /> : <Feather name="link" size={15} color={colors.primaryForeground} />}
            <Text style={{ color: colors.primaryForeground, fontWeight: '700' }}>Bot সংযোগ করুন</Text>
          </Pressable>
        </>
      )}
      {telegramError ? <Text style={[styles.errorText, { color: colors.destructive }]}>{telegramError}</Text> : null}
    </View>
  );
}
