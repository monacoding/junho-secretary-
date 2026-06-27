// 조선/엔지니어링 단위 변환 — 결정적·무료·즉답. claude 불필요.
// 같은 차원(dimension)끼리만 변환. 외부 의존성 0.

// key → { si: SI기준 계수, dim: 차원, label: 표기 }
export const UNIT_TABLE = {
  // 속도 (기준 m/s)
  "m/s": { si: 1, dim: "speed", label: "m/s" },
  "km/h": { si: 1 / 3.6, dim: "speed", label: "km/h" },
  kn: { si: 0.514444, dim: "speed", label: "kn" },
  mph: { si: 0.44704, dim: "speed", label: "mph" },
  // 길이 (기준 m)
  m: { si: 1, dim: "length", label: "m" },
  km: { si: 1000, dim: "length", label: "km" },
  nm: { si: 1852, dim: "length", label: "nm(해리)" },
  ft: { si: 0.3048, dim: "length", label: "ft" },
  in: { si: 0.0254, dim: "length", label: "in" },
  // 질량 (기준 kg)
  kg: { si: 1, dim: "mass", label: "kg" },
  t: { si: 1000, dim: "mass", label: "t" },
  lb: { si: 0.453592, dim: "mass", label: "lb" },
  // 힘 (기준 N)
  N: { si: 1, dim: "force", label: "N" },
  kN: { si: 1000, dim: "force", label: "kN" },
  kgf: { si: 9.80665, dim: "force", label: "kgf" },
  tonf: { si: 9806.65, dim: "force", label: "tonf" },
  // 동력 (기준 W)
  W: { si: 1, dim: "power", label: "W" },
  kW: { si: 1000, dim: "power", label: "kW" },
  hp: { si: 745.7, dim: "power", label: "hp" },
  PS: { si: 735.49875, dim: "power", label: "PS(마력)" },
  // 압력 (기준 Pa)
  Pa: { si: 1, dim: "pressure", label: "Pa" },
  kPa: { si: 1000, dim: "pressure", label: "kPa" },
  bar: { si: 100000, dim: "pressure", label: "bar" },
  MPa: { si: 1e6, dim: "pressure", label: "MPa" },
};

// 별칭 → canonical key (긴 별칭 우선 매칭 위해 길이순 정렬해 사용)
const ALIASES = {
  "m/s": "m/s", "메터퍼세컨드": "m/s",
  "km/h": "km/h", "kph": "km/h", "시속": "km/h",
  kn: "kn", knot: "kn", knots: "kn", 노트: "kn",
  mph: "mph",
  km: "km", 킬로미터: "km",
  nm: "nm", 해리: "nm", "n mile": "nm", nmi: "nm",
  ft: "ft", feet: "ft", foot: "ft", 피트: "ft",
  in: "in", inch: "in", 인치: "in",
  kg: "kg", 킬로그램: "kg",
  t: "t", ton: "t", tonne: "t", 톤: "t",
  lb: "lb", lbs: "lb", pound: "lb", 파운드: "lb",
  N: "N", kgf: "kgf", tonf: "tonf", // kN(킬로뉴턴)은 convert에서 대문자 'N'으로 노트와 구분

  kW: "kW", 킬로와트: "kW",
  hp: "hp", 마력: "PS", PS: "PS", ps: "PS",
  W: "W",
  bar: "bar", kPa: "kPa", MPa: "MPa", Pa: "Pa",
  m: "m", 미터: "m",
};

const VAR_KEYWORDS = /(노트|kn\b|knot|km\/h|m\/s|mph|마력|hp\b|kw\b|kn\b|kgf|tonf|해리|nm\b|피트|ft\b|마일|bar\b|kpa|mpa|톤\b|ton\b|파운드|lb\b)/i;
const CONV_KEYWORDS = /(변환|환산|으로|로|→|->|\bto\b|얼마)/i;

// 변환 의도처럼 보이는가 (숫자 + 단위 + 변환 신호)
export function looksLikeCalc(text) {
  return /-?\d/.test(text) && VAR_KEYWORDS.test(text) && CONV_KEYWORDS.test(text);
}

// 텍스트에서 "값 단위 → 단위" 파싱 후 변환. 반환: {ok, value, from, to, result, note, error}
export function convert(text) {
  const numM = String(text).match(/-?\d+(?:\.\d+)?/);
  if (!numM) return { ok: false, error: "숫자를 못 찾았어" };
  const value = Number(numM[0]);

  // 별칭을 길이 내림차순으로 텍스트에서 탐색(겹침 방지).
  const aliasList = Object.keys(ALIASES).sort((a, b) => b.length - a.length);
  const lower = String(text).toLowerCase();
  const found = [];
  const used = Array(lower.length).fill(false);
  for (const alias of aliasList) {
    const a = alias.toLowerCase();
    let idx = lower.indexOf(a);
    while (idx !== -1) {
      if (!used.slice(idx, idx + a.length).some(Boolean)) {
        for (let k = idx; k < idx + a.length; k++) used[k] = true;
        let key = ALIASES[alias];
        // 'kn'(노트) 위치가 원문에서 'kN'(대문자 N)이면 킬로뉴턴(힘)으로 해석.
        if (key === "kn" && String(text).slice(idx, idx + 2) === "kN") key = "kN";
        found.push({ pos: idx, key });
      }
      idx = lower.indexOf(a, idx + a.length);
    }
  }
  found.sort((a, b) => a.pos - b.pos);
  // 서로 다른 두 단위 추출
  const uniq = [];
  for (const f of found) if (!uniq.some((u) => u.key === f.key)) uniq.push(f);
  if (uniq.length < 2) return { ok: false, error: "변환할 단위 두 개를 못 찾았어 (예: 12노트 m/s로)" };

  const from = UNIT_TABLE[uniq[0].key], to = UNIT_TABLE[uniq[1].key];
  if (from.dim !== to.dim) return { ok: false, error: `${from.label}와 ${to.label}는 차원이 달라` };
  const result = (value * from.si) / to.si;
  const rounded = Math.round(result * 1e6) / 1e6;
  return { ok: true, value, from: from.label, to: to.label, result: rounded, note: `${value}${from.label} = ${rounded}${to.label}` };
}

// 계산 노트: 단계 배열을 사람이 읽는 문자열로.
export function calcNote(steps = []) {
  return steps.map((s, i) => `${i + 1}. ${s}`).join("\n");
}
