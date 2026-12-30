package com.localvault.autofill

import android.app.assist.AssistStructure.ViewNode
import android.os.Build
import android.service.autofill.FillContext
import android.text.InputType
import android.view.View
import android.view.autofill.AutofillId
import androidx.annotation.RequiresApi

/** The boxes to fill, and the web page they are on. No `webDomain` means the app's own screen. */
class LoginForm(val username: AutofillId?, val password: AutofillId?, val webDomain: String?, val webScheme: String?)

private enum class Kind { USERNAME, TEXT, PASSWORD, NEW_PASSWORD }

private class Field(
  val id: AutofillId,
  val kind: Kind,
  val focused: Boolean,
  val webDomain: String?,
  val webScheme: String?
)

/** Finds the login on a screen, or null when there is none (a search page, a form to create an account). */
@RequiresApi(Build.VERSION_CODES.O)
fun findLoginForm(context: FillContext): LoginForm? {
  val structure = context.structure
  // Android names the box in use from version 10; before that the box itself says so.
  val focusedId = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) context.focusedId else null
  val all = mutableListOf<Field>()
  for (index in 0 until structure.windowNodeCount) {
    collectFields(structure.getWindowNodeAt(index).rootViewNode, null, null, all)
  }
  // A page can hold frames from other sites. Only the frame being used counts, so nothing lands in another one.
  val focused = all.find { it.id == focusedId } ?: all.find { it.focused } ?: return null
  val fields = all.filter { it.webDomain == focused.webDomain }

  val from = fields.indexOf(focused)
  val passwordAt = if (focused.kind == Kind.PASSWORD) {
    from
  } else {
    fields.indices.firstOrNull { it > from && fields[it].kind == Kind.PASSWORD } ?: -1
  }
  if (passwordAt == -1) {
    // The first page of a two-page login asks for the username alone. Only a box that says so counts,
    // or every newsletter form would show the offer.
    if (focused.kind != Kind.USERNAME || fields.any { it.kind == Kind.NEW_PASSWORD }) return null
    return LoginForm(focused.id, null, focused.webDomain, focused.webScheme)
  }

  val before = fields.subList(0, passwordAt)
  val username = before.lastOrNull { it.kind == Kind.USERNAME } ?: before.lastOrNull { it.kind == Kind.TEXT }
  return LoginForm(username?.id, fields[passwordAt].id, focused.webDomain, focused.webScheme)
}

@RequiresApi(Build.VERSION_CODES.O)
private fun collectFields(node: ViewNode, parentDomain: String?, parentScheme: String?, into: MutableList<Field>) {
  val domain = node.webDomain?.takeIf { it.isNotEmpty() }
  val webDomain = domain ?: parentDomain
  val ownScheme = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) node.webScheme else null
  // A frame with its own address does not inherit how its parent was loaded.
  val webScheme = ownScheme ?: if (domain == null) parentScheme else null

  val id = node.autofillId
  val kind = getKind(node)
  if (id != null && kind != null && node.visibility == View.VISIBLE) {
    into.add(Field(id, kind, node.isFocused, webDomain, webScheme))
  }
  for (index in 0 until node.childCount) collectFields(node.getChildAt(index), webDomain, webScheme, into)
}

@RequiresApi(Build.VERSION_CODES.O)
private fun getKind(node: ViewNode): Kind? {
  // Hints are written by the page or app: "username", "current-password", "newPassword", "emailAddress".
  val hints = node.autofillHints.orEmpty().map { it.lowercase().replace("-", "").replace("_", "") }
  if (hints.any { it.contains("onetime") || it.contains("otp") || it.startsWith("cc") }) return null
  if (hints.any { it == "newpassword" }) return Kind.NEW_PASSWORD
  if (hints.any { it == "password" || it == "currentpassword" }) return Kind.PASSWORD
  if (hints.any { it == "username" }) return Kind.USERNAME

  val html = node.htmlInfo
  if (html != null) {
    if (!html.tag.equals("input", ignoreCase = true)) return null
    val type = html.attributes?.find { it.first.equals("type", ignoreCase = true) }?.second?.lowercase()
    return when (type) {
      "password" -> Kind.PASSWORD
      null, "", "text", "email", "tel" -> Kind.TEXT
      else -> null
    }
  }

  if (node.inputType and InputType.TYPE_MASK_CLASS != InputType.TYPE_CLASS_TEXT) {
    // A phone number can be the username. A number-only password is left out: it is usually a PIN or a one-time code.
    return if (node.inputType and InputType.TYPE_MASK_CLASS == InputType.TYPE_CLASS_PHONE) Kind.TEXT else null
  }
  return when (node.inputType and InputType.TYPE_MASK_VARIATION) {
    InputType.TYPE_TEXT_VARIATION_PASSWORD,
    InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD,
    InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD -> Kind.PASSWORD
    else -> Kind.TEXT
  }
}
