import type { SQLiteDatabase } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import {
  createVaultKey,
  encryptBackupWithVaultKey,
  rewrapVaultKey,
  unwrapVaultKey,
  unwrapVaultKeyWithRecoveryCode,
  WrongPasswordError,
  wrapVaultKeyWithPin,
  wrapVaultKeyWithRecoveryCode,
} from '@/crypto/envelope';

import { getWaitMs, NO_ATTEMPTS, recordFailure } from './backoff';
import { deleteVaultDatabase, openVaultDatabase } from './database';
import { replaceAllEntries } from './entries';
import type { Entry } from './entry';
import * as keyStore from './key-store';
import { tryPin } from './pin';
import { usePreferences } from './preferences';

/** `new`: no vault on this phone. `locked`: a vault exists and is closed. `unlocked`: entries can be read. */
export type VaultStatus = 'loading' | 'new' | 'locked' | 'unlocked';

export type PasswordUnlockResult =
  | { outcome: 'unlocked' }
  | { outcome: 'wrong'; waitMs: number }
  | { outcome: 'wait'; waitMs: number };

/** `stale`: the phone's biometrics changed, so the stored key is gone and biometric unlock was turned off. */
export type BiometricUnlockResult = 'unlocked' | 'cancelled' | 'stale';

/** `removed`: too many wrong PINs, so the PIN was deleted and the master password is needed. */
export type PinUnlockResult = { outcome: 'unlocked' } | { outcome: 'wrong'; triesLeft: number } | { outcome: 'removed' };

type Session = {
  status: VaultStatus;
  /** The open database. Null unless unlocked. */
  db: SQLiteDatabase | null;
  biometricsOn: boolean;
  biometricsAvailable: boolean;
  pinOn: boolean;
  /**
   * Creates the vault and opens it. The recovery code is the one already shown to the person.
   * `entries` fills the new vault, for restoring a backup.
   * `useBiometrics` also stores the fingerprint-protected key copy.
   */
  createVault(password: string, recoveryCode: string, useBiometrics: boolean, entries?: Entry[]): Promise<void>;
  /** Encrypts backup contents with the open vault's key, for the automatic Drive backup. No password needed. */
  sealBackup(contents: string): Promise<string>;
  /** Checks the master password without changing anything. */
  verifyPassword(password: string): Promise<boolean>;
  /**
   * Runs a task that sends the person out of the app on purpose (a file picker or the share sheet)
   * without that counting as leaving for auto-lock.
   */
  withoutAutoLock<T>(task: () => Promise<T>): Promise<T>;
  /** Opens the vault with the recovery code and replaces the master password. Wrong codes count as wrong tries. */
  recoverWithCode(recoveryCode: string, newPassword: string): Promise<PasswordUnlockResult>;
  /** Milliseconds before another master password try is allowed; 0 when one is allowed now. */
  getUnlockWaitMs(): Promise<number>;
  unlockWithPassword(password: string): Promise<PasswordUnlockResult>;
  unlockWithBiometrics(): Promise<BiometricUnlockResult>;
  setBiometrics(on: boolean): Promise<void>;
  unlockWithPin(pin: string): Promise<PinUnlockResult>;
  /** Sets or replaces the PIN. The vault must be unlocked. The PIN works on this phone only. */
  setPin(pin: string): Promise<void>;
  removePin(): Promise<void>;
  /** Replaces the master password. Returns false when the current one is wrong. Entries are untouched. */
  changePassword(currentPassword: string, newPassword: string): Promise<boolean>;
  lock(): Promise<void>;
  eraseVault(): Promise<void>;
};

const SessionContext = createContext<Session | null>(null);

export function useVault(): Session {
  const session = useContext(SessionContext);
  if (session == null) throw new Error('useVault must be used inside VaultProvider');
  return session;
}

