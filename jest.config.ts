import type { Config } from "jest";

const config: Config = {
  roots: ["<rootDir>/src"],
  transform: {
    "^.+\\.tsx?$": ["ts-jest", { tsconfig: { isolatedModules: true } }],
  },
  testEnvironment: "node",
  setupFilesAfterEnv: ["<rootDir>/src/test/setup.ts"],
  coverageThreshold: {
    global: {
      statements: 80.01,
      branches: 80.01,
      functions: 80.01,
      lines: 80.01,
    },
  },
  collectCoverageFrom: [
    "src/services/**/*.ts",
    "src/controllers/**/*.ts",
    "!**/__tests__/**",
  ],
};

export default config;
