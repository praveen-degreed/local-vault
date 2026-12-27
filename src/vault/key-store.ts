import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import * as SecureStore from 'expo-secure-store';

import type { Envelope } from '@/crypto/envelope';

import { NO_ATTEMPTS, type Attempts } from './backoff';

const ENVELOPE = 'vault.envelope';
const RECOVERY = 'vault.recovery';
const ATTEMPTS = 'vault.attempts';
const BIOMETRIC_FLAG = 'vault.biometric.on';
const BIOMETRIC_KEY = 'vault.biometric.key';

const BIOMETRIC_OPTIONS: SecureStore.SecureStoreOptions = {
  requireAuthentication: true,
  authenticationPrompt: 'Unlock LocalVault',
};

async function readJson<T>(key: string): Promise<T | null> {
  const text = await SecureStore.getItemAsync(key);
  return text == null ? null : (JSON.parse(text) as T);
}

/** The master-password-wrapped vault key. Null means no vault has been created on this phone. */
export function loadEnvelope(): Promise<Envelope | null> {
  return readJson<Envelope>(ENVELOPE);
}

export function saveEnvelope(envelope: Envelope): Promise<void> {
  return SecureStore.setItemAsync(ENVELOPE, JSON.stringify(envelope));
}

/** The recovery-code-wrapped vault key. Null on a vault made before recovery codes existed. */
export function loadRecoveryEnvelope(): Promise<Envelope | null> {
  return readJson<Envelope>(RECOVERY);
}

export function saveRecoveryEnvelope(envelope: Envelope): Promise<void> {
  return SecureStore.setItemAsync(RECOVERY, JSON.stringify(envelope));
}

export async function loadAttempts(): Promise<Attempts> {
  return (await readJson<Attempts>(ATTEMPTS)) ?? NO_ATTEMPTS;
}

export function saveAttempts(attempts: Attempts): Promise<void> {
  return SecureStore.setItemAsync(ATTEMPTS, JSON.stringify(attempts));
}

/** True when this phone has a fingerprint or face enrolled that can guard a stored key. */
export function canUseBiometrics(): boolean {
  return SecureStore.canUseBiometricAuthentication();
}

export async function isBiometricUnlockOn(): Promise<boolean> {
  return (await SecureStore.getItemAsync(BIOMETRIC_FLAG)) === '1';
}

/** Stores a copy of the vault key that the phone releases only after fingerprint or face. */
export async function turnOnBiometricUnlock(vaultKey: Uint8Array): Promise<void> {
  await SecureStore.setItemAsync(BIOMETRIC_KEY, bytesToHex(vaultKey), BIOMETRIC_OPTIONS);
  await SecureStore.setItemAsync(BIOMETRIC_FLAG, '1');
}

export async function turnOffBiometricUnlock(): Promise<void> {
  await SecureStore.deleteItemAsync(BIOMETRIC_FLAG);
  await SecureStore.deleteItemAsync(BIOMETRIC_KEY);
}

/**
 * Shows the system biometric prompt and returns the vault key.
 * Returns null when the phone invalidated the key (for example a new fingerprint was added).
 * Throws when the person cancels or the prompt fails.
 */
export async function loadBiometricKey(): Promise<Uint8Array | null> {
  const hex = await SecureStore.getItemAsync(BIOMETRIC_KEY, BIOMETRIC_OPTIONS);
  return hex == null ? null : hexToBytes(hex);
}

/** Forgets everything this module stores. Used when erasing the vault. */
export async function clearKeyStore(): Promise<void> {
  await turnOffBiometricUnlock();
  await SecureStore.deleteItemAsync(ENVELOPE);
  await SecureStore.deleteItemAsync(RECOVERY);
  await SecureStore.deleteItemAsync(ATTEMPTS);
}
