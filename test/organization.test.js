// AI 조직 엔진 테스트 — 가짜 claude(deps 주입)로 사이클 전체(계획→실행→평가→학습→적응)를 검증.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { runOrgCycle, runOrg, loadEmployees, mergeLearnings, safeDeliverablePath, orgStatus, stopFilePath } from "../src/organization.js";

function makeCompany() {
  const dir = mkdtempSync(join(tmpdir(), "org-"));
  writeFileSync(join(dir, "COMPANY.md"), "# 테스트회사\n미션: 테스트");
  writeFileSync(join(dir, "OPERATIONS.md"), "# 운영\n주간 사이클");
  for (const slug of ["ceo-kim", "worker-lee"]) {
    mkdirSync(join(dir, "employees", slug), { recursive: true });
    writeFileSync(join(dir, "employees", slug, "AGENT.md"), `# ${slug === "ceo-kim" ? "김대표" : "이사원"} — 역할\n페르소나`);
  }
  return dir;
}

// 가짜 claude: 계획/평가/성찰(runJson)과 직원 실행(runText)을 순서 없이 프롬프트 내용으로 분기.
function fakeDeps({ score = 4 } = {}) {
  return {
    runJson: async (prompt) => {
      if (prompt.includes("과제를 배분")) {
        return { ok: true, data: { assignments: [
          { employee: "worker-lee", task: "니치 리서치 문서 작성", deliverable: "research/test-niche.md", needsApproval: false },
          { employee: "ceo-kim", task: "Etsy 스토어 실개설", deliverable: "", needsApproval: true },
        ], backlogAdd: ["다음 사이클: 원가 검증"], note: "테스트 방침" } };
      }
      if (prompt.includes("검수자")) return { ok: true, data: { score, issues: score < 3 ? ["근거 부족"] : [], learnings: ["니치 리서치엔 정량 근거가 필수다"] } };
      if (prompt.includes("운영 컨설턴트")) return { ok: true, data: { improve: ["과제엔 마감 기준을 명시한다"], nextTasks: ["플레이북 점검"] } };
      return { ok: true, data: {} };
    },
    runText: async () => ({ ok: true, out: "# 니치 리서치\n- 후보 A (추정)" }),
  };
}

test("직원 스캔: AGENT.md 에서 이름 파싱 + 총괄이 맨 앞", () => {
  const dir = makeCompany();
  const emps = loadEmployees(dir);
  assert.equal(emps.length, 2);
  assert.equal(emps.find((e) => e.slug === "ceo-kim").name, "김대표");
  assert.equal(emps[0].slug, "ceo-kim");
  // 총괄이 알파벳순으로 앞이 아니어도 맨 앞으로 온다
  mkdirSync(join(dir, "employees", "aa-junior"), { recursive: true });
  writeFileSync(join(dir, "employees", "aa-junior", "AGENT.md"), "# 신입 — 막내\n페르소나");
  const emps2 = loadEmployees(dir);
  assert.equal(emps2[0].slug, "ceo-kim");
});

test("경로 탈출 차단", () => {
  const dir = makeCompany();
  assert.equal(safeDeliverablePath(dir, "../밖의파일.md"), null);
  assert.ok(safeDeliverablePath(dir, "research/ok.md").startsWith(dir));
});

test("교훈 병합: 재확인 ↑ / 감쇠 / 망각", () => {
  const t = 1000;
  let { facts } = mergeLearnings([], ["교훈 하나"], t);
  assert.equal(facts[0].trust, 0.5);
  ({ facts } = mergeLearnings(facts, ["교훈 하나"], t + 1));
  assert.equal(facts[0].trust, 0.6);
  assert.equal(facts[0].hits, 1);
  const low = [{ id: "x", text: "죽을 교훈", trust: 0.21, hits: 0, added: 0, lastSeen: 0 }];
  const m = mergeLearnings(low, [], t);
  assert.equal(m.facts.length, 0);
  assert.equal(m.pruned.length, 1);
});

