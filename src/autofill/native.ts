import { requireOptionalNativeModule } from 'expo';

type AutofillModule = {
  getServiceState(): 'unsupported' | 'off' | 'on';
  getChromeState(): 'missing' | 'off' | 'on';
  /** Opens Android's list of autofill services. */
  openServiceSettings(): Promise<void>;
  openChromeSettings(): Promise<void>;
  /** Hands the login to Android, which fills the boxes, and closes the autofill screen. */
  fill(username: string, password: string): Promise<void>;
  /** Closes the autofill screen without filling anything. */
  cancel(): Promise<void>;
};

/** The Android code in modules/autofill. Null on other platforms. */
export const Autofill = requireOptionalNativeModule<AutofillModule>('LocalVaultAutofill');
