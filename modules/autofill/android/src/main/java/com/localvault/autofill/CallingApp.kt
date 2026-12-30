package com.localvault.autofill

import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import java.security.MessageDigest

/** The app that asks for a login. `signer` is the SHA-256 of its signing certificate, which a copy cannot fake. */
class CallingApp(val packageName: String, val signer: String, val name: String) {
  /** Only a real browser is believed about which website is open. Any other app could claim to show a bank. */
  val isBrowser: Boolean get() = BROWSERS[packageName]?.contains(signer) == true

  companion object {
    /** Null when Android does not let this app see the other one. */
    fun find(context: Context, packageName: String): CallingApp? {
      val packages = context.packageManager
      return try {
        val certificates = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
          packages.getPackageInfo(packageName, PackageManager.GET_SIGNING_CERTIFICATES).signingInfo?.apkContentsSigners
        } else {
          @Suppress("DEPRECATION")
          packages.getPackageInfo(packageName, PackageManager.GET_SIGNATURES).signatures
        }
        if (certificates.isNullOrEmpty()) return null
        val signer = certificates.map { sha256(it.toByteArray()) }.sorted().joinToString(",")
        val name = packages.getApplicationLabel(packages.getApplicationInfo(packageName, 0)).toString()
        CallingApp(packageName, signer, name)
      } catch (_: PackageManager.NameNotFoundException) {
        null
      }
    }

    private fun sha256(bytes: ByteArray): String =
      MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02X".format(it) }

    private const val MOZILLA = "A78B62A5165B4494B2FEAD9E76A280D22D937FEE6251AECE599446B2EA319B04"
    private const val EDGE = "01E1999710A82C2749B4D50C445DC85D670B6136089D0A766A73827C82A1EAC9"
    private const val BRAVE = "9C2DB70513515FDBFBBC585B3EDF3D7123D4DC67C94FFD306361C1D79BBF18AC"
    private const val VIVALDI = "E8A78544655BA8C09817F732768F5689B1662EC4B2BC5A0BC0EC138D33CA3D1E"
    private const val SAMSUNG = "34DF0E7A9F1CF1892E45C056B4973CD81CCF148A4050D11AEA4AC5A65F900A42"
    private const val OPERA = "5D6AFBF87F652AF04647ADA0DF634CF22370900B164B09D50BD23AA2CB5285B8"

    /** From Google's published list of browsers: https://www.gstatic.com/gpm-passkeys-privileged-apps/apps.json */
    private val BROWSERS = mapOf(
      "com.android.chrome" to setOf("F0FD6C5B410F25CB25C3B53346C8972FAE30F8EE7411DF910480AD6B2D60DB83"),
      "com.chrome.beta" to setOf(
        "DA633D34B69E63AE2103B49D53CE052FC5F7F3C53AAB94FDC2A208BDFD14249C",
        "3D7A1223019AA39D9EA0E3436AB7C0896BFB4FB679F4DE5FE7C23F326C8F994A"
      ),
      "org.mozilla.firefox" to setOf(MOZILLA),
      "org.mozilla.firefox_beta" to setOf(MOZILLA),
      "com.microsoft.emmx" to setOf(EDGE),
      "com.brave.browser" to setOf(BRAVE),
      "com.vivaldi.browser" to setOf(VIVALDI),
      "com.sec.android.app.sbrowser" to setOf(SAMSUNG),
      "com.opera.browser" to setOf(OPERA),
      "com.duckduckgo.mobile.android" to setOf("BB7BB31C573C46A1DA7FC5C528A6ACF432108456FEEC50810C7F33694EB3D2D4")
    )
  }
}