test("사이클 전체: 산출물 저장·승인 게이트·학습·백로그·보고서", async () => {
  const dir = makeCompany();
  const r = await runOrgCycle(dir, { deps: fakeDeps() });
  assert.ok(r.ok);
  assert.equal(r.cycle, 1);
  // 산출물이 실제 파일로 저장
  assert.ok(readFileSync(join(dir, "research/test-niche.md"), "utf8").includes("니치 리서치"));
  // 승인 필요 과제는 실행 안 되고 APPROVALS.md 적재
  assert.equal(r.held.length, 1);
  assert.ok(readFileSync(join(dir, "org/APPROVALS.md"), "utf8").includes("Etsy 스토어 실개설"));
  // 교훈 저장 + 렌더
  const learnings = JSON.parse(readFileSync(join(dir, "org/learnings.json"), "utf8"));
  assert.ok(learnings.some((f) => f.text.includes("정량 근거")));
  assert.ok(existsSync(join(dir, "org/LEARNINGS.md")));
  // 백로그에 새 일감
  const backlog = JSON.parse(readFileSync(join(dir, "org/backlog.json"), "utf8"));
  assert.ok(backlog.some((b) => b.title.includes("원가 검증")));
  // 보고서·상태
  assert.ok(readFileSync(join(dir, "org/cycles/1/report.md"), "utf8").includes("사이클 1"));
  assert.equal(orgStatus(dir).cycle, 1);
});

test("승인 대기함: 같은 안건은 사이클이 반복돼도 중복 적재 안 됨", async () => {
  const dir = makeCompany();
  await runOrgCycle(dir, { deps: fakeDeps() });
  await runOrgCycle(dir, { deps: fakeDeps() }); // 같은 needsApproval 과제가 또 상신됨
  const ap = readFileSync(join(dir, "org/APPROVALS.md"), "utf8");
  assert.equal(ap.split("Etsy 스토어 실개설").length - 1, 1);
});

test("직원이 Write 도구로 파일을 직접 쓰면 그 내용이 산출물·평가 대상이 됨", async () => {
  const dir = makeCompany();
  let evaluated = "";
  const deps = {
    runJson: async (prompt) => {
      if (prompt.includes("과제를 배분")) {
        return { ok: true, data: { assignments: [{ employee: "worker-lee", task: "긴 문서", deliverable: "research/direct.md", needsApproval: false }], backlogAdd: [], note: "" } };
      }
      if (prompt.includes("검수자")) { evaluated = prompt; return { ok: true, data: { score: 4, issues: [], learnings: [] } }; }
      return { ok: true, data: { improve: [], nextTasks: [] } };
    },
    // 직원이 파일을 직접 쓰고 응답엔 확인 한 줄만 (실제 claude Write 도구 시뮬레이션)
    runText: async () => {
      mkdirSync(join(dir, "research"), { recursive: true });
      writeFileSync(join(dir, "research/direct.md"), "# 직접 저장한 완결 문서\n끝.");
      return { ok: true, out: "저장 완료: research/direct.md (30자)" };
    },
  };
  const r = await runOrgCycle(dir, { deps });
  assert.ok(r.ok);
  assert.equal(r.results[0].saved, "research/direct.md");
  assert.ok(evaluated.includes("직접 저장한 완결 문서")); // 평가는 파일 내용 기준
});

test("낮은 점수는 재작업으로 백로그 복귀", async () => {
  const dir = makeCompany();
  await runOrgCycle(dir, { deps: fakeDeps({ score: 2 }) });
  const backlog = JSON.parse(readFileSync(join(dir, "org/backlog.json"), "utf8"));
  const rework = backlog.find((b) => b.title.startsWith("[재작업]"));
  assert.ok(rework);
  assert.equal(rework.owner, "worker-lee");
  assert.ok(rework.note.includes("근거 부족"));
});

test("상시 가동: STOP 파일 생기면 다음 사이클 진입 전에 멈춤", async () => {
  const dir = makeCompany();
  const results = await runOrg(dir, {
    cycles: Infinity,
    deps: fakeDeps(),
    cooldownMs: 0,
    onCycleEnd: (r) => { if (r.cycle === 2) writeFileSync(stopFilePath(dir), "stop"); },
  });
  assert.equal(results.length, 2); // 2사이클 후 STOP 감지 → 3사이클 진입 안 함
  assert.equal(orgStatus(dir).cycle, 2);
});

test("2사이클 연속: 교훈 재확인으로 신뢰도 상승", async () => {
  const dir = makeCompany();
  await runOrgCycle(dir, { deps: fakeDeps() });
  await runOrgCycle(dir, { deps: fakeDeps() });
  const learnings = JSON.parse(readFileSync(join(dir, "org/learnings.json"), "utf8"));
  const f = learnings.find((x) => x.text.includes("정량 근거"));
  assert.ok(f.trust > 0.5);
  assert.equal(orgStatus(dir).cycle, 2);
});
