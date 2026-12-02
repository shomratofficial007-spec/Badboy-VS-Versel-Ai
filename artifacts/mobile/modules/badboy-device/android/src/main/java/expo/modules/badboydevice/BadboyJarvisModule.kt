package expo.modules.badboydevice

import android.content.ComponentName
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class BadboyJarvisModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("BadboyJarvis")
    Events("onFloatingAssistantStopRequested")
    OnCreate { BadboyJarvisBridge.emitStop = { sendEvent("onFloatingAssistantStopRequested", Bundle()) } }
    OnDestroy { BadboyJarvisBridge.emitStop = null }
    Function("canDrawOverlays") {
      appContext.reactContext?.let { Settings.canDrawOverlays(it) } ?: false
    }
    AsyncFunction("openOverlayPermissionSettings") {
      val context = appContext.reactContext ?: throw IllegalStateException("Android context unavailable")
      context.startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + context.packageName)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      true
    }
    AsyncFunction("startFloatingAssistant") {
      val context = appContext.reactContext ?: throw IllegalStateException("Android context unavailable")
      if (!Settings.canDrawOverlays(context)) throw SecurityException("Allow display over other apps before enabling the floating assistant.")
      val intent = Intent(context, FloatingAssistantService::class.java).setAction(FloatingAssistantService.ACTION_SHOW_WIDGET)
      if (android.os.Build.VERSION.SDK_INT >= 26) context.startForegroundService(intent) else context.startService(intent)
      true
    }
    AsyncFunction("ensureFloatingAssistant") {
      val context = appContext.reactContext ?: throw IllegalStateException("Android context unavailable")
      if (!Settings.canDrawOverlays(context)) throw SecurityException("Allow display over other apps before enabling the floating assistant.")
      val intent = Intent(context, FloatingAssistantService::class.java)
      if (android.os.Build.VERSION.SDK_INT >= 26) context.startForegroundService(intent) else context.startService(intent)
      true
    }
    AsyncFunction("showFloatingAssistant") {
      val context = appContext.reactContext ?: throw IllegalStateException("Android context unavailable")
      if (!Settings.canDrawOverlays(context)) throw SecurityException("Allow display over other apps before enabling the floating assistant.")
      if (!FloatingAssistantService.showActiveWidget()) {
        val intent = Intent(context, FloatingAssistantService::class.java).setAction(FloatingAssistantService.ACTION_SHOW_WIDGET)
        if (android.os.Build.VERSION.SDK_INT >= 26) context.startForegroundService(intent) else context.startService(intent)
      }
      true
    }
    AsyncFunction("stopFloatingAssistant") {
      val context = appContext.reactContext ?: throw IllegalStateException("Android context unavailable")
      context.stopService(Intent(context, FloatingAssistantService::class.java))
      true
    }
    AsyncFunction("hideFloatingAssistant") {
      FloatingAssistantService.hideActiveWidget()
      true
    }
    AsyncFunction("setFloatingAssistantStatus") { status: String ->
      FloatingAssistantService.updateActiveStatus(status.take(120))
      true
    }
    Function("isAccessibilityEnabled") {
      val context = appContext.reactContext
      if (context == null) false else {
        val enabled = Settings.Secure.getString(context.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: ""
        val expected = ComponentName(context, BadboyScreenReaderService::class.java).flattenToString()
        enabled.split(':').any { it.equals(expected, ignoreCase = true) }
      }
    }
    AsyncFunction("openAccessibilitySettings") {
      val context = appContext.reactContext ?: throw IllegalStateException("Android context unavailable")
      context.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      true
    }
    AsyncFunction("readVisibleScreenText") {
      val context = appContext.reactContext ?: throw IllegalStateException("Android context unavailable")
      val enabled = Settings.Secure.getString(context.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: ""
      val expected = ComponentName(context, BadboyScreenReaderService::class.java).flattenToString()
      if (enabled.split(':').none { it.equals(expected, ignoreCase = true) }) throw SecurityException("Enable Badboy Screen Awareness in Android Accessibility settings first.")
      BadboyScreenReaderService.readCurrentScreen(context.packageName) ?: throw IllegalStateException("No readable screen is currently available.")
    }
  }
}

internal object BadboyJarvisBridge {
  @Volatile var emitStop: (() -> Unit)? = null
  fun requestVoiceStop() { emitStop?.invoke() }
}
