import { GoogleSignin, isSuccessResponse } from '@react-native-google-signin/google-signin';

import { DRIVE_SCOPE, DriveError } from './drive';

let configured = false;

/** Asks only for the app's own hidden Drive folder, nothing else in the account. */
function configure() {
  if (configured) return;
  GoogleSignin.configure({ scopes: [DRIVE_SCOPE] });
  configured = true;
}

/** Shows Google's sign-in. Returns the account's email, or null when the person backed out. */
export async function connectDrive(): Promise<string | null> {
  configure();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const response = await GoogleSignin.signIn();
  return isSuccessResponse(response) ? response.data.user.email : null;
}

async function getToken(): Promise<string> {
  configure();
  try {
    if (GoogleSignin.getCurrentUser() == null) {
      const response = await GoogleSignin.signInSilently();
      if (response.type !== 'success') throw new DriveError('signed-out', 'not signed in');
    }
    return (await GoogleSignin.getTokens()).accessToken;
  } catch (error) {
    if (error instanceof DriveError) throw error;
    throw new DriveError('signed-out', 'not signed in');
  }
}

/**
 * Runs a Drive task with a valid token. Tokens last about an hour, so when Google refuses one
 * it is thrown away and the task is tried once more with a fresh one.
 */
export async function withDrive<T>(task: (token: string) => Promise<T>): Promise<T> {
  const token = await getToken();
  try {
    return await task(token);
  } catch (error) {
    if (!(error instanceof DriveError) || error.reason !== 'signed-out') throw error;
    await GoogleSignin.clearCachedAccessToken(token);
    return task(await getToken());
  }
}

/** Signs out on this phone and removes the app from the Google account's connected apps. */
export async function disconnectDrive(): Promise<void> {
  configure();
  try {
    await GoogleSignin.revokeAccess();
  } catch {
    // Already revoked or offline: signing out locally is still right.
  }
  await GoogleSignin.signOut();
}
