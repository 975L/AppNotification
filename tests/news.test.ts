/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import storage, { storage as disk, stored } from "@c975l/app-core/testing/stubs/async-storage";
import { Platform } from "@c975l/app-core/testing/stubs/react-native";

import { createNews } from "../src/news.ts";
import { background, BackgroundTaskResult } from "../testing/stubs/expo-background-task.ts";
import { notifications } from "../testing/stubs/expo-notifications.ts";
import { registered, runTask } from "../testing/stubs/expo-task-manager.ts";
import { resetPhone } from "./phone.ts";

type Item = { id: string; title: string };

const item = (number: number): Item => ({ id: `item-${number}`, title: `Item ${number}` });
let published: Item[] = [];
let reachable = true;
let duringLoad = async () => {};
let language = "fr";

const news = createNews<Item>({
  name: "new-items",
  load: async () => {
    await duringLoad();
    if (!reachable) {
      throw new Error("Unreachable");
    }

    return published;
  },
  list: () => language,
  announce: (fresh) => ({ title: "New", body: fresh.map((one) => one.title).join(", "), data: { id: fresh[0].id } }),
  channel: () => ({ id: "news", name: "New items" }),
  storage,
});

// What the phone showed, in order
const told = () => notifications.scheduled.map((request) => request.content.body);

beforeEach(() => {
  resetPhone();
  stored.clear();
  disk.broken = false;
  published = [item(1), item(2)];
  reachable = true;
  duringLoad = async () => {};
  language = "fr";
});

test("does nothing until the user turns it on", async () => {
  assert.equal(await news.isOn(), false);
  assert.equal(await news.check(), 0);
  await news.seen(published);
  assert.equal(notifications.asked, 0);
  assert.equal(stored.size, 0);
});

test("tells what was published since, once, in one notification", async () => {
  assert.equal(await news.turnOn(), "on");
  assert.equal(await news.isOn(), true);
  assert.equal(background.interval, 1440);
  assert.equal(await runTask("new-items"), BackgroundTaskResult.Success);
  assert.deepEqual(told(), []);

  published = [item(4), item(3), ...published];
  await runTask("new-items");
  await runTask("new-items");
  assert.deepEqual(told(), ["Item 4, Item 3"]);
  assert.deepEqual(notifications.scheduled[0].trigger, { channelId: "news" });
});

test("shows it at once on an iPhone, which has no channel", async () => {
  Object.assign(Platform, { OS: "ios" });
  await news.turnOn();
  published = [item(3)];
  await news.check();
  assert.equal(notifications.scheduled[0].trigger, null);
});

test("stays off when the user or the phone says no", async () => {
  notifications.answer = false;
  assert.equal(await news.turnOn(), "refused");
  notifications.canAskAgain = false;
  assert.equal(await news.turnOn(), "blocked");
  assert.equal(registered.size, 0);
});

test("stays off when the phone takes no task", async () => {
  background.fails = true;
  assert.equal(await news.turnOn(), "failed");
  assert.equal(await news.isOn(), false);
});

test("stays off when the phone skips the task without a word", async () => {
  background.restricted = true;
  assert.equal(await news.turnOn(), "failed");
  assert.equal(await news.isOn(), false);
});

// Nothing published yet is a list known, not one never read
test("tells the first item of a list empty until then", async () => {
  published = [];
  await news.turnOn();
  language = "en";
  await news.check();
  published = [item(1)];
  await news.check();
  language = "fr";
  await news.check();
  assert.deepEqual(told(), ["Item 1", "Item 1"]);
});

// Nothing to compare with yet: the first list read is remembered, never told
test("turned on without a network, remembers the first list it reads", async () => {
  reachable = false;
  assert.equal(await news.turnOn(), "on");
  assert.equal(await runTask("new-items"), BackgroundTaskResult.Failed);

  reachable = true;
  await news.seen([item(1)]);
  await news.check();
  assert.deepEqual(told(), []);
  published = [...published, item(3)];
  await news.check();
  assert.deepEqual(told(), ["Item 3"]);
});

test("forgets nothing when the site answers less, or not at all", async () => {
  await news.turnOn();
  const everything = published;
  published = [];
  await news.check();
  reachable = false;
  await runTask("new-items");
  reachable = true;
  published = everything;
  await news.check();
  assert.deepEqual(told(), []);
});

test("keeps quiet about what the app already showed", async () => {
  await news.turnOn();
  published = [...published, item(3)];
  await news.seen(published);
  await news.check();
  assert.deepEqual(told(), []);
});

test("keeps quiet once turned off, even while the site answers", async () => {
  await news.turnOn();
  published = [...published, item(3)];
  duringLoad = () => news.turnOff();
  assert.equal(await news.check(), 0);
  assert.deepEqual(told(), []);
  assert.equal(await news.isOn(), false);
  assert.equal(stored.size, 0);
});

test("reads nothing with the notifications switched off in the phone's settings", async () => {
  await news.turnOn();
  notifications.granted = false;
  duringLoad = () => assert.fail("The site was asked");
  assert.equal(await news.check(), 0);
  assert.equal(await news.isOn(), false);
});

test("tells nothing it could not remember, or it would tell it each day", async () => {
  await news.turnOn();
  published = [...published, item(3)];
  disk.broken = true;
  assert.equal(await runTask("new-items"), BackgroundTaskResult.Failed);
  await news.seen(published);
  assert.deepEqual(told(), []);

  disk.broken = false;
  await news.check();
  assert.deepEqual(told(), ["Item 3"]);
});

test("starts again from a kept list it cannot read", async () => {
  await news.turnOn();
  for (const spoilt of ["{", "null", '{"fr":1}', '["item-1"]']) {
    stored.set("news-new-items", spoilt);
    await news.check();
  }
  assert.deepEqual(told(), []);
  assert.deepEqual(JSON.parse(stored.get("news-new-items") ?? ""), { fr: ["item-1", "item-2"] });
});

// Another language is another list, whose first reading is only remembered, the first one still known
test("tells nothing for a language changed, only what follows in it", async () => {
  await news.turnOn();
  const french = published;
  language = "en";
  published = [item(11), item(12)];
  await news.check();
  assert.deepEqual(told(), []);

  published = [...published, item(13)];
  await news.check();
  assert.deepEqual(told(), ["Item 13"]);

  language = "fr";
  published = french;
  await news.check();
  assert.deepEqual(told(), ["Item 13"]);
});

test("tells once an item standing twice in what the site publishes", async () => {
  await news.turnOn();
  published = [...published, item(3), item(3)];
  assert.equal(await news.check(), 1);
  assert.deepEqual(told(), ["Item 3"]);
});

// A language restored late by a phone running the task without any screen is waited for, and an app of one list gives none
test("waits for the list, and does without", async () => {
  const single = createNews<Item>({
    name: "single",
    load: () => Promise.resolve(published),
    announce: () => ({ title: "New", body: "one" }),
    channel: () => ({ id: "news", name: "New items" }),
    storage,
  });
  await single.turnOn();
  published = [...published, item(3)];
  assert.equal(await single.check(), 1);

  const late = createNews<Item>({
    name: "late",
    list: () => new Promise((settled) => setTimeout(() => settled("en"), 5)),
    load: () => Promise.resolve(published),
    announce: () => ({ title: "New", body: "one" }),
    channel: () => ({ id: "news", name: "New items" }),
    storage,
  });
  await late.turnOn();
  assert.deepEqual(Object.keys(JSON.parse(stored.get("news-late") ?? "")), ["en"]);
});
