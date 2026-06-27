// 비서 CLI — 자격증명 없이 store/brain 을 손으로 검증·사용하는 통로.
//   node src/secretary.js todo add "우유 사기"
//   node src/secretary.js todo list
//   node src/secretary.js todo done "우유"
//   node src/secretary.js schedule          # 오늘부터의 일정
//   node src/secretary.js reminder          # 남은 리마인더
//   node src/secretary.js brief             # 오늘 브리핑
//   node src/secretary.js "내일 2시 치과 일정 잡아줘"   # 자연어 → handleMessage
import "./config.js";
import * as store from "./secretary-store.js";
import { handleMessage, buildBriefing } from "./secretary-brain.js";

const [sub, ...rest] = process.argv.slice(2);
const arg = rest.join(" ").trim();

async function main() {
  switch (sub) {
    case "todo": {
      const [op, ...r] = rest;
      const body = r.join(" ").trim();
      if (op === "add") { const t = store.addTodo({ text: body }); console.log(`✅ 추가: ${t.text}`); }
      else if (op === "done") { const t = store.completeTodo(body); console.log(t ? `👏 완료: ${t.text}` : "못 찾음"); }
      else { const l = store.listTodos(); console.log(l.length ? l.map((t, i) => `${i + 1}. ${t.text}${t.due ? ` (마감 ${t.due})` : ""}`).join("\n") : "남은 할 일 없음"); }
      break;
    }
    case "schedule": {
      const l = store.listSchedule({ from: store.todayKst() });
      console.log(l.length ? l.map((s) => `${s.date} ${s.time}  ${s.title}${s.place ? ` @${s.place}` : ""}`).join("\n") : "일정 없음");
      break;
    }
    case "reminder": {
      const l = store.listReminders();
      console.log(l.length ? l.map((r) => `${r.datetime}  ${r.text}${r.repeat ? ` (${r.repeat})` : ""}`).join("\n") : "리마인더 없음");
      break;
    }
    case "brief":
      console.log(buildBriefing());
      break;
    case undefined:
      console.log('사용법: node src/secretary.js <todo|schedule|reminder|brief> 또는 "자연어 명령"');
      break;
    default: {
      // 자연어로 간주 → 한준호 라우팅 (claude 미로그인 시 일부 의도는 안내만)
      const text = [sub, ...rest].join(" ");
      const r = await handleMessage(text, {}, { useClaude: false });
      console.log(r.reply);
    }
  }
}
main().catch((e) => { console.error("오류:", e.message); process.exitCode = 1; });
