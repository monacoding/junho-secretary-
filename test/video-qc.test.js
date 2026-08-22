// video-qc 순수 파서 단위 테스트 — ffmpeg/STT/claude 호출 없이 파싱 로직만 검증.
import { test } from "node:test";
import assert from "node:assert/strict";

const QC = await import("../src/video-qc.js");

test("parseSceneCuts: ffmpeg showinfo 출력에서 pts_time 목록을 뽑는다", () => {
  const sample = `
[Parsed_showinfo_1 @ 0x1] n:   0 pts:      0 pts_time:0.5       pos:    123
[Parsed_showinfo_1 @ 0x1] n:   1 pts:    150 pts_time:5.03      pos:    456
[Parsed_showinfo_1 @ 0x1] n:   2 pts:    300 pts_time:12.87     pos:    789
`;
  assert.deepEqual(QC.parseSceneCuts(sample), [0.5, 5.03, 12.87]);
});

test("parseSceneCuts: 컷 없으면 빈 배열", () => {
  assert.deepEqual(QC.parseSceneCuts("아무 내용 없음"), []);
});
