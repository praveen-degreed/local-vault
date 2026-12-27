import * as Clipboard from 'expo-clipboard';

import { copySecret } from './clipboard';

let mockHeld = '';

jest.mock('expo-clipboard', () => ({
  setStringAsync: jest.fn(async (text: string) => {
    mockHeld = text;
  }),
  getStringAsync: jest.fn(async () => mockHeld),
}));

describe('copySecret', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockHeld = '';
  });

  afterEach(() => jest.useRealTimers());

  it('copies the text marked as sensitive', async () => {
    await copySecret('hunter2', 30);

    expect(Clipboard.setStringAsync).toHaveBeenLastCalledWith('hunter2', { android: { isSensitive: true } });
  });

  it('still holds the text just before 30 seconds', async () => {
    await copySecret('hunter2', 30);

    await jest.advanceTimersByTimeAsync(29_000);

    expect(mockHeld).toBe('hunter2');
  });

  it('clears the clipboard after 30 seconds', async () => {
    await copySecret('hunter2', 30);

    await jest.advanceTimersByTimeAsync(30_000);

    expect(mockHeld).toBe('');
  });

  it('leaves the clipboard alone when something else was copied meanwhile', async () => {
    await copySecret('hunter2', 30);
    mockHeld = 'a phone number';

    await jest.advanceTimersByTimeAsync(30_000);

    expect(mockHeld).toBe('a phone number');
  });

  it('uses the number of seconds it is given', async () => {
    await copySecret('hunter2', 15);

    await jest.advanceTimersByTimeAsync(15_000);

    expect(mockHeld).toBe('');
  });

  it('counts 30 seconds from the latest copy', async () => {
    await copySecret('first', 30);
    await jest.advanceTimersByTimeAsync(20_000);
    await copySecret('second', 30);

    await jest.advanceTimersByTimeAsync(15_000);
    expect(mockHeld).toBe('second');

    await jest.advanceTimersByTimeAsync(15_000);
    expect(mockHeld).toBe('');
  });
});
