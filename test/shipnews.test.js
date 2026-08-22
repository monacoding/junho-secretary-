// 신문 작법 하드 게이트(checkNewsGates) 단위 테스트 — 위반 케이스와 통과 케이스를 검증한다.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkNewsGates, isDuplicate, newsFacts, sameEvent, fingerprint } from "../src/shipnews.js";

test("checkNewsGates: 정형을 지킨 원고는 위반 없이 통과한다", () => {
  const good = [
    "# HD현대중공업, 오세아니아 선사와 LNG선 2척 계약…7439억 규모",
    "",
    "HD현대중공업은 오세아니아 지역 선사와 액화천연가스운반선(LNGC) 2척 건조 계약을 체결했다고 14일 공시했다.",
    "",
    "계약 규모는 약 5억1200만 달러(7439억원)로, 지난해 매출액의 4.0%에 해당한다. 선박은 울산 조선소에서 건조해 2029년 3월 30일까지 순차 인도한다.",
    "",
    "HD현대중공업은 올해 들어 현재까지 상선 85억1400만 달러를 수주했다. 연간 목표 114억7천만 달러의 74.2% 수준이다.",
    "",
    "LNG운반선 발주는 환경규제 강화에 따른 노후선 교체 수요와 카타르·미국 액화 프로젝트의 신규 물량이 겹치며 이어지고 있다.",
    "",
    '회사 관계자는 "고부가 선종 중심의 수익성 위주 선별 수주 기조를 유지하겠다"고 말했다.',
    "",
    "한편 클락슨리서치에 따르면 17만4000㎥급 LNG운반선의 최근 신조선가는 2억4850만 달러 수준이다.",
  ].join("\n");
  assert.deepEqual(checkNewsGates(good), []);
});

test("checkNewsGates: 블로그체(불릿·마크다운 소제목·매체명 반복)를 전부 잡아낸다", () => {
  const bad = [
    "# HD현대중공업 대형 LNG 계약",
    "",
    "HD현대중공업이 대형 LNG 계약을 따냈다는 소식이 전해졌다.",
    "",
    "## 계약의 사실관계",
    "- 발주처: 오세아니아 지역 선사",
    "- 선종: LNG운반선 2척",
    "- 금액: 약 5억1200만 달러",
    "",
    "더구루 보도에 따르면 이번 계약은 2029년 3월까지 인도된다.",
    "더구루는 또한 이번 계약이 이례적이라고 전했다.",
    "",
    "## 국내 야드에는 어떤 의미인가",
    "이번 수주는 국내 조선업계에 시사하는 바가 크다.",
    "",
    "## 남은 관전 포인트",
    "앞으로 어떻게 될지 지켜볼 필요가 있다.",
  ].join("\n");
  const problems = checkNewsGates(bad);
  assert.ok(problems.some((p) => p.includes("불릿/번호 목록")), "불릿 위반 누락");
  assert.ok(problems.some((p) => p.includes("마크다운 소제목")), "## 위반 누락");
  assert.ok(problems.some((p) => p.includes("매체명 '더구루'")), "매체명 반복 위반 누락");
  assert.equal(problems.filter((p) => p.includes("불릿/번호 목록")).length, 3);
  assert.equal(problems.filter((p) => p.includes("마크다운 소제목")).length, 3);
});

test("checkNewsGates: 리드가 3문장을 넘으면 잡는다", () => {
  const body = [
    "# 제목",
    "",
    "HD현대중공업은 선박을 수주했다. 계약은 이달 체결됐다. 인도는 내년이다. 선사는 만족했다.",
    "",
    "두 번째 문단은 채움용 문장이다.",
  ].join("\n");
  const problems = checkNewsGates(body);
  assert.ok(problems.some((p) => p.includes("리드 문단이 4문장")), problems.join(" / "));
});

test("checkNewsGates: 물음표로 끝나는 소제목을 잡는다", () => {
  const body = [
    "# 제목",
    "",
    "HD현대중공업은 선박을 수주했다고 14일 공시했다.",
    "",
    "국내 조선업계에는 어떤 의미인가?",
    "",
    "이 대목은 본문 문단이다.",
  ].join("\n");
  const problems = checkNewsGates(body);
  assert.ok(problems.some((p) => p.includes("물음표로 끝나는")), problems.join(" / "));
});

test("checkNewsGates: 리드 숫자가 본문에서 반복되면 잡는다", () => {
  const body = [
    "# 제목",
    "",
    "HD현대중공업은 LNG운반선 2척을 수주했다고 14일 공시했다.",
    "",
    "이번 계약은 2척 인도로 마무리된다.",
  ].join("\n");
  const problems = checkNewsGates(body);
  assert.ok(problems.some((p) => p.includes("리드의 숫자 '2척'")), problems.join(" / "));
});

test("checkNewsGates: 리드가 배경 설명으로 시작하면 잡는다", () => {
  const body = [
    "# 제목",
    "",
    "친환경 선박 수요가 늘면서 국내 조선업계가 분주하다.",
    "",
    "HD현대중공업은 이런 흐름 속에서 계약을 체결했다.",
  ].join("\n");
  const problems = checkNewsGates(body);
  assert.ok(problems.some((p) => p.includes("배경 설명/시장 동향")), problems.join(" / "));
});

