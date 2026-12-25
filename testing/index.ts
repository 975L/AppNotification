// The stubs are read as sources in this repository, compiled once installed
const extension = import.meta.url.endsWith(".ts") ? "ts" : "js";

// The native modules this package leans on
const names = ["expo-background-task", "expo-notifications", "expo-task-manager"];

// Their stubs, to spread in AppCore's installStubs() (module name => file URL)
export const stubs: Record<string, string> = Object.fromEntries(
  names.map((name) => [name, new URL(`./stubs/${name}.${extension}`, import.meta.url).href]),
);
