import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAssistant } from '@/context/AssistantContext';
import { useOwnerAuth } from '@/context/OwnerAuthContext';
import { VOICE_LANGUAGES, getAvailableSpeechVoices, rememberVoiceForLanguage, selectVoiceForLanguage, speak, stopSpeaking, type AvailableSpeechVoice } from '@/lib/assistant/voice';
import { streamDeveloperAnalysis, streamReply } from '@/lib/assistant/api';
import {
  addDeveloperProjectMemory,
  deleteDeveloperProjectMemory,
  getAnalysisProjectNotes,
  listDeveloperProjectMemory,
  listDeveloperProjects,
  saveDeveloperProject,
  type DeveloperProjectMemoryRecord,
  type DeveloperProjectRecord,
} from '@/lib/assistant/developerData';
import { buildExpertReviewPrompt, inspectBadboyRepository, type RepositoryEvidence } from '@/lib/assistant/expertReview';
import { useColors } from '@/hooks/useColors';
import { ProviderManagerSection } from '@/components/ProviderManagerSection';
import { SettingsCategoryList, SETTINGS_CATEGORIES } from '@/components/settings/SettingsCategoryList';
import { SettingsHeader } from '@/components/settings/SettingsHeader';
import { SettingSwitch } from '@/components/settings/SettingSwitch';
import { SettingsAiSection } from '@/components/settings/SettingsAiSection';
import { SettingsVoiceSection } from '@/components/settings/SettingsVoiceSection';
import { SettingsDeveloperSection } from '@/components/settings/SettingsDeveloperSection';
import {
  canDrawFloatingAssistant,
  openFloatingAssistantPermissionSettings,
  startFloatingAssistant,
  stopFloatingAssistant,
  isScreenAwarenessEnabled,
  openScreenAwarenessSettings,
} from '@/lib/assistant/jarvis';

import {
  bindTelegramOwnerChat,
  checkTelegramMessages,
  connectTelegramBot,
  disconnectTelegramBot,
  getTelegramOwnerChatId,
  hasTelegramBot,
  parseTelegramOwnerCommand,
  sendTelegramMessage,
} from '@/lib/assistant/telegram';
import {
  AgentExecutionResult,
  DevPlan,
  ModuleCategory,
  PRResult,
  PluginItem,
  ProjectBrain,
  QAResult,
  previewGitHubChanges,
  executeAgentTask,
  generateDevelopmentPlan,
  getGitHubToken,
  getPluginRegistryStatus,
  getProjectBrainSummary,
  removeGitHubToken,
  runAutoQASuite,
  saveGitHubToken,
} from '@/lib/assistant/developer';
import { resolveDeveloperEngine } from '@/lib/assistant/developerEngine';
import type { DeveloperEngineMode } from '@/lib/assistant/types';
import { openAllowedApp, openCalendarDraft, openDeviceSettings, scheduleLocalReminder, type AllowedAppId, type DeviceSettingsId } from '@/lib/assistant/deviceControl';

interface LocalTelegramMessage {
  id: number;
  chatId: number;
  sender: string;
  text: string;
  date: number;
}

