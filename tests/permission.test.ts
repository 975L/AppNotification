/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { Platform } from "@c975l/app-core/testing/stubs/react-native";

import { askPermission, isAllowed } from "../src/permission.ts";
import { notifications } from "../testing/stubs/expo-notifications.ts";
import { resetPhone } from "./phone.ts";

const channel = { id: "default", name: "News" };

beforeEach(resetPhone);

test("asks once, Android's channel made first", async () => {
  assert.equal(await askPermission(channel), "granted");
  assert.deepEqual(notifications.channels, ["default"]);
  assert.equal(await isAllowed(), true);

  assert.equal(await askPermission(channel), "granted");
  assert.equal(notifications.asked, 1);
});

test("makes no channel on an iPhone", async () => {
  Object.assign(Platform, { OS: "ios" });
  assert.equal(await askPermission(channel), "granted");
  assert.deepEqual(notifications.channels, []);
});

test("tells a refusal from a phone that asks no more", async () => {
  notifications.answer = false;
  assert.equal(await askPermission(channel), "refused");
  assert.equal(await isAllowed(), false);

  notifications.canAskAgain = false;
  assert.equal(await askPermission(channel), "blocked");
  assert.equal(notifications.asked, 1);
});
