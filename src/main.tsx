import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BookOpen, Settings as Gear, CircleHelp } from "lucide-react";
import { Home } from "./components/Home";
import { Guide, Preferences } from "./components/Guide";
import { Reader } from "./components/Reader";
import { initialize, flush, records, defaults, save } from "./services/store";
import { catalog } from "./services/repository";
import { useSpeech } from "./services/speech";
import type { Category, Settings } from "./types";
import "./styles.css";
function App() {
  const [categories, set] = useState<Category[]>();
  const [failed, fail] = useState(false);
  const [storage, warn] = useState(false);
  const [settings, change] = useState(defaults);
  const [hash, route] = useState(location.hash);
  const speech = useSpeech();
  useEffect(() => {
    const navigate = () => {
      flush();
      speech.stop();
      route(location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", navigate);
    window.addEventListener("storagefailure", () => warn(true));
    Promise.all([catalog(), initialize().catch(() => warn(true))])
      .then(([data]) => {
        change(records.settings.current ?? defaults);
        set(data);
      })
      .catch(() => fail(true));
  }, []);
  function update(next: Settings) {
    change(next);
    save("settings", "current", next);
  }
  if (!categories)
    return (
      <main className="sub">
        {failed ? (
          <p>
            教材一覧を読み込めません。
            <button onClick={() => location.reload()}>再読み込み</button>
          </p>
        ) : (
          "読み込み中…"
        )}
      </main>
    );
  const [, screen, id] = hash.split("/");
  const scene = categories.find((c) => c.lessons.some((e) => e.id === id));
  const entry = scene?.lessons.find((e) => e.id === id);
  const reader = screen === "lesson" && entry && scene;
  const back = screen === "scene" ? "/scene/" + id : "/";
  return (
    <>
      {!reader && (
        <header className="top">
          <div>
            <a className="brand" href="#/">
              <BookOpen />
              Personal English Book
            </a>
            <nav>
              <a href={"#/help" + back}>
                <CircleHelp />
                使い方
              </a>
              <a href="#/settings" aria-label="設定">
                <Gear />
                <span>設定</span>
              </a>
            </nav>
          </div>
        </header>
      )}
      {storage && (
        <div role="alert">
          学習記録を保存できません。ブラウザの空き容量とサイトデータの設定を確認してください。
        </div>
      )}
      {(reader || screen === "settings") && speech.error && (
        <div role="status">{speech.error}</div>
      )}
      {reader ? (
        <Reader
          key={id}
          scene={scene.id}
          entry={entry}
          speech={speech}
          settings={settings}
          update={update}
        />
      ) : screen === "help" ? (
        <Guide back={"#/" + hash.split("/").slice(2).join("/")} />
      ) : screen === "settings" ? (
        <Preferences
          categories={categories}
          speech={speech}
          settings={settings}
          update={update}
        />
      ) : (
        <Home categories={categories} selected={screen === "scene" ? id : ""} />
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
