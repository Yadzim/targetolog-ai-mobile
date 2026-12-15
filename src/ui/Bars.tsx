import { useState } from "react";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Row, T } from "./kit";
import { useTheme } from "./theme";

/** One measure over the days. A finger held on it reads a day, and the figure above the chart says it; let go, and the
    total is back. The columns carry no numbers of their own. */
export function Bars({ values, label, say, summary, at, onRead }: { values: number[]; label: (i: number) => string; say: (v: number) => string; summary: string; at: number | null; onRead: (i: number | null) => void }) {
  const { c } = useTheme();
  const [width, setWidth] = useState(0);
  const H = 132;
  const n = values.length;
  const max = Math.max(...values, 0);
  const band = n ? width / n : 0;
  const bar = Math.max(1.5, Math.min(26, band - (n > 45 ? 1 : n > 14 ? 3 : 8)));
  const read = (x: number) => {
    const i = Math.max(0, Math.min(n - 1, Math.floor(x / band)));
    if (i !== at) onRead(i);
  };
  // Every column of one colour is one path: ninety days are drawn as one or two shapes, not ninety.
  const draw = (only: (i: number) => boolean) =>
    values
      .map((v, i) => {
        const h = max > 0 ? (v / max) * H : 0;
        if (h <= 0 || !only(i)) return "";
        const x = i * band + (band - bar) / 2;
        const y = H - h;
        const r = Math.min(4, bar / 2, h);
        return `M${x} ${H}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + bar - r}Q${x + bar} ${y} ${x + bar} ${y + r}V${H}Z`;
      })
      .join("");
  return (
    <View style={{ gap: 8 }}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${summary}. ${values.map((v, i) => `${label(i)}: ${say(v)}`).join(", ")}`}
        style={{ height: H }}
        onLayout={e => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        // A sideways slide reads the days; an upward one is the page's own scroll and is given back to it.
        onResponderTerminationRequest={() => true}
        onResponderGrant={e => read(e.nativeEvent.locationX)}
        onResponderMove={e => read(e.nativeEvent.locationX)}
        onResponderRelease={() => onRead(null)}
        onResponderTerminate={() => onRead(null)}
      >
        {width > 0 ? (
          <Svg width={width} height={H} pointerEvents="none">
            <Path d={draw(i => i !== at)} fill={c.chart} opacity={at === null ? 1 : 0.35} />
            {at === null ? null : <Path d={draw(i => i === at)} fill={c.chart} />}
          </Svg>
        ) : null}
      </View>
      <Row style={{ justifyContent: "space-between" }}>
        <T size="xs" tone="faint">
          {label(0)}
        </T>
        <T size="xs" tone="faint">
          {label(n - 1)}
        </T>
      </Row>
    </View>
  );
}
