import { securityEvents } from '../security-events';

describe('security event bus', () => {
  it('fans out events to all subscribers with timestamps', () => {
    const a = jest.fn();
    const b = jest.fn();
    const unsubA = securityEvents.subscribe(a);
    const unsubB = securityEvents.subscribe(b);

    securityEvents.publish('privilegedAccess', 'freerasp:privilegedAccess');

    expect(a).toHaveBeenCalledWith(
      expect.objectContaining({ threat: 'privilegedAccess', detail: 'freerasp:privilegedAccess' }),
    );
    expect(b).toHaveBeenCalledTimes(1);
    expect((a.mock.calls[0]?.[0] as { ts: number }).ts).toBeGreaterThan(0);

    unsubA();
    unsubB();
  });

  it('stops delivery after unsubscribe', () => {
    const listener = jest.fn();
    const unsubscribe = securityEvents.subscribe(listener);
    unsubscribe();

    securityEvents.publish('debug');

    expect(listener).not.toHaveBeenCalled();
    expect(securityEvents.listenerCount()).toBe(0);
  });
});
