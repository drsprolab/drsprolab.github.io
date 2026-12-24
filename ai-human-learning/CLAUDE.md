# AI와 인간의 학습 (ai-human-learning) — 작업 인수인계

학부 수업 DET0000 AI와 인간의 학습, 27-1학기. 주소: https://hrdpro.hanyang.ac.kr/ai-human-learning/
교수님(사용자)과는 한국어로 대화한다. 저장소는 PUBLIC: 키·비밀번호 원문은 커밋하지 않는다.
2026-11-29에 HRD개론(`hrd-intro/`)의 구조를 복사해 만들었다. 교수님이 "내용은 넣지 않아도 되는데, Conceptualization은 그대로" 가져오라고 하셨다.

- `index.html` Course Materials: `MATERIALS` 배열이 비어 있다
- `submit.html` 과제 제출: 자리만 있다("준비 중"). 백엔드는 아직 없다
- `conceptualization.html`: 3주 × (소크라테스식 문답 7단계 + Mind Conceptualization). 2026-11-29 교수님 구성안대로 다시 만들었다
  - 내용은 `js/weeks.js`(window.AIHL, 순수 JSON) 한 곳에만: 문답 단계, 스캐폴딩 4국면(+페이딩), 주차별 단계 질문·확인할 사항·종료 조건·`refs`(앞 주차에서 끌어올 답)
  - `js/concept.js`: 화면과 Claude 요청. 중계(`hrd-intro-backend/Concept.gs`, HRD개론과 같은 웹앱)를 다시 배포하지 않아도 되게 수업·스캐폴딩 지침·앞 단계 답을 `step`·`goal`에 넣어 보낸다. `course` 필드도 보내지만, Concept.gs의 `systemFor_`가 이를 쓰려면 교수님이 새 버전으로 다시 배포해야 한다(그 전에는 시스템 프롬프트 첫 줄이 HRD개론 소개)
  - 답은 100자 이상이어야 보낼 수 있다(`MIN_CHARS`, 공백 포함·연속 공백은 하나로). AI에게도 이 조건을 알려 짧은 답을 부르는 질문을 피하게 한다
  - 단계 잠금 없음(교수님 요청): 카드를 누르면 그 단계로 바로 가서 시작
  - 화면: 왼쪽 = 지금 단계 문답, 오른쪽 = 나의 앞 단계 답(앞 주차 `refs` 포함). 앞 답이 없으면 오른쪽 칸은 숨긴다
  - 06 단계: weeks.js `steps[5].lit`의 SSCI 논문(APA·DOI·정의·근거·검증 질문)을 보여 주고 AI에게도 넘긴다. AI에게는 목록 밖 문헌을 지어내지 말라고 지시. 서지·DOI는 2026-11-29 웹 검색으로 확인
  - MC 단계(2026-11-29 교수님 지정 흐름, concept.js `mcNext`·`renderMC`): ① 필수 요소 질문 → ② 첫 요소·이유 질문(둘 다 고정 문구, weeks.js steps[7].script) → ③ AI 정리(학생 두 답만, “이렇게 정리하고 계시군요!”) → ④ “그럼 도식으로 만들어 볼까요?” 과정 작성(교수님 요청으로 이전 도구 방식 유지: ① 글로 쓰면 도식으로(`A → B : 관계`, Graphviz, 정리의 과정 줄로 미리 채움) ② 그림판 ③ 손그림 사진 — ②③은 순서 글도 받음) → ⑤ 대화 전체 요약 4부분(정의·필수 요소·첫 요소와 이유·과정, [정의] 같은 표시로 파싱, 실패 시 학생 답 그대로) → ⑥ 부분별 고칠 내용 또는 ‘없음’ → ⑦ 최종 개념 도출(고칠 내용 반영)·PDF·PNG. 상태는 aihl-w<주차>-s8 의 `mc`. 과정 도식은 report.js `flowEl`(세로 흐름도)
  - (이전) MC 단계 도식 도구: `/assets/js/research-help-model.js`(연구 도움과 같은 모듈)를 쓴다. ① 글→도식(Graphviz) ② 그림판(Excalidraw, `openSketch`의 title·help·starter 옵션) ③ 손그림 사진. 저장 `aihl-w<주차>-mc`. 이 모듈을 고치면 research-help에도 영향이 있다
  - 답 저장: 학생 브라우저 localStorage `aihl-w<주차>-s<단계 1~8>`만. 교수님이 모아 볼 수 없다
