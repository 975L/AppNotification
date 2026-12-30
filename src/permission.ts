/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import {
  AndroidImportance,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  type NotificationPermissionsStatus,
} from "expo-notifications";
import { Platform } from "react-native";

// The channel Android files the notifications under, its name shown in the phone's settings
export type Channel = { id: string; name: string };

// What the phone answered: allowed, refused just now, or refused for good, which only its settings undo
export type Permission = "granted" | "refused" | "blocked";

// Whether the phone lets the app notify, without asking anything
export async function isAllowed(): Promise<boolean> {
  return (await getPermissionsAsync()).granted;
}

// Asks whether the app may notify, only when the phone still lets it ask; Android wants its channel before the question, and its name in the language of today
export async function askPermission(channel: Channel): Promise<Permission> {
  if ("android" === Platform.OS) {
    await setNotificationChannelAsync(channel.id, { name: channel.name, importance: AndroidImportance.DEFAULT }).catch(() => null);
  }
  const before = await getPermissionsAsync();
  if (before.granted) {
    return "granted";
  }
  if (!before.canAskAgain) {
    return "blocked";
  }
  const answer: NotificationPermissionsStatus | null = await requestPermissionsAsync().catch(() => null);

  return true === answer?.granted ? "granted" : "refused";
}
