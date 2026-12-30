/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { addPushTokenListener, type DevicePushToken, getExpoPushTokenAsync } from "expo-notifications";

import { askPermission, type Channel, isAllowed } from "./permission.ts";
import { type Opening, watchNotifications } from "./watch.ts";

type Options = {
  // The project of the app at Expo, null in a build that has none
  projectId: () => string | null | undefined;
  // The channel of Android, in the language of the app
  channel: () => Channel;
  // Whether this phone may be told of something now: an account connected, for instance
  canSend?: () => Promise<boolean>;
  // Hands the token to the site, telling whether it took it
  send: (token: string) => Promise<boolean>;
  // Has the site forget the token
  forget: (token: string) => Promise<unknown>;
};

export type Push = ReturnType<typeof createPush>;

// The notifications sent by the site: the token of this phone handed to it once allowed, handed again when it changes, and taken back
export function createPush({ projectId, channel, canSend = () => Promise.resolve(true), send, forget }: Options) {
  // The token handed to the site, kept to take that one back
  let handed: string | null = null;

  // The phone's push token, permitted or not, null if unavailable, made from a given device token since asking for it wakes the listener
  const readToken = async (devicePushToken?: DevicePushToken): Promise<string | null> => {
    try {
      return (await getExpoPushTokenAsync({ projectId: projectId() ?? undefined, devicePushToken })).data;
    } catch {
      return null;
    }
  };

  // Hands the token to the site, never before the app and the phone allow it, telling whether it was taken
  const sendToken = async (device?: DevicePushToken): Promise<boolean> => {
    if (!(await canSend().catch(() => false)) || !(await isAllowed())) {
      return false;
    }
    const token = await readToken(device);
    if (null === token) {
      return false;
    }

    // Woken by the phone for a token the site already holds
    if (undefined !== device && token === handed) {
      return true;
    }
    if (!(await send(token).catch(() => false))) {
      return false;
    }
    handed = token;

    return true;
  };

  return {
    send: () => sendToken(),

    // Asks whether the app may notify, then hands the token: at a moment the user understands, never at a cold start
    async ask(): Promise<boolean> {
      await askPermission(channel());

      return sendToken();
    },

    // Takes the token back, notifications switched off since included: before signing out, while the site still knows the account
    async forget(): Promise<void> {
      const token = handed ?? (await readToken());
      if (null === token) {
        return;
      }
      await forget(token).catch(() => null);
      handed = null;
    },

    // Follows the notifications while the app runs, and hands the token again when it changes. Gives what stops it
    watch(onOpen: Opening): () => void {
      // Only one already handed is replaced: reading the token wakes the listener too, even to take it back
      const tokens = addPushTokenListener((device) => {
        if (null !== handed) {
          sendToken(device).catch(() => null);
        }
      });
      const stop = watchNotifications(onOpen);

      return () => {
        tokens.remove();
        stop();
      };
    },
  };
}
