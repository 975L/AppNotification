/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { registered, tasks } from "./expo-task-manager.ts";

// The phone as a test sets it: whether it refuses a task, skips it without a word as a simulator does, and the least time asked between two runs, in minutes
export const background = { fails: false, restricted: false, interval: null as number | null };

// Back to a phone taking the tasks
export function resetBackground() {
  Object.assign(background, { fails: false, restricted: false, interval: null });
}

export const BackgroundTaskResult = { Success: 1, Failed: 2 };

// Refuses a task nobody defined, as the phone does
export async function registerTaskAsync(name: string, options: { minimumInterval?: number } = {}) {
  if (background.fails || !tasks.has(name)) {
    throw new Error("Task refused");
  }
  if (background.restricted) {
    return;
  }
  background.interval = options.minimumInterval ?? null;
  registered.add(name);
}

export async function unregisterTaskAsync(name: string) {
  if (background.fails) {
    throw new Error("Task kept");
  }
  registered.delete(name);
}
