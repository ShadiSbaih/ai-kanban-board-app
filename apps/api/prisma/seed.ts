import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";
import bcrypt from "bcryptjs";
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
try {
  const password = process.env.DEMO_PASSWORD ?? "kanban-demo-2026";
  const user = await db.user.upsert({
    where: { email: "demo@kanban.local" },
    update: {},
    create: {
      name: "Demo User",
      email: "demo@kanban.local",
      password_hash: await bcrypt.hash(password, 10),
    },
  });
  const id = "00000000-0000-4000-8000-000000000001";
  await db.board.upsert({
    where: { id },
    update: {},
    create: {
      id,
      title: "Welcome to Kanban",
      owner_id: user.id,
      members: { create: { user_id: user.id, role: "owner" } },
      columns: {
        create: ["Todo", "In Progress", "Review", "Done"].map((title, i) => ({
          title,
          position: (i + 1) * 1000,
        })),
      },
    },
  });
  console.log(
    "Demo fixtures ready: demo@kanban.local (password from DEMO_PASSWORD or documented development default).",
  );
} finally {
  await db.$disconnect();
}
