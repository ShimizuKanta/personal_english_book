export type Meta = {
  id: string;
  title: string;
  titleJa: string;
  level?: string;
  revision: number;
};
export type Entry = Meta & { path: string; cover?: string; speakers: string[] };
export type Category = {
  id: string;
  title: string;
  titleJa: string;
  lessons: Entry[];
};
export type Line = {
  speaker: string;
  text: string;
  translation: string;
  id: string;
};
export type Block = { id: string } & (
  | { type: "conversation"; lines: Line[] }
  | { type: "reading"; text: string; translation: string }
  | { type: "text"; text: string }
  | {
      type: "expression";
      items: {
        phrase: string;
        meaning: string;
        note?: string;
        example?: string;
      }[];
    }
  | {
      type: "vocabulary";
      items: { term: string; meaning: string; example?: string }[];
    }
  | { type: "grammar"; title: string; text: string; examples: string[] }
  | {
      type: "exercise";
      kind: "choice" | "writing" | "fill";
      prompt: string;
      options?: string[];
      answer: string;
      answerExplanation?: string;
    }
  | { type: "note"; height: number }
  | {
      type: "image";
      height?: number;
      alt: string;
      caption?: string;
      src: string;
    }
);
export type Page = { id: string; layoutVersion: number; blocks: Block[] };
export type Lesson = Meta & { pages: Page[] };
export type Progress = {
  status: "completed" | "inProgress";
  lastPageId: string;
  lastViewedAt: number;
  updatedAt: number;
};
export type Tool = "pen" | "marker";
export type Mode = Tool | "erase" | "read";
export type Point = [number, number, number];
export type Stroke = {
  id: string;
  tool: Tool;
  color: string;
  width: number;
  points: Point[];
};
export type Settings = Record<Tool, { color: string; width: number }> & {
  voices: Record<string, string>;
  finger: boolean;
};
export const colors = {
  pen: ["#244475", "#c84a3c", "#157261", "#262426"],
  marker: ["#ffce17", "#fa8196", "#44d3ae", "#739cfa"],
};
export const sizes = { pen: [2, 4, 7], marker: [12, 20, 30] };
