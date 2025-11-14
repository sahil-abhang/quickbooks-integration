/**
 * Simple in-memory store for OAuth state values
 * In production, consider using Redis or a database for distributed systems
 */

interface StateEntry {
  state: string;
  expiresAt: number;
}

const stateStore = new Map<string, StateEntry>();

// Clean up expired states every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of stateStore.entries()) {
    if (entry.expiresAt < now) {
      stateStore.delete(key);
    }
  }
}, 5 * 60 * 1000); // 5 minutes

/**
 * Stores an OAuth state value with expiration (10 minutes)
 */
export const storeState = (state: string): void => {
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes
  stateStore.set(state, { state, expiresAt });
};

/**
 * Validates and consumes an OAuth state value
 * Returns true if state is valid, false otherwise
 */
export const validateAndConsumeState = (state: string): boolean => {
  const entry = stateStore.get(state);
  
  if (!entry) {
    return false;
  }

  // Check if expired
  if (entry.expiresAt < Date.now()) {
    stateStore.delete(state);
    return false;
  }

  // Consume the state (one-time use)
  stateStore.delete(state);
  return true;
};

/**
 * Clears all expired states
 */
export const clearExpiredStates = (): void => {
  const now = Date.now();
  for (const [key, entry] of stateStore.entries()) {
    if (entry.expiresAt < now) {
      stateStore.delete(key);
    }
  }
};

