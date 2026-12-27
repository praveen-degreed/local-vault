import { bytesToHex } from '@noble/hashes/utils.js';

import { createVaultKey, unwrapVaultKey, wrapVaultKeyWithPin, type Envelope } from '@/crypto/envelope';

import { findPinProblem, PIN_TRIES, tryPin, type PinStore } from './pin';

jest.mock('@/crypto/random', () => ({
  randomBytes: (length: number) => new Uint8Array(jest.requireActual('node:crypto').randomBytes(length)),
}));

// The app runs scrypt in native code. Tests use the reference implementation with the same contract.
jest.mock('@/crypto/scrypt', () => ({
  scrypt: async (password: Uint8Array, salt: Uint8Array, params: { N: number; r: number; p: number }, length: number) =>
    jest.requireActual('@noble/hashes/scrypt.js').scrypt(password, salt, { ...params, dkLen: length }),
}));

const PASSWORD = 'purple tiger window candle';
const PIN = '482915';
const WRONG_PIN = '482916';

/** An in-memory stand-in for the phone's protected storage. */
function makeStore(envelope: Envelope | null) {
  const state = { envelope, failures: 0 };
  const store: PinStore = {
    loadEnvelope: async () => state.envelope,
    loadFailures: async () => state.failures,
    saveFailures: async (failures) => {
      state.failures = failures;
    },
    clear: async () => {
      state.envelope = null;
      state.failures = 0;
    },
  };
  return { store, state };
}

async function makeVaultWithPin() {
  const { vaultKey, envelope } = await createVaultKey(PASSWORD);
  const pinned = makeStore(await wrapVaultKeyWithPin(vaultKey, PIN));
  return { vaultKey, envelope, ...pinned };
}

describe('choosing a PIN', () => {
  it.each(['482915', '90317264'])('accepts %s', (pin) => {
    expect(findPinProblem(pin)).toBeNull();
  });

  it.each([
    ['too short', '48291'],
    ['too long', '482915736'],
    ['letters', '4829a5'],
    ['one digit repeated', '777777'],
    ['digits counting up', '123456'],
    ['digits counting down', '987654'],
  ])('refuses a PIN that is %s', (_why, pin) => {
    expect(findPinProblem(pin)).not.toBeNull();
  });
});

describe('unlocking with a PIN', () => {
  it('returns the same vault key the master password opens', async () => {
    const { vaultKey, envelope, store } = await makeVaultWithPin();

    const result = await tryPin(store, PIN);

    expect(result.outcome).toBe('unlocked');
    if (result.outcome !== 'unlocked') return;
    expect(bytesToHex(result.vaultKey)).toBe(bytesToHex(vaultKey));
    expect(bytesToHex(await unwrapVaultKey(PASSWORD, envelope))).toBe(bytesToHex(vaultKey));
  });

  it('counts down the tries left on wrong PINs', async () => {
    const { store } = await makeVaultWithPin();

    expect(await tryPin(store, WRONG_PIN)).toEqual({ outcome: 'wrong', triesLeft: PIN_TRIES - 1 });
    expect(await tryPin(store, WRONG_PIN)).toEqual({ outcome: 'wrong', triesLeft: PIN_TRIES - 2 });
  });

  it('gives all the tries back after the right PIN', async () => {
    const { store, state } = await makeVaultWithPin();
    await tryPin(store, WRONG_PIN);
    await tryPin(store, WRONG_PIN);

    await tryPin(store, PIN);

    expect(state.failures).toBe(0);
    expect(await tryPin(store, WRONG_PIN)).toEqual({ outcome: 'wrong', triesLeft: PIN_TRIES - 1 });
  });

  it('removes the PIN on the last wrong try, and the right PIN no longer works', async () => {
    const { store, state } = await makeVaultWithPin();
    for (let i = 1; i < PIN_TRIES; i++) await tryPin(store, WRONG_PIN);

    expect(await tryPin(store, WRONG_PIN)).toEqual({ outcome: 'removed' });

    expect(state.envelope).toBeNull();
    expect(await tryPin(store, PIN)).toEqual({ outcome: 'removed' });
  });

  it('leaves the master password working after the PIN is removed', async () => {
    const { vaultKey, envelope, store } = await makeVaultWithPin();
    for (let i = 0; i < PIN_TRIES; i++) await tryPin(store, WRONG_PIN);

    expect(bytesToHex(await unwrapVaultKey(PASSWORD, envelope))).toBe(bytesToHex(vaultKey));
  });

  it('counts a try before checking it, so a check cut short still costs a try', async () => {
    const { store, state } = await makeVaultWithPin();
    // Stands in for the app being closed mid-check: the check itself blows up.
    state.envelope = { ...state.envelope!, version: 2 as 1 };

    await expect(tryPin(store, PIN)).rejects.toThrow();

    expect(state.failures).toBe(1);
  });

  it('does not accept the master password as a PIN', async () => {
    const { store } = await makeVaultWithPin();

    expect((await tryPin(store, PASSWORD)).outcome).toBe('wrong');
  });

  it('answers "removed" when no PIN is set', async () => {
    const { store } = makeStore(null);

    expect(await tryPin(store, PIN)).toEqual({ outcome: 'removed' });
  });

  it('removes the PIN when the saved count is already past the limit', async () => {
    const { store, state } = await makeVaultWithPin();
    state.failures = PIN_TRIES;

    expect(await tryPin(store, PIN)).toEqual({ outcome: 'removed' });
    expect(state.envelope).toBeNull();
  });
});
