import http from "node:http";
import fs from "node:fs";
const port = Number(process.env.PORT || 4184);
http
  .createServer((req, res) => {
    const file = req.url.split("?")[0].slice(1) || "index.html";
    if (
      !["index.html", "app.js", "app.css", "optics.js", "credits.txt"].includes(
        file,
      )
    ) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.setHeader(
      "Content-Type",
      ({ html: "text/html", js: "text/javascript", css: "text/css" }[
        file.split(".")[1]
      ] || "text/plain") + "; charset=utf-8",
    );
    res.end(fs.readFileSync("dist/" + file));
  })
  .listen(port, "127.0.0.1", () =>
    console.log("TRACE/84 running at http://127.0.0.1:" + port),
  );
