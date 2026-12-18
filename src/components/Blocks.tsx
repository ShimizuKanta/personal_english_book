import { useRef, useState, type ReactNode } from "react";
import { Languages, X, Eye } from "lucide-react";
import type { Block, Lesson } from "../types";
import { records, save } from "../services/store";

function Reveal({
  children,
  answer = false,
}: {
  children: ReactNode;
  answer?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button className="reveal" onClick={() => ref.current?.showModal()}>
        {answer ? (
          <>
            <Eye />
            解答例を表示
          </>
        ) : (
          <>
            <Languages />
            日本語訳
          </>
        )}
      </button>
      <dialog
        ref={ref}
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close();
        }}
      >
        <div>
          <header>
            <b>{answer ? "解答例" : "日本語訳"}</b>
            <button aria-label="閉じる" onClick={() => ref.current?.close()}>
              <X />
            </button>
          </header>
          {children}
        </div>
      </dialog>
    </>
  );
}
function Picture({
  block,
  folder,
}: {
  block: Extract<Block, { type: "image" }>;
  folder: string;
}) {
  const [failed, set] = useState(false);
  return (
    <figure>
      <div style={{ height: block.height ?? 220 }}>
        {failed ? (
          <p>画像を読み込めませんでした。{block.alt}</p>
        ) : (
          <img
            src={folder + block.src}
            alt={block.alt}
            onError={() => set(true)}
          />
        )}
      </div>
      {block.caption && <figcaption>{block.caption}</figcaption>}
    </figure>
  );
}
export function Content({
  block: b,
  lesson,
  folder,
}: {
  block: Block;
  lesson: Lesson;
  folder: string;
}) {
  const key = lesson.id + "/" + b.id;
  const [value, set] = useState(() => records.answers[key]?.value ?? "");
  function input(value: string) {
    set(value);
    save("answers", key, {
      value,
      revision: lesson.revision,
      updatedAt: Date.now(),
    });
  }
  switch (b.type) {
    case "image":
      return <Picture block={b} folder={folder} />;
    case "text":
      return <p>{b.text}</p>;
    case "conversation": {
      const queue = b.lines.map((l) => ({ ...l, id: key + "/" + l.id }));
      return (
        <section>
          <header>
            <h2>Conversation</h2>
          </header>
          {queue.map((l) => (
            <div key={l.id} className="line">
              <b>{l.speaker}</b>
              <span lang="en">{l.text}</span>
            </div>
          ))}
          <Reveal>
            {queue.map((l) => (
              <p key={l.id}>
                <b>{l.speaker}</b>　{l.translation}
              </p>
            ))}
          </Reveal>
        </section>
      );
    }
    case "reading":
      return (
        <section>
          <header>
            <h2>Reading</h2>
          </header>
          <p lang="en">{b.text}</p>
          <Reveal>{b.translation}</Reveal>
        </section>
      );
    case "expression":
    case "vocabulary":
      return (
        <section className="tint">
          <h2>
            {b.type === "expression" ? "Useful expressions" : "Vocabulary"}
          </h2>
          {b.items.map((item, i) => {
            const text = "phrase" in item ? item.phrase : item.term;
            return (
              <div key={i}>
                <strong lang="en">{text}</strong>　{item.meaning}{" "}
                {"note" in item && item.note && <p>{item.note}</p>}
                {item.example && <div lang="en">{item.example}</div>}
              </div>
            );
          })}
        </section>
      );
    case "grammar":
      return (
        <section>
          <h2>{b.title}</h2>
          <p>{b.text}</p>
          {b.examples.map((t, i) => (
            <div key={i}>{t}</div>
          ))}
        </section>
      );
    case "exercise":
      return (
        <section>
          <header>
            <h2>Exercise</h2>
            <Reveal answer>
              <p>{b.answer}</p>
              {b.answerExplanation}
            </Reveal>
          </header>
          <p>{b.prompt}</p>
          {b.kind === "choice" ? (
            b.options?.map((option) => (
              <label key={option} className="choice">
                <input
                  type="radio"
                  name={key}
                  checked={value === option}
                  onChange={() => input(option)}
                />
                {option}
              </label>
            ))
          ) : (
            <textarea
              value={value}
              aria-label={b.prompt}
              onChange={(e) => input(e.target.value)}
              placeholder="英語で入力…"
            />
          )}
        </section>
      );
    case "note":
      return (
        <section>
          <h2>Notes</h2>
          <textarea
            value={value}
            aria-label="メモ"
            style={{ height: b.height }}
            onChange={(e) => input(e.target.value)}
            placeholder="自由にメモしましょう"
          />
        </section>
      );
  }
}
