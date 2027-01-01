import { act, cleanup, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlannerSession, usePlannerSession } from '@/components/PlannerSession';

const mocks = vi.hoisted(() => ({
  user: { id: 'owner-a' } as { id: string } | null,
  broadcast: undefined as (() => void) | undefined,
  status: undefined as ((status: string) => void) | undefined,
  auth: undefined as ((event: string, session: { user: { id: string } } | null) => void) | undefined,
  channel: vi.fn(), removeChannel: vi.fn(), unsubscribe: vi.fn(),
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  auth: {
    getSession: () => Promise.resolve({ data: { session: mocks.user ? { user: mocks.user } : null } }),
    onAuthStateChange: (callback: typeof mocks.auth) => { mocks.auth = callback; return { data: { subscription: { unsubscribe: mocks.unsubscribe } } }; },
  },
  channel: mocks.channel, removeChannel: mocks.removeChannel,
} }));
function Status() { const session = usePlannerSession(); return <p>{session.syncStatus}</p>; }
async function setup() {
  const cache = new QueryClient();
  cache.setQueryData(['planner', 'owner-a', 'week'], { tasks: [] });
  cache.setQueryData(['planner', 'owner-a', 'month'], { tasks: [] });
  cache.setQueryData(['planner', 'owner-b', 'week'], { tasks: [] });
  const invalidation = vi.spyOn(cache, 'invalidateQueries');
  await act(async () => { render(<QueryClientProvider client={cache}><PlannerSession><Status /></PlannerSession></QueryClientProvider>); });
  return { cache, invalidation };
}
beforeEach(() => {
  vi.useFakeTimers(); vi.clearAllMocks(); mocks.user = { id: 'owner-a' };
  mocks.broadcast = undefined; mocks.status = undefined;
  mocks.channel.mockImplementation(() => {
    const channel = {
      on: (_type: string, _filter: unknown, callback: () => void) => { mocks.broadcast = callback; return channel; },
      subscribe: (callback: (status: string) => void) => { mocks.status = callback; return channel; },
    }; return channel;
  });
});
afterEach(() => { cleanup(); vi.useRealTimers(); });
describe('private cross-device planner sync', () => {
  it('joins only the signed-in account topic and refreshes both calendar and planner once per burst', async () => {
    const { cache, invalidation } = await setup();
    expect(mocks.channel).toHaveBeenCalledWith('planner:owner-a', { config: { private: true } });
    act(() => { mocks.status?.('SUBSCRIBED'); mocks.broadcast?.(); mocks.broadcast?.(); mocks.broadcast?.(); vi.advanceTimersByTime(100); });
    expect(screen.getByText('live')).toBeInTheDocument();
    expect(invalidation).toHaveBeenCalledTimes(1);
    expect(cache.getQueryState(['planner', 'owner-a', 'week'])?.isInvalidated).toBe(true);
    expect(cache.getQueryState(['planner', 'owner-a', 'month'])?.isInvalidated).toBe(true);
    expect(cache.getQueryState(['planner', 'owner-b', 'week'])?.isInvalidated).toBe(false);
  });
  it('catches missed changes on reconnect without refetching fresh initial data', async () => {
    const { invalidation } = await setup();
    act(() => { mocks.status?.('SUBSCRIBED'); vi.advanceTimersByTime(100); });
    expect(invalidation).not.toHaveBeenCalled();
    act(() => { mocks.status?.('CHANNEL_ERROR'); mocks.status?.('SUBSCRIBED'); vi.advanceTimersByTime(100); });
    expect(invalidation).toHaveBeenCalledWith({ queryKey: ['planner', 'owner-a'] });
  });
  it('recovers missed changes on focus, online, and a failed live connection', async () => {
    const { invalidation } = await setup();
    act(() => { mocks.status?.('CHANNEL_ERROR'); vi.advanceTimersByTime(30_100); });
    expect(invalidation).toHaveBeenCalledTimes(1);
    act(() => { window.dispatchEvent(new Event('focus')); window.dispatchEvent(new Event('online')); vi.advanceTimersByTime(100); });
    expect(invalidation).toHaveBeenCalledTimes(2);
  });
  it('removes subscriptions and pending refreshes on sign-out', async () => {
    const { invalidation } = await setup();
    const previousBroadcast = mocks.broadcast;
    act(() => { mocks.broadcast?.(); mocks.auth?.('SIGNED_OUT', null); });
    expect(mocks.removeChannel).toHaveBeenCalledTimes(1);
    expect(screen.getByText('local')).toBeInTheDocument();
    act(() => { previousBroadcast?.(); vi.advanceTimersByTime(60_000); window.dispatchEvent(new Event('focus')); });
    expect(invalidation).not.toHaveBeenCalled();
  });
});