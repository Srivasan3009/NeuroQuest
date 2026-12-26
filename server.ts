import path from "node:path";
import { fileURLToPath } from "node:url";
import { app } from "./backend/app.ts";

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT) || 3000;

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer } = await import("vite");
    const vite = await createServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    const { default: express } = await import("express");
    const dist = path.join(root, "dist");
    app.use(express.static(dist));
    app.get("/{*splat}", (_req, res) => res.sendFile(path.join(dist, "index.html")));
  }
  app.listen(port, "0.0.0.0", () => console.log("NeuroQuest listening on port " + port));
}
startServer().catch((error) => {
  console.error("Failed to start NeuroQuest:", error);
  process.exit(1);
});