export default function SettingsScreen() {
  const colors = useColors();
  const router = useRouter();
  const routeParams = useLocalSearchParams<{ section?: string | string[] }>();
  const insets = useSafeAreaInsets();
  const { settings, updateSettings, clearChat, expertReviewDraft, clearExpertReviewDraft } = useAssistant();
  const { authenticated, signOut } = useOwnerAuth();
  const [personalityDraft, setPersonalityDraft] = useState(settings.personality);
  const [botTokenDraft, setBotTokenDraft] = useState('');
  const [telegramConnected, setTelegramConnected] = useState(false);
  const [telegramOwnerChatId, setTelegramOwnerChatId] = useState<number | null>(null);
  const [botUsername, setBotUsername] = useState('');
  const [telegramMessage, setTelegramMessage] = useState('');
  const [telegramItems, setTelegramItems] = useState<LocalTelegramMessage[]>([]);
  const [telegramBusy, setTelegramBusy] = useState(false);
  const [telegramError, setTelegramError] = useState<string | null>(null);
  const [languageSearch, setLanguageSearch] = useState('');
  const [availableVoices, setAvailableVoices] = useState<AvailableSpeechVoice[]>([]);
  const [voiceListLoading, setVoiceListLoading] = useState(false);
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderBody, setReminderBody] = useState('');
  const [reminderAt, setReminderAt] = useState('');
  const [deviceActionBusy, setDeviceActionBusy] = useState(false);
  const [deviceActionError, setDeviceActionError] = useState<string | null>(null);
  const [screenAwarenessEnabled, setScreenAwarenessEnabled] = useState(isScreenAwarenessEnabled);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const refreshScreenAwareness = () => setScreenAwarenessEnabled(isScreenAwarenessEnabled());
    refreshScreenAwareness();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshScreenAwareness();
    });
    return () => subscription.remove();
  }, []);

  // Agent Execution System States
  const [agentPrompt, setAgentPrompt] = useState('');
  const [agentResult, setAgentResult] = useState<AgentExecutionResult | null>(null);
  const [agentBusy, setAgentBusy] = useState(false);

  // Developer Control Center States
  const [activeDevTab, setActiveDevTab] = useState<ModuleCategory>('self');
  const [githubToken, setGithubToken] = useState('');
  const [githubTokenDraft, setGithubTokenDraft] = useState('');
  const [featureRequestInput, setFeatureRequestInput] = useState('');
  const [currentPlan, setCurrentPlan] = useState<DevPlan | null>(null);
  const [devBusy, setDevBusy] = useState(false);
  const [prResult, setPrResult] = useState<PRResult | null>(null);
  const [devError, setDevError] = useState<string | null>(null);

  // Brain & QA Inspection
  const [projectBrain, setProjectBrain] = useState<ProjectBrain | null>(null);
  const [qaResult, setQaResult] = useState<QAResult | null>(null);
  const [plugins, setPlugins] = useState<PluginItem[]>([]);
  const [expertReviewInput, setExpertReviewInput] = useState('');
  const [expertReviewReport, setExpertReviewReport] = useState('');
  const [expertReviewEvidence, setExpertReviewEvidence] = useState<RepositoryEvidence | null>(null);
  const [expertReviewBusy, setExpertReviewBusy] = useState(false);
  const [expertReviewError, setExpertReviewError] = useState<string | null>(null);
  const [developerAnalysisPrompt, setDeveloperAnalysisPrompt] = useState('');
  const [developerAnalysisReport, setDeveloperAnalysisReport] = useState('');
  const [developerAnalysisError, setDeveloperAnalysisError] = useState<string | null>(null);
  const [developerAnalysisBusy, setDeveloperAnalysisBusy] = useState(false);
  const [developerAnalysisEngine, setDeveloperAnalysisEngine] = useState('');
  const [developerAnalysisFallback, setDeveloperAnalysisFallback] = useState('');
  const [developerProjects, setDeveloperProjects] = useState<DeveloperProjectRecord[]>([]);
  const [selectedDeveloperProjectId, setSelectedDeveloperProjectId] = useState('');
  const [developerMemories, setDeveloperMemories] = useState<DeveloperProjectMemoryRecord[]>([]);
  const [developerMemoryDraft, setDeveloperMemoryDraft] = useState('');
  const [developerDataBusy, setDeveloperDataBusy] = useState(false);
  const [developerDataError, setDeveloperDataError] = useState<string | null>(null);

  const refreshDeveloperProjects = async () => {
    try {
      const projects = await listDeveloperProjects();
      setDeveloperProjects(projects);
      if (!selectedDeveloperProjectId && projects[0]) {
        setSelectedDeveloperProjectId(projects[0].project_id);
      }
    } catch (cause) {
      setDeveloperDataError(cause instanceof Error ? cause.message : 'Project তালিকা লোড করা যায়নি।');
    }
  };

  const handleSaveProjectBrain = async () => {
    if (!projectBrain || developerDataBusy) return;
    setDeveloperDataBusy(true);
    setDeveloperDataError(null);
    try {
      const project = await saveDeveloperProject({
        projectKey: 'badboy-main',
        name: projectBrain.name,
        summary: [
          projectBrain.architecture,
          ...projectBrain.frameworks,
          ...projectBrain.apiEndpoints,
          ...projectBrain.knownLimitations,
        ].join('\n').slice(0, 4000),
      });
      setSelectedDeveloperProjectId(project.projectId);
      await refreshDeveloperProjects();
    } catch (cause) {
      setDeveloperDataError(cause instanceof Error ? cause.message : 'Project Brain D1-এ সংরক্ষণ করা যায়নি।');
    } finally {
      setDeveloperDataBusy(false);
    }
  };

  const handleAddDeveloperMemory = async () => {
    if (!selectedDeveloperProjectId || !developerMemoryDraft.trim() || developerDataBusy) return;
    setDeveloperDataBusy(true);
    setDeveloperDataError(null);
    try {
      await addDeveloperProjectMemory({
        projectId: selectedDeveloperProjectId,
        category: 'project-note',
        content: developerMemoryDraft.trim(),
        source: 'owner',
        privacyLevel: 'private',
      });
      setDeveloperMemoryDraft('');
      setDeveloperMemories(await listDeveloperProjectMemory(selectedDeveloperProjectId));
    } catch (cause) {
      setDeveloperDataError(cause instanceof Error ? cause.message : 'Private project memory সংরক্ষণ করা যায়নি।');
    } finally {
      setDeveloperDataBusy(false);
    }
  };

  const handleDeleteDeveloperMemory = async (memoryId: string) => {
    if (developerDataBusy) return;
    setDeveloperDataBusy(true);
    setDeveloperDataError(null);
    try {
      await deleteDeveloperProjectMemory(memoryId);
      setDeveloperMemories((previous) => previous.filter((item) => item.memory_id !== memoryId));
    } catch (cause) {
      setDeveloperDataError(cause instanceof Error ? cause.message : 'Project memory মুছে ফেলা যায়নি।');
    } finally {
      setDeveloperDataBusy(false);
    }
  };

  useEffect(() => {
    let active = true;
    setVoiceListLoading(true);
    void getAvailableSpeechVoices()
      .then((voices) => { if (active) setAvailableVoices(voices); })
      .catch(() => {
        // The voice list is optional; the default voice is used when it cannot be loaded.
      })
      .finally(() => { if (active) setVoiceListLoading(false); });
    hasTelegramBot().then((connected) => {
      if (active) setTelegramConnected(connected);
    }).catch(() => {
      if (active) setTelegramError('ফোনের নিরাপদ স্টোরেজ পরীক্ষা করা যায়নি।');
    });

    getTelegramOwnerChatId().then((chatId) => {
      if (active) setTelegramOwnerChatId(chatId);
    }).catch(() => {
      if (active) setTelegramError('Telegram owner chat যাচাই করা যায়নি।');
    });

    getGitHubToken().then((token) => {
      if (active && token) {
        setGithubToken(token);
      }
    }).catch(() => {
      // Ignore fallback
    });

    setProjectBrain(getProjectBrainSummary());
    setQaResult(runAutoQASuite());
    setPlugins(getPluginRegistryStatus());
    void listDeveloperProjects().then((projects) => {
      if (active) {
        setDeveloperProjects(projects);
        if (projects[0]) setSelectedDeveloperProjectId((current) => current || projects[0].project_id);
      }
    }).catch(() => {});

    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selectedDeveloperProjectId) return;
    let active = true;
    listDeveloperProjectMemory(selectedDeveloperProjectId)
      .then((memories) => { if (active) setDeveloperMemories(memories); })
      .catch((cause) => { if (active) setDeveloperDataError(cause instanceof Error ? cause.message : 'Project memory লোড করা যায়নি।'); });
    return () => { active = false; };
  }, [selectedDeveloperProjectId]);

  useEffect(() => {
    if (expertReviewDraft.trim()) {
      setExpertReviewInput(expertReviewDraft);
      setExpertReviewReport('');
      clearExpertReviewDraft();
    }
  }, [expertReviewDraft, clearExpertReviewDraft]);

  const handleExpertReview = async () => {
    const pasted = expertReviewInput.trim();
    if (!pasted || expertReviewBusy || !settings.onlineAI) return;
    setExpertReviewBusy(true);
    setExpertReviewError(null);
    setExpertReviewReport('');
    try {
      const evidence = await inspectBadboyRepository();
      setExpertReviewEvidence(evidence);
      const summary = JSON.stringify(getProjectBrainSummary(), null, 2);
      const prompt = buildExpertReviewPrompt(pasted, evidence, summary);
      let report = '';
      await streamReply(prompt, settings, (chunk) => {
        report += chunk;
        setExpertReviewReport(report);
      });
      if (!report.trim()) throw new Error('বিশ্লেষণ থেকে কোনো রিপোর্ট পাওয়া যায়নি।');
    } catch (cause) {
      setExpertReviewError(cause instanceof Error ? cause.message : 'Expert Review সম্পন্ন করা যায়নি।');
    } finally {
      setExpertReviewBusy(false);
    }
  };

  const handleDeveloperAnalysis = async (engineOverride?: DeveloperEngineMode) => {
    const prompt = developerAnalysisPrompt.trim();
    if (!prompt || developerAnalysisBusy || !settings.onlineAI) return;

    const requestedEngine = engineOverride ?? settings.developerEngine;
    // Copilot SDK is intentionally unavailable until its isolated runtime and
    // authentication are proven. Auto mode transparently uses Native for now.
    const resolution = resolveDeveloperEngine(requestedEngine, false);
    setDeveloperAnalysisError(null);
    setDeveloperAnalysisReport('');
    setDeveloperAnalysisFallback(resolution.reason ?? '');
    setDeveloperAnalysisEngine(
      resolution.status === 'unavailable'
        ? 'GitHub Copilot SDK · not configured'
        : resolution.activeEngine === 'native'
          ? 'Badboy Native'
          : 'GitHub Copilot SDK',
    );

    if (resolution.status === 'unavailable') {
      setDeveloperAnalysisError(resolution.reason ?? 'Copilot SDK runtime এখনো প্রস্তুত নয়।');
      return;
    }

    setDeveloperAnalysisBusy(true);
    try {
      const brain = getProjectBrainSummary();
      const projectMemories = selectedDeveloperProjectId
        ? await listDeveloperProjectMemory(selectedDeveloperProjectId)
        : [];
      const analysisContext = {
        ...brain,
        developerAgentProjectId: selectedDeveloperProjectId || null,
        privateProjectNotes: getAnalysisProjectNotes(projectMemories),
      };
      let report = '';
      await streamDeveloperAnalysis(
        prompt,
        JSON.stringify(analysisContext, null, 2),
        requestedEngine,
        (chunk) => {
          report += chunk;
          setDeveloperAnalysisReport(report);
        },
      );
      if (!report.trim()) throw new Error('বিশ্লেষণ থেকে কোনো রিপোর্ট পাওয়া যায়নি।');
    } catch (cause) {
      setDeveloperAnalysisError(
        cause instanceof Error ? cause.message : 'Developer Agent analysis সম্পন্ন করা যায়নি।',
      );
    } finally {
      setDeveloperAnalysisBusy(false);
    }
  };

  const handleShareExpertReport = async () => {
    if (!expertReviewReport.trim()) return;
    try {
      await Share.share({ title: 'Badboy Expert Review', message: expertReviewReport });
    } catch {
      setExpertReviewError('রিপোর্ট শেয়ার করা যায়নি।');
    }
  };

  const handleRunAgentTask = async (overridePrompt?: string, userConfirmed: boolean = false) => {
    const prompt = (overridePrompt || agentPrompt).trim();
    if (!prompt || agentBusy) return;
    setAgentBusy(true);
    try {
      const res = await executeAgentTask(prompt, settings.onlineAI, userConfirmed);
      const failAction = (message: string) => {
        setAgentResult({
          ...res,
          state: 'failed',
          summary: message,
          logs: [...res.logs, message],
          outputData: undefined,
        });
      };

      if (res.state === 'completed' && res.outputData?.action) {
        const action = res.outputData.action;
        if (action === 'open_youtube_search' || action === 'open_youtube') {
          const query = encodeURIComponent(String(res.outputData.query || prompt));
          try {
            await Linking.openURL('https://www.youtube.com/results?search_query=' + query);
          } catch {
            failAction('YouTube search link could not be opened. No successful launch is being reported.');
            return;
          }
        } else if (action === 'open_allowed_app') {
          const appId = res.outputData.appId;
          const allowedApps = ['youtube', 'chrome', 'gmail', 'maps', 'whatsapp', 'telegram'];
          if (typeof appId !== 'string' || !allowedApps.includes(appId)) {
            failAction('The requested app is not in the verified Android allowlist.');
            return;
          }
          const opened = await openAllowedApp(appId as AllowedAppId);
          if (!opened) {
            failAction('Android could not open the requested app. Check whether it is installed.');
            return;
          }
        } else if (action === 'open_device_settings') {
          const settingId = res.outputData.settingId;
          const allowedSettings = ['wifi', 'bluetooth', 'sound', 'app', 'notifications'];
          if (typeof settingId !== 'string' || !allowedSettings.includes(settingId)) {
            failAction('The requested Android Settings screen is not in the verified allowlist.');
            return;
          }
          const opened = await openDeviceSettings(settingId as DeviceSettingsId);
          if (!opened) {
            failAction('Android could not open the requested Settings screen.');
            return;
          }
        } else {
          failAction('No verified UI handler exists for this agent action. No action was performed.');
          return;
        }
      }

      setAgentResult(res);
    } catch (cause) {
      setAgentResult(null);
      Alert.alert(
        'Agent task failed',
        cause instanceof Error ? cause.message : 'The action failed. No successful completion is being reported.',
      );
    } finally {
      setAgentBusy(false);
    }
  };

  const handleSaveGithubToken = async () => {
    const val = githubTokenDraft.trim();
    if (!val) return;
    await saveGitHubToken(val);
    setGithubToken(val);
    setGithubTokenDraft('');
    Alert.alert('সংরক্ষিত', 'GitHub Personal Access Token সফলভাবে সংরক্ষণ করা হয়েছে।');
  };

  const handleRemoveGithubToken = async () => {
    await removeGitHubToken();
    setGithubToken('');
    Alert.alert('মুছে ফেলা হয়েছে', 'GitHub টোকেন সরিয়ে ফেলা হয়েছে।');
  };

  const handleCreatePlan = () => {
    const prompt = featureRequestInput.trim();
    if (!prompt) return;
    setDevError(null);
    setPrResult(null);
    const plan = generateDevelopmentPlan(prompt);
    setCurrentPlan(plan);
    setActiveDevTab(plan.category);
  };

  const handleExecutePlanAndPR = async () => {
    if (!currentPlan) return;
    if (!githubToken) {
      setDevError('GitHub Personal Access Token প্রয়োজন। নিচে আপনার PAT সেভ করুন।');
      return;
    }

    Alert.alert(
      'GitHub read-only preview তৈরি করবেন?',
      `Repository: shomratofficial007-spec/Badboy-VS-Versel-Ai\nBase branch: main\nFiles: ${currentPlan.filesToModify.length}\n\nএখন শুধু GET/read preview হবে। কোনো branch, file, commit বা Pull Request তৈরি হবে না।`,
      [
        { text: 'বাতিল', style: 'cancel' },
        {
          text: 'Preview দেখুন',
          onPress: async () => {
            setDevBusy(true);
            setDevError(null);
            setPrResult(null);
            try {
              const preview = await previewGitHubChanges({
                githubToken,
                paths: currentPlan.filesToModify,
              });
              if (!preview.success || !preview.baseSha) {
                throw new Error(preview.error || 'GitHub preview তৈরি করা যায়নি।');
              }
              const summary = preview.files.map((file) =>
                `${file.exists ? 'EXISTS' : 'NEW'}  ${file.path}${file.content ? ` (${file.content.length} chars)` : ''}`,
              );
              const previewLog = [
                `Read-only preview SHA: ${preview.baseSha}`,
                ...summary,
                'No repository writes were performed.',
              ];
              setPrResult({
                success: false,
                summary: 'Read-only preview সম্পন্ন; কোনো PR বা file write করা হয়নি।',
                logs: previewLog,
                error: 'পরবর্তী write ধাপে যেতে হলে exact code diff review, explicit owner approval এবং একই base SHA পুনরায় যাচাই আবশ্যক।',
              });
              Alert.alert(
                'GitHub preview সম্পন্ন',
                `Base SHA: ${preview.baseSha.slice(0, 12)}\n\n${summary.join('\n')}\n\nকোনো branch, file বা PR তৈরি হয়নি।`,
              );
            } catch (err) {
              setDevError(err instanceof Error ? err.message : 'GitHub preview ব্যর্থ হয়েছে।');
            } finally {
              setDevBusy(false);
            }
          },
        },
      ],
    );
  };

  const connectBot = () => {
    const token = botTokenDraft.trim();
    if (!token || telegramBusy) return;
    Alert.alert(
      'Telegram bot সংযোগ করবেন?',
      'Bot token ফোনের Secure Storage-এ থাকবে এবং সংযোগ যাচাই করতে সরাসরি Telegram-এ পাঠানো হবে। আপনার চ্যাট বার্তা এই অ্যাপের সার্ভারে যাবে না।',
      [
        { text: 'বাতিল', style: 'cancel' },
        {
          text: 'সংযোগ করুন',
          onPress: () => {
            setTelegramBusy(true);
            setTelegramError(null);
            void connectTelegramBot(token)
              .then((bot) => {
                setTelegramConnected(true);
                setBotUsername(bot.username);
                setBotTokenDraft('');
              })
              .catch((cause) => setTelegramError(cause instanceof Error ? cause.message : 'Bot সংযোগ করা যায়নি।'))
              .finally(() => setTelegramBusy(false));
          },
        },
      ],
    );
  };

  const disconnectBot = () => {
    Alert.alert(
      'Telegram সংযোগ বিচ্ছিন্ন করবেন?',
      'এই ফোনে রাখা bot token মুছে যাবে।',
      [
        { text: 'বাতিল', style: 'cancel' },
        {
          text: 'বিচ্ছিন্ন করুন',
          style: 'destructive',
          onPress: () => {
            void disconnectTelegramBot().then(() => {
              setTelegramConnected(false);
              setTelegramOwnerChatId(null);
              setBotUsername('');
              setTelegramItems([]);
            }).catch(() => setTelegramError('Bot token মুছতে সমস্যা হয়েছে।'));
          },
        },
      ],
    );
  };

  const refreshTelegram = async () => {
    setTelegramBusy(true);
    setTelegramError(null);
    try {
      const messages = await checkTelegramMessages();
      if (messages.length) setTelegramItems((previous) => [...messages, ...previous].slice(0, 12));
      else setTelegramError('নতুন বার্তা নেই। Bot-এ /start পাঠিয়ে আবার দেখুন।');
    } catch (cause) {
      setTelegramError(cause instanceof Error ? cause.message : 'Telegram inbox খোলা যায়নি।');
    } finally {
      setTelegramBusy(false);
    }
  };

  const handleBindTelegramOwnerChat = async (item: LocalTelegramMessage) => {
    if (telegramBusy || telegramOwnerChatId !== null) return;
    Alert.alert(
      'এই Telegram chat-কে Owner হিসেবে bind করবেন?',
      `Chat ID: ${item.chatId}\nSender: ${item.sender}\n\nশুধু এই private chat থেকে আসা অনুমোদিত command-ই Badboy গ্রহণ করবে।`,
      [
        { text: 'বাতিল', style: 'cancel' },
        {
          text: 'Owner chat bind',
          onPress: () => {
            setTelegramBusy(true);
            void bindTelegramOwnerChat(item.chatId)
              .then(() => setTelegramOwnerChatId(item.chatId))
              .catch((cause) => setTelegramError(cause instanceof Error ? cause.message : 'Owner chat bind করা যায়নি।'))
              .finally(() => setTelegramBusy(false));
          },
        },
      ],
    );
  };

  const handleApproveTelegramCommand = (item: LocalTelegramMessage) => {
    if (telegramOwnerChatId !== item.chatId || telegramBusy) return;
    const command = parseTelegramOwnerCommand(item.text);
    if (!command) {
      setTelegramError('এই Telegram command অনুমোদিত নয়। /badboy ask অথবা /badboy youtube ব্যবহার করুন।');
      return;
    }
    const description = command.kind === 'ask'
      ? `AI উত্তর তৈরি করে আপনার bound Telegram chat-এ পাঠাবে:\n${command.prompt}`
      : `YouTube search খুলবে:\n${command.query}`;
    Alert.alert('Telegram request অনুমোদন করবেন?', description, [
      { text: 'বাতিল', style: 'cancel' },
      {
        text: 'অনুমোদন করুন',
        onPress: () => {
          setTelegramBusy(true);
          setTelegramError(null);
          void (async () => {
            if (command.kind === 'ask') {
              if (!settings.onlineAI) throw new Error('AI উত্তর তৈরির জন্য Online AI চালু করুন।');
              let answer = '';
              await streamReply(command.prompt, settings, (chunk) => { answer += chunk; });
              if (!answer.trim()) throw new Error('AI থেকে কোনো উত্তর পাওয়া যায়নি।');
              await sendTelegramMessage(answer.slice(0, 3500));
            } else {
              const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(command.query)}`;
              await Linking.openURL(url);
              await sendTelegramMessage(`YouTube search খোলা হয়েছে: ${command.query}`);
            }
          })().catch((cause) => {
            setTelegramError(cause instanceof Error ? cause.message : 'Telegram request সম্পন্ন হয়নি।');
          }).finally(() => setTelegramBusy(false));
        },
      },
    ]);
  };

  const sendTelegram = () => {
    const text = telegramMessage.trim();
    if (!text || telegramBusy) return;
    Alert.alert(
      'Telegram-এ পাঠাবেন?',
      'এই বার্তাটি শুধু আপনার স্পষ্টভাবে bind করা Owner chat-এ পাঠানো হবে।',
      [
        { text: 'বাতিল', style: 'cancel' },
        {
          text: 'পাঠান',
          onPress: () => {
            setTelegramBusy(true);
            setTelegramError(null);
            void sendTelegramMessage(text)
              .then(() => setTelegramMessage(''))
              .catch((cause) => setTelegramError(cause instanceof Error ? cause.message : 'বার্তা পাঠানো যায়নি।'))
              .finally(() => setTelegramBusy(false));
          },
        },
      ],
    );
  };

  const handleScheduleReminder = async () => {
    if (!reminderTitle.trim() || !reminderAt.trim() || deviceActionBusy) return;
    const at = new Date(reminderAt);
    if (!Number.isFinite(at.getTime())) {
      setDeviceActionError('তারিখ ও সময় YYYY-MM-DDTHH:mm ফরম্যাটে দিন।');
      return;
    }
    setDeviceActionBusy(true);
    setDeviceActionError(null);
    try {
      const result = await scheduleLocalReminder({ title: reminderTitle, body: reminderBody, at });
      setReminderTitle('');
      setReminderBody('');
      setReminderAt('');
      Alert.alert('Reminder সংরক্ষিত', `ফোনে reminder সেট হয়েছে। Android battery saver-এর কারণে notification কিছুটা দেরিতে আসতে পারে।\n\n${new Date(result.scheduledAt).toLocaleString()}`);
    } catch (cause) {
      setDeviceActionError(cause instanceof Error ? cause.message : 'Reminder সেট করা যায়নি।');
    } finally {
      setDeviceActionBusy(false);
    }
  };

  const handleCalendarDraft = async () => {
    if (!reminderTitle.trim() || !reminderAt.trim() || deviceActionBusy) return;
    const start = new Date(reminderAt);
    if (!Number.isFinite(start.getTime())) {
      setDeviceActionError('Calendar-এর তারিখ ও সময় YYYY-MM-DDTHH:mm ফরম্যাটে দিন।');
      return;
    }
    setDeviceActionBusy(true);
    setDeviceActionError(null);
    try {
      await openCalendarDraft({ title: reminderTitle, start, end: new Date(start.getTime() + 60 * 60 * 1000) });
    } catch (cause) {
      setDeviceActionError(cause instanceof Error ? cause.message : 'Calendar খোলা যায়নি।');
    } finally {
      setDeviceActionBusy(false);
    }
  };

  const runDeviceAction = async (action: () => Promise<boolean>, successMessage: string) => {
    if (deviceActionBusy) return;
    setDeviceActionBusy(true);
    setDeviceActionError(null);
    try {
      await action();
      Alert.alert('সম্পন্ন', successMessage);
    } catch (cause) {
      setDeviceActionError(cause instanceof Error ? cause.message : 'Device action সম্পন্ন করা যায়নি।');
    } finally {
      setDeviceActionBusy(false);
    }
  };

  const requestOwnerReauthentication = () => {
    Alert.alert('Owner Token Management', 'বর্তমান Owner Token দেখানো হবে না। নতুন Token দিতে চাইলে বর্তমান session নিরাপদে শেষ করে Owner Login-এ ফিরে যাও।', [
      { text: 'বাতিল', style: 'cancel' },
      { text: 'Replace Token', style: 'destructive', onPress: () => {
        void signOut().catch((cause) => Alert.alert('Sign Out ব্যর্থ', cause instanceof Error ? cause.message : 'Owner Token SecureStore থেকে সরানো যায়নি।'));
      } },
    ]);
  };
  const openOwnerPanel = () => {
    Alert.alert('Owner Panel', 'Owner session: ' + (authenticated ? 'Authenticated' : 'Not authenticated') + '. Owner Token-এর value কখনো এই screen-এ দেখানো হয় না।', [
      { text: 'Manage Owner Token', onPress: requestOwnerReauthentication },
      { text: 'বন্ধ করুন', style: 'cancel' },
    ]);
  };
  const openLoginSecurity = () => {
    Alert.alert('Login Security', 'Owner Login বাধ্যতামূলক। Token Android SecureStore/Keystore-এ রাখা হয় এবং third-party AI Provider-এ পাঠানো হয় না। Security বন্ধ করার কোনো option নেই।', [
      { text: 'Re-authenticate', style: 'destructive', onPress: requestOwnerReauthentication },
      { text: 'বন্ধ করুন', style: 'cancel' },
    ]);
  };

  const handleStartBubble = async () => {
    try {
      if (Platform.OS !== 'android') {
        Alert.alert('Android only', 'Floating assistant শুধু Android-এ পাওয়া যায়।');
        return;
      }
      if (!canDrawFloatingAssistant()) {
        Alert.alert(
          'Permission প্রয়োজন',
          'Bubble দেখানোর জন্য "Display over other apps" permission দরকার। Settings থেকে চালু করে ফিরে এসে আবার Start Bubble চাপো।',
          [
            {
              text: 'Settings খুলুন',
              onPress: () => {
                void openFloatingAssistantPermissionSettings().catch((cause) => {
                  Alert.alert('Settings খোলা যায়নি', cause instanceof Error ? cause.message : 'Unknown error');
                });
              },
            },
            { text: 'বাতিল', style: 'cancel' },
          ],
        );
        return;
      }
      await startFloatingAssistant();
      await updateSettings({ floatingAssistantEnabled: true });
    } catch (cause) {
      Alert.alert('Bubble চালু ব্যর্থ', cause instanceof Error ? cause.message : 'Unknown error');
    }
  };

  const handleStopBubble = async () => {
    let stopError: unknown;
    try {
      await stopFloatingAssistant();
    } catch (cause) {
      stopError = cause;
    }
    try {
      await updateSettings({ floatingAssistantEnabled: false });
    } catch (cause) {
      Alert.alert('Bubble setting update failed', cause instanceof Error ? cause.message : 'Unknown error');
      return;
    }
    if (stopError) {
      Alert.alert('Bubble stop নিশ্চিত হয়নি', 'Setting Off করা হয়েছে, কিন্তু Android service বন্ধ হয়েছে কি না নিশ্চিত করা যায়নি। Bubble দেখা গেলে app restart করে আবার Stop Bubble চাপো।');
    }
  };

  const handleConfigureScreenAwareness = () => {
    if (Platform.OS !== 'android') {
      Alert.alert('Android only', 'Screen Awareness permission শুধু Android-এ পাওয়া যায়।');
      return;
    }
    Alert.alert(
      'Screen Awareness permission',
      'এই Accessibility permission চালু করলে Badboy কেবল তোমার long-press করা মুহূর্তে অন্য অ্যাপের দৃশ্যমান লেখা পড়তে পারবে। এটি screenshot নেয় না, click/type করে না, background-এ screen record বা text store করে না। Password/editable field বাদ দেওয়া হয় এবং পরিচিত secret/PII best-effort redacted হয়—তবুও পাঠানোর আগে Chat draft নিজে যাচাই করবে।',
      [
        {
          text: 'Android Settings খুলুন',
          onPress: () => {
            void openScreenAwarenessSettings().catch((cause) => {
              Alert.alert('Accessibility Settings খোলা যায়নি', cause instanceof Error ? cause.message : 'Unknown error');
            });
          },
        },
        { text: 'বাতিল', style: 'cancel' },
      ],
    );
  };

  const sectionCard = { backgroundColor: colors.card, borderColor: colors.border };
  const settingsScrollRef = useRef<any>(null);
  const settingsSectionOffsets = useRef<Record<string, number>>({});
  const requestedSection = Array.isArray(routeParams.section) ? routeParams.section[0] : routeParams.section;
  const lastAutoScrolledSection = useRef<string | undefined>(undefined);
  const recordSettingsSection = (key: string) => (event: { nativeEvent: { layout: { y: number } } }) => {
    settingsSectionOffsets.current[key] = event.nativeEvent.layout.y;
    if (requestedSection === key && lastAutoScrolledSection.current !== requestedSection) {
      // Layout can fire repeatedly (for example after text measurement or rotation).
      // Scroll once per requested section to avoid repeatedly jumping the Settings list.
      lastAutoScrolledSection.current = requestedSection;
      const targetY = event.nativeEvent.layout.y;
      setTimeout(() => settingsScrollRef.current?.scrollTo({ y: targetY, animated: true }), 0);
    }
  };
  const [activeSettingsCategory, setActiveSettingsCategory] = useState<string | null>(null);
  const [settingsSearchQuery, setSettingsSearchQuery] = useState('');

  const activeSettingsCategoryDetails = SETTINGS_CATEGORIES.find((item) => item.id === activeSettingsCategory);

  return (
    <ScrollView
      ref={settingsScrollRef}
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top, 12) + 14, paddingBottom: Math.max(insets.bottom, 20) + 90 }]}
      keyboardShouldPersistTaps="handled"
    >
      <SettingsHeader colors={colors} onBack={() => router.back()} />

      {activeSettingsCategory === null ? (
        <SettingsCategoryList
          colors={colors}
          searchQuery={settingsSearchQuery}
          onChangeSearch={setSettingsSearchQuery}
          onSelectCategory={(categoryId) => {
            setActiveSettingsCategory(categoryId);
            setSettingsSearchQuery('');
            settingsScrollRef.current?.scrollTo({ y: 0, animated: true });
          }}
        />
      ) : (
        <View style={{ gap: 8 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to Settings categories"
            onPress={() => setActiveSettingsCategory(null)}
            style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 7 }}
          >
            <Feather name="arrow-left" size={17} color={colors.primary} />
            <Text style={[styles.label, { color: colors.primary }]}>All settings</Text>
          </Pressable>
          <Text style={[styles.title, { color: colors.foreground }]}>{activeSettingsCategoryDetails?.label}</Text>
          <Text style={[styles.body, { color: colors.mutedForeground }]}>{activeSettingsCategoryDetails?.description}</Text>
        </View>
      )}

{activeSettingsCategory === 'all' || activeSettingsCategory === 'account' ? (
        <>
      <Text onLayout={recordSettingsSection('account')} style={[styles.eyebrow, { color: colors.primary }]}>ACCOUNT &amp; ACCESS</Text>
      <View style={[styles.section, sectionCard]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Open Owner Panel" onPress={openOwnerPanel} style={styles.sectionTitleRow}>
          <Feather name="user" size={17} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.foreground, flex: 1 }]}>Owner Panel</Text>
          <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
        </Pressable>
        <Text style={[styles.body, { color: colors.mutedForeground }]}>Manage owner features & access</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Token Management" onPress={requestOwnerReauthentication} style={[styles.accountInfoRow, { borderColor: colors.border }]}>
          <Feather name="key" size={19} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: colors.foreground }]}>Token Management</Text>
            <Text style={[styles.body, { color: colors.mutedForeground }]}>Replace the owner token through verified Owner Login</Text>
          </View>
          <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Login Security" onPress={openLoginSecurity} style={[styles.accountInfoRow, { borderColor: colors.border }]}>
          <Feather name="lock" size={19} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: colors.foreground }]}>Login Security</Text>
            <Text style={[styles.body, { color: colors.mutedForeground }]}>Owner login is mandatory and cannot be disabled</Text>
          </View>
          <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
        </Pressable>
      </View>
      <Pressable
        onPress={() => Alert.alert('চ্যাট ইতিহাস মুছবেন?', 'এই ফোনে সংরক্ষিত সব chat history মুছে যাবে।', [
          { text: 'বাতিল', style: 'cancel' },
          { text: 'মুছুন', style: 'destructive', onPress: () => void clearChat() },
        ])}
        style={[styles.dangerButton, { borderColor: colors.border }]}
      >
        <Feather name="trash-2" size={16} color={colors.destructive} />
        <Text style={{ color: colors.destructive, fontWeight: '700' }}>চ্যাট ইতিহাস মুছুন</Text>
      </Pressable>

      <Pressable
        onPress={() => Alert.alert('Owner Login থেকে বের হবেন?', 'আবার Badboy ব্যবহার করতে Owner Token দিতে হবে। ফোনের Chat History ও Memory মুছবে না।', [
          { text: 'বাতিল', style: 'cancel' },
          { text: 'Sign Out', style: 'destructive', onPress: () => void signOut().catch((cause) => Alert.alert('Sign Out ব্যর্থ', cause instanceof Error ? cause.message : 'SecureStore থেকে Token মুছতে সমস্যা হয়েছে।')) },
        ])}
        style={[styles.dangerButton, { borderColor: colors.border }]}
      >
        <Feather name="log-out" size={16} color={colors.destructive} />
        <Text style={{ color: colors.destructive, fontWeight: '700' }}>Owner Sign Out</Text>
      </Pressable>


        </>
      ) : null}

{activeSettingsCategory === 'all' || activeSettingsCategory === 'ai' ? (
        <>
      <Text onLayout={recordSettingsSection('ai')} style={[styles.eyebrow, { color: colors.primary }]}>AI &amp; FEATURES</Text>
      <SettingsAiSection
        colors={colors}
        settings={settings}
        agentPrompt={agentPrompt}
        agentBusy={agentBusy}
        agentResult={agentResult}
        onChangeAgentPrompt={setAgentPrompt}
        onRunAgentTask={(prompt, confirmed) => { void handleRunAgentTask(prompt, confirmed); }}
      />


        </>
      ) : null}

{activeSettingsCategory === 'all' || activeSettingsCategory === 'appearance' ? (
        <>
      <Text onLayout={recordSettingsSection('appearance')} style={[styles.eyebrow, { color: colors.primary }]}>APPEARANCE</Text>
      <View style={[styles.section, sectionCard]}>
        <View style={styles.sectionTitleRow}><Feather name="droplet" size={17} color={colors.primary} /><Text style={[styles.sectionTitle,{color:colors.foreground}]}>অ্যাপ থিম</Text></View>
        <Text style={[styles.body,{color:colors.mutedForeground,marginBottom:10}]}>পছন্দের রং বেছে নাও। পরিবর্তন সঙ্গে সঙ্গে পুরো অ্যাপে দেখা যাবে এবং এই ফোনেই সংরক্ষিত থাকবে।</Text>
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:9}}>
          {([
            {id:'badboy',label:'Badboy Neon Blue',color:'#c026ff'}, {id:'neon',label:'Badboy Violet',color:'#9b8cff'}, {id:'ocean',label:'Ocean Blue',color:'#38bdf8'}, {id:'purple',label:'Purple',color:'#c084fc'}, {id:'emerald',label:'Emerald',color:'#34d399'}, {id:'sunset',label:'Sunset',color:'#fb923c'}, {id:'light',label:'Light',color:'#2563eb'},
          ] as const).map(theme => { const selected=settings.theme===theme.id; return <Pressable key={theme.id} onPress={()=>updateSettings({theme:theme.id})} accessibilityRole="button" accessibilityState={{selected}} style={{width:'31%',minHeight:66,borderWidth:selected?2:1,borderColor:selected?colors.primary:colors.border,borderRadius:13,padding:9,alignItems:'center',justifyContent:'center',gap:6,backgroundColor:colors.background}}><View style={{width:22,height:22,borderRadius:11,backgroundColor:theme.color}}/><Text style={{fontSize:11,fontWeight:selected?'800':'600',color:colors.foreground}}>{theme.label}</Text>{selected?<Feather name="check-circle" size={13} color={colors.primary}/>:null}</Pressable>; })}
        </View>
      </View>


        </>
      ) : null}

{activeSettingsCategory === 'all' || activeSettingsCategory === 'privacy' ? (
        <>
      <Text onLayout={recordSettingsSection('privacy')} style={[styles.eyebrow, { color: colors.primary }]}>PRIVACY &amp; PERSONALIZATION</Text>
      <View style={[styles.section, sectionCard]}>
        <View style={styles.sectionTitleRow}>
          <Feather name="wifi" size={17} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>AI ও গোপনীয়তা</Text>
        </View>
        <SettingSwitch
          colors={colors}
          title="অনলাইন AI"
          subtitle={settings.onlineAI ? 'বর্তমান বার্তার সঙ্গে শেষ ৮টি chat message, প্রাসঙ্গিক Cloudflare Project Memory এবং সক্রিয় skill context নির্বাচিত AI provider/Worker-এ পাঠানো হতে পারে। Private Device Memory নোট পাঠানো হয় না।' : 'Online AI request বন্ধ; chat message AI provider/Worker-এ পাঠানো হচ্ছে না।'}
          value={settings.onlineAI}
          onValueChange={(value) => updateSettings({ onlineAI: value })}
        />
        <Text style={[styles.smallNote, { color: colors.mutedForeground, marginTop: 8 }]}>
          {Platform.OS === 'web'
            ? 'Chat history browser storage-এ থাকে; app এটি encrypt করে না। Password বা API key chat-এ লিখো না।'
            : 'Chat history এই app-এর private AsyncStorage-এ থাকে, SecureStore encryption নয়। Password বা API key chat-এ লিখো না; প্রয়োজন হলে Clear Chat ব্যবহার করো।'}
        </Text>
        <View style={[styles.rule, { backgroundColor: colors.border }]} />
        <Text style={[styles.label, { color: colors.foreground }]}>Assistant personality</Text>
        <TextInput
          value={personalityDraft}
          onChangeText={setPersonalityDraft}
          placeholder="কেমনভাবে উত্তর দেবে?"
          placeholderTextColor={colors.mutedForeground}
          multiline
          maxLength={1000}
          style={[styles.personalityInput, { color: colors.foreground, borderColor: colors.input }]}
          accessibilityLabel="Assistant-এর ব্যক্তিত্ব"
        />
        <Pressable
          onPress={() => {
            updateSettings({ personality: personalityDraft.trim() || 'Warm, clear, and practical.' });
            Alert.alert('সংরক্ষিত', 'আপনার assistant personality এই ফোনে সংরক্ষণ করা হয়েছে।');
          }}
          style={[styles.secondaryButton, { backgroundColor: colors.secondary }]}
        >
          <Text style={{ color: colors.secondaryForeground, fontWeight: '700' }}>ব্যক্তিত্ব সংরক্ষণ</Text>
        </Pressable>
      </View>

      <View style={[styles.section, sectionCard]}>
        <View style={styles.sectionTitleRow}>
          <Feather name="refresh-cw" size={17} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Auto-Improve</Text>
        </View>
        <SettingSwitch
          colors={colors}
          title="পরামর্শ দেখান"
          subtitle="শুধু বর্তমান বার্তার ভিত্তিতে পরামর্শ দেবে। আপনার অনুমতি ছাড়া personality বদলাবে না।"
          value={settings.autoImprove}
          onValueChange={(value) => updateSettings({ autoImprove: value })}
        />
      </View>



        </>
      ) : null}

{activeSettingsCategory === 'all' || activeSettingsCategory === 'developer' ? (
        <>
      <SettingsDeveloperSection
        colors={colors}
        styles={styles}
        sectionCard={sectionCard}
        settings={settings}
        updateSettings={updateSettings}
        recordSettingsSection={recordSettingsSection}
        expertReviewInput={expertReviewInput}
        setExpertReviewInput={setExpertReviewInput}
        handleExpertReview={() => { void handleExpertReview(); }}
        expertReviewBusy={expertReviewBusy}
        expertReviewEvidence={expertReviewEvidence}
        expertReviewError={expertReviewError}
        expertReviewReport={expertReviewReport}
        handleShareExpertReport={() => { void handleShareExpertReport(); }}
        activeDevTab={activeDevTab}
        setActiveDevTab={setActiveDevTab}
        developerAnalysisPrompt={developerAnalysisPrompt}
        setDeveloperAnalysisPrompt={setDeveloperAnalysisPrompt}
        developerAnalysisBusy={developerAnalysisBusy}
        developerAnalysisEngine={developerAnalysisEngine}
        setDeveloperAnalysisEngine={setDeveloperAnalysisEngine}
        developerAnalysisFallback={developerAnalysisFallback}
        setDeveloperAnalysisFallback={setDeveloperAnalysisFallback}
        developerAnalysisError={developerAnalysisError}
        setDeveloperAnalysisError={setDeveloperAnalysisError}
        developerAnalysisReport={developerAnalysisReport}
        handleDeveloperAnalysis={(engine: DeveloperEngineMode) => { void handleDeveloperAnalysis(engine); }}
        featureRequestInput={featureRequestInput}
        setFeatureRequestInput={setFeatureRequestInput}
        devBusy={devBusy}
        handleCreatePlan={() => { void handleCreatePlan(); }}
        currentPlan={currentPlan}
        handleExecutePlanAndPR={() => { void handleExecutePlanAndPR(); }}
        projectBrain={projectBrain}
        handleSaveProjectBrain={() => { void handleSaveProjectBrain(); }}
        developerDataBusy={developerDataBusy}
        developerProjects={developerProjects}
        selectedDeveloperProjectId={selectedDeveloperProjectId}
        setSelectedDeveloperProjectId={setSelectedDeveloperProjectId}
        developerMemoryDraft={developerMemoryDraft}
        setDeveloperMemoryDraft={setDeveloperMemoryDraft}
        handleAddDeveloperMemory={() => { void handleAddDeveloperMemory(); }}
        developerMemories={developerMemories}
        handleDeleteDeveloperMemory={(id: string) => { void handleDeleteDeveloperMemory(id); }}
        developerDataError={developerDataError}
        qaResult={qaResult}
        plugins={plugins}
        githubToken={githubToken}
        githubTokenDraft={githubTokenDraft}
        setGithubTokenDraft={setGithubTokenDraft}
        handleRemoveGithubToken={() => { void handleRemoveGithubToken(); }}
        handleSaveGithubToken={() => { void handleSaveGithubToken(); }}
        devError={devError}
        prResult={prResult}
      />
        </>
      ) : null}

{activeSettingsCategory === 'all' || activeSettingsCategory === 'ai' ? (
        <>
      <ProviderManagerSection />


        </>
      ) : null}

{activeSettingsCategory === 'all' || activeSettingsCategory === 'jarvis' ? (
        <>
      <View onLayout={recordSettingsSection('jarvis')} style={[styles.section, sectionCard]}>
        <View style={styles.sectionTitleRow}>
          <Feather name="aperture" size={17} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Jarvis Assistant & Quick Access</Text>
        </View>
        <Text style={[styles.body, { color: colors.mutedForeground }]}>
          অন্য অ্যাপের উপর Badboy bubble দেখাবে। Bubble ট্যাপ করলে Chat খুলবে; long-press করলে অনুমোদিত Screen Awareness service থেকে দৃশ্যমান লেখা সংগ্রহ করে Chat draft-এ দেবে। কিছুই স্বয়ংক্রিয়ভাবে পাঠানো হবে না।
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          <Pressable accessibilityRole="button" onPress={() => { void handleStartBubble(); }} style={[styles.secondaryButton, { backgroundColor: colors.secondary, flexGrow: 1 }]}>
            <Feather name="circle" size={14} color={colors.secondaryForeground} /><Text style={{ color: colors.secondaryForeground, fontWeight: '700' }}>Start Bubble</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => { void handleStopBubble(); }} style={[styles.secondaryButton, { backgroundColor: colors.secondary, flexGrow: 1 }]}>
            <Feather name="x-circle" size={14} color={colors.secondaryForeground} /><Text style={{ color: colors.secondaryForeground, fontWeight: '700' }}>Stop Bubble</Text>
          </Pressable>
        </View>
        <View style={[styles.rule, { backgroundColor: colors.border }]} />
        <Text style={[styles.label, { color: colors.foreground }]}>Screen Awareness · {screenAwarenessEnabled ? 'Enabled' : 'Not enabled'}</Text>
        <Text style={[styles.smallNote, { color: colors.mutedForeground }]}>এই permission শুধু দৃশ্যমান UI text পড়তে ব্যবহৃত হয়। Password ও editable field বাদ দেওয়া হয়; email/phone pattern mask হয়। কোনো click, typing বা background recording নেই। Android Accessibility settings-এ গিয়ে “Badboy Screen Reader” নিজে enable করতে হবে।</Text>
        <Pressable accessibilityRole="button" onPress={() => { void handleConfigureScreenAwareness(); }} style={[styles.secondaryButton, { backgroundColor: colors.secondary, marginTop: 8 }]}>
          <Feather name="eye" size={14} color={colors.secondaryForeground} /><Text style={{ color: colors.secondaryForeground, fontWeight: '700' }}>Configure Screen Awareness</Text>
        </Pressable>
        <Text style={[styles.smallNote, { color: colors.mutedForeground }]}>Floating bubble: {settings.floatingAssistantEnabled ? 'On' : 'Off'}. পরিচিত sensitive pattern best-effort redacted হয়, সবকিছু ধরা নিশ্চিত নয়—Send করার আগে draft নিজে যাচাই করবে।</Text>
      </View>


        </>
      ) : null}

{activeSettingsCategory === 'all' || activeSettingsCategory === 'voice' ? (
        <>
      <Text onLayout={recordSettingsSection('voice')} style={[styles.eyebrow, { color: colors.primary }]}>VOICE &amp; DEVICE</Text>
      <SettingsVoiceSection
        colors={colors}
        settings={settings}
        languageSearch={languageSearch}
        availableVoices={availableVoices}
        voiceListLoading={voiceListLoading}
        reminderTitle={reminderTitle}
        reminderBody={reminderBody}
        reminderAt={reminderAt}
        deviceActionBusy={deviceActionBusy}
        deviceActionError={deviceActionError}
        updateSettings={updateSettings}
        onChangeLanguageSearch={setLanguageSearch}
        onChangeReminderTitle={setReminderTitle}
        onChangeReminderBody={setReminderBody}
        onChangeReminderAt={setReminderAt}
        onRunDeviceAction={async (action, message) => { await runDeviceAction(async () => { await action(); return true; }, message); }}
        onScheduleReminder={() => { void handleScheduleReminder(); }}
        onCalendarDraft={() => { void handleCalendarDraft(); }}
        openAllowedApp={async (id) => { await openAllowedApp(id); }}
        openDeviceSettings={async (id) => { await openDeviceSettings(id); }}
      />
        </>
      ) : null}

{activeSettingsCategory === 'all' || activeSettingsCategory === 'management' ? (
        <>
      <Text onLayout={recordSettingsSection('management')} style={[styles.eyebrow, { color: colors.primary }]}>APP MANAGEMENT</Text>
      <View style={[styles.section, sectionCard]}>
        <View style={styles.sectionTitleRow}>
          <Feather name="layers" size={17} color={colors.primary} />
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Future Development Roadmap</Text>
        </View>
        <Text style={[styles.body, { color: colors.mutedForeground, marginBottom: 10 }]}>
          এগুলো ভবিষ্যৎ উন্নয়নের জন্য তোমার পছন্দ সংরক্ষণ করবে। সংশ্লিষ্ট ফিচার তৈরি ও সংযুক্ত না হওয়া পর্যন্ত সুইচ অন করলেই ফিচার চালু হবে না।
        </Text>
        {([
          ['webDevelopment', 'Web Development', 'ওয়েব অ্যাপ, API ও Cloudflare উন্নয়ন'],
          ['appDevelopment', 'App Development', 'Android / iOS অ্যাপ ও APK workflow'],
          ['selfDevelopment', 'Self Development', 'Badboy-এর নিজের সক্ষমতা উন্নয়ন'],
          ['autonomousAgent', 'Autonomous Task Manager', 'অনুমোদিত কাজ পরিকল্পনা ও ধাপে ধাপে সম্পাদন'],
          ['projectBrain', 'Project Brain', 'প্রজেক্ট ফাইল, আর্কিটেকচার ও সিদ্ধান্তের জ্ঞানভান্ডার'],
          ['autoQA', 'Auto QA & Testing', 'স্বয়ংক্রিয় পরীক্ষা, bug detection ও validation'],
          ['pluginMarketplace', 'Plugin Marketplace', 'নতুন টুল ও external app সংযোগ'],
          ['providerManager', 'AI Provider Manager', 'একাধিক AI provider, model ও fallback নিয়ন্ত্রণ'],
          ['automationHub', 'Automation Hub', 'রিমাইন্ডার, সময়সূচি ও recurring workflow'],
          ['releaseRecovery', 'Release & Recovery', 'Preview, release, rollback ও recovery workflow'],
          ['integrations', 'App Integrations', 'Telegram এবং ভবিষ্যতের app integrations'],
          ['localMemoryControls', 'Advanced Memory', 'মেমোরি review, edit, export ও delete controls'],
        ] as const).map(([key, title, subtitle]) => (
          <SettingSwitch
            key={key}
            colors={colors}
            title={title}
            subtitle={subtitle}
            value={settings.roadmap[key]}
            onValueChange={(value) => updateSettings({ roadmap: { ...settings.roadmap, [key]: value } })}
          />
        ))}
      </View>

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
            <Pressable
              onPress={() => void refreshTelegram()}
              disabled={telegramBusy}
              style={[styles.secondaryButton, { backgroundColor: colors.secondary, marginTop: 12 }]}
            >
              {telegramBusy ? <ActivityIndicator size="small" color={colors.secondaryForeground} /> : <Feather name="inbox" size={16} color={colors.secondaryForeground} />}
              <Text style={{ color: colors.secondaryForeground, fontWeight: '700' }}>Inbox দেখুন</Text>
            </Pressable>
            <Text style={[styles.smallNote, { color: colors.mutedForeground }]}>
              প্রথমে bot-এ /start পাঠিয়ে Inbox দেখুন। একটি private chat-কে একবার Owner হিসেবে bind করুন। অনুমোদিত command: /badboy ask ... অথবা /badboy youtube ...। অন্য command কোনো কাজ চালাবে না।
            </Text>
            {telegramOwnerChatId ? <Text style={[styles.smallNote, { color: colors.primary }]}>Owner chat bound: {telegramOwnerChatId}</Text> : null}
            {telegramItems.map((item) => {
              const command = parseTelegramOwnerCommand(item.text);
              const isBoundOwner = telegramOwnerChatId === item.chatId;
              return (
                <View key={item.id} style={[styles.telegramItem, { borderColor: colors.border }]}>
                  <Text style={[styles.messageSender, { color: colors.foreground }]}>{item.sender}</Text>
                  <Text style={[styles.body, { color: colors.mutedForeground }]}>{item.text}</Text>
                  {!telegramOwnerChatId ? (
                    <Pressable onPress={() => handleBindTelegramOwnerChat(item)} disabled={telegramBusy} style={[styles.secondaryButton, { backgroundColor: colors.secondary, marginTop: 8 }]}>
                      <Text style={{ color: colors.secondaryForeground, fontWeight: '700' }}>এই private chat-কে Owner bind করুন</Text>
                    </Pressable>
                  ) : isBoundOwner && command ? (
                    <Pressable onPress={() => handleApproveTelegramCommand(item)} disabled={telegramBusy} style={[styles.primaryButton, { backgroundColor: colors.primary, marginTop: 8 }]}>
                      <Text style={{ color: colors.primaryForeground, fontWeight: '700' }}>Request review ও approve করুন</Text>
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
            <TextInput
              value={telegramMessage}
              onChangeText={setTelegramMessage}
              placeholder="Bot-এ বার্তা লিখুন"
              placeholderTextColor={colors.mutedForeground}
              maxLength={4000}
              style={[styles.telegramInput, { color: colors.foreground, borderColor: colors.input }]}
            />
            <Pressable
              onPress={sendTelegram}
              disabled={!telegramMessage.trim() || telegramBusy}
              style={[styles.primaryButton, { backgroundColor: colors.primary, opacity: !telegramMessage.trim() || telegramBusy ? 0.5 : 1 }]}
            >
              <Feather name="send" size={15} color={colors.primaryForeground} />
              <Text style={{ color: colors.primaryForeground, fontWeight: '700' }}>অনুমতি দিয়ে পাঠান</Text>
            </Pressable>
            <Pressable onPress={disconnectBot} style={styles.textButton}>
              <Text style={{ color: colors.destructive, fontWeight: '600' }}>Bot বিচ্ছিন্ন করুন</Text>
            </Pressable>
          </>
        ) : (
          <>
            <TextInput
              value={botTokenDraft}
              onChangeText={setBotTokenDraft}
              placeholder="Bot token"
              placeholderTextColor={colors.mutedForeground}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              style={[styles.telegramInput, { color: colors.foreground, borderColor: colors.input }]}
              accessibilityLabel="Telegram bot token"
            />
            <Pressable
              onPress={connectBot}
              disabled={!botTokenDraft.trim() || telegramBusy}
              style={[styles.primaryButton, { backgroundColor: colors.primary, opacity: !botTokenDraft.trim() || telegramBusy ? 0.5 : 1 }]}
            >
              {telegramBusy ? <ActivityIndicator size="small" color={colors.primaryForeground} /> : <Feather name="link" size={15} color={colors.primaryForeground} />}
              <Text style={{ color: colors.primaryForeground, fontWeight: '700' }}>Bot সংযোগ করুন</Text>
            </Pressable>
          </>
        )}
        {telegramError ? <Text style={[styles.errorText, { color: colors.destructive }]}>{telegramError}</Text> : null}
      </View>


        </>
      ) : null}

      <View style={styles.footerBrand}>
        <Text style={[styles.footerTitle, { color: colors.primary }]}>♛  Badboy AI Manager  ♛</Text>
        <Text style={[styles.smallNote, { color: colors.mutedForeground, marginTop: 0 }]}>Built for the Real Power Users… ♥</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, gap: 12, width: '100%', maxWidth: 640, alignSelf: 'center' },
  footerBrand: { alignItems: 'center', paddingVertical: 14, gap: 2 },
  footerTitle: { fontSize: 14, fontWeight: '900', letterSpacing: 0.4 },
  settingsCategoryNav: { gap: 7, paddingVertical: 2, paddingBottom: 5 },
  settingsCategoryChip: { minHeight: 32, borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  settingsCategoryText: { fontSize: 12, fontWeight: '600' },
  accountInfoRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: 9, marginTop: 10 },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 0.6, marginTop: 3, paddingLeft: 2 },
  title: { fontSize: 20, fontWeight: '700', letterSpacing: -0.2 },
  section: { borderWidth: 1, borderRadius: 14, padding: 14 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  sectionTitle: { fontSize: 14, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '700' },
  body: { fontSize: 12, lineHeight: 18 },
  rule: { height: 1, marginVertical: 12 },
  personalityInput: { borderWidth: 1, borderRadius: 15, minHeight: 90, marginTop: 9, padding: 11, textAlignVertical: 'top', fontSize: 14, lineHeight: 20 },
  secondaryButton: { minHeight: 43, borderRadius: 13, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 10 },
  smallNote: { fontSize: 11, lineHeight: 16, marginTop: 8 },
  wakeCard: { flexDirection: 'row', gap: 9, borderRadius: 13, padding: 11, marginTop: 13 },
  wakeText: { flex: 1, fontSize: 12, lineHeight: 18 },
  connectedPill: { flexDirection: 'row', alignSelf: 'flex-start', alignItems: 'center', gap: 8, paddingHorizontal: 11, paddingVertical: 8, borderRadius: 20 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  telegramInput: { borderWidth: 1, borderRadius: 13, paddingHorizontal: 12, paddingVertical: 11, marginTop: 4, fontSize: 14 },
  primaryButton: { minHeight: 44, borderRadius: 13, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 6 },
  textButton: { alignSelf: 'center', padding: 8, marginTop: 2 },
  telegramItem: { borderBottomWidth: 1, paddingVertical: 10 },
  messageSender: { fontSize: 13, fontWeight: '700', marginBottom: 4 },
  errorText: { fontSize: 12, lineHeight: 18, marginTop: 9 },
  dangerButton: { borderWidth: 1, borderRadius: 12, minHeight: 42, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 8 },
  tabButtonHorizontal: { paddingHorizontal: 12, height: 34, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 6 },
  tabText: { fontSize: 12, fontWeight: '700' },
  categoryPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  planCard: { borderWidth: 1, borderRadius: 14, padding: 12, marginTop: 10 },
  planTitle: { fontSize: 15, fontWeight: '700' },
  infoCard: { borderWidth: 1, borderRadius: 14, padding: 12, marginTop: 10 },
  prSuccessCard: { borderWidth: 1, borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  logBox: { borderWidth: 1, borderRadius: 12, padding: 10, marginTop: 10, gap: 4 },
  logText: { fontSize: 11, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  historyItem: { borderBottomWidth: 1, paddingVertical: 8, gap: 2 },
});
