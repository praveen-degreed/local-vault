type Params = { N: number; r: number; p: number };

/**
 * scrypt run in native code off the JavaScript thread. A pure JavaScript scrypt at this cost
 * took about 20 seconds on the emulator, which is why this is native.
 */
export function scrypt(password: Uint8Array, salt: Uint8Array, params: Params, keyLength: number): Promise<Uint8Array> {
  // Loaded on first use: the native module exists only inside the app, not where routes are listed at build time.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { scrypt: nativeScrypt } = require('react-native-quick-crypto') as typeof import('react-native-quick-crypto');
  return new Promise((resolve, reject) => {
    nativeScrypt(password, salt, keyLength, { ...params, maxmem: 256 * params.N * params.r }, (error, key) => {
      if (error || key == null) reject(error ?? new Error('scrypt returned no key'));
      else resolve(new Uint8Array(key));
    });
  });
}
