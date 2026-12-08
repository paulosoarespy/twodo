import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "tokens.css"), "utf8");

describe("tokens v2", () => {
  it.each([
    "--bg-page: #F7F5F2",
    "--bg-sunken: #EFECE8",
    "--text-secondary: #6B6B73",
    "--status-perigo: #D62933",
    "--cat-filmes-acento: #6D28D9",
    "--cat-viagens-suave: #E0F2FE",
    "--primary-foreground: #FFFFFF",
  ])("declara %s", (token) => {
    expect(css).toContain(token);
  });
});
