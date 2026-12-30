/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import {
  addNotificationResponseReceivedListener,
  clearLastNotificationResponse,
  getLastNotificationResponse,
  type NotificationResponse,
  setNotificationHandler,
} from "expo-notifications";

// What the app does of the data of a notification tapped, which it checks before opening anything
export type Opening = (data: unknown) => void | Promise<void>;

// Follows the notifications while the app runs: shown even with the app open, a tap handed to the app, the one that started it included. Gives what stops it
export function watchNotifications(onOpen: Opening): () => void {
  setNotificationHandler({
    handleNotification: () =>
      Promise.resolve({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });

  // Cleared, or the phone would hand it again the next time it is followed; a tap that leads nowhere leaves the app on its first screen
  const open = async (response: NotificationResponse) => {
    clearLastNotificationResponse();
    try {
      await onOpen(response.notification.request.content.data);
    } catch {
      // Nothing to open
    }
  };
  const taps = addNotificationResponseReceivedListener((response) => void open(response));

  // The tap that started the app
  const last = getLastNotificationResponse();
  if (null !== last) {
    void open(last);
  }

  return () => {
    taps.remove();
  };
}
