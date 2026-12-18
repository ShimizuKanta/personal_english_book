import type { Category, Lesson, Entry } from "../types";
import { records } from "./store";
export const asset = (path: string) =>
  import.meta.env.BASE_URL + "lessons/" + path;
async function get(path: string) {
  const response = await fetch(asset(path), { cache: "no-cache" });
  if (!response.ok) throw Error(path);
  return response.json();
}
export async function catalog(): Promise<Category[]> {
  const data = await get("index.json");
  if (!Array.isArray(data.categories)) throw Error();
  return data.categories;
}
export async function loadLesson(entry: Entry): Promise<Lesson> {
  const l = await get(entry.path);
  if (l.id !== entry.id || l.revision !== entry.revision || !l.pages?.length)
    throw Error();
  return l;
}
export const status = (e: Entry) => records.progress[e.id]?.status;
export const completed = (entries: Entry[]) =>
  entries.filter((e) => status(e) === "completed").length;
