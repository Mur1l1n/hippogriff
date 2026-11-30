import "dotenv/config";
import { createApp } from "./app.js";
import { prisma } from "./prisma.js";

const port = Number(process.env.PORT) || 3001;
const app = createApp({ prisma });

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
