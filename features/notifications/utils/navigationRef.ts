import { createNavigationContainerRef } from '@react-navigation/native';

// The ref is created here so it can be imported anywhere — including
// notification handlers that run outside the React component tree.
export const navigationRef = createNavigationContainerRef();

/**
 * Navigate to a screen from anywhere in the app, including
 * notification handlers and cold-launch effects.
 *
 * Safely no-ops if the navigator is not yet ready.
 */
export function navigate(screen: string, params?: Record<string, unknown>) {
  if (navigationRef.isReady()) {
    // @ts-ignore — params shape is validated by the caller
    navigationRef.navigate(screen, params);
  }
}
