/*
 * (c) 2026: 975L <contact@975l.com>
 * (c) 2026: Laurent Marquet <laurent.marquet@laposte.net>
 *
 * This source file is subject to the MIT license that is bundled
 * with this source code in the file LICENSE.
 */

import { useEffect, useState } from "react";
import { AppState, Linking, Pressable, StyleSheet, Switch, Text, type TextStyle, View } from "react-native";

import type { News, TurnedOn } from "./news.ts";

// Its words, in the language of the app: what is announced, how often, what to do once the phone refuses for good, the button opening its settings, and a failure
export type NewsSwitchWords = { label: string; hint: string; blocked: string; settings: string; failed: string };

// Its colours: the words, those less important, and the switch turned on
export type NewsSwitchColors = { text: string; muted: string; main: string };

type Props = {
  news: Pick<News, "isOn" | "turnOff" | "turnOn">;
  words: NewsSwitchWords;
  colors: NewsSwitchColors;
  fonts?: { label?: TextStyle; text?: TextStyle };
};

// The switch by which the user asks to be told of what is new, off until then: the phone's own question only comes once it is touched
export function NewsSwitch({ news, words, colors, fonts = {} }: Props) {
  const [on, setOn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Exclude<TurnedOn, "on" | "refused"> | null>(null);

  // Read again when the app comes back, the settings of the phone having their say
  useEffect(() => {
    let shown = true;
    const read = () => {
      news
        .isOn()
        .catch(() => false)
        .then((now) => {
          if (shown) {
            setOn(now);
          }
        })
        .catch(() => null);
    };
    read();
    const returns = AppState.addEventListener("change", (state) => {
      if ("active" === state) {
        read();
      }
    });

    return () => {
      shown = false;
      returns.remove();
    };
  }, [news]);

  // Turns the announcements on or off, the switch showing what the phone really holds afterwards
  const change = async (wanted: boolean) => {
    setBusy(true);
    setProblem(null);
    try {
      if (wanted) {
        const answer = await news.turnOn();
        setProblem("blocked" === answer || "failed" === answer ? answer : null);
      } else {
        await news.turnOff();
      }
    } catch {
      setProblem("failed");
    }
    setOn(await news.isOn().catch(() => false));
    setBusy(false);
  };
  // Allowed since in the settings of the phone: nothing blocks any more
  const told = true === on && "blocked" === problem ? null : problem;
  const muted = [styles.text, fonts.text, { color: colors.muted }];

  return (
    <View style={styles.block}>
      <View style={styles.row}>
        <Text style={[styles.label, fonts.label, { color: colors.text }]}>{words.label}</Text>
        <Switch
          value={true === on}
          onValueChange={(wanted) => void change(wanted)}
          disabled={null === on || busy}
          trackColor={{ true: colors.main }}
          accessibilityLabel={words.label}
          accessibilityHint={words.hint}
        />
      </View>
      <Text style={muted}>{words.hint}</Text>
      {null !== told && (
        <Text style={[styles.text, fonts.text, { color: colors.text }]} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {words[told]}
        </Text>
      )}
      {"blocked" === told && (
        <Pressable style={styles.settings} onPress={() => void Linking.openSettings().catch(() => null)} accessibilityRole="button">
          <Text style={[styles.settingsText, fonts.label, { color: colors.text }]}>{words.settings}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 8 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16, minHeight: 48 },
  label: { flex: 1, fontSize: 17, fontWeight: "600" },
  text: { fontSize: 15, lineHeight: 21 },
  settings: { minHeight: 48, justifyContent: "center" },
  settingsText: { fontSize: 16, fontWeight: "600", textDecorationLine: "underline" },
});
