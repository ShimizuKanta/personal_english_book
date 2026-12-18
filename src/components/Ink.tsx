import { useEffect, useRef, useState, memo, type PointerEvent } from "react";
import { getStroke } from "perfect-freehand";
import {
  BookOpen,
  Highlighter,
  PenLine,
  Eraser,
  Undo2,
  Minus,
  Plus,
  Check,
} from "lucide-react";
import {
  type Stroke,
  type Point,
  type Mode,
  type Settings,
  colors,
  sizes,
} from "../types";
import { records, save } from "../services/store";
type Props = { mode: Mode; settings: Settings; update: (s: Settings) => void };
export function Tools({
  mode,
  settings,
  update,
  select,
  zoom,
  scale,
  undo,
  enabled,
}: Props & {
  select: (m: Mode) => void;
  zoom: number;
  scale: (n: number) => void;
  undo: () => void;
  enabled: boolean;
}) {
  const tool = mode === "marker" || mode === "pen" ? mode : null;
  return (
    <div className="tools">
      <div className="row">
        {(
          [
            ["read", BookOpen, "閲覧"],
            ["pen", PenLine, "ペン"],
            ["marker", Highlighter, "マーカー"],
            ["erase", Eraser, "消しゴム"],
          ] as const
        ).map(([m, Icon, label]) => (
          <button
            key={m}
            aria-label={label}
            aria-pressed={mode === m}
            onClick={() => select(m)}
          >
            <Icon />
            <span>{label}</span>
          </button>
        ))}
        <button
          title="取り消す"
          aria-label="取り消す"
          onClick={undo}
          disabled={!enabled}
        >
          <Undo2 />
        </button>
        <div className="zoom">
          <button
            aria-label="縮小"
            disabled={zoom <= 0.75}
            onClick={() => scale(zoom - 0.25)}
          >
            <Minus />
          </button>
          <button onClick={() => scale(1)} title="幅に合わせる">
            {Math.round(zoom * 100)}%
          </button>
          <button
            aria-label="拡大"
            disabled={zoom >= 3}
            onClick={() => scale(zoom + 0.25)}
          >
            <Plus />
          </button>
        </div>
      </div>
      {mode !== "read" && (
        <div className="row palette">
          {tool && (
            <>
              {colors[tool].map((c, i) => (
                <button
                  key={c}
                  aria-label={
                    (tool === "pen"
                      ? ["紺", "赤", "緑", "黒"]
                      : ["黄", "ピンク", "緑", "青"])[i]
                  }
                  aria-pressed={settings[tool].color === c}
                  onClick={() =>
                    update({
                      ...settings,
                      [tool]: { ...settings[tool], color: c },
                    })
                  }
                >
                  <i style={{ background: c }}>
                    {settings[tool].color === c && <Check size={14} />}
                  </i>
                </button>
              ))}
              {sizes[tool].map((w, i) => (
                <button
                  key={w}
                  aria-label={"太さ " + w}
                  aria-pressed={settings[tool].width === w}
                  onClick={() =>
                    update({
                      ...settings,
                      [tool]: { ...settings[tool], width: w },
                    })
                  }
                >
                  <i
                    style={{
                      background: "#253b37",
                      width: 5 + i * 4,
                      height: 5 + i * 4,
                    }}
                  />
                </button>
              ))}
            </>
          )}
          <label>
            <input
              type="checkbox"
              checked={settings.finger}
              onChange={() => update({ ...settings, finger: !settings.finger })}
            />
            指で描く
          </label>
        </div>
      )}
    </div>
  );
}
const Path = memo(({ stroke: s }: { stroke: Stroke }) => {
  const d = getStroke(s.points, {
    size: s.width,
    simulatePressure: false,
    thinning: s.tool === "pen" ? 0.52 : 0,
    last: true,
    streamline: 0.34,
  })
    .map(([x, y]) => x.toFixed(2) + "," + y.toFixed(2))
    .join("L");
  return d ? (
    <path
      d={"M" + d + "Z"}
      fill={s.color}
      opacity={s.tool === "marker" ? 0.42 : 1}
    />
  ) : null;
});
function hit(s: Stroke, [x, y]: Point) {
  return s.points.some(([a, b], i) => {
    const [c, d] = s.points[i + 1] ?? [a, b],
      dx = c - a,
      dy = d - b;
    const t = Math.max(
      0,
      Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1)),
    );
    return Math.hypot(x - a - dx * t, y - b - dy * t) <= s.width / 2 + 6;
  });
}
export function useInk(key: string) {
  const [lines, set] = useState<Stroke[]>(() => records.annotations[key] ?? []);
  const history = useRef<Stroke[][]>([]);
  function commit(next: Stroke[]) {
    history.current = [...history.current.slice(-39), lines];
    save("annotations", key, next);
    set(next);
  }
  function undo() {
    const last = history.current.pop();
    if (last) {
      set(last);
      save("annotations", key, last);
    }
  }
  return { lines, commit, undo, enabled: history.current.length > 0 };
}
type Gesture = {
  pid: number;
  draft?: Stroke;
  remaining: Stroke[];
  last: Point;
};
export function Ink({
  mode,
  settings,
  update,
  lines,
  commit,
  height,
}: Props & { lines: Stroke[]; commit: (s: Stroke[]) => void; height: number }) {
  const current = useRef<Gesture | null>(null);
  const [preview, set] = useState<Stroke[] | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  function cancel() {
    current.current = null;
    set(null);
  }
  useEffect(() => {
    const node = svg.current!;
    function pencil(e: TouchEvent) {
      if (
        (e.changedTouches[0] as Touch & { touchType?: string })?.touchType ===
        "stylus"
      )
        e.preventDefault();
    }
    node.addEventListener("touchstart", pencil, { passive: false });
    window.addEventListener("orientationchange", cancel);
    return () => {
      node.removeEventListener("touchstart", pencil);
      window.removeEventListener("orientationchange", cancel);
    };
  }, []);
  function point(e: PointerEvent<SVGSVGElement>): Point {
    const r = e.currentTarget.getBoundingClientRect();
    return [
      ((e.clientX - r.left) * 800) / r.width,
      ((e.clientY - r.top) * height) / r.height,
      e.pointerType === "pen" && e.pressure > 0 ? e.pressure : 0.5,
    ];
  }
  function start(e: PointerEvent<SVGSVGElement>) {
    if (
      mode === "read" ||
      e.button !== 0 ||
      (e.pointerType === "touch" && !settings.finger) ||
      (current.current && e.pointerType !== "pen")
    )
      return;
    if (e.pointerType === "pen" && settings.finger)
      update({ ...settings, finger: false });
    e.currentTarget.setPointerCapture(e.pointerId);
    current.current = {
      pid: e.pointerId,
      remaining: lines,
      last: point(e),
      draft:
        mode === "erase"
          ? undefined
          : {
              id: Date.now() + "-" + e.pointerId,
              tool: mode,
              ...settings[mode],
              points: [],
            },
    };
    move(e);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = current.current;
    if (!g || g.pid !== e.pointerId) return;
    const p = point(e);
    if (g.draft) {
      const last = g.draft.points.at(-1);
      if (last && Math.hypot(last[0] - p[0], last[1] - p[1]) < 0.25) return;
      g.draft.points.push(p);
      set([...lines, { ...g.draft }]);
    } else {
      const dx = p[0] - g.last[0],
        dy = p[1] - g.last[1],
        steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 5));
      for (let i = 1; i <= steps; i++)
        g.remaining = g.remaining.filter(
          (s) =>
            !hit(s, [
              g.last[0] + (dx * i) / steps,
              g.last[1] + (dy * i) / steps,
              0,
            ]),
        );
      set(g.remaining);
    }
    g.last = p;
  }
  function finish(e: PointerEvent<SVGSVGElement>) {
    const g = current.current;
    if (!g || g.pid !== e.pointerId) return;
    move(e);
    if (g.draft) commit([...lines, g.draft]);
    else if (lines.length !== g.remaining.length) commit(g.remaining);
    cancel();
  }
  return (
    <svg
      ref={svg}
      aria-hidden="true"
      className="ink"
      viewBox={"0 0 800 " + height}
      style={{
        pointerEvents: mode === "read" ? "none" : "auto",
        touchAction: settings.finger ? "none" : "auto",
      }}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={finish}
      onLostPointerCapture={(e) => {
        if (e.pointerId === current.current?.pid) cancel();
      }}
      onPointerCancel={(e) => {
        if (e.pointerId === current.current?.pid) cancel();
      }}
    >
      {(preview ?? lines).map((s) => (
        <Path key={s.id} stroke={s} />
      ))}
    </svg>
  );
}
