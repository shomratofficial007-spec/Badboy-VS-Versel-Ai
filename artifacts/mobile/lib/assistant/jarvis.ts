import { Platform } from 'react-native';
import { normalizeVisibleScreenText } from './screenContextCore';

type NativeJarvisModule = {
  canDrawOverlays(): boolean;
  openOverlayPermissionSettings(): Promise<boolean>;
  startFloatingAssistant(): Promise<boolean>;
  ensureFloatingAssistant(): Promise<boolean>;
  showFloatingAssistant(): Promise<boolean>;
  stopFloatingAssistant(): Promise<boolean>;
  hideFloatingAssistant(): Promise<boolean>;
  setFloatingAssistantStatus(status: string): Promise<boolean>;
  addListener(eventName: 'onFloatingAssistantStopRequested', listener: () => void): { remove(): void };
  isAccessibilityEnabled(): boolean;
  openAccessibilitySettings(): Promise<boolean>;
  readVisibleScreenText(): Promise<string>;
};

function nativeModule(): NativeJarvisModule {
  if (Platform.OS !== 'android') throw new Error('Jarvis native controls are available on Android only.');
  // Lazy load keeps web builds and Node unit tests independent of Expo native runtime.
  return require('expo-modules-core').requireNativeModule('BadboyJarvis') as NativeJarvisModule;
}

export function canDrawFloatingAssistant(): boolean {
  try {
    return Platform.OS === 'android' && nativeModule().canDrawOverlays();
  } catch {
    return false;
  }
}

export async function openFloatingAssistantPermissionSettings(): Promise<void> {
  const opened = await nativeModule().openOverlayPermissionSettings();
  if (!opened) throw new Error('Android overlay permission settings could not be opened.');
}

export async function startFloatingAssistant(): Promise<void> {
  if (!canDrawFloatingAssistant()) {
    throw new Error('প্রথমে Android Settings থেকে Display over other apps permission দিন।');
  }
  const started = await nativeModule().startFloatingAssistant();
  if (!started) throw new Error('Android could not start the Jarvis floating assistant service.');
}

/** Restore the compact widget after a wake-word activation without restarting its running service. */
export async function showFloatingAssistant(): Promise<void> {
  if (!canDrawFloatingAssistant()) {
    throw new Error('প্রথমে Android Settings থেকে Display over other apps permission দিন।');
  }
  const shown = await nativeModule().showFloatingAssistant();
  if (!shown) throw new Error('Android could not restore the Jarvis floating assistant widget.');
}

/** Restore the service without overriding a user's explicit hide-widget choice. */
export async function ensureFloatingAssistant(): Promise<void> {
  if (!canDrawFloatingAssistant()) return;
  const started = await nativeModule().ensureFloatingAssistant();
  if (!started) throw new Error('Android could not restore the Jarvis floating assistant service.');
}

export async function stopFloatingAssistant(): Promise<void> {
  if (Platform.OS === 'android') await nativeModule().stopFloatingAssistant();
}

/** Hide only the overlay view; the foreground service and active voice session keep running. */
export async function hideFloatingAssistant(): Promise<void> {
  if (Platform.OS === 'android') await nativeModule().hideFloatingAssistant();
}

export async function setFloatingAssistantStatus(status: string): Promise<void> {
  if (Platform.OS === 'android') await nativeModule().setFloatingAssistantStatus(status.slice(0, 120));
}

export function subscribeToFloatingAssistantStop(listener: () => void): { remove(): void } {
  if (Platform.OS !== 'android') return { remove: () => undefined };
  return nativeModule().addListener('onFloatingAssistantStopRequested', listener);
}

export function isScreenAwarenessEnabled(): boolean {
  try {
    return Platform.OS === 'android' && nativeModule().isAccessibilityEnabled();
  } catch {
    return false;
  }
}

export async function openScreenAwarenessSettings(): Promise<void> {
  const opened = await nativeModule().openAccessibilitySettings();
  if (!opened) throw new Error('Android Accessibility settings could not be opened.');
}

export async function readVisibleScreenText(): Promise<string> {
  const raw = await nativeModule().readVisibleScreenText();
  const normalized = normalizeVisibleScreenText(raw);
  if (!normalized) throw new Error('এই স্ক্রিনে পড়ার মতো কোনো লেখা পাওয়া যায়নি।');
  return normalized;
}
