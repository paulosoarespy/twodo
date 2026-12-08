import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "..");

function tsxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return tsxFiles(p);
    return e.name.endsWith(".tsx") ? [p] : [];
  });
}

describe("tipografia v2", () => {
  it("nenhum componente usa a serif nem as fontes Instrument", () => {
    const bad = tsxFiles(SRC).filter((f) => {
      const s = readFileSync(f, "utf8");
      return s.includes("font-serif") || s.includes("Instrument_");
    });
    expect(bad).toEqual([]);
  });

  it("tokens.css declara as classes de card", () => {
    const css = readFileSync(join(__dirname, "tokens.css"), "utf8");
    expect(css).toContain(".text-card-title");
    expect(css).toContain(".text-legenda");
  });
});