test("checkNewsGates: 금지어(정리하면 등)를 잡는다", () => {
  const body = [
    "# 제목",
    "",
    "HD현대중공업은 선박을 수주했다고 14일 공시했다.",
    "",
    "정리하면 이번 계약은 회사 실적에 긍정적이다.",
  ].join("\n");
  const problems = checkNewsGates(body);
  assert.ok(problems.some((p) => p.includes("금지어 '정리하면'")), problems.join(" / "));
});

test("checkNewsGates: 문단이 4문장을 넘으면 잡는다", () => {
  const body = [
    "# 제목",
    "",
    "HD현대중공업은 선박을 수주했다고 14일 공시했다.",
    "",
    "계약 조건은 이렇다. 인도는 내년이다. 건조는 울산에서 한다. 선급은 로이드다. 연료는 LNG다.",
  ].join("\n");
  const problems = checkNewsGates(body);
  assert.ok(problems.some((p) => p.includes("2번째 문단이 5문장")), problems.join(" / "));
});

test("checkNewsGates: '~에 따르면' 이 2회를 넘으면 잡는다", () => {
  const body = [
    "# 제목",
    "",
    "HD현대중공업은 선박을 수주했다고 14일 공시했다.",
    "",
    "업계에 따르면 이번 계약은 이례적이다. 전문가에 따르면 전망도 밝다. 매체에 따르면 추가발주 가능성도 있다.",
  ].join("\n");
  const problems = checkNewsGates(body);
  assert.ok(problems.some((p) => p.includes("'~에 따르면' 표현이 3회")), problems.join(" / "));
});

// ── 중복 판정 — 같은 사건을 매체·언어만 바꿔 다시 싣는 걸 막는다 ──────────────
// 실제 사고: 양밍해운 6척 수주가 국내 매체와 영문 매체로 두 번 발행됐다.
// 제목 단어가 하나도 안 겹쳐 지문 유사도가 0 이었고, URL 도 달라 그냥 통과했다.

test("isDuplicate: 같은 수주를 국내·영문 매체가 따로 써도 중복으로 잡는다", () => {
  const seen = {
    items: [
      {
        url: "https://theguru.co.kr/news/article.html?no=104654",
        title: "캐나다 실패 딛고 한화오션, '1조8000억 규모' 대만발 대형 컨테이너선 6척 수주",
        fp: fingerprint("캐나다 실패 딛고 한화오션, '1조8000억 규모' 대만발 대형 컨테이너선 6척 수주"),
      },
    ],
  };
  const item = {
    link: "https://splash247.com/hanwha-ocean-wins-yang-ming-boxship-order/",
    title: "Hanwha Ocean secures 6 LNG dual-fuel containerships from Yang Ming",
  };
  assert.equal(isDuplicate(item, seen), true);
});

test("isDuplicate: 같은 조선소라도 척수가 다르면 다른 사건이다", () => {
  const seen = {
    items: [{ url: "https://a.example/1", title: "한화오션, 양밍해운 컨테이너선 6척 수주", fp: [] }],
  };
  const item = { link: "https://b.example/2", title: "한화오션, 컨테이너선 12척 추가 수주" };
  assert.equal(isDuplicate(item, seen), false);
});

test("isDuplicate: 조선소·척수·선종이 같아도 발주처가 다르면 다른 사건이다", () => {
  const seen = {
    items: [{ url: "https://a.example/1", title: "한화오션, 양밍해운 LNG운반선 4척 수주", fp: [] }],
  };
  const item = { link: "https://b.example/2", title: "한화오션, 카타르에너지 LNG운반선 4척 수주" };
  assert.equal(isDuplicate(item, seen), false);
});

test("isDuplicate: 다른 조선소의 같은 규모 계약은 중복이 아니다", () => {
  const seen = {
    items: [{ url: "https://a.example/1", title: "한화오션, 컨테이너선 6척 수주", fp: [] }],
  };
  const item = { link: "https://b.example/2", title: "삼성중공업, 컨테이너선 6척 수주" };
  assert.equal(isDuplicate(item, seen), false);
});

test("newsFacts: 한글·영문 제목에서 같은 뼈대를 뽑는다", () => {
  const ko = newsFacts("한화오션, 대만 양밍해운 LNG 이중연료 컨테이너선 6척 수주");
  const en = newsFacts("Hanwha Ocean books six... 6 vessels for Yang Ming");
  assert.deepEqual([...ko.builders], ["hanwha-ocean"]);
  assert.deepEqual([...ko.clients], ["yangming"]);
  // 'LNG 이중연료 컨테이너선' 은 컨테이너선이다 — LNG운반선으로 분류하면 안 된다.
  assert.deepEqual([...ko.types], ["container"]);
  assert.equal(ko.count, 6);
  assert.equal(en.count, 6);
  assert.deepEqual([...en.builders], ["hanwha-ocean"]);
});

test("newsFacts: 척수를 못 읽으면 사건 비교를 하지 않는다(과잉 차단 방지)", () => {
  const a = newsFacts("한화오션, 컨테이너선 수주 소식");
  const b = newsFacts("한화오션, 컨테이너선 신규 계약");
  assert.equal(a.count, null);
  assert.equal(sameEvent(a, b), false);
});
