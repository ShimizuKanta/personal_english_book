import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Check, Settings2 } from "lucide-react";
import type { Entry, Lesson, Settings, Mode, Page } from "../types";
import { save, records, flush, inkKey } from "../services/store";
import { asset, loadLesson } from "../services/repository";
import type { Speech } from "../services/speech";
import { Content } from "./Blocks";
import { Ink, Tools, useInk } from "./Ink";
type Props = {
  entry: Entry;
  scene: string;
  settings: Settings;
  update: (s: Settings) => void;
  speech: Speech;
};
export function Reader(props: Props) {
  const [lesson, set] = useState<Lesson>();
  const [error, fail] = useState(false);
  useEffect(() => {
    let live = true;
    loadLesson(props.entry)
      .then((l) => {
        if (live) set(l);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
      flush();
      props.speech.stop();
    };
  }, []);
  if (!lesson)
    return (
      <div className="sub">
        <a href={"#/scene/" + props.scene}>一覧へ戻る</a>
        <p>
          {error
            ? "教材を読み込めません。再読み込みしてください。"
            : "教材を開いています…"}
        </p>
      </div>
    );
  return <Book {...props} lesson={lesson} />;
}
function Book(props: Props & { lesson: Lesson }) {
  const { lesson: l, speech, scene } = props;
  const [index, set] = useState(() =>
    Math.max(
      0,
      l.pages.findIndex((p) => p.id === records.progress[l.id]?.lastPageId),
    ),
  );
  const page = l.pages[index];
  const [done, mark] = useState(records.progress[l.id]?.status === "completed");
  const [mode, select] = useState<Mode>("read");
  const [zoom, scale] = useState(1);
  useLayoutEffect(() => {
    const now = Date.now();
    save("progress", l.id, {
      status: done ? "completed" : "inProgress",
      lastPageId: page.id,
      lastViewedAt: now,
      updatedAt: now,
    });
  }, [page, done]);
  function go(i: number) {
    flush();
    speech.stop();
    set(i);
    window.scrollTo(0, 0);
  }
  const pages = index + 1 + " / " + l.pages.length;
  return (
    <main className="reader">
      <div className="bookbar">
        <a href={"#/scene/" + scene}>
          <ChevronLeft />
          一覧
        </a>
        <b>{l.title}</b>
        <span>{pages}</span>
        <button
          className={done ? "done" : "primary"}
          onClick={() => mark(!done)}
          aria-pressed={done}
        >
          <Check />
          {done ? "完了済み" : "完了にする"}
        </button>
        <a href="#/settings" aria-label="設定">
          <Settings2 />
        </a>
      </div>
      <Sheet
        key={page.id}
        {...props}
        page={page}
        mode={mode}
        select={select}
        zoom={zoom}
        scale={scale}
        pages={pages}
      />
      <footer>
        <button disabled={!index} onClick={() => go(index - 1)}>
          <ChevronLeft />
          前のページ
        </button>
        <b>{pages}</b>
        {index === l.pages.length - 1 ? (
          <a href={"#/scene/" + scene}>
            一覧へ戻る
            <ChevronRight />
          </a>
        ) : (
          <button onClick={() => go(index + 1)}>
            次のページ
            <ChevronRight />
          </button>
        )}
      </footer>
    </main>
  );
}
function Sheet({
  page,
  lesson,
  entry,
  speech,
  mode,
  select,
  zoom,
  scale,
  settings,
  update,
  pages,
}: Props & {
  page: Page;
  lesson: Lesson;
  mode: Mode;
  select: (m: Mode) => void;
  zoom: number;
  scale: (n: number) => void;
  pages: string;
}) {
  const ink = useInk(inkKey(lesson.id, page));
  const viewport = useRef<HTMLDivElement>(null),
    body = useRef<HTMLDivElement>(null);
  const [width, resize] = useState(800),
    [height, extend] = useState(1130);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => {
      resize(viewport.current!.clientWidth);
      extend(Math.max(1130, body.current!.offsetHeight + 58));
    });
    observer.observe(viewport.current!);
    observer.observe(body.current!);
    return () => observer.disconnect();
  }, []);
  const ratio = Math.min(1, (width - 16) / 800) * zoom;
  return (
    <>
      <Tools
        mode={mode}
        settings={settings}
        update={update}
        select={(m) => {
          speech.stop();
          select(m);
        }}
        zoom={zoom}
        scale={scale}
        undo={ink.undo}
        enabled={ink.enabled}
      />
      {height > 1130 && (
        <div role="alert">
          このページは標準サイズを超えています。下にスクロールできます。
        </div>
      )}
      <div className="viewport" ref={viewport}>
        <div
          className="frame"
          style={{ width: 800 * ratio, height: height * ratio }}
        >
          <div
            className="paper"
            style={{ height, transform: "scale(" + ratio + ")" }}
          >
            <div ref={body} className="body">
              <header>
                <h1>{lesson.title}</h1>
                <span>{lesson.titleJa}</span>
              </header>
              {page.blocks.map((block) => (
                <Content
                  key={block.id}
                  lesson={lesson}
                  block={block}
                  folder={asset(
                    entry.path.slice(0, entry.path.lastIndexOf("/") + 1),
                  )}
                  speech={speech}
                />
              ))}
            </div>
            <div className="folio">
              Personal English Book <span>{pages}</span>
            </div>
            <Ink
              key={mode}
              mode={mode}
              settings={settings}
              update={update}
              lines={ink.lines}
              commit={ink.commit}
              height={height}
            />
          </div>
        </div>
      </div>
    </>
  );
}
