# Badboy AI — Voice & Chat Enhancement

**Specification:** Final Requirements Draft v1.0  
**Scope:** 12 requirements  
**Status:** Requirements baseline; implementation and verification are pending.

This document is the acceptance baseline for the voice, chat-composer, keyboard, floating-widget, permission, and responsive-layout work. It does not claim that any feature described below is already implemented.

## 1. Microphone Voice Input

- Tapping the microphone records the user's speech.
- Transcription must preserve the language actually spoken, including Bengali and mixed-language speech.
- The transcript appears in the chat input so the user can review and edit it.
- The user explicitly sends the edited transcript.

## 2. Chat Composer When Text Is Present

When the input contains a message, show:
- Microphone button.
- Send Message button.
- Image/File attachment button.

The controls must remain usable with multiline text and while the keyboard is open.

## 3. Chat Composer When Input Is Empty

When the input is empty, show:
- Voice Recording button.
- Image/File attachment button.
- Live Voice Conversation button.

Do not show contradictory send/record controls; derive the composer actions from the current draft state.

## 4. Live Voice Conversation

- Tapping Live Voice starts a direct, continuous voice conversation with the assistant.
- Provide a dedicated live-voice experience while keeping the user in control.
- Closing/stopping Live Voice ends the active live recording and conversation session.
- Preserve the existing Hey Badboy background wake-word capability except where the explicit floating-widget Close behavior below governs its low-power reactivation mode.

## 5. Voice Response and Automatic TTS

- Speak AI replies only while the user is actively using Voice Mode.
- Ordinary text chat must not automatically play audio.
- Turning Voice Mode off stops automatic TTS.
- Keep text-chat and voice-chat output policies separate; preserve manual play/stop controls if already available.

## 6. Background Noise Protection and False Voice Activation Prevention

While waiting for the user's next turn, environmental noise must not be treated as user speech or automatically submitted.

- Reject non-speech sounds such as doors closing, chair/table impacts, vehicles, and ambient noise.
- Use Voice Activity Detection (VAD), noise suppression, and Acoustic Echo Cancellation (AEC).
- Prevent the assistant's own speaker/TTS output from being captured as a new user turn.
- Reject transient/too-short sounds and low-confidence or nonsensical transcripts.
- Never auto-submit a transcript that fails the speech/confidence acceptance gate.
- Resume capture correctly when the user actually speaks.
- Preserve the existing wake-word path and do not introduce duplicate microphone capture.

A simple amplitude threshold alone is not sufficient acceptance evidence. Automated tests should cover deterministic gating behavior; real acoustic performance remains subject to physical-device testing.

## 7. Keyboard and Chat Composer Positioning

- When the Android keyboard opens, move the chat composer immediately above it.
- The input, microphone, send, and attachment controls must not be obscured.
- When the keyboard closes, return the composer to its normal bottom position.
- Support multiline input, Android Back-to-dismiss, different keyboard heights, screen sizes, and orientation changes.
- Do not break voice recording or the floating voice widget.

## 8. Wake-word Activation — Animated Voice UI and Live Transcription

When the user says “Hey Badboy”:
- Activate the voice interaction interface automatically.
- Show the Badboy AI logo with an animated voice visualizer beside it.
- Animate in response to the user's speech/listening and the assistant's speaking state.
- Show the user's live transcription beside the logo/visualizer.
- Return the animation to its listening/idle state when speech pauses.
- Preserve existing wake-word, recording, and voice-conversation behavior.

## 9. Movable Floating Voice Widget — Offline Notification and Reactivation

- “Hey Badboy” activation displays a compact floating widget, not a full-screen view and not a new app.
- The widget shows the Badboy AI logo, listening/speaking animation, and live user transcription.
- The user can continue using the current app or other apps while the widget is visible.
- The widget can be dragged to different screen positions.
- Hide and Close are distinct actions: Hide only hides the widget and does not stop the voice session.
- Close ends the active voice conversation, recording, and TTS, and places the assistant in its offline/standby state.
- After Close, show an Android notification with the message: **“Badboy AI Offline — আবার সক্রিয় করতে বলুন, ‘Hey Badboy’।”**
- Saying “Hey Badboy” from this notification/standby state reactivates the voice experience and restores the floating widget.

