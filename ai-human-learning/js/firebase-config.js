/* 팀 학습 실시간 공유(Firebase) 설정. 값을 채우면 Team Collaboration 이 팀 코드로 실시간 공유된다.
 * 비워 두면(null) 예전처럼 이 브라우저에만 저장한다.
 * 이 값은 웹 앱 설정이라 공개돼도 되지만, Firestore 보안 규칙을 꼭 걸어야 한다(ai-human-learning/CLAUDE.md 참고).
 * 예: window.AIHL_FB = { apiKey: '…', authDomain: '프로젝트.firebaseapp.com', projectId: '프로젝트', appId: '…' }; */
window.AIHL_FB = null;
