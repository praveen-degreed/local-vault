import { scrypt as nativeScrypt } from 'react-native-quick-crypto';

type Params = { N: number; r: number; p: number };

/**
 * scrypt run in native code off the JavaScript thread. A pure JavaScript scrypt at this cost
 * took about 20 seconds on the emulator, which is why this is native.
 */
export function scrypt(password: Uint8Array, salt: Uint8Array, params: Params, keyLength: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    nativeScrypt(password, salt, keyLength, { ...params, maxmem: 256 * params.N * params.r }, (error, key) => {
      if (error || key == null) reject(error ?? new Error('scrypt returned no key'));
      else resolve(new Uint8Array(key));
    });
  });
}
