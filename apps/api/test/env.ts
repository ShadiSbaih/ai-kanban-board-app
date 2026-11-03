import "reflect-metadata";
import "dotenv/config";
const integration = process.argv.some((x) => x === "integration");
if (integration && !process.env.TEST_DATABASE_URL)
  throw new Error(
    "Set TEST_DATABASE_URL to a dedicated PostgreSQL test database with migrations applied.",
  );
process.env.DATABASE_URL = integration
  ? process.env.TEST_DATABASE_URL
  : "postgresql://unused:unused@127.0.0.1:1/unused";
process.env.JWT_SECRET = "test-only-signing-secret-at-least-32-characters";
process.env.GEMINI_API_KEY = "";
process.env.GEMINI_MODEL = "";
