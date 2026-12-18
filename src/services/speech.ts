import { useEffect, useState } from "react";
import { records } from "./store";
type Utterance = { id: string; text: string; speaker?: string };
const speech = window.speechSynthesis;
export function useSpeech() {
  const [active, setActive] = useState("");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    const refresh = () => {
      const v =
        speech?.getVoices().filter((v) => /^en([-_]|$)/i.test(v.lang)) ?? [];
      setVoices(v);
      setError(
        v.length
          ? ""
          : "英語音声が見つかりません。端末の音声設定を確認してください。",
      );
    };
    refresh();
    speech?.addEventListener("voiceschanged", refresh);
    const timer = setTimeout(refresh, 1600);
    window.addEventListener("pagehide", stop);
    return () => {
      clearTimeout(timer);
      speech?.removeEventListener("voiceschanged", refresh);
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, []);
  function stop() {
    generation++;
    speech?.cancel();
    setActive("");
  }
  function play(queue: Utterance[]) {
    stop();
    if (!voices.length || !window.SpeechSynthesisUtterance) {
      setError("英語音声を利用できません。");
      return;
    }
    setError("");
    const token = generation;
    function next(index: number) {
      if (token !== generation) return;
      const item = queue[index];
      if (!item) {
        setActive("");
        return;
      }
      const line = new SpeechSynthesisUtterance(item.text);
      const selected =
        records.settings.current?.voices[item.speaker ?? "Narrator"];
      line.voice =
        voices.find((v) => v.voiceURI === selected) ??
        voices.find((v) => v.default) ??
        voices[0];
      line.lang = line.voice.lang;
      line.rate = 1;
      setActive(item.id);
      line.onend = () => next(index + 1);
      const failed = () => {
        if (token === generation) {
          stop();
          setError("再生できませんでした。設定で別の声を試してください。");
        }
      };
      line.onerror = failed;
      try {
        speech.speak(line);
      } catch {
        failed();
      }
    }
    next(0);
  }
  return { voices, active, stop, play, error };
}
let generation = 0;
export type Speech = ReturnType<typeof useSpeech>;
