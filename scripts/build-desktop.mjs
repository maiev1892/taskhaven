import { mkdir, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const build = spawnSync(npm, ["run", "build"], { stdio: "inherit", shell: process.platform === "win32" });
if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status ?? 1);

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("desktop", Date.now().toString());
const { default: worker } = await import(workerUrl.href);
const response = await worker.fetch(
  new Request("http://tauri.local/", { headers: { accept: "text/html" } }),
  { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
  { waitUntil() {}, passThroughOnException() {} },
);
if (!response.ok) throw new Error(`Unable to render desktop shell: ${response.status}`);
await mkdir(new URL("../dist/client/", import.meta.url), { recursive: true });
await writeFile(new URL("../dist/client/index.html", import.meta.url), await response.text());
