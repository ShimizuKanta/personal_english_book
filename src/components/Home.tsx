import {
  ArrowRight,
  ChevronRight,
  Check,
  Coffee,
  Plane,
  BriefcaseBusiness,
  BookOpen,
} from "lucide-react";
import type { Category } from "../types";
import { records } from "../services/store";
import { asset, completed, status } from "../services/repository";
const icons: Record<string, typeof Coffee> = {
  "daily-life": Coffee,
  travel: Plane,
  "social-work": BriefcaseBusiness,
};
export function Home({
  categories,
  selected,
}: {
  categories: Category[];
  selected: string;
}) {
  const all = categories.flatMap((c) => c.lessons);
  const current = categories.find((c) => c.id === selected) ?? categories[0];
  const done = completed(all);
  const learning = all
    .filter((e) => status(e) === "inProgress")
    .sort(
      (a, b) =>
        records.progress[b.id].lastViewedAt -
        records.progress[a.id].lastViewedAt,
    );
  const rate = all.length ? Math.round((done / all.length) * 100) : 0;
  return (
    <main className="home">
      <section className="hero">
        <div className="landscape" />
        <div className="progress">
          <h1>My Progress</h1>
          <div className="stats">
            <span>
              <strong>{done}</strong> / {all.length} 完了
            </span>
            <span>
              学習中 <b>{learning.length}</b>
            </span>
            <span>
              未学習 <b>{all.length - done - learning.length}</b>
            </span>
          </div>
          <div className="meter">
            <progress value={done} max={all.length || 1} aria-label="完了率" />
            {rate}%
          </div>
          {learning.length > 0 && (
            <a className="primary resume" href={"#/lesson/" + learning[0].id}>
              続きから <span>{learning[0].title}</span> <ArrowRight size={17} />
            </a>
          )}
        </div>
      </section>
      {!all.length ? (
        <p>公開中の教材はありません。</p>
      ) : (
        <section className="shelf">
          <div>
            <h2>シーンを選ぶ</h2>
            <nav className="scenes">
              {categories.map((c) => {
                const Icon = Object.hasOwn(icons, c.id)
                  ? icons[c.id]
                  : BookOpen;
                return (
                  <a
                    key={c.id}
                    href={"#/scene/" + c.id}
                    aria-current={c === current ? "true" : undefined}
                  >
                    <Icon />
                    <span>{c.titleJa}</span>
                    <small>
                      {completed(c.lessons)} / {c.lessons.length} 完了
                    </small>
                    <ChevronRight size={16} />
                  </a>
                );
              })}
            </nav>
          </div>
          <div>
            <h2>
              {current.titleJa} <em>{current.title}</em>
            </h2>
            <div className="lessons">
              {current.lessons.map((e) => (
                <a href={"#/lesson/" + e.id} key={e.id}>
                  {e.cover ? (
                    <img src={asset(e.cover)} alt="" />
                  ) : (
                    <div className="placeholder">
                      <BookOpen />
                    </div>
                  )}
                  <div className="info">
                    <h3>{e.title}</h3>
                    <div>
                      {e.titleJa} {e.level && <small>{e.level}</small>}
                    </div>
                  </div>
                  <span className={"badge " + (status(e) || "new")}>
                    {status(e) === "completed" ? (
                      <>
                        <Check size={14} />
                        完了
                      </>
                    ) : status(e) === "inProgress" ? (
                      "学習中"
                    ) : (
                      "未学習"
                    )}
                  </span>
                  <ChevronRight className="arrow" size={19} />
                </a>
              ))}
              {!current.lessons.length && (
                <p>このシーンにはまだ教材がありません。</p>
              )}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
