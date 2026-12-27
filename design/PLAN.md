# LocalVault: build plan and work items

## Context
A personal password manager for Android first, iPhone later. Passwords stay on the phone; the only cloud use is an optional, encrypted Google Drive backup. The UX is settled in a clickable prototype (blue-teal, light and dark, 22 screens): https://claude.ai/artifact/6yhjsN1AufeptGuQLuaU4Q. No app code exists yet. This plan fixes the tech stack, the security design, and the order of work, split into items that each end in something that can be checked on the emulator.

## Assumptions (change any at approval)
- **Location**: `/Users/praveenkumar/Degreed/local-vault`, its own git repo. It can be moved to a personal folder later.
- **Theme**: both light and dark, following the phone setting.
- **Recovery code**: not in version 1. Forgetting the master password means restoring a backup or erasing.
- **Google Drive**: built after the offline app works (item 10).
- **Left out**: autofill into other apps, one-time codes, iPhone build.

## Tech stack
| Part | Choice |
|---|---|
| App | React Native + Expo (dev build, not Expo Go), TypeScript |
| Navigation | expo-router, 4 tabs plus stack screens |
| Database | expo-sqlite with SQLCipher enabled (whole file encrypted) |
| Key derivation | scrypt (`@noble/hashes`), N=2^15, r=8, p=1, 16-byte random salt |
| Encryption | AES-256-GCM (`@noble/ciphers`), random 12-byte nonce per message |
| Randomness | expo-crypto `getRandomBytes` |
| Biometric key storage | expo-secure-store with `requireAuthentication` (Android Keystore) |
| Device protections | expo-screen-capture, expo-clipboard, AppState for auto-lock |
| Backup file | expo-file-system, expo-sharing, expo-document-picker |
| Tests | Jest for the crypto and vault logic |

Exact packages and versions are confirmed against current Expo docs in item 0.

## Security design
- A random 256-bit **vault key** is the SQLCipher key. It lives in memory only while unlocked and is cleared on lock.
- The master password is never stored. scrypt turns it into a key that wraps the vault key (AES-GCM). Salt, scrypt settings and the wrapped key sit in a small plain metadata file.
- Biometric unlock stores a second copy of the vault key in the Keystore, released only after fingerprint or face. A new fingerprint enrolled on the phone invalidates it and forces the master password once.
- Changing the master password re-wraps the vault key; entries are not re-encrypted.
- Backup file = JSON header (format version, salt, scrypt settings, nonce) + AES-GCM ciphertext of all entries, keyed from the master password. The same file is used for export and for Drive.
- Wrong-password backoff: after 5 failures, wait 30 s, doubling each time, stored so an app restart does not reset it.
- `android.allowBackup` false; no analytics, no crash reporting; clipboard writes flagged sensitive.

## Work items
Each item ends runnable on the `Medium_Phone` emulator and gets its own commit.

0. **Project setup.** Create the Expo app and git repo; copy the prototype files into `design/`; theme tokens for light and dark from the prototype colours; tab shell (Vault, Create, Safety, Settings) with placeholder screens; dev build runs on the emulator.
1. **Crypto core.** `src/crypto/`: derive key, wrap and unwrap vault key, encrypt and decrypt backup. Pure TypeScript with Jest tests, including known-answer vectors and wrong-password and tampered-file cases.
2. **Vault storage.** `src/vault/`: open the SQLCipher database with the vault key; `entries` table (id, title, username, password, website, notes, category, colour, created, updated); create, read, update, delete, search; lock clears the key.
3. **Setup and unlock.** Welcome, create master password with strength meter, no-recovery tick box, biometric opt-in, unlock by biometrics or master password, backoff, forgot-password screen, auto-lock when the app leaves the foreground.
4. **Entries.** Home with search and category chips, entry detail with show and copy, add and edit form, delete confirmation, clipboard auto-clear, empty state.
5. **Generator.** Length and character options, copy, and the generate button inside the entry form.
6. **Safety score.** Weak (short or common) and reused detection, score card on home, fix list, replace-password action.
7. **Settings and protections.** Biometric toggle, auto-lock time, clipboard time, screenshot blocking, change master password, erase vault.
8. **Backup file.** Export with master password confirmation, share sheet, import and restore from the welcome screen and from Settings, "no backup yet" reminder.
9. **Release check.** Build a release APK, install it on the emulator, run the full journey from the prototype, fix what breaks.
10. **Google Drive (phase 2).** Google Cloud project and OAuth client (user does this with guidance), sign-in, upload the backup file to Drive's app-only folder after changes, restore from Drive on the welcome screen, connect and disconnect in Settings.

Later, not planned here: iPhone build, autofill, recovery code.

## Verification
- **Items 1 and 2**: `npx jest src/crypto` and `npx jest src/vault`, one spec at a time.
- **Items 0, 3 to 8**: run the dev build on the emulator and walk the matching stage of the prototype journey; confirm with screenshots.
- **Storage check (after item 2)**: pull the database file off the emulator with `adb` and confirm it is unreadable without the key (no plain-text entry titles in the file).
- **Backup check (after item 8)**: export, erase the vault, restore, and confirm all entries return; a wrong master password must fail cleanly.
- **Item 9**: full journey on the release APK, including lock on backgrounding and the backoff timer surviving a restart.
