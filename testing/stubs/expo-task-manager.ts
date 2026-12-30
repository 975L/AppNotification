/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

// The tasks the app defined, and those the phone was asked to run
export const tasks = new Map<string, () => Promise<unknown>>();
export const registered = new Set<string>();

// Back to a phone asked for nothing, the tasks defined staying with their module
export function resetTasks() {
  registered.clear();
}

// Runs a task as the phone does, only when it was asked to: what the task answered, or null
export async function runTask(name: string): Promise<unknown> {
  return registered.has(name) ? ((await tasks.get(name)?.()) ?? null) : null;
}

export function defineTask(name: string, task: () => Promise<unknown>) {
  tasks.set(name, task);
}

export async function isTaskRegisteredAsync(name: string) {
  return registered.has(name);
}
