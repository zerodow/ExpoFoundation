import { useSessionStore } from '../session-store';

describe('session store', () => {
  beforeEach(() =>
    useSessionStore.setState({ status: 'unauthenticated', userName: null, backgroundedAt: null }),
  );

  it('walks the sign-in → lock → unlock → sign-out lifecycle', () => {
    const s = useSessionStore.getState();
    s.signIn('demo');
    expect(useSessionStore.getState()).toMatchObject({ status: 'active', userName: 'demo' });

    useSessionStore.getState().lock();
    expect(useSessionStore.getState().status).toBe('locked');

    useSessionStore.getState().unlock();
    expect(useSessionStore.getState().status).toBe('active');

    useSessionStore.getState().signOut();
    expect(useSessionStore.getState()).toMatchObject({ status: 'unauthenticated', userName: null });
  });

  it('lock is a no-op unless the session is active', () => {
    useSessionStore.getState().lock();
    expect(useSessionStore.getState().status).toBe('unauthenticated');
  });

  it('unlock is a no-op unless the session is locked', () => {
    useSessionStore.getState().signIn('demo');
    useSessionStore.getState().unlock();
    expect(useSessionStore.getState().status).toBe('active');
  });
});
