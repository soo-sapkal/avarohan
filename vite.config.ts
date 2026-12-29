import { defineConfig } from "vite";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

export default defineConfig({
  plugins: [
    {
      name: "offline-assets",
      apply: "build",
      generateBundle(_, bundle) {
        const urls = Object.keys(bundle).map((name) => "/" + name);
        if (!urls.includes("/index.html")) urls.push("/index.html");
        const version = createHash("sha256")
          .update(JSON.stringify(urls))
          .update(readFileSync("index.html"))
          .digest("hex");
        this.emitFile({
          type: "asset",
          fileName: "sw.js",
          source:
            'const cacheName = "avarohan-' +
            version +
            '";\nconst files = ' +
            JSON.stringify(urls) +
            ";\n" +
            readFileSync("worker.js", "utf8"),
        });
      },
    },
  ],
});
