/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import type { ReactTestInstance } from "react-test-renderer";

import { appStateListeners, Linking, openedUrls } from "@c975l/app-core/testing/stubs/react-native";

import type { TurnedOn } from "../src/news.ts";
import { button, createElement, during, render, texts } from "./render.ts";

const { NewsSwitch } = await import("../src/news-switch.tsx");

const words = {
  label: "New items",
  hint: "Once a day at most",
  blocked: "Refused by the phone",
  settings: "Settings",
  failed: "Try again",
};
const colors = { text: "black", muted: "grey", main: "green" };

// The announcements as a test sets them
const phone = { on: false, answer: "on" as TurnedOn, stuck: false };
const news = {
  isOn: async () => phone.on,
  turnOn: async () => {
    phone.on = "on" === phone.answer;

    return phone.answer;
  },
  turnOff: async () => {
    if (phone.stuck) {
      throw new Error("Task kept");
    }
    phone.on = false;
  },
};
const shown = () => render(createElement(NewsSwitch, { news, words, colors }));
const toggle = (root: ReactTestInstance) => root.find((node) => "Switch" === (node.type as unknown));

beforeEach(() => {
  Object.assign(phone, { on: false, answer: "on", stuck: false });
  appStateListeners.clear();
  openedUrls.length = 0;
});

test("is off at first, then follows the user", async () => {
  const { root } = await shown();
  assert.equal(toggle(root).props.value, false);
  assert.equal(toggle(root).props.accessibilityLabel, "New items");

  await during(() => toggle(root).props.onValueChange(true));
  assert.equal(toggle(root).props.value, true);
  await during(() => toggle(root).props.onValueChange(false));
  assert.equal(toggle(root).props.value, false);
  assert.deepEqual(texts(root), ["New items", "Once a day at most"]);
});

test("says nothing more to who just refused", async () => {
  phone.answer = "refused";
  const { root } = await shown();
  await during(() => toggle(root).props.onValueChange(true));
  assert.equal(toggle(root).props.value, false);
  assert.deepEqual(texts(root), ["New items", "Once a day at most"]);
});

test("leads to the settings of a phone that asks no more, and follows what they say", async () => {
  phone.answer = "blocked";
  const { root } = await shown();
  await during(() => toggle(root).props.onValueChange(true));
  assert.ok(texts(root).includes("Refused by the phone"));
  await during(() => button(root, "Settings").props.onPress());
  assert.deepEqual(openedUrls, ["settings:"]);

  phone.on = true;
  await during(() => appStateListeners.forEach((listener) => listener("active")));
  assert.equal(toggle(root).props.value, true);
  assert.ok(!texts(root).includes("Refused by the phone"));
});

test("survives settings that cannot be opened", async (context) => {
  context.mock.method(Linking, "openSettings", () => Promise.reject(new Error("No settings")));
  phone.answer = "blocked";
  const { root } = await shown();
  await during(() => toggle(root).props.onValueChange(true));
  await during(() => button(root, "Settings").props.onPress());
  assert.ok(texts(root).includes("Refused by the phone"));
});

test("says when it could not be turned on or off", async () => {
  phone.answer = "failed";
  const first = await shown();
  await during(() => toggle(first.root).props.onValueChange(true));
  assert.ok(texts(first.root).includes("Try again"));
  assert.equal(first.root.findAll((node) => "alert" === node.props.accessibilityRole).length, 1);

  Object.assign(phone, { on: true, stuck: true });
  const second = await shown();
  await during(() => toggle(second.root).props.onValueChange(false));
  assert.equal(toggle(second.root).props.value, true);
  assert.ok(texts(second.root).includes("Try again"));
});

test("listens no more once gone", async () => {
  const screen = await shown();
  assert.equal(appStateListeners.size, 1);
  await during(() => screen.unmount());
  assert.equal(appStateListeners.size, 0);
});
