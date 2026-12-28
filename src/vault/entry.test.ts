import { tidyExtras } from './entry';

describe('tidyExtras', () => {
  it('trims the name of a password and leaves the password exactly as typed', () => {
    expect(tidyExtras([{ name: ' Profile password ', value: ' a b ', secret: true }])).toEqual([
      { name: 'Profile password', value: ' a b ', secret: true },
    ]);
  });

  it('trims a detail, so no stray space is copied with a number', () => {
    expect(tidyExtras([{ name: 'Customer ID', value: ' 0012 ', secret: false }])).toEqual([
      { name: 'Customer ID', value: '0012', secret: false },
    ]);
  });

  it('drops ones without a value', () => {
    expect(tidyExtras([{ name: 'PIN', value: '', secret: true }])).toEqual([]);
  });

  it('names unnamed ones by what they are', () => {
    expect(
      tidyExtras([
        { name: '  ', value: 'x', secret: true },
        { name: '', value: 'y', secret: false },
      ]).map((extra) => extra.name),
    ).toEqual(['Other password', 'Other detail']);
  });
});
