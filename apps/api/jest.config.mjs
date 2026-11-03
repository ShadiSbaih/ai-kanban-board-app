import { createDefaultEsmPreset } from "ts-jest";
export default {
  ...createDefaultEsmPreset({ tsconfig: "tsconfig.test.json" }),
  testEnvironment: "node",
  testMatch: ["**/test/**/*.spec.ts"],
  setupFiles: ["<rootDir>/test/env.ts"],
  moduleNameMapper: { "^(\\.{1,2}/.*)\\.js$": "$1" },
  testTimeout: 20000,
};
