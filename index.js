// The app itself. This import has to stay first.
import 'expo-router/entry';

import { AppRegistry, Platform } from 'react-native';

import { AutofillApp } from './src/autofill/autofill-app';

// The screen Android opens over another app to fill in a login (modules/autofill, AutofillActivity).
if (Platform.OS === 'android') AppRegistry.registerComponent('autofill', () => AutofillApp);
