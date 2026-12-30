/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { BackgroundTaskResult, registerTaskAsync, unregisterTaskAsync } from "expo-background-task";
import { scheduleNotificationAsync } from "expo-notifications";
import { defineTask, isTaskRegisteredAsync } from "expo-task-manager";
import { Platform } from "react-native";

import { askPermission, type Channel, isAllowed } from "./permission.ts";

// What the site publishes, known by an id that never changes
export type NewsItem = { id: string };

// The words of the notification, and what the app gets back when it is tapped
export type Announcement = { title: string; body: string; data?: Record<string, unknown> };

// Where the ids already known are kept: AsyncStorage as it is
export type NewsStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<unknown>;
  removeItem: (key: string) => Promise<unknown>;
};

// How turning the announcements on ended: on, refused or blocked by the user, or failed
export type TurnedOn = "on" | "refused" | "blocked" | "failed";

type Options<T extends NewsItem> = {
  // The name of the task in the phone, which never changes from a version to the next
  name: string;
  // What the site publishes to everyone, read without the account, and with a timeout; it throws when the site cannot be reached
  load: () => Promise<T[]>;
  // The list read now, where each language has its own items: a list never read before is only remembered
  list?: () => string | Promise<string>;
  // What to say of the items nobody saw yet, at least one
  announce: (fresh: T[]) => Announcement | Promise<Announcement>;
  // The channel of Android, in the language of the app
  channel: () => Channel | Promise<Channel>;
  storage: NewsStorage;
  // The least time between two looks, in minutes: the phone chooses the moment
  interval?: number;
};

export type News<T extends NewsItem = NewsItem> = ReturnType<typeof createNews<T>>;

// The ids known in each list
type Known = Map<string, string[]>;

// The ids kept on the phone, list by list, what cannot be read left aside
function parseKnown(kept: string | null): Known {
  try {
    const lists: unknown = JSON.parse(kept ?? "null");
    const entries = Object.entries(lists ?? {}) as [string, unknown][];

    return new Map(entries.flatMap(([list, ids]) => (Array.isArray(ids) ? [[list, ids.filter((id) => "string" === typeof id)]] : [])));
  } catch {
    return new Map();
  }
}

// Checks the site about once a day for new content, sending nothing, off by default, created at module top level to run headless
export function createNews<T extends NewsItem>(options: Options<T>) {
  const { name, load, list = () => "all", announce, channel, storage, interval = 24 * 60 } = options;
  const key = `news-${name}`;

  // What reads then writes the ids goes one after the other, or a list shown while the phone looks would be lost
  let turn: Promise<unknown> = Promise.resolve();
  const inTurn = <R>(work: () => Promise<R>): Promise<R> => {
    const result = turn.then(work);
    turn = result.catch(() => null);

    return result;
  };

  // The task registered is the choice of the user, kept by the phone; one that has no tasks has none registered
  const isRegistered = () => isTaskRegisteredAsync(name).catch(() => false);

  // Whether the announcements reach the user: turned on, and still allowed in the settings of the phone
  const isOn = async (): Promise<boolean> => (await isRegistered()) && (await isAllowed());

  // Adds these items to those known in their list, never taking one away: an item hidden then shown again is not new. A list read empty is known too
  const remember = async (known: Known, from: string, items: T[]): Promise<void> => {
    const before = known.get(from);
    const ids = [...new Set([...(before ?? []), ...items.map((item) => item.id)])];
    if (undefined === before || ids.length > before.length) {
      await storage.setItem(key, JSON.stringify(Object.fromEntries(new Map(known).set(from, ids))));
    }
  };

  // Looks for what is new and tells it, once at most: the items are known before they are told. The first list read is only remembered
  const check = async (): Promise<number> => {
    if (!(await isOn())) {
      return 0;
    }
    const from = await list();
    const items = await load();
    const fresh = await inTurn(async () => {
      // Turned off while the site was answering
      if (!(await isRegistered())) {
        return [];
      }
      const known = parseKnown(await storage.getItem(key));
      const before = known.get(from);
      await remember(known, from, items);

      // One item may stand twice in what the site publishes
      return undefined === before
        ? []
        : [...new Map(items.map((item) => [item.id, item])).values()].filter((item) => !before.includes(item.id));
    });
    if (0 < fresh.length) {
      const content = await announce(fresh);
      const { id } = await channel();
      await scheduleNotificationAsync({ content, trigger: "android" === Platform.OS ? { channelId: id } : null });
    }

    return fresh.length;
  };

  defineTask(name, async () => {
    try {
      await check();

      return BackgroundTaskResult.Success;
    } catch {
      return BackgroundTaskResult.Failed;
    }
  });

  return {
    check,
    isOn,

    // Turned on by the user: the phone asks its question, then what is published today is known, so only what follows is told
    async turnOn(): Promise<TurnedOn> {
      const permission = await askPermission(await channel());
      if ("granted" !== permission) {
        return permission;
      }
      const from = await list();
      // Out of reach of the site, the first look will remember the list
      const items = await load().catch(() => null);

      return inTurn(async () => {
        try {
          await storage.removeItem(key);
          if (null !== items) {
            await remember(new Map(), from, items);
          }
          await registerTaskAsync(name, { minimumInterval: interval });

          // A phone without background tasks, a simulator for instance, skips it without a word
          return (await isRegistered()) ? "on" : "failed";
        } catch {
          return "failed";
        }
      });
    },

    // Turned off by the user: the phone looks no more, and forgets what it knew
    turnOff(): Promise<void> {
      return inTurn(async () => {
        if (await isRegistered()) {
          await unregisterTaskAsync(name);
        }
        await storage.removeItem(key).catch(() => null);
      });
    },

    // Tells what the app just showed, so it is not announced afterwards; without a list to compare with, the next look remembers it whole
    seen(items: T[]): Promise<void> {
      return inTurn(async () => {
        const from = await list();
        if (!(await isRegistered())) {
          return;
        }
        const known = parseKnown(await storage.getItem(key));
        if (known.has(from)) {
          await remember(known, from, items);
        }
      }).catch(() => undefined);
    },
  };
}
