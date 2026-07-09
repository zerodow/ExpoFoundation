import { actionForThreat } from '../threat-policy';

describe('threat policy matrix', () => {
  it('blocks critical threats in production', () => {
    expect(actionForThreat('privilegedAccess', false)).toBe('block');
    expect(actionForThreat('appIntegrity', false)).toBe('block');
    expect(actionForThreat('hooks', false)).toBe('block');
  });

  it('downgrades to warn in dev so development stays possible', () => {
    expect(actionForThreat('privilegedAccess', true)).toBe('warn');
    expect(actionForThreat('appIntegrity', true)).toBe('warn');
    expect(actionForThreat('simulator', true)).toBe('allow');
    expect(actionForThreat('debug', true)).toBe('allow');
  });

  it('warns on medium-signal threats in production', () => {
    expect(actionForThreat('unofficialStore', false)).toBe('warn');
    expect(actionForThreat('screenRecording', false)).toBe('warn');
  });

  it('never blocks screenshots (handled by FLAG_SECURE, not policy)', () => {
    expect(actionForThreat('screenshot', false)).toBe('allow');
    expect(actionForThreat('screenshot', true)).toBe('allow');
  });
});
