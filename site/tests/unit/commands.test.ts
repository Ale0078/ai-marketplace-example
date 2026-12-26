import { describe, expect, it } from 'vitest';
import { bundleForMe, bundleForTeammate, bundleSettings, installInSession, parseSharedBundle } from '../../src/lib/commands';

const market = 'ai-marketplace-example';

describe('bundle output', () => {
  it('builds the commands for one person', () => {
    expect(bundleForMe(['a-b', 'c'], market)).toBe(
      'claude plugin marketplace add Ale0078/ai-marketplace-example\n' +
      'claude plugin install a-b@ai-marketplace-example\n' +
      'claude plugin install c@ai-marketplace-example',
    );
  });
  it('builds the commands and settings for a team', () => {
    expect(bundleForTeammate(['a-b'], market)).toBe('claude plugin install a-b@ai-marketplace-example --scope project');
    expect(JSON.parse(bundleSettings(['a-b'], market))).toEqual({
      extraKnownMarketplaces: { [market]: { source: { source: 'github', repo: 'Ale0078/ai-marketplace-example' } } },
      enabledPlugins: { 'a-b@ai-marketplace-example': true },
    });
  });
  it('refuses a name that could change the command', () => {
    expect(() => installInSession('a; rm -rf ~', market)).toThrow();
  });
});

it('splits a shared link into known and unknown names', () => {
  expect(parseSharedBundle('a, b,a,,old', ['a', 'b'])).toEqual({ plugins: ['a', 'b'], unknown: ['old'] });
});
