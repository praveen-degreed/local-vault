package com.localvault.autofill

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.view.autofill.AutofillManager
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val CHROME = "com.android.chrome"

class AutofillModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("LocalVaultAutofill")

    /** "unsupported", "off" or "on": whether Android asks LocalVault for logins. */
    Function("getServiceState") {
      val manager = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.getSystemService(AutofillManager::class.java) else null
      when {
        Build.VERSION.SDK_INT < Build.VERSION_CODES.O || manager?.isAutofillSupported != true -> "unsupported"
        manager.hasEnabledAutofillServices() -> "on"
        else -> "off"
      }
    }

    /** "missing", "off" or "on": whether Chrome passes login boxes to the phone's autofill service. */
    Function("getChromeState") {
      val state = Uri.parse("content://$CHROME.AutofillThirdPartyModeContentProvider/autofill_third_party_mode")
      try {
        context.contentResolver.query(state, arrayOf("autofill_third_party_state"), null, null, null)?.use {
          if (it.moveToFirst() && it.getInt(0) == 1) "on" else "off"
        } ?: "missing"
      } catch (_: RuntimeException) {
        "missing"
      }
    }

    AsyncFunction("openServiceSettings") {
      val intent = Intent(Settings.ACTION_REQUEST_SET_AUTOFILL_SERVICE, Uri.parse("package:${context.packageName}"))
      appContext.throwingActivity.startActivity(intent)
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("openChromeSettings") {
      val intent = Intent(Intent.ACTION_APPLICATION_PREFERENCES)
        .addCategory(Intent.CATEGORY_DEFAULT)
        .addCategory(Intent.CATEGORY_APP_BROWSER)
        .addCategory(Intent.CATEGORY_PREFERENCE)
        .setPackage(CHROME)
      appContext.throwingActivity.startActivity(intent)
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("fill") { username: String, password: String ->
      val activity = appContext.throwingActivity as? AutofillActivity ?: throw Exceptions.MissingActivity()
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) activity.fill(username, password)
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("cancel") {
      (appContext.throwingActivity as? AutofillActivity)?.finish()
    }.runOnQueue(Queues.MAIN)
  }
}
