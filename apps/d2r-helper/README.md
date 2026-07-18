# D2R Helper

Diablo II: Resurrected 참고용 Steam Deck Decky Loader 플러그인.
룬워드 / 룬·큐브 / 크래프팅 / 브레이크포인트를 퀵 액세스 패널에서 바로 찾아본다.

## 사이드로드 설치 (개발자용)

Decky Loader 공식 스토어에 올라간 플러그인이 아니므로, 개발자 모드로 직접 설치해야 한다.

### 1. Decky Loader에서 개발자 모드 켜기

1. 덱에서 퀵 액세스 메뉴(⋯) → Decky Loader 아이콘 → 설정(톱니바퀴)
2. **General** 탭에서 **Developer Mode**를 켠다.

### 2. 플러그인 zip 준비

이 저장소에서 빌드 산출물 zip을 만든다.

```bash
cd apps/d2r-helper
pnpm install
pnpm run package
```

`out/d2r-helper-v<version>.zip`이 생성된다. (`dist/`, `plugin.json`, `package.json`, `assets/` 포함)

### 3. 덱에 설치

**방법 A — Decky Loader 내장 설치 (권장)**

1. 덱을 데스크톱 모드로 전환.
2. 위에서 만든 zip 파일을 덱으로 옮긴다(USB, `scp`, 클라우드 등).
3. 퀵 액세스 메뉴 → Decky Loader → 설정 → **General** → **Install Plugin from ZIP**에서 해당 zip을 선택.
4. 설치 완료 후 플러그인 목록에서 "D2R Helper"가 보이면 활성화.

**방법 B — 폴더 수동 복사**

1. 덱을 데스크톱 모드로 전환, 터미널(Konsole) 실행.
2. zip을 풀어 `~/homebrew/plugins/D2R Helper/`에 복사한다.

```bash
mkdir -p ~/homebrew/plugins/"D2R Helper"
unzip -o d2r-helper-v0.1.0.zip -d ~/homebrew/plugins/"D2R Helper"
```

3. Decky Loader 설정에서 플러그인 목록을 새로고침(또는 덱 재부팅) 후 활성화.

### 4. 확인

퀵 액세스 메뉴에서 룬스톤 아이콘의 "D2R Helper"가 보이면 설치 성공. 게임패드로 탭 간 이동·항목 선택이 되는지 확인한다.

## 개발

```bash
pnpm install
pnpm run build         # 프로덕션 빌드 (dist/)
pnpm run watch          # 감시 빌드
pnpm test                # vitest
pnpm run validate-data   # data/*.json 스키마 검증
pnpm run package         # 빌드 + 사이드로드용 zip 생성 (out/)
```
