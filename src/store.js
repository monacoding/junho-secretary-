// 발행 이력을 data/feed.json 에 기록한다.
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./config.js";

const DATA_DIR = join(ROOT, "data");
const FEED_PATH = join(DATA_DIR, "feed.json");

export function readFeed() {
  if (!existsSync(FEED_PATH)) return [];
  try {
    return JSON.parse(readFileSync(FEED_PATH, "utf8"));
  } catch {
    return [];
  }
}

// 발행 결과를 피드에 추가하고 저장.
export function appendToFeed(entry) {
  mkdirSync(DATA_DIR, { recursive: true });
  const feed = readFeed();
  feed.push(entry);
  writeFileSync(FEED_PATH, JSON.stringify(feed, null, 2), "utf8");
  return feed;
}

export { FEED_PATH };