- 이름: 개인 학습은 이름(aihl-name)을 적어야 시작된다(`concept.js` gate). 주차 8단계를 모두 마치면 요약(`js/report.js`, `css/report.css`)을 화면에 보여 주고 [나의 답 PDF]·[팀 학습용 복사]를 준다. PDF는 html2pdf.js(cdnjs 0.10.1), 실패하면 인쇄 창
- 팀 학습은 2026-11-29 교수님 지정 5단계로 다시 만듦: 0 개인 학습 모으기 → 1 핵심 키워드 공유(모든 키워드) → 2 개인 준비 요소 → 3 학습 과정 공유 → 4 단계별 학습 요소 탐구(06 논문·용어사전) → 5 팀의 정의·최종 과정 모형·팀원별 개념 확장. 목적·팀 질문 4원칙·단계 가이드는 weeks.js `teamGoal`·`teamAxes`·`team`. 한 장 PDF `aihl-question-principles-2-team.pdf`, 학생용 `aihl-team-manual.pdf`(build.py가 함께 만듦)
- 학습 용어사전: `js/glossary.js`(학술지 출처만, 학자(연도)만 표기) + `js/glossary-ui.js`(MC 단계·팀 4단계에서 내 글과 이어지는 용어, 전체 용어 군집 보기)
- (이전 설명) `team.html`·`js/team.js` 팀 학습(탭 4번째): 팀 이름+팀원 2명 이상(aihl-team) → 주차별(aihl-team-w<주차>) 0 개인 학습 모으기(복사 글 붙여 넣기, [나의 정의]/[핵심 관계] 표시로 읽음) → ① 팀 정의 → ② 학습 단계 → ③ 최종 모형(같은 도식 도구) → 팀 요약·PDF. 단계 문구는 weeks.js `team`. AI 촉진 질문은 같은 중계, 팀원 이름 대신 '팀원 1, 2…'로 보냄
- 질문 생성 원칙(2026-11-29 교수님 지정): weeks.js `axes`(4원칙: 답을 주지 않는다 / 생각을 한 걸음 더 / 구체화하며 거둔다(페이딩 아웃) / 학생의 답에서 만든다)와 `stages[].guide`(01 표상 → 02 표상이 왜·주제와 관련 → 03 근거, 인지적·경험적 가정 → 04 실제 경험 → 05 HRD 학생으로서 구체화, 처음 생각의 수정·변형·고도화 → 06 문헌으로 구체화·검증·수정 → 07 하나의 정의로 수렴 → MC 실습 유도). `concept.js` context()가 둘 다 Claude에 보낸다. 주차별 주제어는 `weeks[].topic`(○○ 자리)
  - 한 단계에서 학생 답이 `MIN_TURNS`(2)개 전에는 done을 무시한다(프롬프트에도 지시)
- 한 장 PDF `materials/aihl-question-principles-1.pdf`(질문 구조 및 작동 원리 1, 가로 A4)도 build.py가 함께 만든다. 페이지 버튼·자료 링크에 `?v=` 붙여 캐시를 피한다(PDF를 다시 만들면 값 올리기)
- 교수법 PDF `materials/aihl-teaching-method.pdf`: `python3 tools/ai-human-learning-method/build.py`로 weeks.js에서 만든다(Chrome 필요). weeks.js를 고치면 PDF도 다시 만든다
- `js/common.js` 비밀번호: 지금은 HRD개론과 같은 해시를 쓴다. 저장 키는 `aihl-pass`. 바꾸려면 새 비밀번호의 SHA-256 값을 `PASS_HASH`에 넣는다
- 목록 링크: `_data/teaching.yml` undergraduate의 DET0000 항목(`review_label: "27-1"`)

