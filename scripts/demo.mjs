// Runs Expo with the sample data. `NAME=1 command` in package.json is not understood by the Windows shell.
//   node scripts/demo.mjs start --web
import { createRequire } from "node:module";

process.env.EXPO_PUBLIC_DEMO = "1";
createRequire(import.meta.url)("expo/bin/cli");
