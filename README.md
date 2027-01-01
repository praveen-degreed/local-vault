<img src="docs/img/icon.png" width="96" alt="The LocalVault logo: four coloured tiles, one with a keyhole">

# LocalVault

A personal password manager for Android. Passwords are stored encrypted on the phone. Nothing is sent
anywhere unless you turn on one of three optional features: an encrypted backup to your own Google Drive,
downloading a website's icon, and checking for new versions.

Website: [praveen-degreed.github.io/local-vault](https://praveen-degreed.github.io/local-vault/) (made from
[docs/](docs/index.html)). See also the [privacy policy](PRIVACY.md).

Built with React Native and Expo (SDK 58), TypeScript. Android first; an iPhone build is planned.

## Install and update

**Install.** On an Android phone, open the
[newest release](https://github.com/praveen-degreed/local-vault/releases/latest), download the
`LocalVault-v….apk` file and open it. Android asks once to allow installs from your browser.

**Update.** Install the new version over the old one; your passwords stay. **Do not uninstall first: that
deletes them.** Export a backup from Settings before updating, to be safe. There are three ways:

- **In the app**, from version 0.5. Turn on "Check once a day" in Settings, or tap "Check for updates now",
  then tap Update. Android asks once to allow LocalVault to install apps, then to confirm the update.
- **By hand**, the same way as installing.
- **With [Obtainium](https://github.com/ImranR98/Obtainium)**, which follows GitHub releases. Add
  `https://github.com/praveen-degreed/local-vault` to it.

## Screens

Taken on an Android emulator with test data. The app blocks screenshots by default; that setting was turned off to take these.

<table>
<tr><td align="center"><img src="design/screens/welcome.png" width="200" alt="Welcome"><br>Welcome</td><td align="center"><img src="design/screens/setup-warning.png" width="200" alt="Setup: no reset warning"><br>Setup: no reset warning</td><td align="center"><img src="design/screens/setup-recovery.png" width="200" alt="Setup: recovery code"><br>Setup: recovery code</td><td align="center"><img src="design/screens/unlock.png" width="200" alt="Lock screen"><br>Lock screen</td></tr>
<tr><td align="center"><img src="design/screens/vault.png" width="200" alt="Empty vault"><br>Empty vault</td><td align="center"><img src="design/screens/vault-icons.png" width="200" alt="Vault with built-in icons"><br>Vault with built-in icons</td><td align="center"><img src="design/screens/vault-site-icon.png" width="200" alt="Icon from a site (opt-in)"><br>Icon from a site (opt-in)</td><td align="center"><img src="design/screens/entry-form.png" width="200" alt="Add or edit an entry"><br>Add or edit an entry</td></tr>
<tr><td align="center"><img src="design/screens/entry-detail.png" width="200" alt="Entry detail"><br>Entry detail</td><td align="center"><img src="design/screens/create.png" width="200" alt="Password generator"><br>Password generator</td><td align="center"><img src="design/screens/safety.png" width="200" alt="Safety score"><br>Safety score</td><td align="center"><img src="design/screens/lockout.png" width="200" alt="Wait after wrong tries"><br>Wait after wrong tries</td></tr>
<tr><td align="center"><img src="design/screens/forgot.png" width="200" alt="Forgot master password"><br>Forgot master password</td><td align="center"><img src="design/screens/settings.png" width="200" alt="Settings"><br>Settings</td><td align="center"><img src="design/screens/settings-more.png" width="200" alt="Settings: protection and backup"><br>Settings: protection and backup</td><td align="center"><img src="design/screens/backup.png" width="200" alt="Backup file and Google Drive"><br>Backup file and Google Drive</td></tr>
</table>

Dark mode follows the phone's setting:

![Dark mode: vault, entry, generator, safety score, settings](design/screens/dark-mode.png)

## What it does

| Area | Details |
| --- | --- |
| Vault | Add, edit, delete and search entries (name, username, password, website, notes, category). |
| Import | Adds the passwords from a file Chrome exported, after showing what is in it. Never changes an entry you have, and offers to delete the file. |
| Bank cards | Add debit and credit cards, drawn like the real ones. The number stays hidden except for its last 4 digits until you tap Show. Saving the security code is optional, and not advised. |
| Bank accounts | Keep the details people need to send you money: name, bank, account number, IFSC code, branch, UPI ID. Share picks what to send and shows the message first. There is no place for a password or PIN, so none can be shared by mistake. |
| Recently deleted | A deleted password, card or bank account can be brought back for 30 days, or deleted for good at once. It stays encrypted in the vault, is never filled in, and is not in backups. |
| Past passwords | Changing a password keeps the old one: the last 5 of each, hidden until shown, and deletable. |
| Several passwords | An entry can also hold named details (customer ID, account number, IFSC code) and hidden passwords (profile, transaction, PIN, or any other). |
| Unlock | Fingerprint, an optional PIN, or the master password. Locks when you leave the app (at once, 1 or 5 minutes). |
| Wrong tries | The 5th wrong password starts a 30 second wait that doubles each time, up to 1 hour. It survives a restart. |
| Recovery code | A printed code, shown once at setup, that opens the vault if the master password is forgotten. |
| Generator | Random passwords, 8 to 40 characters, without look-alike characters. |
| Safety score | Flags weak and reused passwords and gives a score out of 100. |
| Protections | Screenshots blocked, clipboard cleared after 15, 30 or 60 seconds, app hidden in the recent-apps list. |
| Autofill | Fills your login into Chrome and other apps, after you unlock. See [Autofill](#autofill). |
| Backup file | Export one encrypted file to a folder you choose; restore it on any phone with the master password. |
| Google Drive | Optional. The same encrypted backup, saved by itself after every change to a hidden app folder. |
| Icons | 86 built-in brand icons. Optionally, the icon of an entry's own website (off by default). |
| Updates | Finds new versions on GitHub and installs them, after you confirm. Automatic checks are off by default. |
| What's new | What changed in each version, in Settings and before you update. |

Not included: saving new logins from other apps, one-time codes, iPhone build.

## Autofill

Needs Android 8 or newer. Turn it on in Settings → Autofill → "Fill in logins" and choose LocalVault. For
Chrome (version 135 or newer), also tap "Fill in logins in Chrome", choose "Autofill using another service" and
let Chrome restart. Then tap a login box and "Fill in with LocalVault".

- **Always locked first.** Android gets one line, "Fill in with LocalVault", and nothing from the vault. The
  login is handed over only after you unlock.
- **Websites.** A login is offered only on the site saved in the entry (netflix.com also covers login.netflix.com), using the
  [Public Suffix List](https://publicsuffix.org). A look-alike address gets nothing. An entry without a website
  can be connected to the page you are on.
- **Browsers.** The address is believed only when it comes from a known browser with the right signature:
  Chrome, Firefox, Edge, Brave, Samsung Internet, Opera, Vivaldi and DuckDuckGo. Chrome is the only one tested.
- **Apps.** The first time, you choose the entry. LocalVault remembers the app together with its signature, so a
  copy with the same name gets nothing. Remove the link on the entry's page.
- **Not offered** on a web page shown inside another app, in a number-only PIN box, or on a form to create an account.

## How the data is protected

- **Vault key.** A random 256-bit key encrypts the whole database (SQLite with SQLCipher). It is held in
  memory only while the vault is unlocked and is wiped on lock.
- **Master password.** Never stored. scrypt (N=2^15, r=8, p=1, 16-byte salt) turns it into a key that
  wraps the vault key with AES-256-GCM. The readable header is bound to the ciphertext, so tampering fails.
- **Recovery code.** 160 random bits, written as 8 groups of 4 characters. It wraps a second copy of the
  same vault key.
- **Fingerprint.** A copy of the vault key sits in the Android Keystore and is released only after the
  phone confirms a fingerprint or face.
- **PIN (optional).** A 6 to 8 digit PIN wraps another copy of the vault key, kept in the app's
  Keystore-encrypted storage. A PIN is easy to guess, so its safety comes from a limit: each try is
  counted before it is checked, and the fifth wrong PIN in a row deletes that copy, leaving the master
  password. The PIN works on one phone only and never opens a backup. On a rooted or compromised phone
  the limit can be bypassed, so a PIN is weaker than the master password there.
- **Changing the master password** re-wraps the vault key. Entries are not re-encrypted.
- **Backups.** An exported file is encrypted from the master password. The Drive backup is encrypted with
  the vault key and stored next to that key wrapped by the master password, so it can be made without
  asking for the password and still needs it to open. Neither holds anything readable.
- **Phone settings.** `allowBackup` is off, there is no analytics and no crash reporting.

If both the master password and the recovery code are lost, the vault cannot be opened by anyone.

### What leaves the phone

| Feature | Default | What is sent, and to whom |
| --- | --- | --- |
| Google Drive backup | Off | The encrypted backup, to a hidden folder of your own Drive (scope `drive.appdata`). The app cannot see the rest of your Drive. |
| Site icons | Off | One request for an icon to the entry's own website, when no built-in icon matches. No third party is involved. |
| Update check | Off | One request a day to GitHub for the newest release, and the download when you tap Update. Nothing from the vault. "Check for updates now" asks once, whatever the setting. |

With all of them off, the app makes no network requests unless you tap "Check for updates now".

## Project layout

```
index.js          starts the app and the separate autofill screen
src/app/          screens (Expo Router): setup, unlock, tabs, entry, backup, restore
src/screens/      welcome and unlock screens
src/components/   buttons, fields, tiles, screen frames
src/autofill/     which login belongs where, the autofill screen and its settings
src/crypto/       key derivation, AES-GCM sealing, envelopes, recovery code
src/vault/        database, entries, session, settings, generator, safety score, backup, Drive, icons
modules/autofill/ the Android autofill service (Kotlin)
scripts/          build-brand-icons.mjs (regenerates the built-in icon data)
design/           plan, clickable prototypes, screenshots
```

## Develop

Requires Node 22.13 or newer, JDK 17 and the Android SDK. The app uses native modules, so it runs as a
development build, not in Expo Go.

```bash
npm ci
```

```bash
npx @expo/agent-cli dev --android
```

Checks:

```bash
npx tsc --noEmit
```

```bash
npm run lint
```

```bash
npx jest
```

The tests cover the encryption, the database, backups, the generator, the safety score, icons and the
Drive logic. The app's native scrypt is replaced in tests by a reference implementation with the same
contract, and one test checks the result against the published RFC 7914 vector.

To add a built-in icon, add a line to `scripts/build-brand-icons.mjs` and run:

```bash
node scripts/build-brand-icons.mjs
```

## Build the app for a phone

`android/` is generated and not committed. Build an APK for phones (arm64):

```bash
npx expo prebuild --platform android
```

```bash
cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```

The result, `android/app/build/outputs/apk/release/app-release.apk`, is signed with the shared development
key. For a build you rely on, sign it with your own key (kept outside the repository):

```bash
zipalign -f -p 4 app-release.apk aligned.apk
```

```bash
apksigner sign --ks /path/to/your.jks --ks-key-alias your-alias --out LocalVault.apk aligned.apk
```

Android only installs an update over an app signed with the same key. Losing the key means uninstalling
the app, which deletes its vault, so back the key up.

## Google Drive setup

The app holds no Google credentials. Google recognises it by package name and signing fingerprint, so
each signing key needs its own entry in a Google Cloud project:

1. Create a project and enable the **Google Drive API**.
2. Set up the consent screen (audience External) and add your Google account as a test user.
3. Add the scope `https://www.googleapis.com/auth/drive.appdata`.
4. Create an OAuth client of type **Android** with package `com.localvault.app` and the SHA-1 of the key
   that signed the app. Create one client per key (development key and your own key).

Print a key's SHA-1 with:

```bash
keytool -list -v -keystore /path/to/your.jks
```

Sign-in error code 10 means the package name or SHA-1 in the console does not match the installed app.
While the Google project is in "Testing", Google expires the sign-in after about 7 days and the app asks
you to sign in again.

## CI

[.github/workflows/ci.yml](.github/workflows/ci.yml) runs on every push and pull request: type check,
lint and all tests, in about a minute.

The Android build is slow, so it runs only in two cases:

- **A version tag or a GitHub release.** A tag such as `v1.1.0`, `1.1.0` or `1.1`, pushed or made by
  publishing a release on GitHub, builds the APK as version 1.1.0 and attaches it to a
  GitHub release with that name. The tag sets the version for that build only; `app.json` in the
  repository is not changed.
  Before publishing, add the version and its changes, in plain words, to `src/updates/changes.json`. The app shows
  them under Settings → What's new, and CI writes them into the text of the release, where an older app reads them
  to show what an update brings.
- **By hand.** Actions tab → CI → "Run workflow" builds the APK and keeps it for 14 days as a workflow
  artifact.

Either way the APK is signed with the owner's key, so it updates an app installed from an earlier release
or from a local build signed with that key. Releases up to v0.3 used the shared development key and cannot
be updated this way.

The key comes from two repository secrets, set once by the owner:

```bash
base64 -i ~/.localvault-signing/localvault-release.jks | gh secret set ANDROID_KEYSTORE_BASE64 --repo praveen-degreed/local-vault
```

```bash
gh secret set ANDROID_KEYSTORE_PASSWORD --repo praveen-degreed/local-vault < ~/.localvault-signing/keystore-password.txt
```

In this repository the build stops at once without them, and [scripts/sign-apk.sh](scripts/sign-apk.sh)
refuses to release an APK whose certificate is not the owner's. GitHub never shows a secret again, so keep a
backup of the key. Anyone who can change this repository's workflows can sign with it.

### Building your own copy

Anyone with the code can build the app, on their own machine as described above or on GitHub in a copy of
this repository. No key is needed: the APK is then signed with the shared development key and its name ends
in `-dev-signed`. To use your own key, add the same two secrets to your copy, and the variable
`ANDROID_KEY_ALIAS` if the alias is not `localvault`.

An app from your copy cannot update one from this repository, or the other way round, because the keys
differ. Before giving your version to others, change `android.package` in `app.json` so both can be
installed side by side, and change `RELEASE_REPO` in `src/updates/release.ts` so the app looks for updates in
your copy. Google Drive backup needs your own Google project (see above).

For a local build, set the version first, then build and sign as described above:

```bash
node scripts/set-version.mjs 1.1.0
```

## Licences of bundled material

The built-in brand icons are generated from [simple-icons](https://github.com/simple-icons/simple-icons)
(CC0). Brand names and logos belong to their owners.
