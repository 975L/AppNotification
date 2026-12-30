/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { watchNotifications } from "../src/watch.ts";
import { notifications, responseListeners, tapped } from "../testing/stubs/expo-notifications.ts";
import { resetPhone, settle } from "./phone.ts";

beforeEach(resetPhone);

test("hands over the tap that started the app once, then each tap, until it is stopped", async () => {
  notifications.last = tapped({ id: "item-1" });
  const opened: unknown[] = [];
  const stop = watchNotifications((data) => void opened.push(data));
  [...responseListeners][0](tapped({ id: "item-2" }));
  await settle();

  assert.deepEqual(opened, [{ id: "item-1" }, { id: "item-2" }]);
  assert.equal(notifications.last, null);
  stop();
  assert.equal(responseListeners.size, 0);
});

// The phone keeps the last tap, whichever it is: a root layout shown again would open it twice
test("opens a tap once, even followed again afterwards", async () => {
  const opened: unknown[] = [];
  const stop = watchNotifications((data) => void opened.push(data));
  notifications.last = tapped({ id: "item-1" });
  [...responseListeners][0](notifications.last);
  stop();
  watchNotifications((data) => void opened.push(data));
  await settle();

  assert.deepEqual(opened, [{ id: "item-1" }]);
});

test("shows a notification with the app open", async () => {
  watchNotifications(() => {});
  const { handleNotification } = notifications.handler as { handleNotification: () => Promise<object> };

  assert.deepEqual(await handleNotification(), {
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  });
});

test("survives an app that cannot open what was tapped", async () => {
  watchNotifications(() => {
    throw new Error("Unknown item");
  });
  [...responseListeners][0](tapped({}));
  await settle();
});
