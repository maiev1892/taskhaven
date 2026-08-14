import { access, mkdir, readFile, writeFile } from "node:fs/promises";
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
const clientDirectory = new URL("../dist/client/", import.meta.url);
const indexFile = new URL("index.html", clientDirectory);
await mkdir(clientDirectory, { recursive: true });

// Tauri serves bundled files through its own protocol. Relative URLs work for
// both that protocol and a nested installation path; root-relative URLs can
// resolve outside the packaged asset scope and leave the app unstyled.
const html = (await response.text())
  .replaceAll('href="/', 'href="./')
  .replaceAll('src="/', 'src="./')
  .replace("<head>", '<head><meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate"><meta http-equiv="Pragma" content="no-cache"><meta http-equiv="Expires" content="0">');
await writeFile(indexFile, html);

if (!html.includes('http-equiv="Cache-Control"')) {
  throw new Error("Desktop shell is missing its WebView cache policy");
}

const assetReferences = [...html.matchAll(/(?:href|src)="\.\/([^"#?]+\.(?:css|js))[^"]*"/g)]
  .map((match) => match[1]);
if (!assetReferences.some((asset) => asset.endsWith(".css")) || !assetReferences.some((asset) => asset.endsWith(".js"))) {
  throw new Error("Desktop shell is missing its CSS or JavaScript entry asset");
}
await Promise.all(assetReferences.map((asset) => access(new URL(asset, clientDirectory))));

const cssFiles = [...new Set(assetReferences.filter((asset) => asset.endsWith(".css")))];
await Promise.all(cssFiles.map(async (asset) => {
  const cssUrl = new URL(asset, clientDirectory);
  const css = await readFile(cssUrl, "utf8");
  // CSS lives in _next/static/css, one directory below _next/static.
  await writeFile(cssUrl, css.replaceAll("url(/_next/static/", "url(../"));
}));