**Platform constraint:** For voice reactivation by wake-word to work after Close, Android must retain an explicitly permitted, low-power wake-word/foreground listening path. Close must stop the active conversation/recording/TTS, not disable the only microphone listener needed to hear the reactivation phrase. If Android permission, foreground-service, or OS policy prevents this, the app must report that limitation honestly rather than implying wake-word can work with microphone access fully stopped.

## 10. Chat History Scrolling During Voice Conversation

- The user can scroll through previous messages while speaking or while the assistant is answering.
- Scrolling must not stop the voice session.
- If the user has scrolled away from the latest message, incoming messages must not force-scroll the view to the bottom.
- Auto-scroll only when the user is already near the latest message.
- Provide a way to return to the latest message.
- Keep the floating widget active during history navigation.

## 11. Android Microphone Permission Management

- Before first microphone-dependent use, request the real Android runtime microphone permission and explain why it is needed.
- If granted, continue directly to the requested feature.
- If denied, do not start microphone-dependent functionality; provide an in-app explanation and a route to App Info/Permission Settings when appropriate.
- Do not show repeated prompts when permission is already granted.
- Handle Live Voice, recording, and wake-word permissions/lifecycle consistently.

Android controls the actual permission dialog. The app cannot force every device/version to show “Allow”, “Don't allow”, and “Always allow”; those options vary by Android version and permission type. Background microphone use additionally requires a compliant foreground-service and notification lifecycle.

## 12. Responsive Layout and Adaptive Sizing Across Phones

- The entire app UI must adapt to different Android phones, screen dimensions, pixel densities, and aspect ratios.
- Chat, composer, floating widget, buttons, settings, and typography must scale/reflow appropriately rather than appearing disproportionately large or small.
- Avoid clipped text, overlapping controls, unreachable actions, and excessive empty space.
- Respect safe areas, status/navigation bars, keyboard insets, and orientation/window-size changes.
- Use bounded responsive typography and flexible layouts; preserve user accessibility font scaling without breaking the interface.
- Validate compact and large phones, portrait/landscape, and the supported Android display/font-scale settings.

## Non-Regression Requirements

All changes must preserve existing working functionality, including:
- Owner Login and authentication/authorization.
- Chat, streaming, cancellation, and conversation history.
- Memory, Skills, Plugins, and agent workflow.
- AI Provider Manager and free-provider fallback behavior.
- Jarvis Assistant and its existing entry points.
- Background Hey Badboy wake-word and voice lifecycle.
- Voice recording, transcription, and TTS.
- Android Settings and existing navigation.
- Cloudflare Worker as the active backend architecture.

Do not remove or bypass an existing feature to implement these requirements. Prefer additive, backward-compatible changes.

## Verification and Acceptance Gate

Each of the 12 requirements must have its own traceable tests and evidence. Report results against the exact PR head SHA.

| Verification area | Required evidence |
| --- | --- |
| Unit tests | Targeted tests for each changed behavior |
| Integration tests | Voice lifecycle, permissions, composer, and widget integration |
| Android build | Successful build and verified artifact |
| Regression | Existing feature tests and non-regression matrix |
| Security | Configured security checks and permission/service review |
| CI | All required checks on the exact latest PR head SHA |
| Physical device | Actual microphone, wake-word, noise, keyboard, widget, and responsive behavior checks |

Use **PASS**, **FAIL**, **PENDING**, **SKIPPED**, or **BLOCKED** per check with these exact meanings:

- **PASS:** implementation exists and the required acceptance evidence has passed.
- **FAIL:** an executed test or acceptance check disproved the required behavior.
- **PENDING:** implementation or verification has not yet been validated, CI has not run, or physical-device testing remains outstanding.
- **BLOCKED:** a concrete required implementation or dependency is absent, preventing acceptance; never use this status solely because a physical Android device is unavailable or device testing has not run.
- **SKIPPED:** a check was deliberately not run, with its reason recorded.

Keep implementation status separate from device-validation status. A build or unit-test pass does not prove real-world acoustic behavior. Physical-device testing must be reported separately and remains **PENDING** until performed.

