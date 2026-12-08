import "dotenv/config";
import { createApp } from "./app.js";
import { environment, port } from "./config/env.js";
import { prisma } from "./config/prisma.js";

const app = createApp({ environment });

const server = app.listen(port, "0.0.0.0", () => {
  console.log(`API HIPPOGRIFF disponível na porta ${port}.`);
});

const shutdown = async () => {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
