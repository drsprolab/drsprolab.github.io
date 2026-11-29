# AI와 인간의 학습 (ai-human-learning) — 작업 인수인계

학부 수업 DET0000 AI와 인간의 학습, 27-1학기. 주소: https://hrdpro.hanyang.ac.kr/ai-human-learning/
교수님(사용자)과는 한국어로 대화한다. 저장소는 PUBLIC: 키·비밀번호 원문은 커밋하지 않는다.
2026-11-29에 HRD개론(`hrd-intro/`)의 구조를 복사해 만들었다. 교수님이 "내용은 넣지 않아도 되는데, Conceptualization은 그대로" 가져오라고 하셨다.

- `index.html` Course Materials: `MATERIALS` 배열이 비어 있다
- `submit.html` 과제 제출: 자리만 있다("준비 중"). 백엔드는 아직 없다
- `conceptualization.html`·`js/concept.js`: HRD개론에서 그대로 복사했다. 같은 Claude 중계(Apps Script `hrd-intro-backend/Concept.gs`)를 쓴다. localStorage 키만 `aihl-concept-w1-`로 분리했다
- `js/common.js` 비밀번호: 지금은 HRD개론과 같은 해시를 쓴다. 저장 키는 `aihl-pass`. 바꾸려면 새 비밀번호의 SHA-256 값을 `PASS_HASH`에 넣는다
- 목록 링크: `_data/teaching.yml` undergraduate의 DET0000 항목(`review_label: "27-1"`)
