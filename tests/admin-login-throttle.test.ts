import { beforeEach, describe, expect, it } from 'vitest';
import {
  BASE_PAUSE_MS,
  LOGIN_THROTTLE_KEY,
  clearThrottleState,
  initialThrottleState,
  readThrottleState,
  registerLoginFailure,
  registerLoginSuccess,
  throttleStatus,
  writeThrottleState,
} from '@/features/auth/loginThrottle';

describe('loginThrottle', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('первые четыре неудачи не блокируют, пятая включает паузу 30 секунд', () => {
    let state = initialThrottleState();
    const now = 1_000_000;
    for (let i = 1; i <= 4; i += 1) {
      const outcome = registerLoginFailure(state, now + i);
      state = outcome.state;
      expect(outcome.blocked).toBe(false);
      expect(state.failures).toBe(i);
    }
    const fifth = registerLoginFailure(state, now + 5);
    expect(fifth.blocked).toBe(true);
    expect(fifth.remainingMs).toBe(BASE_PAUSE_MS);
    expect(fifth.state.blockedUntil).toBe(now + 5 + BASE_PAUSE_MS);
    expect(throttleStatus(fifth.state, now + 5 + BASE_PAUSE_MS - 1).blocked).toBe(true);
    expect(throttleStatus(fifth.state, now + 5 + BASE_PAUSE_MS).blocked).toBe(false);
  });

  it('неудача во время паузы не продлевает блокировку и не меняет состояние', () => {
    let state = initialThrottleState();
    for (let i = 0; i < 5; i += 1) state = registerLoginFailure(state, 1000).state;
    const blocked = registerLoginFailure(state, 1500);
    expect(blocked.blocked).toBe(true);
    expect(blocked.state).toEqual(state);
    expect(blocked.remainingMs).toBe(state.blockedUntil - 1500);
  });

  it('следующая серия после паузы удваивает паузу: 60 с, затем 120 с', () => {
    let state = initialThrottleState();
    let now = 0;
    for (let i = 0; i < 5; i += 1) state = registerLoginFailure(state, now).state;
    expect(state.blockedUntil - now).toBe(30_000);

    now = state.blockedUntil;
    for (let i = 0; i < 5; i += 1) state = registerLoginFailure(state, now).state;
    expect(state.lockouts).toBe(2);
    expect(state.blockedUntil - now).toBe(60_000);

    now = state.blockedUntil;
    for (let i = 0; i < 5; i += 1) state = registerLoginFailure(state, now).state;
    expect(state.lockouts).toBe(3);
    expect(state.blockedUntil - now).toBe(120_000);
  });

  it('успешный вход сбрасывает счётчик и уровень пауз', () => {
    let state = initialThrottleState();
    for (let i = 0; i < 5; i += 1) state = registerLoginFailure(state, 1000).state;
    const success = registerLoginSuccess();
    expect(success.state).toEqual(initialThrottleState());
    expect(success.blocked).toBe(false);
    expect(throttleStatus(success.state, 1000).blocked).toBe(false);
  });

  it('состояние сохраняется под ключом forme:login-throttle и устойчиво к мусору', () => {
    const state = { failures: 3, lockouts: 1, blockedUntil: 0 };
    writeThrottleState(state);
    expect(readThrottleState()).toEqual(state);
    expect(localStorage.getItem(LOGIN_THROTTLE_KEY)).not.toBeNull();

    localStorage.setItem(LOGIN_THROTTLE_KEY, '{not json');
    expect(readThrottleState()).toEqual(initialThrottleState());

    localStorage.setItem(LOGIN_THROTTLE_KEY, JSON.stringify({ failures: -5, lockouts: 'x', blockedUntil: null }));
    expect(readThrottleState()).toEqual(initialThrottleState());

    clearThrottleState();
    expect(localStorage.getItem(LOGIN_THROTTLE_KEY)).toBeNull();
  });
});
