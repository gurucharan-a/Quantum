import { build } from "esbuild";
import { mkdirSync, copyFileSync, writeFileSync, readFileSync } from "node:fs";
mkdirSync("dist", { recursive: true });
const opts = {
  bundle: true,
  minify: true,
  target: "es2020",
  legalComments: "eof",
  define: { "process.env.NODE_ENV": '"production"' },
};
await build({
  ...opts,
  entryPoints: ["src/main.tsx"],
  outfile: "dist/app.js",
  loader: { ".woff2": "dataurl" },
});
await build({
  ...opts,
  entryPoints: ["src/optics.ts"],
  globalName: "Optics",
  outfile: "dist/optics.js",
});
copyFileSync("src/index.html", "dist/index.html");
let licenses = "";
for (const p of [
  "three",
  "lucide-react",
  "react",
  "react-dom",
  "scheduler",
  "@fontsource-variable/manrope",
  "@fontsource/ibm-plex-mono",
  "@fontsource/instrument-serif",
]) {
  for (const name of ["LICENSE", "LICENSE.txt", "LICENSE.md", "LICENSE-MIT"])
    try {
      licenses +=
        "\n" +
        p +
        "\n" +
        readFileSync("node_modules/" + p + "/" + name, "utf8") +
        "\n";
      break;
    } catch {}
}
writeFileSync("dist/credits.txt", licenses);

const script = (file) =>
  readFileSync("dist/" + file, "utf8").replaceAll("</script", "<\\/script");
const standalone = readFileSync("dist/index.html", "utf8")
  .replace(
    '<link rel="stylesheet" href="./app.css" />',
    () => "<style>" + readFileSync("dist/app.css", "utf8") + "</style>",
  )
  .replace(
    '<script src="./app.js"></script>',
    () =>
      '<script type="text/plain" id="offline-optics">' +
      script("optics.js") +
      "</script><script>" +
      script("app.js") +
      "</script>",
  );
if (!standalone.includes("<style>") || !standalone.includes("offline-optics"))
  throw new Error("Offline assembly failed");
writeFileSync("TRACE84.html", standalone);
