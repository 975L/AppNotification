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
