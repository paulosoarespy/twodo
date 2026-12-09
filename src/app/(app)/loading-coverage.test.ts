import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(process.cwd(), "src/app/(app)");

function pages(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return pages(p);
    return name === "page.tsx" ? [dir] : [];
  });
}

describe("esqueleto de carregamento", () => {
  it("toda tela de (app) tem loading.tsx próprio (menos as que só redirecionam)", () => {
    const missing = pages(ROOT).filter((dir) => {
      const src = readFileSync(join(dir, "page.tsx"), "utf8");
      const onlyRedirect = /redirect\(/.test(src) && !/return\s*\(/.test(src);
      return !onlyRedirect && !existsSync(join(dir, "loading.tsx"));
    });
    expect(missing.map((d) => d.slice(ROOT.length))).toEqual([]);
  });
});
