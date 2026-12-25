---
name: c975l-app-notification
description: "Use this skill when an Expo / React Native app that installs @c975l/app-notification notifies its user. Covers the new contents of a site found by the phone itself in the background, the switch asking the user, the taps, the notifications sent by a site with their token, the consent and what to declare to the stores, and the stubs for the tests. Trigger on any import of @c975l/app-notification, or before writing a background task, a push token or a permission request."
---

# c975L AppNotification

> What is new told by the phone itself, once the user asked for it, or sent by the site. The app keeps its words, its colours, its lists and its storage.

**Package:** `@c975l/app-notification`

**Key source paths** (relative to the root of the repository; the package ships them compiled, in `dist/`, with their types):
`src/news.ts`, `src/news-switch.tsx`, `src/watch.ts`, `src/push.ts`, `src/permission.ts`, `testing/index.ts`, `testing/stubs/`

**Related documentation:** this package's `README.md` is the reference, with the options of each module and the table telling `news` from `push`.

**Related skills:** `c975l-app-core` in `@c975l/app-core`, for the session, the parental gate and the test tools.

## Rules an agent must keep

- Choose `news` for what a site publishes to everyone, `push` only for what concerns one person or cannot wait. An app made for children never takes `push` to announce contents.
- Never ask for the permission at the start of the app: `turnOn()` and `push.ask()` follow a touch or a sign-in.
- Leave the announcements off until the user turns them on, and put `NewsSwitch` where they can turn them off as easily. In an app made for children, place it behind the parental gate.
- Call `createNews()` once, at the top level of a module imported by the entry file of the app (`main` in its `package.json`), never in a component nor from the root layout alone: Android runs the task without reading any screen.
- Never change the `name` given to `createNews()`: the phones already asked would run a task nobody defines.
- Read a public list in `load`, without the session, with a timeout, and let it throw when the site fails: an empty answer would say nothing is published.
- Await the language chosen in the app (`loaded` of the language choice of `@c975l/app-core/language`) in `list` or `load`: no layout has read it when the phone runs the task.
- Compare the ids of the site in two languages: when they differ, name the language in `list`, or a change of language announces everything.
- Never give `load` a function that falls back on what the phone downloaded: the rest would look new.
- Give each item an `id` that never changes, not its title nor its rank.
- Call `news.seen()` with the whole list each time the app reads it.
- Check the `data` of a tap before opening a screen: it is `unknown`.
- With `news` alone, set `enableRemoteNotifications` to `false` on the plugin `expo-notifications`.
- These modules are native: build the app again, an update over the air does not carry them.
- Promise no hour: the phone chooses when it looks, and an iPhone whose app was swiped away looks no more until it is opened.

## Tests

- Spread `stubs` in the `installStubs()` of `@c975l/app-core/testing`, and bring the phone back before each test:

```ts
import { resetBackground } from "@c975l/app-notification/testing/stubs/expo-background-task";
import { resetNotifications } from "@c975l/app-notification/testing/stubs/expo-notifications";
import { resetTasks } from "@c975l/app-notification/testing/stubs/expo-task-manager";
```

- Test that nothing is asked at the start, that nothing is told the first time, and that a new item is told once.

## Never do

- Edit `node_modules/@c975l/app-notification/`: correct the package, publish it, then update the app.
- Name in the app's `package.json` a version npm does not serve yet.
- Write a second task for another list: the phone keeps a single worker, whose rhythm is that of the last task asked.