## Source-Level Implementation Status Snapshot

This table records what is currently present in the PR branch. It is not a claim that the requirements pass acceptance: no row becomes **PASS** until the relevant test/build/CI or physical-device evidence exists.

| # | Source-level evidence currently present | Status |
| --- | --- | --- |
| 1 | Android recorded dictation leaves language unset for provider-side spoken-language detection and writes the transcript to the composer draft; manual mode does not auto-submit. | PENDING |
| 2 | Composer action policy selects attachment, microphone, and send when text/attachments exist. | PENDING |
| 3 | Empty composer selects attachment, microphone recording, and live voice. | PENDING |
| 4 | Explicit live session mode supports continuous capture, reply TTS, and stop handling. | PENDING |
| 5 | Reply TTS is gated by active voice session and Voice Output setting; ordinary chat does not start TTS. | PENDING |
| 6 | Android SpeechRecognizer owns the active Android voice-capture microphone when available, providing platform speech segmentation/VAD and interim/final recognition confidence. Automatic submission now additionally rejects empty, punctuation-only, one-character, repeated-character artifact, and low-confidence transcripts while preserving Bengali, English, and mixed-script phrases. The Expo Audio fallback uses a three-consecutive-frame VAD gate; any below-threshold, missing, or non-finite meter sample resets pre-speech confirmation, and stale windows restart rather than accumulating isolated noise. Unit cases cover meter validation, silence interruption, and stale timestamps. It requests VOICE_COMMUNICATION processing; the offline wake-word service has Android NoiseSuppressor/AEC. Explicit NoiseSuppressor/AEC attachment to the active SpeechRecognizer capture path and acoustic false-activation validation are still missing. | BLOCKED (implementation); PENDING (device validation) |
| 7 | KeyboardProvider, KeyboardAvoidingView, multiline composer, explicit Android Back-to-dismiss handling with a targeted unit test, and safe-area spacing are present. Device/keyboard matrix is not run. | PENDING |
| 8 | Android Live Voice requests continuous SpeechRecognizer mode on API 33+; older Android versions serialize end-to-restart recognition to avoid overlapping microphone sessions. Interim text updates the compact floating widget. On a final segment, the recognizer is stopped before chat/TTS processing and a fresh capture starts after the reply, preventing overlapping microphone owners and assistant-audio feedback. The Expo Audio fallback still has no partial transcript stream. | PENDING (automated integration/fallback coverage); PENDING (device validation) |
| 9 | Compact draggable widget, separate hide/stop controls, wake-triggered widget restore, and the exact offline standby notification text (centralized with a targeted assertion) are present in source. Android lifecycle behavior is not device-verified. | PENDING |
| 10 | Inverted-list near-latest scroll policy and return-to-latest control have targeted unit tests. | PENDING |
| 11 | Runtime permission rationale/request and App Info route for permanent denial are present. Android-version behavior is not device-verified. | PENDING |
| 12 | Flexible layouts and default orientation support are present. Small/large screen, landscape, density, and font-scale matrix is not run. | PENDING |

**Verification state (2026-12-03, local PR checkout):** the complete mobile unit suite passed (**367 passed, 0 failed**); root TypeScript typecheck passed; the Cloudflare Expo web export passed. A focused rerun of native dictation and voice-conversation tests passed (**19 passed, 0 failed**). The current mobile build script exports the web app; an Android APK build was not run. The prior PR head's Cloudflare Workers check was failing; checks for the follow-up head must run before CI can be marked **PASS**. Android APK/device validation and the full security acceptance matrix remain **PENDING**. Requirement 6 remains **BLOCKED** on explicit active-path noise suppression/AEC integration; acoustic false-activation validation remains **PENDING**. Requirement 8 has continuous Android recognition wiring: API 33+ uses the platform continuous option, while older versions restart only after the prior recognizer emits `end`; live final segments release the recognizer before assistant response/TTS and resume capture after the response. End-to-end native event sequencing, Expo Audio fallback partials, and physical-device validation remain **PENDING**.

## Current Status

The requirements baseline and source-level status are tracked above. Do not mark requirements complete without evidence from the acceptance gate. Keep the pull request open for owner review; do not merge without explicit approval.
