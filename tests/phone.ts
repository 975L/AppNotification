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
