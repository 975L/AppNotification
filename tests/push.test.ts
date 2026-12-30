/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { createPush } from "../src/push.ts";
import { notifications, responseListeners, tapped, tokenListeners } from "../testing/stubs/expo-notifications.ts";
import { resetPhone, settle } from "./phone.ts";

const phone = "ExponentPushToken[phone-1]";
let sent: string[] = [];
let forgotten: string[] = [];

// The push of an app, its site taking every token
const push = (more: object = {}) =>
  createPush({
    projectId: () => "project-1",
    channel: () => ({ id: "default", name: "Reminders" }),
    send: async (token) => 0 < sent.push(token),
    forget: async (token) => forgotten.push(token),
    ...more,
  });

beforeEach(() => {
  resetPhone();
  sent = [];
  forgotten = [];
});

test("hands the token once allowed, and takes it back", async () => {
  const site = push();
  assert.equal(await site.send(), false);
  assert.equal(notifications.asked, 0);

  assert.equal(await site.ask(), true);
  assert.deepEqual(sent, [phone]);
  await site.forget();
  assert.deepEqual(forgotten, [phone]);
});

test("hands nothing the app, the phone or the site refuses", async () => {
  notifications.granted = true;
  assert.equal(await push({ canSend: async () => false }).send(), false);
  assert.equal(await push({ canSend: () => Promise.reject(new Error("Keystore closed")) }).send(), false);
  assert.deepEqual(sent, []);
  assert.equal(await push({ send: async () => false }).send(), false);
  assert.equal(await push({ send: () => Promise.reject(new Error("Unreachable")) }).send(), false);

  notifications.tokenFails = true;
  assert.equal(await push({ projectId: () => null }).send(), false);
  assert.deepEqual(sent, []);
});

test("takes back a token handed before a restart, notifications switched off since", async () => {
  await push().forget();
  assert.deepEqual(forgotten, [phone]);

  await push({ forget: () => Promise.reject(new Error("Unreachable")) }).forget();
  notifications.tokenFails = true;
  await push().forget();
  assert.equal(forgotten.length, 1);
});

// Reading the token to take it back wakes the listener, which must not hand it again
test("hands nothing while it takes the token back", async () => {
  notifications.granted = true;
  const site = push();
  site.watch(() => {});
  await site.forget();
  await settle();

  assert.deepEqual(forgotten, [phone]);
  assert.deepEqual(sent, []);
});

// Asking the phone for its token wakes the listener, which must not ask again
test("hands a token that changed without a loop, and opens what is tapped", async () => {
  notifications.granted = true;
  const site = push();
  const opened: unknown[] = [];
  const stop = site.watch((data) => void opened.push(data));
  await site.send();
  [...responseListeners][0](tapped({ id: "item-1" }));
  await settle();

  assert.deepEqual(sent, [phone]);

  notifications.token = "ExponentPushToken[phone-2]";
  tokenListeners.forEach((listener) => listener({ type: "fcm", data: "device-2" }));
  await settle();
  assert.deepEqual(sent, [phone, "ExponentPushToken[phone-2]"]);
  assert.equal(notifications.expoReads, 2);
  assert.deepEqual(opened, [{ id: "item-1" }]);
  stop();
  assert.equal(tokenListeners.size + responseListeners.size, 0);
});
