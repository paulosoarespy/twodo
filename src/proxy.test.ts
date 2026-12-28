// @vitest-environment node
import { expect, it } from "vitest";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { config } from "./proxy";

const roda = (url: string) =>
  unstable_doesMiddlewareMatch({ config, nextConfig: {}, url });

it.each(["/", "/filmes", "/restaurantes/123"])("roda em %s", (url) => {
  expect(roda(url)).toBe(true);
});

it.each([
  "/_next/static/x.js",
  "/_next/image",
  "/favicon.ico",
  "/serwist/sw.js",
  "/api/version",
  "/icons/icon-192.png",
  "/apple-touch-icon.png",
  "/manifest.webmanifest",
])("não roda em %s", (url) => {
  expect(roda(url)).toBe(false);
});
