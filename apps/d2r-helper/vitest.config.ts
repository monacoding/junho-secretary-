// vitest 실행 설정 — test/ 아래 *.test.ts만 대상, 프론트엔드 번들(src/)과 분리
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
  },
});
