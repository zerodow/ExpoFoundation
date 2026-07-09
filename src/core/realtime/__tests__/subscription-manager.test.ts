import { createSubscriptionManager } from '../subscription-manager';

function makeSourceSpy() {
  return { subscribe: jest.fn(), unsubscribe: jest.fn() };
}

describe('subscription manager', () => {
  it('subscribes upstream only on the first reference', () => {
    const source = makeSourceSpy();
    const manager = createSubscriptionManager(source);

    manager.subscribe(['FPT']);
    manager.subscribe(['FPT']);

    expect(source.subscribe).toHaveBeenCalledTimes(1);
    expect(source.subscribe).toHaveBeenCalledWith(['FPT']);
  });

  it('unsubscribes upstream only when the last reference releases', () => {
    const source = makeSourceSpy();
    const manager = createSubscriptionManager(source);

    manager.subscribe(['FPT']);
    manager.subscribe(['FPT']);
    manager.unsubscribe(['FPT']);
    expect(source.unsubscribe).not.toHaveBeenCalled();

    manager.unsubscribe(['FPT']);
    expect(source.unsubscribe).toHaveBeenCalledWith(['FPT']);
  });

  it('batches fresh tickers into one upstream call', () => {
    const source = makeSourceSpy();
    const manager = createSubscriptionManager(source);

    manager.subscribe(['FPT', 'HPG', 'VNM']);

    expect(source.subscribe).toHaveBeenCalledTimes(1);
    expect(source.subscribe).toHaveBeenCalledWith(['FPT', 'HPG', 'VNM']);
  });

  it('ignores unsubscribe for unknown tickers', () => {
    const source = makeSourceSpy();
    const manager = createSubscriptionManager(source);

    manager.unsubscribe(['GAS']);

    expect(source.unsubscribe).not.toHaveBeenCalled();
  });

  it('replays the full active set on resubscribeAll', () => {
    const source = makeSourceSpy();
    const manager = createSubscriptionManager(source);

    manager.subscribe(['FPT', 'HPG']);
    manager.subscribe(['HPG']); // refcount 2 — still one entry in the set
    source.subscribe.mockClear();

    manager.resubscribeAll();

    expect(source.subscribe).toHaveBeenCalledWith(['FPT', 'HPG']);
  });

  it('does nothing on resubscribeAll with no active tickers', () => {
    const source = makeSourceSpy();
    const manager = createSubscriptionManager(source);

    manager.resubscribeAll();

    expect(source.subscribe).not.toHaveBeenCalled();
  });
});
