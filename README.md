# PC-98 환세 시리즈 한글화

Compile이 PC-98로 발매한 환세 시리즈 네 편을 한국어로 옮기고, 설치 없이 브라우저에서 플레이할 수 있게 만든 프로젝트입니다.

**▶ 바로 플레이: [pc98.atah.io](https://pc98.atah.io)**

<p>
  <img src=".github/screenshot-kitan.png" alt="환세희담 전투 화면" width="49%">
  <img src=".github/screenshot-kaitou.png" alt="환세쾌도전 대화 화면" width="49%">
</p>

| 타이틀 | 발매 | 플레이 | 읽을거리 |
|---|---|---|---|
| 환세풍광전 (幻世風狂伝) | 1994 | [시작](https://pc98.atah.io/hukyou.html) | [소개](https://oysterbay.tistory.com/44) · [공략](https://oysterbay.tistory.com/103) |
| 환세희담 (幻世喜譚) | 1995 | [시작](https://pc98.atah.io/kitan.html) | [소개](https://oysterbay.tistory.com/135) · [공략](https://oysterbay.tistory.com/100) |
| 환세쾌도전 (幻世快盗伝) | 1995 | [시작](https://pc98.atah.io/kaitou.html) | [소개](https://oysterbay.tistory.com/98) · [공략](https://oysterbay.tistory.com/131) |
| 환세포물장 (幻世捕物帳) | 1996 | [시작](https://pc98.atah.io/torimono.html) | [소개](https://oysterbay.tistory.com/55) · [공략](https://oysterbay.tistory.com/53) |

## 플레이 안내

- **조작**: 화면을 클릭한 뒤 방향키로 이동하고, `Enter`나 `Space`로 결정, `ESC`나 `Shift`로 취소합니다. 휴대폰에서는 화면에 게임패드가 나타납니다.
- **세이브**: 게임 안에서 세이브하면 브라우저에 자동으로 보관되고, 다음에 열 때 이어집니다. 새 번역이 배포되어도 세이브는 유지됩니다. 기기나 브라우저를 바꾸면 이어지지 않고, 브라우저 데이터를 지우면 세이브도 사라집니다.
- **홈 화면에 추가**: 지원하는 브라우저에서는 첫 화면 아래의 `홈 화면에 추가`로 앱처럼 설치할 수 있습니다.

오역이나 오류를 발견하면 [Issue](https://github.com/flvrdoyster/gensei-pc98/issues)로 알려 주세요.

## 번역 지침

**[환세 시리즈 한글화 번역 지침 →](translation/GUIDE.md)**

네 편을 한 시리즈로 읽히게 하려고 세운 기준입니다. 원문의 글자수를 넘을 수 없다는 제약 안에서 뜻과 말투를 어떻게 살릴지 정리했습니다.

- **번역 원칙**: 직역과 의역의 기준, 줄 나누기, 존댓말과 반말
- **공통 표현**: 기술·아이템·적 이름 짓는 법, 호칭, 의성어, 되풀이되는 표현
- **인물과 말투**: 시리즈 주연과 타이틀별 등장인물의 말투
- **고유명사**: 시리즈 공통 지명과 타이틀별 이름 표기

번역을 고치거나 제안할 때는 이 지침을 먼저 봐 주세요.

## 직접 빌드하기

번역 데이터와 도구가 모두 들어 있어, 원본 디스크 이미지가 있으면 직접 빌드할 수 있습니다. 준비물과 절차는 [도구 노트의 "처음부터 빌드하기"](tools/NOTES.md#처음부터-빌드하기)에 있습니다.

## 그 밖의 문서

- [패치 노트](CHANGELOG.md): 버전별 변경 내용
- [도구 노트](tools/NOTES.md): 빌드 절차, 번역 에디터와 공통 도구
- [웹 에뮬레이터 노트](emulator/NOTES.md): 구조, 세이브, 모바일 대응
- 타이틀별 기술 노트: 파일 구성과 역공학 기록
  - [환세풍광전](tools/HUKYOU.md)
  - [환세희담](tools/KITAN.md)
  - [환세쾌도전](tools/KAITOU.md)
  - [환세포물장](tools/TORIMONO.md)

---

## 크레딧

**에뮬레이터**: [NP2kai](https://github.com/AZO234/NP2kai) by AZO — MIT License  
**게임 내 한글 폰트**: [도깨비DNR고딕 Regular](https://github.com/flvrdoyster/font) by flvrdoyster  
**번역 도구 및 웹 배포**: flvrdoyster

---

## 소프트웨어 고지 / Software Notice

본 저장소는 환세 시리즈의 한국어 번역판을 브라우저 환경에서 실행하기 위한 도구를 포함합니다. 원본 디스크 이미지(`original/`)는 저작권상 저장소에 포함하지 않으며, 로컬에서만 사용합니다. 배포용 웹 에뮬레이터(`emulator/`·`docs/`)에는 한글화가 반영된 게임 데이터 번들이 포함됩니다.

원본 게임은 Compile이 개발하였으며, 게임 자산(그래픽, 음악 등)의 모든 권리는 원저작권자에게 있습니다.

본 프로젝트는 비상업적 보존 및 한글화 목적으로만 운영됩니다.
저작권자로서 자료 삭제를 원하실 경우 Issue를 열어주시면 즉시 대응하겠습니다.

This repository contains tools for running Korean-localized versions of the Gensei (幻世) series for the PC-98 in a browser. Original disk images (`original/`) are excluded from the repository for copyright reasons and are used locally only. The deployed web emulator (`emulator/`/`docs/`) includes the localized game data bundles.

The games were originally developed by Compile. All rights to the games and their assets (graphics, music, etc.) belong to their respective copyright holders.

This project exists solely for non-commercial preservation and Korean localization.
If you are a rights holder and would like this material removed, please open an issue and it will be promptly addressed.
