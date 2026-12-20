// Cuts the backend's OpenAPI file down to the schemas this app reads and writes src/api/schema.ts.
// The whole file is 2.5 MB of types for 800+ paths; the app talks to about thirty of them.
//   npm run api:types -- ../../frontend/targetolog-ai-frontend/docs/api/openapi.json
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ROOTS = [
  "TokenPair", "UserOut", "BusinessListOut", "CabinetOut", "NumbersOut",
  "CampaignList", "CampaignDetail", "ControlState", "CampaignAd",
  "LeadListOut", "LeadDetailOut", "VerdictIn",
  "app__modules__crm__schemas__BoardOut", "CardViewOut",
  "PlansOut", "StatusOut", "DisplayOut", "app__modules__autopay__schemas__CardOut", "BusinessDetailOut",
];

const file = process.argv[2];
if (!file) throw new Error("usage: npm run api:types -- <path to openapi.json>");
const spec = JSON.parse(readFileSync(file, "utf8"));
const all = spec.components.schemas;
const kept = {};
const take = name => {
  if (kept[name]) return;
  if (!all[name]) throw new Error(`The backend no longer has the schema ${name}`);
  kept[name] = all[name];
  for (const [, ref] of JSON.stringify(all[name]).matchAll(/#\/components\/schemas\/([^"]+)"/g)) take(ref);
};
ROOTS.forEach(take);

const cut = join(mkdtempSync(join(tmpdir(), "tg-api-")), "cut.json");
writeFileSync(cut, JSON.stringify({ openapi: "3.1.0", info: spec.info, paths: {}, components: { schemas: kept } }));
// Run on its own: openapi-typescript does not accept the TypeScript version Expo pins as a peer.
execFileSync("npx", ["--yes", "-p", "openapi-typescript@7", "-p", "typescript@5", "openapi-typescript", cut, "--default-non-nullable", "false", "-o", "src/api/schema.ts"], { stdio: "inherit" });
console.log(`${Object.keys(kept).length} schemas → src/api/schema.ts`);
