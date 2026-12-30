package com.localvault.autofill

import android.app.PendingIntent
import android.content.Intent
import android.os.Build
import android.os.CancellationSignal
import android.service.autofill.AutofillService
import android.service.autofill.Dataset
import android.service.autofill.FillCallback
import android.service.autofill.FillRequest
import android.service.autofill.FillResponse
import android.service.autofill.SaveCallback
import android.service.autofill.SaveRequest
import android.util.Log
import android.widget.RemoteViews
import androidx.annotation.RequiresApi
import java.util.concurrent.atomic.AtomicInteger

/**
 * Android asks this service about every screen with text boxes. It answers with one line, "Fill in with LocalVault",
 * and nothing from the vault: the vault is locked at this point. Tapping the line opens AutofillActivity.
 */
@RequiresApi(Build.VERSION_CODES.O)
class LoginAutofillService : AutofillService() {
  override fun onFillRequest(request: FillRequest, cancellationSignal: CancellationSignal, callback: FillCallback) {
    val response = try {
      createResponse(request)
    } catch (error: RuntimeException) {
      // The kind of error only: a message could repeat something from the screen.
      Log.w("LocalVault", "Autofill skipped a screen: ${error.javaClass.simpleName}")
      null
    }
    callback.onSuccess(response)
  }

  /** Saving new logins from other apps is not supported, and the response never asks for it. */
  override fun onSaveRequest(request: SaveRequest, callback: SaveCallback) = callback.onSuccess()

  private fun createResponse(request: FillRequest): FillResponse? {
    val screen = request.fillContexts.lastOrNull() ?: return null
    val caller = screen.structure.activityComponent.packageName
    if (caller == packageName) return null
    val form = findLoginForm(screen) ?: return null
    val app = CallingApp.find(this, caller) ?: return null
    // A web page needs a browser that can be believed, and a browser has no login of its own to fill.
    if (app.isBrowser != (form.webDomain != null)) return null

    val intent = Intent(this, AutofillActivity::class.java)
      .putExtra(AutofillActivity.USERNAME_ID, form.username)
      .putExtra(AutofillActivity.PASSWORD_ID, form.password)
      .putExtra(AutofillActivity.TARGET, AutofillActivity.describeTarget(app, form))
    val offer = RemoteViews(packageName, R.layout.autofill_offer)
    offer.setImageViewResource(R.id.autofill_icon, applicationInfo.icon)

    val dataset = Dataset.Builder(offer)
    form.username?.let { dataset.setValue(it, null) }
    form.password?.let { dataset.setValue(it, null) }
    // Android adds its own details to the intent, so it has to be changeable. It can only open this one screen.
    val changeable = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
    val open = PendingIntent.getActivity(this, requests.incrementAndGet(), intent, PendingIntent.FLAG_CANCEL_CURRENT or changeable)
    dataset.setAuthentication(open.intentSender)
    return FillResponse.Builder().addDataset(dataset.build()).build()
  }

  private companion object {
    val requests = AtomicInteger()
  }
}
