import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, cpSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { catalog } from "./build-lesson-index.mjs";
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "book-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = join(root, "daily", "one");
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(root, "daily", "category.json"),
    JSON.stringify({ id: "daily", title: "Daily", titleJa: "日常", order: 1 }),
  );
  const lesson = {
    id: "one",
    revision: 1,
    order: 1,
    title: "One",
    titleJa: "一",
    schemaVersion: 1,
    pages: [
      {
        id: "p1",
        layoutVersion: 1,
        blocks: [{ id: "a", type: "text", text: "Hi" }],
      },
    ],
  };
  const write = () =>
    writeFileSync(join(dir, "lesson.json"), JSON.stringify(lesson));
  write();
  return { root, dir, lesson, write };
}
test("image optional, move between categories and preserve id", (t) => {
  const { root, dir } = fixture(t);
  assert.equal(catalog(root).categories[0].lessons[0].cover, undefined);
  const travel = join(root, "travel");
  mkdirSync(travel);
  writeFileSync(
    join(travel, "category.json"),
    JSON.stringify({
      id: "travel",
      title: "Travel",
      titleJa: "旅行",
      order: 0,
    }),
  );
  cpSync(dir, join(travel, "one"), { recursive: true });
  assert.throws(() => catalog(root), /Duplicate ID/);
  rmSync(dir, { recursive: true });
  const index = catalog(root);
  assert.equal(index.categories[0].lessons[0].path, "travel/one/lesson.json");
  assert.deepEqual(index.categories[1].lessons, []);
});
for (const [name, mutate] of [
  ["mismatched id", (l) => (l.id = "bad")],
  ["duplicate page", (l) => l.pages.push(l.pages[0])],
  ["duplicate block", (l) => l.pages[0].blocks.push(l.pages[0].blocks[0])],
  ["unknown block", (l) => (l.pages[0].blocks[0].type = "html")],
  [
    "incorrect choice",
    (l) =>
      l.pages[0].blocks.push({
        id: "b",
        type: "exercise",
        kind: "choice",
        options: ["X", "Y"],
        answer: "Z",
        prompt: "Pick",
      }),
  ],
  ...["../escape.svg", "images/missing.svg", "https://example.com/a.png"].map(
    (src) => [
      src,
      (l) =>
        l.pages[0].blocks.push({ id: "b", type: "image", src, alt: "view" }),
    ],
  ),
])
  test("reject " + name, (t) => {
    const { root, lesson, write } = fixture(t);
    mutate(lesson);
    write();
    assert.throws(() => catalog(root));
  });