export function VaultProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<VaultStatus>('loading');
  const [db, setDb] = useState<SQLiteDatabase | null>(null);
  const [biometricsOn, setBiometricsOn] = useState(false);
  const [biometricsAvailable] = useState(() => keyStore.canUseBiometrics());
  const [pinOn, setPinOn] = useState(false);
  const vaultKey = useRef<Uint8Array | null>(null);
  const openDb = useRef<SQLiteDatabase | null>(null);
  const autoLockPaused = useRef(false);

  useEffect(() => {
    (async () => {
      const envelope = await keyStore.loadEnvelope();
      setBiometricsOn(await keyStore.isBiometricUnlockOn());
      setPinOn((await keyStore.pinStore.loadEnvelope()) != null);
      setStatus(envelope == null ? 'new' : 'locked');
    })();
  }, []);

  const open = useCallback(async (key: Uint8Array, entries?: Entry[]) => {
    const database = await openVaultDatabase(key);
    if (entries) await replaceAllEntries(database, entries);
    vaultKey.current = key;
    openDb.current = database;
    setDb(database);
    setStatus('unlocked');
  }, []);

  const close = useCallback(async () => {
    vaultKey.current?.fill(0);
    vaultKey.current = null;
    const database = openDb.current;
    openDb.current = null;
    setDb(null);
    await database?.closeAsync();
  }, []);

  const lock = useCallback(async () => {
    if (openDb.current == null) return;
    await close();
    setStatus('locked');
  }, [close]);

  // The autofill screen goes away while unlocked, so its key and database go with it.
  useEffect(() => () => void close(), [close]);

  // Lock when the app has been out of sight for longer than the chosen time.
  const autoLockMs = usePreferences().preferences.autoLockSeconds * 1000;
  useEffect(() => {
    let leftAt: number | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const subscription = AppState.addEventListener('change', (state) => {
      clearTimeout(timer);
      if (autoLockPaused.current) return;
      if (state === 'background') {
        leftAt = Date.now();
        // The timer covers a phone that keeps the app running; the check on return covers one that pauses it.
        if (autoLockMs === 0) void lock();
        else timer = setTimeout(() => void lock(), autoLockMs);
      } else if (state === 'active') {
        if (leftAt != null && Date.now() - leftAt >= autoLockMs) void lock();
        leftAt = null;
      }
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [lock, autoLockMs]);

  const session = useMemo<Session>(
    () => ({
      status,
      db,
      biometricsOn,
      biometricsAvailable,
      pinOn,

      async createVault(password, recoveryCode, useBiometrics, entries) {
        const created = await createVaultKey(password);
        // A PIN left behind by an erase that did not finish would wrap the old key.
        await keyStore.pinStore.clear();
        setPinOn(false);
        const recovery = await wrapVaultKeyWithRecoveryCode(created.vaultKey, recoveryCode);
        if (useBiometrics) {
          await keyStore.turnOnBiometricUnlock(created.vaultKey);
          setBiometricsOn(true);
        }
        await keyStore.saveRecoveryEnvelope(recovery);
        await keyStore.saveEnvelope(created.envelope);
        await keyStore.saveAttempts(NO_ATTEMPTS);
        await open(created.vaultKey, entries);
      },

      async sealBackup(contents) {
        const envelope = await keyStore.loadEnvelope();
        if (vaultKey.current == null || envelope == null) throw new Error('The vault is locked');
        return encryptBackupWithVaultKey(vaultKey.current, envelope, contents);
      },

      async verifyPassword(password) {
        const envelope = await keyStore.loadEnvelope();
        if (envelope == null) return false;
        try {
          (await unwrapVaultKey(password, envelope)).fill(0);
          return true;
        } catch (error) {
          if (error instanceof WrongPasswordError) return false;
          throw error;
        }
      },

      async withoutAutoLock(task) {
        autoLockPaused.current = true;
        try {
          return await task();
        } finally {
          autoLockPaused.current = false;
        }
      },

      async recoverWithCode(recoveryCode, newPassword) {
        const attempts = await keyStore.loadAttempts();
        const waitMs = getWaitMs(attempts, Date.now());
        if (waitMs > 0) return { outcome: 'wait', waitMs };

        const recovery = await keyStore.loadRecoveryEnvelope();
        if (recovery == null) throw new Error('This vault has no recovery code');
        try {
          const key = await unwrapVaultKeyWithRecoveryCode(recoveryCode, recovery);
          await keyStore.saveEnvelope(await rewrapVaultKey(key, newPassword));
          await keyStore.saveAttempts(NO_ATTEMPTS);
          await open(key);
          return { outcome: 'unlocked' };
        } catch (error) {
          if (!(error instanceof WrongPasswordError)) throw error;
          const failed = recordFailure(attempts, Date.now());
          await keyStore.saveAttempts(failed);
          return { outcome: 'wrong', waitMs: getWaitMs(failed, Date.now()) };
        }
      },

      async getUnlockWaitMs() {
        return getWaitMs(await keyStore.loadAttempts(), Date.now());
      },

      async unlockWithPassword(password) {
        const attempts = await keyStore.loadAttempts();
        const waitMs = getWaitMs(attempts, Date.now());
        if (waitMs > 0) return { outcome: 'wait', waitMs };

        const envelope = await keyStore.loadEnvelope();
        if (envelope == null) throw new Error('No vault exists on this phone');
        try {
          const key = await unwrapVaultKey(password, envelope);
          await keyStore.saveAttempts(NO_ATTEMPTS);
          await open(key);
          return { outcome: 'unlocked' };
        } catch (error) {
          if (!(error instanceof WrongPasswordError)) throw error;
          const failed = recordFailure(attempts, Date.now());
          await keyStore.saveAttempts(failed);
          return { outcome: 'wrong', waitMs: getWaitMs(failed, Date.now()) };
        }
      },

      async unlockWithBiometrics() {
        let key: Uint8Array | null;
        try {
          key = await keyStore.loadBiometricKey();
        } catch {
          return 'cancelled';
        }
        if (key == null) {
          await keyStore.turnOffBiometricUnlock();
          setBiometricsOn(false);
          return 'stale';
        }
        await open(key);
        return 'unlocked';
      },

      async setBiometrics(on) {
        if (on) {
          if (vaultKey.current == null) throw new Error('Unlock the vault before turning on biometrics');
          await keyStore.turnOnBiometricUnlock(vaultKey.current);
        } else {
          await keyStore.turnOffBiometricUnlock();
        }
        setBiometricsOn(on);
      },

      async unlockWithPin(pin) {
        const result = await tryPin(keyStore.pinStore, pin);
        if (result.outcome === 'removed') {
          setPinOn(false);
          return result;
        }
        if (result.outcome === 'wrong') return result;
        await open(result.vaultKey);
        return { outcome: 'unlocked' };
      },

      async setPin(pin) {
        if (vaultKey.current == null) throw new Error('Unlock the vault before setting a PIN');
        await keyStore.savePinEnvelope(await wrapVaultKeyWithPin(vaultKey.current, pin));
        setPinOn(true);
      },

      async removePin() {
        await keyStore.pinStore.clear();
        setPinOn(false);
      },

      async changePassword(currentPassword, newPassword) {
        const envelope = await keyStore.loadEnvelope();
        if (envelope == null) throw new Error('No vault exists on this phone');
        try {
          const key = await unwrapVaultKey(currentPassword, envelope);
          await keyStore.saveEnvelope(await rewrapVaultKey(key, newPassword));
          return true;
        } catch (error) {
          if (error instanceof WrongPasswordError) return false;
          throw error;
        }
      },

      lock,

      async eraseVault() {
        await close();
        try {
          await deleteVaultDatabase();
        } catch (error) {
          // The vault file is still there and still needs its key, so keep the keys and stay locked.
          setStatus('locked');
          throw error;
        }
        await keyStore.clearKeyStore();
        setBiometricsOn(false);
        setPinOn(false);
        setStatus('new');
      },
    }),
    [status, db, biometricsOn, biometricsAvailable, pinOn, open, close, lock],
  );

  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}
