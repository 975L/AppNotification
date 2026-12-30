/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

// The phone's notifications as a test sets them: the permission, the answer to its request, the Expo token, the notification tapped before the app started and those the app showed
export const notifications = {
  granted: false,
  canAskAgain: true,
  answer: true,
  asked: 0,
  channels: [] as string[],
  token: "ExponentPushToken[phone-1]",
  expoReads: 0,
  tokenFails: false,
  last: null as { notification: { request: { content: { data: Record<string, unknown> } } } } | null,
  handler: null as unknown,
  scheduled: [] as { content: { title: string; body: string; data?: Record<string, unknown> }; trigger: unknown }[],
};

// The phone's own token, the Expo one is made from
export type DevicePushToken = { type: string; data: string };

// The listeners the app leaves, called by a test as the phone would
export const tokenListeners = new Set<(token: DevicePushToken) => void>();
export const responseListeners = new Set<(response: unknown) => void>();

// Back to a phone never asked
export function resetNotifications() {
  Object.assign(notifications, { granted: false, canAskAgain: true, answer: true, asked: 0, channels: [], tokenFails: false });
  Object.assign(notifications, { token: "ExponentPushToken[phone-1]", expoReads: 0, last: null, handler: null, scheduled: [] });
  tokenListeners.clear();
  responseListeners.clear();
}

// A notification tapped, as the phone hands it
export function tapped(data: Record<string, unknown>) {
  return { notification: { request: { content: { data } } } };
}

export const AndroidImportance = { DEFAULT: 3 };

export async function getPermissionsAsync() {
  return { granted: notifications.granted, canAskAgain: notifications.canAskAgain };
}

export async function requestPermissionsAsync() {
  notifications.asked += 1;
  notifications.granted = notifications.answer;

  return { granted: notifications.granted, canAskAgain: notifications.canAskAgain };
}

export async function setNotificationChannelAsync(id: string) {
  notifications.channels.push(id);

  return null;
}

// Reads the phone's own token when none is given, which tells the listeners, as the real module does; it stops after ten rounds so a loop fails its test instead of hanging it
export async function getExpoPushTokenAsync(options: { projectId: string; devicePushToken?: DevicePushToken }) {
  notifications.expoReads += 1;
  if (notifications.tokenFails) {
    throw new Error("No token");
  }

  if (undefined === options.devicePushToken && 10 > notifications.expoReads) {
    tokenListeners.forEach((listener) => listener({ type: "fcm", data: "device-1" }));
  }

  return { type: "expo", data: notifications.token };
}

export function setNotificationHandler(handler: unknown) {
  notifications.handler = handler;
}

export function addPushTokenListener(listener: (token: DevicePushToken) => void) {
  tokenListeners.add(listener);

  return { remove: () => tokenListeners.delete(listener) };
}

export function addNotificationResponseReceivedListener(listener: (response: unknown) => void) {
  responseListeners.add(listener);

  return { remove: () => responseListeners.delete(listener) };
}

export function getLastNotificationResponse() {
  return notifications.last;
}

export function clearLastNotificationResponse() {
  notifications.last = null;
}

// A notification the app shows by itself, kept for a test to read it
export async function scheduleNotificationAsync(request: (typeof notifications.scheduled)[number]) {
  notifications.scheduled.push(request);

  return `notification-${notifications.scheduled.length}`;
}
