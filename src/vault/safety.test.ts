import type { Entry, ExtraField } from './entry';
import { assessVault, describeProblems } from './safety';

function makeEntry(title: string, password: string, extras: ExtraField[] = []): Entry {
  return {
    id: title,
    title,
    username: '',
    password,
    extras,
    website: '',
    notes: '',
    category: 'Home',
    color: '#B5341F',
    icon: null,
    history: [],
  apps: [],
    createdAt: 0,
    updatedAt: 0,
  };
}

const STRONG_A = 'Sunny-Lake-48!rT';
const STRONG_B = 'kV7#mQz2&pLw9xTr';

describe('assessVault', () => {
  it('has no score for an empty vault', () => {
    expect(assessVault([])).toEqual({ score: null, toFix: [] });
  });

  it('scores 100 when every password is strong and used once', () => {
    expect(assessVault([makeEntry('Gmail', STRONG_A), makeEntry('Slack', STRONG_B)])).toEqual({
      score: 100,
      toFix: [],
    });
  });

  it('flags a weak password', () => {
    const report = assessVault([makeEntry('Gmail', STRONG_A), makeEntry('Bank', 'hdfc1234')]);

    expect(report.score).toBe(50);
    expect(report.toFix.map((item) => [item.entry.title, item.problems])).toEqual([['Bank', ['weak']]]);
  });

  it('flags every entry that shares a password, even a strong one', () => {
    const report = assessVault([
      makeEntry('Gmail', STRONG_A),
      makeEntry('Slack', STRONG_A),
      makeEntry('Netflix', STRONG_B),
    ]);

    expect(report.score).toBe(33);
    expect(report.toFix.map((item) => [item.entry.title, item.problems])).toEqual([
      ['Gmail', ['reused']],
      ['Slack', ['reused']],
    ]);
  });

  it('reports both problems for a weak password used twice, and scores 0', () => {
    const report = assessVault([makeEntry('A', 'admin123'), makeEntry('B', 'admin123')]);

    expect(report.score).toBe(0);
    expect(report.toFix.map((item) => item.problems)).toEqual([
      ['weak', 'reused'],
      ['weak', 'reused'],
    ]);
  });

  it('treats passwords that differ only in capital letters as different', () => {
    expect(assessVault([makeEntry('A', STRONG_A), makeEntry('B', STRONG_A.toLowerCase())]).toFix).toEqual([]);
  });

  it('lists weak passwords before reused ones, then alphabetically', () => {
    const report = assessVault([
      makeEntry('Zoom', STRONG_A),
      makeEntry('Apple', STRONG_A),
      makeEntry('Wifi', 'password1'),
    ]);

    expect(report.toFix.map((item) => item.entry.title)).toEqual(['Wifi', 'Apple', 'Zoom']);
  });
});

describe('extra passwords in the safety score', () => {
  it('flags a weak one and says which it is', () => {
    const [item] = assessVault([makeEntry('Bank', STRONG_A, [{ name: 'Profile password', value: 'hdfc1234', secret: true }])]).toFix;

    expect(item.problems).toEqual(['weak']);
    expect(item.names).toEqual(['Profile password']);
  });

  it('flags one that repeats the main password of the same entry', () => {
    const [item] = assessVault([makeEntry('Bank', STRONG_A, [{ name: 'Transaction password', value: STRONG_A, secret: true }])]).toFix;

    expect(item.problems).toEqual(['reused']);
    expect(item.names).toEqual(['Password', 'Transaction password']);
  });

  it('does not flag a PIN, even when two banks use the same one', () => {
    const pin = [{ name: 'PIN', value: '4829', secret: true }];

    expect(assessVault([makeEntry('A', STRONG_A, pin), makeEntry('B', STRONG_B, pin)])).toEqual({
      score: 100,
      toFix: [],
    });
  });

  it('does not judge details that are not secret', () => {
    const detail = [{ name: 'Customer ID', value: 'admin123', secret: false }];

    expect(assessVault([makeEntry('A', STRONG_A, detail), makeEntry('B', STRONG_B, detail)]).toFix).toEqual([]);
  });

  it('still flags a main password made only of digits', () => {
    expect(assessVault([makeEntry('Bank', '482915')]).toFix).toHaveLength(1);
  });
});

describe('describeProblems', () => {
  it('says why in plain words', () => {
    expect(describeProblems(['weak'])).toBe('Easy to guess');
    expect(describeProblems(['reused'])).toBe('Used more than once');
    expect(describeProblems(['weak', 'reused'])).toBe('Easy to guess and used more than once');
  });
});
