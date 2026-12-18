import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BookOpen } from "lucide-react";
import { Home } from "./components/Home";
import { Reader } from "./components/Reader";
import { initialize, flush } from "./services/store";
import { catalog } from "./services/repository";
import type { Category } from "./types";
import "./styles.css";
function App() {
  const [categories, set] = useState<Category[]>();
  const [failed, fail] = useState(false);
  const [storage, warn] = useState(false);
  const [hash, route] = useState(location.hash);

  useEffect(() => {
    const navigate = () => {
      flush();

      route(location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", navigate);
    window.addEventListener("storagefailure", () => warn(true));
    Promise.all([catalog(), initialize().catch(() => warn(true))])
      .then(([data]) => {
        set(data);
      })
      .catch(() => fail(true));
  }, []);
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
  return (
    <>
      {!reader && (
        <header className="top">
          <div>
            <a className="brand" href="#/">
              <BookOpen />
              Personal English Book
            </a>
          </div>
        </header>
      )}
      {storage && (
        <div role="alert">
          学習記録を保存できません。ブラウザの空き容量とサイトデータの設定を確認してください。
        </div>
      )}
      {reader ? (
        <Reader key={id} scene={scene.id} entry={entry} />
      ) : (
        <Home categories={categories} selected={screen === "scene" ? id : ""} />
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
