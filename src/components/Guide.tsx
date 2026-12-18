import {
  ArrowLeft,
  CheckCircle2,
  Volume2,
  PenLine,
  Database,
  Play,
  Square,
  BookOpen,
} from "lucide-react";
import type { Speech } from "../services/speech";
import type { Settings, Category } from "../types";
export function Preferences({
  categories,
  speech,
  settings,
  update,
}: {
  categories: Category[];
  speech: Speech;
  settings: Settings;
  update: (s: Settings) => void;
}) {
  const speakers = new Set([
    "Narrator",
    ...categories.flatMap((c) => c.lessons.flatMap((e) => e.speakers)),
  ]);
  return (
    <main className="sub">
      <a href="#/">
        <ArrowLeft />
        教材一覧
      </a>
      <h1>設定</h1>
      <article>
        <h2>
          <Volume2 />
          読み上げ音声
        </h2>
        <p>話者ごとに英語の声を選べます。再生速度は標準です。</p>
        {[...speakers].map((s) => {
          const key = "voice-" + s;
          return (
            <div className="voice" key={s}>
              <label htmlFor={key}>
                {s === "Narrator" ? "ナレーション" : s}
              </label>
              <select
                id={key}
                value={
                  speech.voices.some((v) => v.voiceURI === settings.voices[s])
                    ? settings.voices[s]
                    : ""
                }
                onChange={(e) => {
                  speech.stop();
                  update({
                    ...settings,
                    voices: { ...settings.voices, [s]: e.target.value },
                  });
                }}
              >
                <option value="">自動選択</option>
                {speech.voices.map((v, i) => (
                  <option value={v.voiceURI} key={i}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
              <button
                disabled={!speech.voices.length}
                onClick={() =>
                  speech.active === key
                    ? speech.stop()
                    : speech.play([
                        {
                          id: key,
                          speaker: s,
                          text: "Hello! How are you today?",
                        },
                      ])
                }
              >
                {speech.active === key ? (
                  <>
                    <Square />
                    停止
                  </>
                ) : (
                  <>
                    <Play />
                    試聴
                  </>
                )}
              </button>
            </div>
          );
        })}
      </article>
    </main>
  );
}
