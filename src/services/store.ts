import { openDB, type IDBPDatabase } from "idb";
import {
  colors,
  type Settings,
  type Stroke,
  type Progress,
  type Page,
} from "../types";

type Records = {
  annotations: Record<string, Stroke[]>;
  answers: Record<
    string,
    { value: string; revision: number; updatedAt: number }
  >;
  progress: Record<string, Progress>;
  settings: Record<string, Settings>;
};
const blank = () => Object.create(null);
export const records: Records = {
  annotations: blank(),
  answers: blank(),
  progress: blank(),
  settings: blank(),
};
const stores = Object.keys(records) as (keyof Records)[];
let db: IDBPDatabase | undefined;
export const defaults: Settings = {
  pen: { color: colors.pen[0], width: 4 },
  marker: { color: colors.marker[0], width: 20 },
  voices: {},
  finger: true,
};
export const inkKey = (id: string, page: Page) =>
  [id, page.id, page.layoutVersion, "v1"].join("/");
export async function initialize() {
  const database = await openDB("personal-english-book", 1, {
    upgrade(db) {
      for (const s of stores) db.createObjectStore(s);
    },
  });
  const tx = database.transaction(stores);
  const loaded = await Promise.all(
    stores.map(async (s) => {
      const store = tx.objectStore(s);
      const [keys, values] = await Promise.all([
        store.getAllKeys(),
        store.getAll(),
      ]);
      return Object.assign(
        blank(),
        Object.fromEntries(keys.map((k, i) => [String(k), values[i]])),
      );
    }),
  );
  await tx.done;
  stores.forEach((s, i) => (records[s] = loaded[i]));
  db = database;
}
const pending = new Map<string, number>();
function write(s: keyof Records, key: string) {
  if (!db) return;
  db.put(s, records[s][key], key).catch(() =>
    window.dispatchEvent(new Event("storagefailure")),
  );
}
export function save<S extends keyof Records>(
  s: S,
  key: string,
  value: Records[S][string],
) {
  records[s][key] = value;
  if (s !== "answers") return write(s, key);
  clearTimeout(pending.get(key));
  pending.set(
    key,
    window.setTimeout(() => {
      pending.delete(key);
      write(s, key);
    }, 250),
  );
}
export function flush() {
  for (const [key, timer] of pending) {
    clearTimeout(timer);
    write("answers", key);
  }
  pending.clear();
}
window.addEventListener("pagehide", flush);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) flush();
});
