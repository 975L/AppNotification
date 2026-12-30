/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { Platform } from "@c975l/app-core/testing/stubs/react-native";

import { resetBackground } from "../testing/stubs/expo-background-task.ts";
import { resetNotifications } from "../testing/stubs/expo-notifications.ts";
import { resetTasks } from "../testing/stubs/expo-task-manager.ts";

// Back to an Android phone never asked for anything
export function resetPhone() {
  Object.assign(Platform, { OS: "android" });
  resetBackground();
  resetNotifications();
  resetTasks();
}

// Lets the promises left on their own settle
export const settle = () => new Promise((resolve) => setImmediate(resolve));
