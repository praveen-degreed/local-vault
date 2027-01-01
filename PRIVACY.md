# LocalVault privacy policy

Last updated: 30 December 2026

LocalVault is a password manager for Android. Your passwords are stored on your phone, encrypted. The
people who make LocalVault run no server and never receive your passwords, your account details or any
information about how you use the app.

## What stays on your phone

- Everything you save in the app: names, usernames, passwords, notes, past passwords, bank cards and bank
  accounts. It is encrypted.
- What you deleted in the last 30 days, so you can bring it back. It is encrypted too, and not in backups.
- Your settings. If you connect Google Drive, this includes the email address of the connected account.

Your master password is never stored. The app has no analytics, no advertising and no crash reporting.

## Autofill

If you choose LocalVault as your phone's autofill service, Android shows it the layout of each screen with
text boxes, including the address of a web page. LocalVault uses this on your phone, to find login boxes, and
does not store or send it. When you connect a login to an app or a website, that app's name or the address is
saved in your encrypted vault.

LocalVault can see which apps are installed, because it checks the signature of the app that asks for a login.
It does not make or send a list of them.

## When the app uses the internet

All of these are off until you turn them on or ask for them.

**Google Drive backup.** If you connect a Google account, the app saves one encrypted backup file to your
own Google Drive and reads it back when you restore.

- The app asks Google for access to its own hidden folder only (`drive.appdata`). It cannot see, change or
  delete any other file in your Drive.
- The file is encrypted on your phone before it is sent. Your master password is not sent.
- Google tells the app the email address of your account. The app shows it on the backup screen, keeps it
  on your phone and sends it nowhere else.
- Google data is used only for this backup. It is not sold, shared, used for advertising or read by anyone.

Google handles the file under [its own privacy policy](https://policies.google.com/privacy).

**Website icons.** If you turn on "Download site icons", the app asks the website of an entry for its icon.
That website can see the request and your internet address, as with any visit. Nothing from your vault is
sent.

**Checking for updates.** If you turn on "Check once a day", or tap "Check for updates now", the app asks
GitHub for the newest version. If you tap Update, it downloads that version from GitHub. GitHub can see your
internet address, as with any visit, under
[its own privacy statement](https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement).
Nothing from your vault is sent.

## Backup files you export

When you export a backup, you choose where the encrypted file goes. After that, it is in your care.

## Deleting your data

- **One item:** delete it, then use Settings → Recently deleted → Delete for good. Otherwise it is removed the
  first time you open the vault after 30 days.
- **Everything on your phone:** use Settings → Erase this vault, or uninstall the app.
- **In Google Drive:** erasing the vault or disconnecting Drive leaves the backup in your Drive. To delete
  it, open Google Drive on a computer, then Settings → Manage apps → LocalVault → Options → Delete hidden
  app data. You can also remove the app's access at
  [myaccount.google.com/connections](https://myaccount.google.com/connections).

## Changes and questions

Changes to this policy are published on this page, and its history is public. For questions, open an issue
at [github.com/praveen-degreed/local-vault/issues](https://github.com/praveen-degreed/local-vault/issues).
Please do not put passwords or other private details in an issue.
