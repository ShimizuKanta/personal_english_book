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
export function Guide({ back }: { back: string }) {
  return (
    <main className="sub">
      <a href={back}>
        <ArrowLeft />
        戻る
      </a>
      <h1>使い方</h1>
      <article>
        <h2>
          <BookOpen />
          レッスンを開く
        </h2>
        <p>
          ホームでシーンを選び、気になるタイトルを押します。ページ下の矢印で移動できます。「続きから」で最後に開いた学習中の教材に戻れます。
        </p>
        <h2>
          <Volume2 />
          英語を聞く
        </h2>
        <p>
          「通し再生」で会話全体、各英文の再生ボタンで一文ずつ聞けます。停止するには再生中の四角いボタンを押します。和訳と解答例はボタンで開き、閉じると本文に戻ります。
        </p>
        <p>
          聞こえないときは端末の音量と英語音声の有無を確認し、設定で別の声を試してください。
        </p>
        <h2>
          <PenLine />
          書き込む
        </h2>
        <p>
          ペンやマーカーを選び、色と太さを決めてページに直接書きます。消しゴムは触れた線を丸ごと消します。戻る矢印で直前の描画や消去を取り消せます。
        </p>
        <p>
          iPadでApple
          Pencilを使うと、指はスクロール用に切り替わります。iPhoneなどで指で書くときは「指で描く」をオンにします。パソコンではマウスをドラッグします。
        </p>
        <p>
          「閲覧」に戻すと、スクロール、音声の操作、解答欄やメモへの文字入力ができます。拡大・縮小には上部の＋と−を使います。
        </p>
        <h2>
          <CheckCircle2 />
          進み具合を記録する
        </h2>
        <p>
          学習が終わったら「完了にする」を押します。「完了済み」をもう一度押すと学習中に戻せます。
        </p>
        <h2>
          <Database />
          自動保存について
        </h2>
        <p>
          回答と書き込み、進捗はこの端末のブラウザに自動保存されます。端末間の同期はありません。ブラウザのサイトデータを消すと記録も消えます。
        </p>
      </article>
    </main>
  );
}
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
      <a href="#/help/settings">
        <BookOpen />
        使い方を見る
      </a>
    </main>
  );
}
