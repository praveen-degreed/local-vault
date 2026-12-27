import type { Entry } from './entry';
import { assessVault, describeProblems } from './safety';

function makeEntry(title: string, password: string): Entry {
  return {
    id: title,
    title,
    username: '',
    password,
    website: '',
    notes: '',
    category: 'Home',
    color: '#B5341F',
    icon: null,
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

describe('describeProblems', () => {
  it('says why in plain words', () => {
    expect(describeProblems(['weak'])).toBe('Easy to guess');
    expect(describeProblems(['reused'])).toBe('Used for another entry too');
    expect(describeProblems(['weak', 'reused'])).toBe('Easy to guess and used elsewhere');
  });
});
