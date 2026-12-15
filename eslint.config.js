const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  { ignores: ["dist/*", "android/*", "ios/*", ".expo/*", "src/api/schema.ts"] },
  {
    rules: {
      // For HTML; in React Native an apostrophe inside <Text> is plain text, and Uzbek is full of them.
      "react/no-unescaped-entities": "off",
      "no-console": "error",
    },
  },
  // Jest mocks and the demo switch need a require() that runs, or is dropped, in place.
  { files: ["**/*.test.ts", "src/app/_layout.tsx"], rules: { "@typescript-eslint/no-require-imports": "off" } },
  { files: ["scripts/**"], rules: { "no-console": "off" } },
]);
