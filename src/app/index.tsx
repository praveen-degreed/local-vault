import { UnlockScreen } from '@/screens/unlock-screen';
import { WelcomeScreen } from '@/screens/welcome-screen';
import { useVault } from '@/vault/session';

/** The front door: welcome when there is no vault, the lock screen when there is one. */
export default function FrontDoor() {
  const { status } = useVault();

  return status === 'locked' ? <UnlockScreen /> : <WelcomeScreen />;
}
