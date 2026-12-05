import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { SettingsTelegramSection } from '@/components/settings/SettingsTelegramSection';

jest.mock('@expo/vector-icons', () => ({ Feather: () => null }));

const colors = { primary: '#00d9ff', foreground: '#fff', mutedForeground: '#aaa', border: '#333', card: '#111', secondary: '#222', primaryForeground: '#000', background: '#000', input: '#444', destructive: '#f44', secondaryForeground: '#fff' };
const styles = { section: {}, sectionTitleRow: {}, sectionTitle: {}, body: {}, connectedPill: {}, dot: {}, secondaryButton: {}, smallNote: {}, telegramItem: {}, messageSender: {}, telegramInput: {}, primaryButton: {}, textButton: {}, errorText: {} };

describe('SettingsTelegramSection', () => {
  it('connects with a token and renders bound inbox actions', async () => {
    const onConnect = jest.fn();
    const onRefresh = jest.fn();
    const view = await render(
      <SettingsTelegramSection
        colors={colors}
        styles={styles}
        sectionCard={{}}
        telegramConnected={false}
        telegramBusy={false}
        telegramError={null}
        telegramOwnerChatId={null}
        telegramItems={[]}
        telegramMessage=""
        botUsername=""
        botTokenDraft="token"
        onRefresh={onRefresh}
        onConnect={onConnect}
        onDisconnect={jest.fn()}
        onSend={jest.fn()}
        onChangeBotToken={jest.fn()}
        onChangeMessage={jest.fn()}
        onBindOwner={jest.fn()}
        onApproveCommand={jest.fn()}
        parseCommand={() => null}
      />,
    );

    await fireEvent.press(view.getByText('Bot সংযোগ করুন'));
    expect(onConnect).toHaveBeenCalled();

    await view.rerender(
      <SettingsTelegramSection
        colors={colors}
        styles={styles}
        sectionCard={{}}
        telegramConnected
        telegramBusy={false}
        telegramError={null}
        telegramOwnerChatId={123}
        telegramItems={[{ id: 1, chatId: 123, sender: 'Owner', text: '/badboy ask hi', date: 1 }]}
        telegramMessage=""
        botUsername="badboy"
        botTokenDraft=""
        onRefresh={onRefresh}
        onConnect={onConnect}
        onDisconnect={jest.fn()}
        onSend={jest.fn()}
        onChangeBotToken={jest.fn()}
        onChangeMessage={jest.fn()}
        onBindOwner={jest.fn()}
        onApproveCommand={jest.fn()}
        parseCommand={() => ({ kind: 'ask' })}
      />,
    );

    expect(view.getByText('Telegram bot')).toBeOnTheScreen();
    await fireEvent.press(view.getByText('Inbox দেখুন'));
    expect(onRefresh).toHaveBeenCalled();
  });

  it('binds a chat, approves commands, sends messages and disconnects', async () => {
    const onBindOwner = jest.fn();
    const onApproveCommand = jest.fn();
    const onSend = jest.fn();
    const onDisconnect = jest.fn();
    const onChangeMessage = jest.fn();
    const item = { id: 1, chatId: 55, sender: 'Owner', text: '/badboy ask hi', date: 1 };

    const view = await render(
      <SettingsTelegramSection
        colors={colors}
        styles={styles}
        sectionCard={{}}
        telegramConnected
        telegramBusy={false}
        telegramError={null}
        telegramOwnerChatId={null}
        telegramItems={[item]}
        telegramMessage=""
        botUsername="badboy"
        botTokenDraft=""
        onRefresh={jest.fn()}
        onConnect={jest.fn()}
        onDisconnect={onDisconnect}
        onSend={onSend}
        onChangeBotToken={jest.fn()}
        onChangeMessage={onChangeMessage}
        onBindOwner={onBindOwner}
        onApproveCommand={onApproveCommand}
        parseCommand={() => ({ kind: 'ask' })}
      />,
    );

    await fireEvent.press(view.getByText('এই private chat-কে Owner bind করুন'));
    expect(onBindOwner).toHaveBeenCalledWith(item);

    await fireEvent.changeText(view.getByPlaceholderText('Bot-এ বার্তা লিখুন'), 'হ্যালো');
    expect(onChangeMessage).toHaveBeenCalledWith('হ্যালো');

    await view.rerender(
      <SettingsTelegramSection
        colors={colors}
        styles={styles}
        sectionCard={{}}
        telegramConnected
        telegramBusy={false}
        telegramError="Telegram ব্যর্থ"
        telegramOwnerChatId={55}
        telegramItems={[item]}
        telegramMessage="হ্যালো"
        botUsername="badboy"
        botTokenDraft=""
        onRefresh={jest.fn()}
        onConnect={jest.fn()}
        onDisconnect={onDisconnect}
        onSend={onSend}
        onChangeBotToken={jest.fn()}
        onChangeMessage={onChangeMessage}
        onBindOwner={onBindOwner}
        onApproveCommand={onApproveCommand}
        parseCommand={() => ({ kind: 'ask' })}
      />,
    );

    expect(view.getByText('Owner chat bound: 55')).toBeOnTheScreen();
    expect(view.getByText('Telegram ব্যর্থ')).toBeOnTheScreen();
    await fireEvent.press(view.getByText('Request review ও approve করুন'));
    expect(onApproveCommand).toHaveBeenCalledWith(item);
    await fireEvent.press(view.getByText('অনুমতি দিয়ে পাঠান'));
    expect(onSend).toHaveBeenCalledTimes(1);
    await fireEvent.press(view.getByText('Bot বিচ্ছিন্ন করুন'));
    expect(onDisconnect).toHaveBeenCalledTimes(1);
  });
});
