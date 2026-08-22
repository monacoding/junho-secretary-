// 편집국 CLI — 초고 준비·상신, 발행/반려, 출고대기 조회, 슬랙 상주.
//   npm run newsroom -- desk "<부서>" "<주제>"   초고 준비 → 편집장 검수 → (승인 시) 발행
//   npm run newsroom -- hire <slug>              신입 기자 온보딩 점검·마무리
//   npm run newsroom -- list                     출고대기 목록
//   npm run newsroom -- publish <id>             해당 초고 발행(승인)
//   npm run newsroom -- reject <id> "<사유>"      반려
//   npm run newsroom -- demo                      샘플 출고 카드 렌더(슬랙/발행 없음)
//   npm run newsroom -- serve                     Socket Mode 상주(버튼 클릭 수신)
import "./config.js";
import { DESKS } from "./press-agents.js";
import {
  runDesk, publishDraft, rejectDraft, listDrafts, submitForApproval, handleAction,
} from "./newsroom.js";
import {
  hasSlack, hasSocketMode, runSocketMode, renderCardText, deskChannel, ensureDeskChannels, OPS_CHANNEL, ADSALES_CHANNEL,
} from "./slack.js";

const [cmd, ...rest] = process.argv.slice(2);

async function main() {
  switch (cmd) {
    case "desk": {
      const [desk, ...t] = rest;
      const topic = t.join(" ").trim();
      if (!desk || !topic) return fail(`부서와 주제를 적어줘: npm run newsroom -- desk "조선·해양" "<주제>"\n부서: ${Object.keys(DESKS).join(", ")}`);
      const r = await runDesk(desk, topic, { deps: { timeoutMs: 15 * 60 * 1000 } });
      if (!r.ok) return fail(r.error);
      if (r.approved === false) { console.log(`\n⛔ 편집장 반려 — 발행 안 함\n   사유: ${r.draft.editorNotes || ""}`); break; }
      console.log(`\n🗞️  편집장 승인 → 발행 완료 — ${r.draft.headline}\n   ${r.link || ""}`);
      break;
    }
    case "image": {
      // 수동 커버 요청 — npm run newsroom -- image "조선·해양" "제목" "주문(선택)"
      const [desk, title, ...b] = rest;
      if (!desk || !title) return fail('부서와 제목을 적어줘: npm run newsroom -- image "조선·해양" "<제목>" "<주문>"');
      const { requestImage, DESIGNER } = await import("./designer.js");
      const r = await requestImage({ from: "형(수동)", desk, title, brief: b.join(" ") });
      if (!r.ok) return fail("이미지를 못 구했어(생성 키·스톡 모두 실패).");
      console.log(`✅ ${DESIGNER.name} 납품 (${r.source}) → ${r.url}`);
      break;
    }
    case "setup-channels": {
      if (!hasSlack()) return fail("SLACK_BOT_TOKEN 이 없어.");
      const { DESIGNER } = await import("./designer.js");
      // 부서 방 + 디자인 방을 만들고, users:read 가 있으면 사람 멤버(형)를 자동 초대한다.
      const r = await ensureDeskChannels({ autoInvite: true, extraChannels: [DESIGNER.channel, OPS_CHANNEL, ADSALES_CHANNEL] });
      for (const c of r) {
        if (c.error) console.log(`  ⚠️ #${c.name} — ${c.error}`);
        else console.log(`  ${c.created ? "🆕 만듦" : "✅ 있음"}  #${c.name}${c.invited ? "  · 형 초대함" : ""}`);
      }
      break;
    }
    case "hire": {
      // 채용 마무리 점검 — press/HIRING.md 의 체크리스트를 기계가 대신 센다.
      const slug = rest[0];
      if (!slug) return fail(`기자 slug 를 적어줘: npm run newsroom -- hire <slug>\n등록된 부서: ${Object.entries(DESKS).map(([d, s]) => `${d}=${s}`).join(", ")}`);
      const { inspectHire } = await import("./newsroom-hire.js");
      const r = await inspectHire(slug);
      if (r.error) return fail(r.error);
      console.log(`\n── 온보딩 점검: ${r.reporter.name} (${r.desk}) ──`);
      for (const row of r.rows) console.log(`  ${row.ok ? "✅" : "❌"} ${row.label}${row.ok || !row.fix ? "" : `\n       ↳ ${row.fix}`}`);
      console.log(r.ok ? "\n🎉 온보딩 완료 — 이 기자는 바로 취재·발행할 수 있어." : "\n⚠️ 위 ❌ 를 해결해야 이 기자 기사가 지면에 제대로 나간다. press/HIRING.md 참고.");
      break;
    }
    case "list": {
      const drafts = listDrafts().filter((d) => d.status === "awaiting");
      if (!drafts.length) { console.log("출고대기 없음."); break; }
      console.log("── 출고대기 ──");
      for (const d of drafts) console.log(`  ${d.id}  [${d.desk}] ${d.headline}`);
      break;
    }
    case "publish": {
      const r = await publishDraft(rest[0], { actor: "형(CLI)" });
      if (!r.ok) return fail(r.error);
      console.log(`✅ 발행: ${r.title}\n   ${r.link}`);
      break;
    }
    case "reject": {
      const r = await rejectDraft(rest[0], { reason: rest.slice(1).join(" "), actor: "형(CLI)" });
      if (!r.ok) return fail(r.error);
      console.log(`⛔ 반려: ${r.draft.headline}`);
      break;
    }
    case "demo": {
      // 슬랙·발행 없이 출고 카드가 어떻게 생겼는지만 보여준다.
      const sample = {
        id: "DEMO-0001", desk: "조선·해양", reporter: "최도현",
        headline: "한화오션, 대만 양밍해운 LNG 이중연료 컨테이너선 6척 수주…'1조8000억' 규모",
        lead: "한화오션이 대만 양밍해운으로부터 1만3000TEU급 LNG 이중연료 컨테이너선 6척을 수주했다. 최대 옵션 포함 계약 규모는 12억4000만 달러(약 1조8000억원)다.",
        factcheck: "이상 없음. 선가·환율(1350원) 적정. '이중연료 컨테이너선'은 LNG운반선이 아니라 컨테이너선이 맞음 — 카테고리 조선·해양 유지.",
        sources: ["https://splash247.com/example", "https://theguru.co.kr/example"],
      };
      console.log("\n출고대기 채널에 이렇게 올라가:\n");
      console.log(renderCardText(sample));
      console.log("\n편집장(남기훈)이 승인하면 → 저장된 이 초고 그대로 detail.press 에 나가고 #발행완료 에 링크가 떠. 형은 안 눌러도 돼.");
      break;
    }
    case "serve": {
      if (!hasSocketMode()) return fail("Socket Mode 토큰이 없어. .env 에 SLACK_BOT_TOKEN + SLACK_APP_TOKEN 을 넣어줘.");
      const { slackApi } = await import("./slack.js");
      const { handleSlackMessage } = await import("./slack-relay.js");
      // 봇 자기 user id — 자기가 쓴 글엔 반응하지 않으려고.
      const botUserId = await slackApi("auth.test").then((r) => r.user_id).catch(() => null);
      console.log("🛰️  편집국 슬랙 상주 시작 — 버튼 클릭 + 채널 대화 대기 중… (Ctrl+C 로 종료)");
      await runSocketMode({
        onAction: (payload) => handleAction(payload),
        // 채널 메시지 → 담당 기자/디자이너/편집장이 클로드로 답한다(텔레그램 릴레이와 동일).
        onEvent: async (event) => {
          if (event?.type !== "message") return null;
          console.log(`📨 이벤트 수신 ch=${event.channel} user=${event.user || "-"} subtype=${event.subtype || "-"} text=${(event.text || "").slice(0, 40)}`);
          const r = await handleSlackMessage(event, { botUserId });
          console.log(`   ↳ 처리결과 ok=${r?.ok} skip=${r?.skip || false} slug=${r?.slug || "-"}`);
          return r;
        },
      });
      await new Promise(() => {}); // 소켓 이벤트 대기
      break;
    }
    default:
      console.log(`편집국 CLI
  npm run newsroom -- desk "<부서>" "<주제>"   초고 준비 → 편집장 검수 → 발행
  npm run newsroom -- hire <slug>              신입 기자 온보딩 점검(press/HIRING.md)
  npm run newsroom -- list                     출고대기 목록
  npm run newsroom -- publish <id>             승인 발행
  npm run newsroom -- reject <id> "<사유>"      반려
  npm run newsroom -- demo                      샘플 카드 보기
  npm run newsroom -- serve                     슬랙 상주(버튼 수신)

슬랙 연동: ${hasSlack() ? "✅ 봇 토큰 있음" : "❌ SLACK_BOT_TOKEN 없음"} · ${hasSocketMode() ? "✅ Socket Mode 가능" : "❌ SLACK_APP_TOKEN 없음"}`);
  }
}

function fail(msg) { console.error(`❌ ${msg}`); process.exitCode = 1; }

await main();
