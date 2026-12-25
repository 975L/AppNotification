# AppNotification

[![GitHub](https://img.shields.io/github/license/975L/AppNotification)](https://github.com/975L/AppNotification/blob/main/LICENSE)
[![npm version](https://img.shields.io/npm/v/@c975l/app-notification)](https://www.npmjs.com/package/@c975l/app-notification)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/975L/AppNotification/badge)](https://scorecard.dev/viewer/?uri=github.com/975L/AppNotification)
[![Codacy Grade](https://app.codacy.com/project/badge/Grade/a80e6282031a4e1f86ced5be75b34491)](https://app.codacy.com/gh/975L/AppNotification/dashboard)
[![Codacy Coverage](https://app.codacy.com/project/badge/Coverage/a80e6282031a4e1f86ced5be75b34491)](https://app.codacy.com/gh/975L/AppNotification/dashboard)

<p align="center"><img src="https://raw.githubusercontent.com/975L/AppNotification/main/.github/images/AppNotification.png" alt="AppNotification" width="640"></p>

**The notifications of the c975L mobile apps, built with Expo and React Native.**

> **TL;DR** — AppNotification tells the user what a site just published: the phone looks for it by itself about once a day, so nothing leaves it, no account is needed and no service stands in between. It stays off until the user asks for it. A second module carries the notifications a site sends to one person. The app keeps its words, its colours, its lists and its storage.

## What you get

- What is new on a site told in one notification, whatever the number of items
- Nothing sent about the phone nor its user: no token, no third party, nothing to store on the site
- Off by default, and a switch by which the user asks for it and stops it as easily
- The phone's own question asked only then, and its settings opened once it was refused for good
- Nothing told twice, nor what the user already saw in the app
- The notifications sent by a site, for what concerns one person: token handed, changed, taken back
- The phone, its notifications and its tasks played by your tests

## Quick start

```bash
npx expo install expo-notifications expo-background-task expo-task-manager
npm install @c975l/app-notification
```

Then follow the full [installation](#installation) section below.

## For AI agents

- **Skills**, read straight from `node_modules/@c975l/app-notification/skills/` by a coding agent (see [AI agent skills](#ai-agent-skills)):
  - [c975l-app-notification](skills/c975l-app-notification/SKILL.md) — which of the two ways to choose, where the task is declared, the consent, and the mistakes an agent makes about the entry file and the lists read in the background

## Reference

> **For developers** — `createNews()` finds what is new and tells it, `NewsSwitch` lets the user ask for it, `watchNotifications()` hands the taps to the app, and `createPush()` carries what a site sends.

### Contents

- **Setup** — [modules](#modules) · [which one](#which-one) · [installation](#installation)
- **Using it** — [new contents](#new-contents) · [the switch](#the-switch) · [taps](#taps) · [notifications sent by a site](#notifications-sent-by-a-site) · [privacy](#privacy)
- **Quality** — [tests](#tests) · [AI agent skills](#ai-agent-skills) · [development](#development) · [license](#license)

> [!TIP]
> If this package **helps you save development time**:
>
> - [**star** it on GitHub](https://github.com/975L/AppNotification) — helps others find it
> - [**open an issue**](https://github.com/975L/AppNotification/issues/new) to share how you use it — genuinely useful feedback
>
> And if you'd like to support the work directly, the **Sponsor** button at the top of the GitHub page is there for that. Thank you!

---

## Modules

| Module | Role | Native module to install |
| --- | --- | --- |
| `@c975l/app-notification/news` | New contents of a site, found by the phone itself | `expo-notifications`, `expo-background-task`, `expo-task-manager` |
| `@c975l/app-notification/news-switch` | The switch turning them on and off | those of `news` |
| `@c975l/app-notification/watch` | Notifications shown with the app open, and their taps | `expo-notifications` |
| `@c975l/app-notification/push` | Notifications sent by a site to this phone | `expo-notifications` |
| `@c975l/app-notification/permission` | The question of the phone, and its answer | `expo-notifications` |
| `@c975l/app-notification/testing` | Stubs of these native modules, for `node --test` | none |

## Which one

| | `news` | `push` |
| --- | --- | --- |
| Tells | What a site publishes to everyone | What concerns one person, or cannot wait |
| When | About once a day, when the phone chooses | At once |
| Leaves the phone | Nothing | A token, kept by the site and handed to Expo, Google and Apple |
| On the site | A public list | Tokens to store, to send to and to delete |
| On an iPhone whose app was swiped away | Nothing until the app is opened again | Received |

## Installation

```bash
npx expo install expo-notifications expo-background-task expo-task-manager
npm install @c975l/app-notification
```

They hold native code: name them in the `plugins` of `app.json`, then build the app again. An app using `news` alone asks for no remote notification, and so for no capability at Apple:

```json
["expo-notifications", { "enableRemoteNotifications": false }],
"expo-background-task"
```

Android starts the app without any screen to run a task: an app on Expo Router then never reads its root layout. Give it an entry file of its own, named by `main` in its `package.json`:

```ts
// index.ts
import "expo-router/entry";
import "./src/news";
```

## New contents

Created once, at the top level of that module:

```ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createNews } from "@c975l/app-notification/news";

export const news = createNews<Item>({
  name: "new-items",
  load: () => fetchPublicItems(),
  list: () => currentLanguage(),
  announce: (fresh) => ({
    title: t("news.title"),
    body: fresh.map((item) => item.title).join(", "),
    data: { slug: 1 === fresh.length ? fresh[0].slug : null },
  }),
  channel: () => ({ id: "news", name: t("news.channel") }),
  storage: AsyncStorage,
});
```

| Option | Value |
| --- | --- |
| `name` | Name of the task, the same from a version to the next |
| `load` | What is published to everyone, each item with an `id` that never changes. It throws when the site cannot be reached, and ends by itself after some seconds. Never a copy kept on the phone |
| `list` | The list read now, its language for instance, where each one has its own ids: a list never read before is only remembered. One list for all by default |
| `announce` | The words of the notification for the items nobody saw, and the `data` given back when it is tapped |
| `channel` | The channel of Android, whose name shows in the phone's settings |
| `storage` | Where the known ids are kept, AsyncStorage as it is |
| `interval` | The least minutes between two looks, 1440 by default |

What it gives:

- `turnOn()` asks the phone's question, then remembers what is published today: only what follows is told. It answers `on`, `refused`, `blocked` or `failed`
- `turnOff()` stops the task and forgets the list
- `isOn()` tells whether the announcements reach the user, the settings of the phone included
- `seen(items)` takes what the app just showed, so it is not announced afterwards: call it with the whole public list each time the app reads it
- `check()` looks at once, as the task does, and answers how many items it told

The phone runs the task without any screen, so nothing of the root layout has run: `list` and `load` wait for the language chosen in the app to be read again, or the notification speaks another one. With `createLanguageChoice()` of AppCore, await its `loaded`.

An item is known before it is told: a failure loses an announcement rather than repeating it each day. `load` never uses the account: an iPhone may keep its keystore closed while it is locked.

## The switch

```tsx
import { NewsSwitch } from "@c975l/app-notification/news-switch";

<NewsSwitch
  news={news}
  words={{
    label: "Tell me about new items",
    hint: "Once a day at most. Nothing about you is sent.",
    blocked: "Notifications are switched off in the settings of your phone.",
    settings: "Open the settings",
    failed: "That did not work. Try again.",
  }}
  colors={{ text: "#222", muted: "#666", main: "#1f4d3a" }}
/>;
```

Place it in the settings of the app, or behind the parental gate of [AppCore](https://github.com/975L/AppCore) in an app made for children. `fonts` takes the text styles of the `label` and of the `text`.

## Taps

In the root layout, once:

```tsx
import { watchNotifications } from "@c975l/app-notification/watch";

useEffect(() => watchNotifications((data) => openItem(data)), []);
```

`data` is `unknown`: check it before opening anything. The tap that started the app is handed over too, once.

## Notifications sent by a site

```ts
import { createPush } from "@c975l/app-notification/push";

export const push = createPush({
  projectId: () => Constants.expoConfig?.extra?.eas?.projectId,
  channel: () => ({ id: "default", name: t("push.channel") }),
  canSend: async () => null !== (await session.currentSession()),
  send: async (token) => (await session.call("/devices/push-token", "POST", { token })).ok,
  forget: (token) => session.call("/devices/push-token", "DELETE", { token }),
});
```

- `push.ask()` asks the phone's question, then hands the token: after a sign-in or at a touch, never at a cold start
- `push.send()` hands the token when notifications are already allowed, at each start
- `push.forget()` takes it back, before signing out
- `push.watch(onOpen)` replaces `watchNotifications()`, and hands the token again when it changes

## Privacy

- `news` collects nothing: the site sees the same request as when the app opens. The forms of the stores need no answer for it
- `push` hands a token naming the phone: declare it in the forms of the stores and in the privacy policy, and delete it on the site with the account
- Announcing contents is promotion in the eyes of Apple: it takes the agreement of the user in the app, which is the switch, and a way to stop, which is the same one

## Tests

Spread `stubs` in the `installStubs()` of [AppCore](https://github.com/975L/AppCore), from its version 1.4.0, in the file given to `--import`:

```ts
import { installStubs } from "@c975l/app-core/testing";
import { stubs } from "@c975l/app-notification/testing";

installStubs({ ...stubs });
```

A test then answers for the phone, runs the task and reads what was told:

```ts
import { notifications, resetNotifications, tapped } from "@c975l/app-notification/testing/stubs/expo-notifications";
import { resetTasks, runTask } from "@c975l/app-notification/testing/stubs/expo-task-manager";

notifications.answer = false; // the user refuses
await runTask("new-items"); // the phone runs the task
notifications.scheduled; // what the app showed
```

On a phone, a development build runs the task at once with `triggerTaskWorkerForTestingAsync()` of `expo-background-task`. The simulator of iOS runs none.

## AI agent skills

The package ships a skill of its own, `skills/c975l-app-notification/SKILL.md`, written for the coding agent of the app installing this package rather than for someone modifying it. Point your agent at it:

```text
node_modules/@c975l/app-notification/skills/
```

Nothing is copied into your project: the file follows the package at each `npm update`. A user of Claude Code wanting it to load by itself symlinks it into their own skills directory:

```bash
ln -s ../../node_modules/@c975l/app-notification/skills/c975l-app-notification .claude/skills/c975l-app-notification
```

`tests/skills.test.ts` keeps the file and this README honest: every module, export, function and path they quote is checked against the sources.

## Development

```bash
npm install
npm run qa
```

`qa` runs, in order, as GitHub does on each push:

| Script | Checks |
| --- | --- |
| `audit-deps` | Known vulnerabilities of the dependencies |
| `format` | Prettier; `format-fix` rewrites the files |
| `lint` | ESLint: Yoda conditions, complexity, length of the functions |
| `lint-types` | ESLint with the types: unsafe values, forgotten promises, conditions that never change |
| `types` | TypeScript, in strict mode |
| `coverage` | The tests, with their coverage thresholds |
| `build` | The compiled package, in `dist/` |
| `pack-check` | publint: the published archive and its exports |

The package ships compiled JavaScript with its types, as Node does not run TypeScript from `node_modules`. To try a version in an app before it is published, run `npm pack`, then `npm install --no-save` with the archive in the app.

## License

[MIT](LICENSE)