## 2026-11-29 전체 정렬
- 개인 Conceptualization과 Team Collaboration을 같은 형식으로: 주차 카드 → 'n주차 …' 머리글·요약·결과물 → 단계 카드(누르면 그 단계만) → 패널
- 질문에서 시작: 개인은 단계마다 AI 질문이 먼저, 팀은 단계 맨 위에 AI 질문이 자동으로 먼저 보이고 [다음 질문 받기]. MC 두 질문에 답하기 전에는 용어사전의 이어지는 용어를 감춤(전체 용어 보기만)
- PDF 버튼은 두 페이지 모두 같은 5개·같은 순서: 수업 구성안 · 질문 구조 1 · 질문 구조 2 · 개인 학습 매뉴얼 · 팀 학습 매뉴얼(Course Materials도 같은 순서). 모두 build.py가 weeks.js에서 만든다

## 2026-12-14 개인 학습 8단계 → 5단계
교수님 요청으로 개인 Conceptualization을 5단계로 줄였다(`js/weeks.js` stages 5개, 주차마다 steps 5개).
- 이름 입력 → **수업 안내 페이지**(목적·방법·5단계·스캐폴딩 띠·알아 둘 것, `#cpIntro`, 읽었다는 표시 localStorage `aihl-intro-v2`; [수업 안내 다시 보기]) → 개인 학습
- 1 경험 떠올리기(질문 2번, 명료화) → 2 경험 재구성(이유·가정, 수업 목적에 맞게 경험을 다시 짜기) → 3 수업 목표와 연결(문제 해결 방법·의미) → 4 사고 검증(반례·경계 사례 + SSCI 논문 `lit`, 스스로 답 만들기) → 5 도식화(기존 MC 흐름 그대로: 두 질문 → AI 정리 → 도식 → 요약 → 수정 → 최종 개념)
- 소크라테스식 질문 유형은 `stages[].socratic`, 스캐폴딩·페이딩 4국면은 `phases`(1 활성화, 2 확장, 3·4 연결·검증 유도, 5 정립·페이딩). `concept.js context()`가 둘 다 Claude에 보낸다.
- 저장 키가 **aihl-v2-w<주차>-s<1~5>**, **aihl-v2-w<주차>-mc**로 바뀌었다(8단계 시절 aihl-w… 기록과 섞이지 않게). refs는 [주차, 단계]: 2주차 3단계 [1,4]·[1,5], 3주차 3단계 [1,4]·[2,4] 등.
- report.js: 처음 생각 = 1단계 첫 답, 나의 정의 = 최종 개념(없으면 4단계 마지막 답), 문헌 = steps[3].lit. 팀 학습용 복사 글 형식([처음 생각]·[나의 정의]·[핵심 관계])은 그대로.
- PDF 5종은 build.py로 다시 만들었다(위 설명 중 '8단계·문답 7단계·06·07·MC' 표현은 이 5단계 구조로 바뀐 것).
- 2026-12-14 추가: 5단계 도식 완성 뒤 **도식 설명 단계**(phase 'explain', `#mcExplain`): 내 경험과 성찰로 설명, 300자 이내, 도식 상자의 모든 용어(관계 말은 제외)를 한 번 이상 써야 [설명 완성하기]가 열린다. 설명은 state.mc.explain에 저장되고 AI 정리 요청에도 들어간다. 최종 개념 화면·PDF는 report.js `answerHTML`(세 물음 + 도식 + 도식 설명)로 만들고, 화면 미리 보기와 PDF가 같은 HTML이다.
- 4단계 논문마다 `lit[].summary`([{k,t}] 핵심 요약)가 있다. 7편은 Crossref/OpenAlex 초록 기준, Illeris(2003)와 Mahowald(2024)는 초록을 못 구해 기존 정의·알려진 내용으로 썼다(교수님 확인 필요).

