// 운영 매니저 CLI — 지면 균형 점검·조정.
//   npm run balance                 지금 손잡이 + 최근 실적 보기
//   npm run balance -- review       배수현이 점검만 하고 판단을 보여줌(반영 안 함)
//   npm run balance -- apply        배수현이 점검하고 손잡이를 실제로 돌림(슬랙 보고)
//   npm run balance -- brief        아침 홈 현황 보고(슬랙 + 텔레그램). --dry 면 화면만
//   npm run balance -- set <뉴스상한> <제휴간격분>   형이 직접 지정
import "./config.js";
import { loadBalance, saveBalance, collectStats, formatStats, runBalanceCycle, runMorningBrief, LIMITS } from "./newsroom-balance.js";

const [cmd, ...rest] = process.argv.slice(2);

async function main() {
  switch (cmd) {
    case "review":
    case "apply": {
      const apply = cmd === "apply";
      const r = await runBalanceCycle({ apply, deps: { timeoutMs: 10 * 60 * 1000 } });
      if (!r.ok) return fail(`${r.error}${r.raw ? `\n원문: ${r.raw}` : ""}`);
      console.log(`\n[배수현 판단]\n${r.decision.reason}`);
      console.log(`  뉴스 하루 상한 → ${r.decision.newsDailyTarget}건`);
      console.log(`  제휴 글 간격  → ${r.decision.coupangCooldownMin}분`);
      if (!apply) { console.log("\n(review 라 반영 안 함. 적용하려면 apply)"); break; }
      console.log(r.changed ? "\n✅ 손잡이 조정 완료 — 슬랙에 보고함" : "\n➖ 손잡이 그대로 — 슬랙에 보고함");
      break;
    }
    case "brief": {
      // 아침 현황 보고 — --dry 면 화면에만 뿌리고 슬랙·텔레그램으로 안 보낸다.
      const send = !rest.includes("--dry");
      const r = await runMorningBrief({ send, deps: { timeoutMs: 10 * 60 * 1000 } });
      if (!r.ok) return fail(r.error);
      console.log(`\n${r.text}`);
      console.log(send ? "\n📮 #운영-배수현 + 텔레그램 발송 완료" : "\n(--dry 라 발송 안 함)");
      break;
    }
    case "set": {
      const [n, c] = rest.map(Number);
      if (!n || !c) return fail("사용법: npm run balance -- set <뉴스하루상한> <제휴간격분>");
      const saved = saveBalance({ newsDailyTarget: n, coupangCooldownMin: c }, { by: "형(직접)", reason: "발행인 지정" });
      console.log(`✅ 뉴스 하루 ${saved.newsDailyTarget}건 · 제휴 간격 ${saved.coupangCooldownMin}분`);
      if (saved.newsDailyTarget !== n || saved.coupangCooldownMin !== c) {
        console.log("   (안전 범위·1회 변경폭 제한에 걸려 일부 조정됨)");
      }
      break;
    }
    default: {
      const b = loadBalance();
      console.log(`\n[현재 손잡이]`);
      console.log(`  뉴스 하루 상한  ${b.newsDailyTarget}건   (범위 ${LIMITS.newsDailyTarget.min}~${LIMITS.newsDailyTarget.max})`);
      console.log(`  제휴 글 간격    ${b.coupangCooldownMin}분   (범위 ${LIMITS.coupangCooldownMin.min}~${LIMITS.coupangCooldownMin.max})`);
      console.log(b.updatedAt ? `  마지막 조정: ${b.updatedAt} · ${b.by}\n  사유: ${b.reason || "-"}` : "  아직 조정 이력 없음");
      const stats = await collectStats();
      if (stats.ok) console.log(`\n${formatStats(stats, b)}`);
      else console.log(`\n(실적 집계 불가: ${stats.error})`);
      console.log(`\n점검: npm run balance -- review   |   조정: npm run balance -- apply   |   보고: npm run balance -- brief`);
    }
  }
}

function fail(m) { console.error(`❌ ${m}`); process.exitCode = 1; }

await main();
