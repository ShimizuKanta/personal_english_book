import { readFileSync, readdirSync, writeFileSync, lstatSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv from "ajv";
const parse = (file) => JSON.parse(readFileSync(file, "utf8"));
const validator = (name) =>
  new Ajv().compile(
    parse(new URL("../schemas/" + name + ".schema.json", import.meta.url)),
  );
const category = validator("category"),
  lesson = validator("lesson");
function check(ok, msg) {
  if (!ok) throw new Error(msg);
}
function unique(set, id) {
  check(!set.has(id), "Duplicate ID: " + id);
  set.add(id);
}
function dirs(root) {
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => {
      check(!entry.isSymbolicLink(), "Invalid link: " + entry.name);
      return !entry.name.startsWith(".") && entry.isDirectory();
    })
    .map((d) => d.name);
}
function load(folder, name, validate) {
  const path = join(folder, name + ".json");
  check(lstatSync(path).isFile(), "Invalid file: " + path);
  const data = parse(path);
  check(
    validate(data),
    path +
      " " +
      (validate.errors || [])
        .slice(-3)
        .map((e) => e.instancePath + " " + e.message)
        .join("; "),
  );
  check(folder === join(folder, "..", data.id), "ID mismatch: " + path);
  return data;
}
const sort = (a, b) =>
  a.order - b.order || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
export function catalog(root) {
  const ids = new Set(),
    categories = dirs(root)
      .map((c) => {
        const base = join(root, c),
          cat = load(base, "category", category);
        const lessons = dirs(base)
          .map((id) => {
            const folder = join(base, id),
              { pages, ...meta } = load(folder, "lesson", lesson);
            unique(ids, id);
            const pageIDs = new Set(),
              blockIDs = new Set(),
              speakers = new Set();
            for (const page of pages) {
              unique(pageIDs, page.id);
              for (const block of page.blocks) {
                unique(blockIDs, block.id);
                if (block.type === "image") {
                  let file = folder;
                  for (const part of block.src.split("/")) {
                    file = join(file, part);
                    check(
                      !lstatSync(file).isSymbolicLink(),
                      "Invalid link: " + file,
                    );
                  }
                  check(lstatSync(file).isFile(), "Missing image: " + file);
                }
                if (block.type === "conversation") {
                  const lines = new Set();
                  for (const line of block.lines) {
                    unique(lines, line.id);
                    speakers.add(line.speaker);
                  }
                }
                if (block.kind === "choice")
                  check(
                    block.options.includes(block.answer),
                    "Invalid answer: " + block.id,
                  );
              }
            }
            const first = pages[0].blocks[0];
            return {
              ...meta,
              path: c + "/" + id + "/lesson.json",
              cover:
                first.type === "image"
                  ? c + "/" + id + "/" + first.src
                  : undefined,
              speakers: [...speakers],
            };
          })
          .sort(sort);
        return { ...cat, lessons };
      })
      .sort(sort);
  return { categories };
}
if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve("public/lessons");
  const index = catalog(root);
  writeFileSync(join(root, "index.json"), JSON.stringify(index, null, 2));
  console.log(
    index.categories.length +
      " categories, " +
      index.categories.flatMap((c) => c.lessons).length +
      " lessons",
  );
}