## 2026-12-14 팀 학습 5단계 개편
교수님 지정: 1 팀 아이디어 모으기 → 2 핵심 키워드 공유 → 3 학습 과정 공유(이 개념을 이해하기까지의 과정, 생각의 변화 중심) → 4 팀 의견 조정과 합의 → 5 팀 최종 의견 도식화 → 요약·PDF. 이전의 ‘개인 준비 요소’와 ‘단계별 학습 요소 탐구’는 없앴다(용어사전·SSCI 논문 보기는 4단계로 옮김).
- weeks.js `team`(key: collect, kw, proc, agree, final), 화면 `team.html` 섹션 tmS1~tmS5, `team.js`. 저장 키 **aihl-team2-w<주차>**(이전 aihl-team-w… 와 분리). 필드: inputs, kw, change(팀원별 생각의 변화), proc(팀 학습 과정), diff·how(갈린 의견·조정 과정), def(합의한 정의), model·modelDesc, grow, ai{kw,proc,agree,final}.
- 개인 학습 [팀 학습용 복사] 글에 [필요 요소]·[도식 설명]이 추가되었다(report.js teamText). team.js parse()가 [처음 생각]·[나의 정의]·[필요 요소]·[도식 설명]·[핵심 관계]를 읽는다.

## 2026-12-14 팀 학습 실시간 공유(구글 독스처럼)
- `js/team-sync.js`(어댑터: firebase / demo), `js/firebase-config.js`(`window.AIHL_FB`, 지금은 null = 꺼짐). 설정이 비면 예전처럼 이 브라우저에만 저장한다. 주소에 `?demo`를 붙이면 한 브라우저의 탭끼리 공유되는 시험 모드.
- 켜는 법(교수님 구글 계정): ① console.firebase.google.com 프로젝트 추가 ② Firestore Database 만들기(리전 asia-northeast3) ③ 규칙에 아래를 게시 ④ 프로젝트 설정 → 웹 앱 추가 → firebaseConfig 값을 `firebase-config.js`에 넣고 푸시.
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /teams/{code} {
      allow get: if true;
      allow list: if false;
      allow create, update: if request.resource.size < 200000;
      match /{sub=**} {
        allow read: if true;
        allow write: if request.resource.size < 1000000;
      }
    }
  }
}
```
- 팀 코드 = 사실상 비밀번호(로그인 없음). 새 팀을 만들 때 코드를 직접 고칠 수 있다(영문 소문자·숫자·하이픈 6~20자, 중복 불가). 학생 글이 서버(Firestore)에 저장된다 → 연구 윤리·개인정보 확인 필요.
- 데이터: teams/{코드}(팀 이름·팀원), teams/{코드}/weeks/{주차}(필드 단위 병합), blobs/w{주차}(그림 PNG·사진, 900KB 초과 시 공유 안 함), presence/{팀원 번호}(접속 표시, 20초마다 갱신).
- 같은 칸을 동시에 고치면 마지막에 쓴 사람이 남는다. 입력 중에는 팀원의 변경이 화면에 바로 덮이지 않고, 입력칸에서 벗어나면 반영된다.
- 스프레드시트(Apps Script) 방식: `apps-script/ai-human-learning-team/Code.gs`를 새 스프레드시트에 붙여 웹 앱으로 배포(실행: 나 / 액세스: 모든 사용자)하고, 나온 …/exec URL을 `js/firebase-config.js`의 `window.AIHL_SHEET = { url }`에 넣는다. 3초마다 확인(poll)하는 거의 실시간 방식이며 기록은 시트 ‘kv’(JSON, 긴 글은 part로 나눔)·‘teams’에 쌓인다. Firebase 설정이 있으면 Firebase가 우선.

## 2026-12-24 주차 구성 개편 (교수님 지정)
- 주차 번호 = 수업 주차. 개인 학습: 2 인간의 학습이란 무엇인가? · 3 나의 학습 경험 성찰하기 · 4 AI의 학습 방법 이해하기 · 5 인간과 AI가 같이 학습한다는 것은 무엇인가? · 6 AI 활용 학습에서의 한계와 유의점 · 7 내가 생각하는 AI와 인간의 협력학습 · 11 개인을 넘어 조직학습이란 무엇인가? · 12 조직학습의 경험 성찰하기 · 13 조직학습 과정에서의 AI와 협력 학습. 팀 학습(‘우리 팀이’가 붙은 주차만): 9 우리 팀이 생각하는 AI와 인간의 협력학습 · 14 우리 팀이 생각하는 AI를 활용한 조직학습 모델 설계.
- weeks.js `weeks[]`: `type`('solo'|'team'), 개인 주차는 `stages`(그 주차의 5단계 이름·가이드. 교수님: "모든 주차가 같은 로직일 필요 없고, 5단계 정도로 주차 목적에 맞게 구성"), `qs`(최종 PDF의 세 물음), `proc`(도식 과정 이름). 1단계는 늘 경험 떠올리기, 5단계는 늘 도식화(MC), 4단계는 SSCI 논문(lit). 팀 주차는 `from`(내 기록을 보여 줄 주차), `focus`(불러오기 바탕: 9→7, 14→13), `litFrom`, `defQ`, `teamSummary/teamOutput`.
- 3·12주차(경험 성찰): 경험 떠올리기 → 대처와 느낌 돌아보기 → 학습 과정으로 읽기(왜 인지적으로 학습 과정이었나, 2/11주차 정의 기준) → 문제 해결 과정으로 성찰(Rodgers·Zimmerman·Kember / Edmondson·Schippers·Brown & Duguid) → 도식화. 교수님 요청.
- 새 논문 15편 서지는 2026-12-24 Crossref로 확인, 요약은 OpenAlex 초록 근거. Zimmerman(2002), Kasneci 외(2023), Dellermann 외(2019)는 초록이 없어 알려진 내용으로 요약 — 교수님 확인 필요. 2·4·5주차는 예전 1·2·3주차 논문을 그대로 씀.
- 코드: 주차는 `WK(no)`로 찾는다(배열 순번 아님). 단계는 `STG(no)`(주차의 stages). 저장 키 **aihl-v3-w<주차>-s<1~5>**, **aihl-v3-w<주차>-mc**(예전 1~3주차 기록 aihl-v2와 섞이지 않게).
- 개인 요약의 [팀 학습용 복사] 버튼은 지웠다(팀 학습 연계는 9·14주차에만). 팀 페이지는 9·14주차만 보이고(`team.html?w=9`), [내가 지금까지 쓴 개인 학습 기록 보기](이 브라우저 기록, 팀원에게 공유 안 됨)와 [내 개인 학습 불러오기](focus 주차의 report.teamText)를 준다. Conceptualization 주차 카드에서 9·14주차는 점선 카드로 팀 페이지에 링크.
- PDF 5종은 build.py가 새 구조로 만든다(SOLO/TEAMW, 주차별 stages, fig_weeks 두 줄 흐름). 수업 구성안 31쪽.
- 단계 읽기 자료: `steps[i].explain`({title, lead, flow[], parts[{k,t}], ask[]}) → 화면 `#cpDoc`, AI 프롬프트에도 들어감(docContext). 4주차 3단계 ‘AI는 어떻게 배우고, 어떻게 답을 만드는가’, 6주차 4단계 ‘AI에 의존하면 어떤 일이 생기는가’(교수님 요청).
- 주차 `insights[]`({t,url,sum,step,why}): 교수님 Weekly Insight 가운데 주차 주제에 꼭 맞는 글만(교수님: "억지로 연결하지 말 것"). 3·4·12주차는 맞는 글이 없어 비워 둠. sum은 글의 front matter summary 그대로. 화면 `#wkIns`/`#tmIns`, 지금 단계의 글은 강조.
