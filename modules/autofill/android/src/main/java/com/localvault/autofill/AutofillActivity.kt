package com.localvault.autofill

import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.service.autofill.Dataset
import android.view.WindowManager
import android.view.autofill.AutofillId
import android.view.autofill.AutofillManager
import android.view.autofill.AutofillValue
import android.widget.RemoteViews
import androidx.annotation.RequiresApi
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

/** Shows the "autofill" React component over the other app: unlock, choose a login, hand it to Android. */
class AutofillActivity : ReactActivity() {
  override fun getMainComponentName(): String = "autofill"

  override fun createReactActivityDelegate(): ReactActivityDelegate =
    object : DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled) {
      override fun getLaunchOptions(): Bundle? = intent.getBundleExtra(TARGET)
    }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(null)
    // Always kept out of screenshots, whatever the setting: this screen lies over an app LocalVault knows nothing about.
    window.setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE)
    setResult(RESULT_CANCELED)
  }

  /** Left without choosing: close, so an unlocked vault is never waiting behind another app. */
  override fun onStop() {
    super.onStop()
    if (!isChangingConfigurations) finish()
  }

  @RequiresApi(Build.VERSION_CODES.O)
  fun fill(username: String, password: String) {
    val dataset = Dataset.Builder(RemoteViews(packageName, R.layout.autofill_offer))
    val values = listOf(getId(USERNAME_ID) to username, getId(PASSWORD_ID) to password)
      .filter { (id, value) -> id != null && value.isNotEmpty() }
    values.forEach { (id, value) -> dataset.setValue(id!!, AutofillValue.forText(value)) }
    // A box without a saved value is left alone. A dataset without any value cannot be built.
    if (values.isNotEmpty()) {
      setResult(RESULT_OK, Intent().putExtra(AutofillManager.EXTRA_AUTHENTICATION_RESULT, dataset.build()))
    }
    finish()
  }

  @RequiresApi(Build.VERSION_CODES.O)
  @Suppress("DEPRECATION")
  private fun getId(name: String): AutofillId? = intent.getParcelableExtra(name)

  companion object {
    const val USERNAME_ID = "com.localvault.autofill.USERNAME_ID"
    const val PASSWORD_ID = "com.localvault.autofill.PASSWORD_ID"
    const val TARGET = "com.localvault.autofill.TARGET"

    /** The starting properties of the React component. See AutofillProps in src/autofill/autofill-app.tsx. */
    fun describeTarget(app: CallingApp, form: LoginForm) = Bundle().apply {
      putString("webDomain", form.webDomain)
      putBoolean("secure", form.webScheme == "https")
      putString("packageName", app.packageName)
      putString("signer", app.signer)
      putString("name", app.name)
    }
  }
}
