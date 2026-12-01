// npm run check-links: rewrites src/data/broken.json with posts that are gone or private.
// Stops at Meta's hourly limit; posts it didn't reach keep their previous answer.
import { readFile, writeFile } from "node:fs/promises";
import { checkPost } from "../src/lib/linkCheck.js";

const at = (path) => new URL(path, import.meta.url);
const ideas = JSON.parse(await readFile(at("../src/data/ideas.json"), "utf8"));
const broken = new Set(JSON.parse(await readFile(at("../src/data/broken.json"), "utf8")));
let checked = 0;

for (const idea of ideas) {
  const state = await checkPost(idea.shortcode);
  if (state === "limited") {
    console.log("Meta's request limit reached. Run again in an hour.");
    break;
  }
  if (state === "unknown") continue;
  checked += 1;
  if (state === "broken") broken.add(idea.shortcode);
  else broken.delete(idea.shortcode);
}

await writeFile(at("../src/data/broken.json"), JSON.stringify([...broken], null, 1) + "\n");
console.log(`Checked ${checked} of ${ideas.length}. ${broken.size} broken.`);
