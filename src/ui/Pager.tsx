import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Keyboard, ScrollView, View, useWindowDimensions } from "react-native";

/** The panes of one tab side by side: a swipe goes to the next, as the segmented control above does.

    It is the platform's own paging scroll view, so the swipe follows the finger without any script on the way. A pane
    is drawn only once it is needed: the one open, and its neighbours once the finger starts to move. A pane the reader
    has left stays drawn, with its scroll and its data, but `render` is told it is not in view, so it can stop asking
    the server. */
export function Pager<K extends string>({ keys, value, onChange, render }: { keys: readonly K[]; value: K; onChange: (k: K) => void; render: (k: K, inView: boolean, step: (by: -1 | 1) => void) => ReactNode }) {
  const { width } = useWindowDimensions();
  const view = useRef<ComponentRef<typeof ScrollView>>(null);
  const at = Math.max(0, keys.indexOf(value));
  const [drawn, setDrawn] = useState<ReadonlySet<K>>(() => new Set([value]));
  const draw = (...more: (K | undefined)[]) =>
    setDrawn(was => {
      const add = more.filter((k): k is K => !!k && !was.has(k));
      return add.length ? new Set([...was, ...add]) : was;
    });
  /** For a pane that scrolls sideways itself: it hands a swipe past its own edge to the panes. */
  const step = (by: -1 | 1) => {
    const k = keys[at + by];
    if (!k) return;
    Keyboard.dismiss();
    draw(k);
    onChange(k);
  };
  // The pane chosen is drawn in the same render that chooses it, not one frame later.
  if (!drawn.has(value)) draw(value);
  useEffect(() => {
    // A tap on the control moves the panes; a swipe has already moved them, and this is then no move at all.
    view.current?.scrollTo({ x: at * width, animated: true });
  }, [at, width]);
  return (
    <ScrollView
      ref={view}
      horizontal
      pagingEnabled
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="never"
      directionalLockEnabled
      contentOffset={{ x: at * width, y: 0 }}
      onScrollBeginDrag={() => {
        // A field typed in on one pane does not follow to the next.
        Keyboard.dismiss();
        draw(keys[at - 1], keys[at + 1]);
      }}
      onMomentumScrollEnd={e => {
        const k = keys[Math.round(e.nativeEvent.contentOffset.x / width)];
        if (k && k !== value) onChange(k);
      }}
      style={{ flex: 1 }}
    >
      {keys.map(k => (
        <View key={k} style={{ width, flex: 1 }}>
          {drawn.has(k) ? render(k, k === value, step) : null}
        </View>
      ))}
    </ScrollView>
  );
}
