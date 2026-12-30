/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

// The stubs are read as sources in this repository, compiled once installed
const extension = import.meta.url.endsWith(".ts") ? "ts" : "js";

// The native modules this package leans on
const names = ["expo-background-task", "expo-notifications", "expo-task-manager"];

// Their stubs, to spread in AppCore's installStubs() (module name => file URL)
export const stubs: Record<string, string> = Object.fromEntries(
  names.map((name) => [name, new URL(`./stubs/${name}.${extension}`, import.meta.url).href]),
);
