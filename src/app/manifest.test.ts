import { expect, it } from "vitest";
import manifest from "./manifest";

it("manifest instalável no iPhone", () => {
  const m = manifest();
  expect(m.name).toBe("TwoDo");
  expect(m.short_name).toBe("TwoDo");
  expect(m.start_url).toBe("/");
  expect(m.display).toBe("standalone");
  expect(m.theme_color).toBe("#111114");
  expect(m.background_color).toBe("#111114");
  const icons = m.icons ?? [];
  expect(icons.some((i) => i.sizes === "192x192")).toBe(true);
  expect(icons.some((i) => i.sizes === "512x512")).toBe(true);
  expect(icons.some((i) => i.purpose === "maskable")).toBe(true);
});
