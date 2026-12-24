#!/usr/bin/env python3
"""AI와 인간의 학습 — 수업 구성안·교수기법 PDF 만들기.

내용은 ai-human-learning/js/weeks.js(window.AIHL) 하나에서 읽는다. 페이지와 PDF가 늘 같게 하려는 것.
사용:  python3 tools/ai-human-learning-method/build.py
결과:  ai-human-learning/materials/aihl-teaching-method.pdf  (Google Chrome으로 인쇄)
"""
import html, json, pathlib, re, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / 'ai-human-learning/js/weeks.js'
OUT = ROOT / 'ai-human-learning/materials/aihl-teaching-method.pdf'
OUT_Q = ROOT / 'ai-human-learning/materials/aihl-question-principles-1.pdf'  # 질문 구조 및 작동 원리 1 (개인 학습), 한 장
OUT_Q2 = ROOT / 'ai-human-learning/materials/aihl-question-principles-2-team.pdf'  # 질문 구조 및 작동 원리 2 (팀 학습), 한 장
OUT_M = ROOT / 'ai-human-learning/materials/aihl-team-manual.pdf'  # 팀 학습 매뉴얼(학생용)
OUT_MI = ROOT / 'ai-human-learning/materials/aihl-individual-manual.pdf'  # 개인 학습 매뉴얼(학생용)
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

raw = SRC.read_text(encoding='utf-8')
D = json.loads(re.sub(r'^\s*window\.AIHL\s*=\s*', '', raw).rstrip().rstrip(';'))
ST, PH, WK, TM, AX, TAX = D['stages'], D['phases'], D['weeks'], D['team'], D['axes'], D['teamAxes']
SOLO = [w for w in WK if w.get('type') != 'team']   # 개인 학습 주차(2~7, 11~13)
TEAMW = [w for w in WK if w.get('type') == 'team']  # 팀 학습 주차(9, 14)
e = html.escape

PHC = ['#1d4f86', '#2b7a78', '#9a6b12', '#6b3fa0']   # 스캐폴딩 단계 색 (페이지와 같음)
PHS = ['#e6edf6', '#e3f1f0', '#f6eedd', '#efe8f7']
INK, MUTED, LINE, TINT = '#16202b', '#5a6573', '#dde2e8', '#f3f5f8'

# 도식 상자용 두 줄 이름
SHORT = {1: ('경험', '떠올리기'), 2: ('경험', '재구성'), 3: ('수업 목표와', '연결'), 4: ('사고', '검증'), 5: ('도식화', '(MC)')}


def T(x, y, s, size=13, w=400, fill=INK, anchor='middle', extra=''):
    return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{w}" fill="{fill}" text-anchor="{anchor}" {extra}>{e(s)}</text>'


def arrow_defs():
    return (f'<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
            f'<path d="M0,0 L10,5 L0,10 z" fill="{MUTED}"/></marker></defs>')


def fig_overview():
    """그림 1. 교수기법 전체 구조: 5단계 문답 / 스캐폴딩 4국면 / 페이딩 / QBL 바탕."""
    W, bw, gap, x0 = 760, 140, 12, 8
    o = [f'<svg viewBox="0 0 {W} 330" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans KR, sans-serif">', arrow_defs()]
    o.append(f'<line x1="{x0}" y1="22" x2="{W-10}" y2="22" stroke="{MUTED}" stroke-width="1.3" marker-end="url(#ah)"/>')
    o.append(T(x0, 14, '소크라테스식 질문 — 경험에서 출발하는 5단계', 11.5, 600, MUTED, 'start'))
    for i, s_ in enumerate(ST):
        x = x0 + i * (bw + gap); c = PHC[s_['phase']]; mc = s_.get('mc')
        o.append(f'<rect x="{x}" y="34" width="{bw}" height="78" rx="8" fill="{c if mc else "#fff"}" stroke="{c}" stroke-width="1.5"/>')
        o.append(f'<rect x="{x}" y="34" width="{bw}" height="5" rx="2" fill="{c}"/>')
        a_, b_ = SHORT[s_['no']]
        o.append(T(x + bw / 2, 58, f"{s_['no']:02d}", 11, 600, '#fff' if mc else c, extra='font-family="IBM Plex Mono, monospace"'))
        o.append(T(x + bw / 2, 80, a_, 13, 600, '#fff' if mc else INK))
        o.append(T(x + bw / 2, 98, b_, 13, 600, '#fff' if mc else INK))
    # 스캐폴딩 4국면 (단계 수만큼 가로로 걸친다)
    o.append(T(x0, 132, '스캐폴딩 — 질문으로 생각을 받쳐 주는 방식', 11.5, 600, MUTED, 'start'))
    for p_ in range(4):
        idx = [i for i, s_ in enumerate(ST) if s_['phase'] == p_]
        x = x0 + idx[0] * (bw + gap); w = len(idx) * bw + (len(idx) - 1) * gap
        o.append(f'<rect x="{x}" y="140" width="{w}" height="32" rx="6" fill="{PHC[p_]}"/>')
        o.append(T(x + w / 2, 161, PH[p_]['ko'], 13, 600, '#fff'))
    # 페이딩 쐐기
    o.append(T(x0, 192, '지원의 양 — 페이딩(점점 거두기)', 11.5, 600, MUTED, 'start'))
    o.append(f'<polygon points="{x0},200 {W-8},236 {W-8},242 {x0},258" fill="{PHS[0]}" stroke="{PHC[0]}" stroke-width="1"/>')
    o.append(T(x0 + 12, 234, 'AI의 도움 많음', 11.5, 600, PHC[0], 'start'))
    o.append(T(W - 14, 228, '학생 스스로', 11.5, 600, PHC[3], 'end'))
    # QBL 바탕
    o.append(f'<rect x="{x0}" y="276" width="{W-16}" height="42" rx="8" fill="{TINT}" stroke="{INK}" stroke-width="1.2" stroke-dasharray="5 4"/>')
    o.append(T(W / 2, 295, '바탕: QBL 질문 기반 학습', 13.5, 600))
    o.append(T(W / 2, 311, '질문 → 멈춤 → 나의 답 → 그 답에서 나온 다음 질문 → …  (정답을 먼저 주지 않는다)', 11.5, 400, MUTED))
    o.append('</svg>')
    return ''.join(o)


def fig_layers():
    """그림 2. 네 층의 관계(기반-문답-지원-산출)."""
    o = [f'<svg viewBox="0 0 760 250" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans KR, sans-serif">', arrow_defs()]
    rows = [('산출', '도식화 · Mind Conceptualization', '사고한 것을 도식으로 표현해 개념 정립 — 나의 정의와 개념 도식', PHC[3], 250),
            ('지원', '스캐폴딩 × 페이딩', '생각 활성화 → 사고 확장 → 연결·검증 유도 → 개념 정립·페이딩', PHC[1], 170),
            ('구조', '소크라테스식 질문 5단계', '경험 떠올리기 → 경험 재구성 → 수업 목표와 연결 → 사고 검증 → 도식화', PHC[0], 90),
            ('기반', 'QBL 질문 기반 학습', '질문이 수업을 이끌고, 학생의 답이 다음 질문을 만든다', INK, 10)]
    for i, (tag, name, desc, c, inset) in enumerate(rows):
        y = 10 + i * 60; x = inset * 0.6 + 10; w = 740 - inset * 1.2
        o.append(f'<rect x="{x}" y="{y}" width="{w}" height="50" rx="8" fill="#fff" stroke="{c}" stroke-width="1.6"/>')
        o.append(f'<rect x="{x}" y="{y}" width="56" height="50" rx="8" fill="{c}"/>')
        o.append(T(x + 28, y + 30, tag, 13, 600, '#fff'))
        o.append(T(x + 70, y + 22, name, 14, 600, INK, 'start'))
        o.append(T(x + 70, y + 40, desc, 11.5, 400, MUTED, 'start'))
    o.append('</svg>')
    return ''.join(o)


def fig_fading():
    """그림 3. 단계별 AI 지원(막대)과 학생 주도(선)."""
    W, H, x0, y0, bw = 760, 270, 60, 210, 100
    o = [f'<svg viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans KR, sans-serif">']
    for lv in range(1, 5):
        y = y0 - lv * 40
        o.append(f'<line x1="{x0}" y1="{y}" x2="{W-10}" y2="{y}" stroke="{LINE}"/>')
        o.append(T(x0 - 8, y + 4, ['', '최소', '적음', '중간', '많음'][lv], 11, 400, MUTED, 'end'))
    o.append(f'<line x1="{x0}" y1="{y0}" x2="{W-10}" y2="{y0}" stroke="{INK}"/>')
    pts = []
    for i, s in enumerate(ST):
        sup = PH[s['phase']]['support']; x = x0 + 14 + i * (bw + 26); c = PHC[s['phase']]
        o.append(f'<rect x="{x}" y="{y0 - sup*40}" width="{bw}" height="{sup*40}" rx="4" fill="{PHS[s["phase"]]}" stroke="{c}"/>')
        o.append(T(x + bw / 2, y0 + 18, f"{s['no']:02d}", 11.5, 600, c, extra='font-family="IBM Plex Mono, monospace"'))
        o.append(T(x + bw / 2, y0 + 34, ' '.join(SHORT[s['no']]), 10.5, 400, MUTED))
        pts.append(f"{x + bw/2},{y0 - (5 - sup) * 40}")
    o.append(f'<polyline points="{" ".join(pts)}" fill="none" stroke="{PHC[3]}" stroke-width="2.2" stroke-dasharray="6 4"/>')
    for p in pts:
        x, y = p.split(','); o.append(f'<circle cx="{x}" cy="{y}" r="4" fill="{PHC[3]}"/>')
    o.append(f'<rect x="{W-250}" y="8" width="14" height="10" fill="{PHS[0]}" stroke="{PHC[0]}"/>')
    o.append(T(W - 230, 17, 'AI 지원(스캐폴딩)', 11.5, 400, INK, 'start'))
    o.append(f'<line x1="{W-120}" y1="13" x2="{W-100}" y2="13" stroke="{PHC[3]}" stroke-width="2.2" stroke-dasharray="6 4"/>')
    o.append(T(W - 94, 17, '학생 주도', 11.5, 400, INK, 'start'))
    o.append('</svg>')
    return ''.join(o)


def fig_mc():
    """그림 4. Mind Conceptualization 형식: 개념(상자)·관계(화살표+말)·조건(점선)·정의(중심)."""
    o = [f'<svg viewBox="0 0 760 300" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans KR, sans-serif">', arrow_defs()]
    nodes = {'A': (130, 60), 'B': (380, 40), 'C': (630, 60), 'D': (630, 240), 'E': (130, 240)}
    links = [('A', 'B', '관계 ①'), ('B', 'C', '관계 ②'), ('C', 'D', '관계 ③'), ('E', 'A', '관계 ④')]
    for a, b, r in links:
        (x1, y1), (x2, y2) = nodes[a], nodes[b]
        dx, dy = x2 - x1, y2 - y1; L = (dx * dx + dy * dy) ** .5
        k1 = min(62 / max(abs(dx), 1e-6), 20 / max(abs(dy), 1e-6)) * L
        sx, sy = x1 + dx / L * k1, y1 + dy / L * k1; ex, ey = x2 - dx / L * k1, y2 - dy / L * k1
        o.append(f'<line x1="{sx:.0f}" y1="{sy:.0f}" x2="{ex:.0f}" y2="{ey:.0f}" stroke="{MUTED}" stroke-width="1.4" marker-end="url(#ah)"/>')
        mx, my = (sx + ex) / 2, (sy + ey) / 2
        o.append(f'<rect x="{mx-30}" y="{my-11}" width="60" height="22" rx="4" fill="#fff"/>')
        o.append(T(mx, my + 4, r, 11.5, 500, PHC[3]))
    for n, (x, y) in nodes.items():
        o.append(f'<rect x="{x-60}" y="{y-18}" width="120" height="36" rx="8" fill="#fff" stroke="{PHC[3]}" stroke-width="1.5"/>')
        o.append(T(x, y + 5, f'핵심 개념 {n}', 13, 600))
    for n in ('B', 'D', 'E'):
        x, y = nodes[n]; tx, ty = 380, 150
        o.append(f'<line x1="{x}" y1="{y + (18 if y < 150 else -18)}" x2="{tx + (0 if n == "B" else (60 if x > tx else -60))}" y2="{ty + (-24 if n == "B" else 0)}" stroke="{LINE}" stroke-width="1.2"/>')
    o.append(f'<rect x="300" y="126" width="160" height="48" rx="24" fill="{PHC[3]}"/>')
    o.append(T(380, 147, '나의 정의', 14, 600, '#fff'))
    o.append(T(380, 164, '한두 문장', 11, 400, '#fff'))
    o.append(f'<rect x="300" y="226" width="200" height="48" rx="8" fill="none" stroke="{PHC[2]}" stroke-width="1.4" stroke-dasharray="5 4"/>')
    o.append(T(400, 246, '조건 · 경계', 12.5, 600, PHC[2]))
    o.append(T(400, 263, '이것이 없으면 성립하지 않는다', 11, 400, MUTED))
    o.append('</svg>')
    return ''.join(o)


def fig_mcflow():
    """MC 진행 흐름 8단계(두 줄, 아래 줄은 오른쪽에서 왼쪽으로)."""
    fl = ST[4]['flow']
    o = [f'<svg viewBox="0 0 760 190" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans KR, sans-serif">', arrow_defs()]
    who = ['학생', '학생', 'AI', '학생', '학생', 'AI', '학생', 'AI']
    sub = {2: ' · 학생 답만으로', 3: ' · 글→도식 / 그림판 / 사진', 4: ' · 300자 · 모든 용어 사용', 5: ' · 학생 답만으로', 7: ' · 세 물음+도식+설명'}
    pos = [(10, 14), (196, 14), (382, 14), (568, 14), (568, 110), (382, 110), (196, 110), (10, 110)]
    for i, (t, (x, y)) in enumerate(zip(fl, pos)):
        c = PHC[3] if who[i] == 'AI' else PHC[0]
        o.append(f'<rect x="{x}" y="{y}" width="176" height="64" rx="10" fill="{PHS[3] if who[i] == "AI" else "#fff"}" stroke="{c}" stroke-width="1.6"/>')
        o.append(f'<circle cx="{x + 20}" cy="{y + 22}" r="12" fill="{c}"/>')
        o.append(T(x + 20, y + 26, str(i + 1), 11.5, 600, '#fff'))
        o.append(T(x + 40, y + 27, t, 11.5, 600, INK, 'start'))
        o.append(T(x + 40, y + 48, who[i] + sub.get(i, ''), 10, 400, MUTED, 'start'))
    for a, b in [(0, 1), (1, 2), (2, 3)]:
        o.append(f'<line x1="{pos[a][0] + 178}" y1="46" x2="{pos[b][0] - 4}" y2="46" stroke="{MUTED}" stroke-width="1.5" marker-end="url(#ah)"/>')
    o.append(f'<line x1="656" y1="80" x2="656" y2="106" stroke="{MUTED}" stroke-width="1.5" marker-end="url(#ah)"/>')
    for a, b in [(4, 5), (5, 6), (6, 7)]:
        o.append(f'<line x1="{pos[a][0] - 2}" y1="142" x2="{pos[b][0] + 180}" y2="142" stroke="{MUTED}" stroke-width="1.5" marker-end="url(#ah)"/>')
    o.append('</svg>')
    return ''.join(o)


def fig_weeks():
    """그림 5. 한 학기의 주차 흐름: 개인 학습 2~7주차 → 9주차 팀 학습, 개인 학습 11~13주차 → 14주차 팀 학습."""
    o = [f'<svg viewBox="0 0 760 330" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans KR, sans-serif">', arrow_defs()]
    rows = [[w for w in WK if w['no'] <= 9], [w for w in WK if w['no'] >= 11]]
    bw, bh, gap = 98, 112, 10
    for r, ws in enumerate(rows):
        y = 34 + r * 150
        o.append(T(10, y - 12, '1부 · 학습과 협력학습' if r == 0 else '2부 · 개인을 넘어 조직학습으로', 12, 600, INK, 'start'))
        for i, w in enumerate(ws):
            x = 10 + i * (bw + gap); team = w.get('type') == 'team'; c = PHC[3] if team else PHC[0]
            fill = PHS[3] if team else '#fff'; dash = ' stroke-dasharray="5 3"' if team else ''
            o.append(f'<rect x="{x}" y="{y}" width="{bw}" height="{bh}" rx="9" fill="{fill}" stroke="{c}" stroke-width="1.5"{dash}/>')
            o.append(T(x + bw / 2, y + 20, f"{w['no']}주차" + (' · 팀' if team else ''), 12, 600, c))
            words, lines, cur = w['title'].split(' '), [], ''
            for wd in words:
                if len(cur + ' ' + wd) > 8 and cur: lines.append(cur); cur = wd
                else: cur = (cur + ' ' + wd).strip()
            lines.append(cur)
            for j, ln in enumerate(lines[:5]):
                o.append(T(x + bw / 2, y + 42 + j * 15, ln, 10.8, 500, INK))
            if i < len(ws) - 1:
                o.append(f'<line x1="{x + bw + 1}" y1="{y + bh / 2}" x2="{x + bw + gap - 2}" y2="{y + bh / 2}" stroke="{MUTED}" stroke-width="1.3" marker-end="url(#ah)"/>')
    o.append(T(560, 230, '앞 주차의 답(정의·과정)은', 11, 500, PHC[3], 'start'))
    o.append(T(560, 246, '다음 주차 3·4단계에서', 11, 500, PHC[3], 'start'))
    o.append(T(560, 262, '다시 꺼내 쓴다(점선 상자=팀 학습)', 11, 500, PHC[3], 'start'))
    o.append('</svg>')
    return ''.join(o)


def fig_cycle():
    """그림 0. 한 학기의 수업 흐름: 개인 학습 주차가 쌓여 팀 학습 주차(9·14주차)로 모인다."""
    o = [f'<svg viewBox="0 0 760 270" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans KR, sans-serif">', arrow_defs()]
    boxes = [('개인 학습 주차', 'Conceptualization', '주차별 5단계 문답 · 도식화', PHC[0], '2~7 · 11~13주차'),
             ('나의 학습 요약', '화면 요약 · PDF', '이 브라우저에 쌓인다', PHC[1], ''),
             ('팀 학습 주차', '내 기록을 보며 5단계', 'AI 촉진 질문 · 실시간 공유', PHC[3], '9 · 14주차'),
             ('팀 학습 요약', '화면 요약 · PDF', '팀의 정의 · 모델', PHC[2], '')]
    w, gap, x0 = 160, 33, 10
    for i, (a, b, c, col, tag) in enumerate(boxes):
        x = x0 + i * (w + gap)
        if tag:
            o.append(f'<rect x="{x}" y="14" width="{w}" height="22" rx="11" fill="{PHS[3] if i == 2 else PHS[0]}"/>')
            o.append(T(x + w / 2, 29, tag, 11, 600, col))
        o.append(f'<rect x="{x}" y="46" width="{w}" height="110" rx="10" fill="#fff" stroke="{col}" stroke-width="1.8"/>')
        o.append(f'<rect x="{x}" y="46" width="{w}" height="36" rx="10" fill="{col}"/><rect x="{x}" y="66" width="{w}" height="16" fill="{col}"/>')
        o.append(T(x + w / 2, 70, a, 14, 600, '#fff'))
        o.append(T(x + w / 2, 108, b, 12.5, 600))
        o.append(T(x + w / 2, 132, c, 11.5, 400, MUTED))
        if i < 3:
            o.append(f'<line x1="{x + w + 3}" y1="101" x2="{x + w + gap - 5}" y2="101" stroke="{MUTED}" stroke-width="1.6" marker-end="url(#ah)"/>')
    o.append(T(x0 + w + gap / 2 + w + gap / 2 + 20, 176, '앞선 주차의 내 기록을 보고 불러오기', 11, 500, PHC[3]))
    o.append(f'<path d="M{x0 + 3*(w+gap) + w/2},156 L{x0 + 3*(w+gap) + w/2},236 L{x0 + w/2},236 L{x0 + w/2},160" fill="none" stroke="{PHC[0]}" stroke-width="1.4" stroke-dasharray="6 4" marker-end="url(#ah)"/>')
    o.append(f'<rect x="230" y="226" width="300" height="20" fill="#fff"/>')
    o.append(T(380, 241, '다음 주차로 — 앞 주차의 답을 3·4단계에서 다시 꺼내 쓴다', 11.5, 600, PHC[0]))
    o.append('</svg>')
    return ''.join(o)


def fig_team():
    """그림 6. 팀 학습 흐름: 1 팀 아이디어 모으기 → 5 팀 최종 의견 도식화, 두 줄(위 1·2·3, 아래 4·5), 아래에 AI 촉진 질문."""
    o = [f'<svg viewBox="0 0 760 262" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans KR, sans-serif">', arrow_defs()]
    w, h = 228, 78
    pos = [(10, 10), (266, 10), (522, 10), (522, 120), (266, 120)]
    for i, t in enumerate(TM):
        x, y = pos[i]; col = INK if i == 0 else PHC[3]
        o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{"#fff" if i == 0 else PHS[3]}" stroke="{col}" stroke-width="1.6"/>')
        o.append(f'<circle cx="{x + 22}" cy="{y + 24}" r="13" fill="{col}"/>')
        o.append(T(x + 22, y + 29, t['n'], 12, 600, '#fff'))
        o.append(T(x + 42, y + 29, t['ko'], 13.5, 600, INK, 'start'))
        o.append(T(x + 14, y + 58, t['out'], 11, 400, MUTED, 'start'))
    for a2, b2 in [(0, 1), (1, 2)]:
        o.append(f'<line x1="{pos[a2][0] + w + 3}" y1="49" x2="{pos[b2][0] - 5}" y2="49" stroke="{MUTED}" stroke-width="1.5" marker-end="url(#ah)"/>')
    o.append(f'<line x1="636" y1="{10 + h + 3}" x2="636" y2="116" stroke="{MUTED}" stroke-width="1.5" marker-end="url(#ah)"/>')
    for a2, b2 in [(3, 4)]:
        o.append(f'<line x1="{pos[a2][0] - 3}" y1="159" x2="{pos[b2][0] + w + 5}" y2="159" stroke="{MUTED}" stroke-width="1.5" marker-end="url(#ah)"/>')
    o.append(f'<rect x="10" y="214" width="740" height="36" rx="8" fill="none" stroke="{PHC[3]}" stroke-width="1.3" stroke-dasharray="5 4"/>')
    o.append(T(380, 237, 'AI 촉진 질문(2~5) — 팀원 생각의 공통점과 차이를 짚고, 근거를 대며 조정·합의하게 하고, 개념을 넓혀 더 분명하게 한다(정답은 주지 않음)', 11.5, 500, PHC[3]))
    o.append('</svg>')
    return ''.join(o)


def team_axes_html():
    return '<div class="axes">' + ''.join(f'<div class="ax" style="border-left-color:{PHC[3]}"><span class="axn" style="background:{PHC[3]}">{a["no"]}</span><div><b>{e(a["ko"])}</b><p>{e(a["desc"])}</p></div></div>' for a in TAX) + '</div>'


def team_guide_table():
    rows = ''.join(f'''<tr><td class="no" style="color:{PHC[3] if t['n'] != '0' else INK}">{e(t['n'])}</td><td><b>{e(t['ko'])}</b></td><td>{e(t['does'])}</td><td>{e(t.get('guide', '—'))}</td><td class="first">{('“' + e(t['q']) + '”') if t.get('q') else '—'}</td><td>{e(t['out'])}</td></tr>''' for t in TM)
    return '<table class="tbl gt tg"><thead><tr><th></th><th>단계</th><th>팀이 하는 일</th><th>AI 질문 가이드</th><th>AI의 첫 촉진 질문</th><th>결과물</th></tr></thead><tbody>' + rows + '</tbody></table>'


def fig_qflow():
    """질문이 만들어지는 길: 학생의 답 → 수업 페이지가 함께 보내는 것 → Claude → 다음 질문 / 단계 마침."""
    o = [f'<svg viewBox="0 0 760 246" xmlns="http://www.w3.org/2000/svg" font-family="IBM Plex Sans KR, sans-serif">', arrow_defs(), '<g transform="translate(0,16)">']
    o.append(f'<rect x="8" y="70" width="110" height="70" rx="10" fill="{PHS[0]}" stroke="{PHC[0]}" stroke-width="1.6"/>')
    o.append(T(63, 100, '학생의 답', 13.5, 600, PHC[0])); o.append(T(63, 120, '100자 이상', 11, 400, MUTED))
    o.append(f'<line x1="120" y1="105" x2="146" y2="105" stroke="{MUTED}" stroke-width="1.6" marker-end="url(#ah)"/>')
    o.append(f'<rect x="150" y="8" width="300" height="194" rx="10" fill="#fff" stroke="{INK}" stroke-width="1.3" stroke-dasharray="5 4"/>')
    o.append(T(300, 28, '수업 페이지가 답과 함께 보내는 것', 12.5, 600))
    items = ['① 질문 생성 4원칙', '② 단계 가이드·소크라테스식 질문 유형', '③ 스캐폴딩 국면(지원의 양)', '④ 앞 단계·앞 주차에서 쓴 답', '⑤ 4단계: SSCI 논문의 정의·근거', '⑥ 확인할 사항 · 종료 조건 · 최소 답 2개']
    for i, t in enumerate(items):
        o.append(f'<rect x="164" y="{40 + i*26}" width="272" height="22" rx="5" fill="{TINT}"/>')
        o.append(T(174, 55 + i*26, t, 11.5, 500, INK, 'start'))
    o.append(f'<line x1="452" y1="105" x2="478" y2="105" stroke="{MUTED}" stroke-width="1.6" marker-end="url(#ah)"/>')
    o.append(f'<rect x="482" y="70" width="104" height="70" rx="35" fill="{PHC[3]}"/>')
    o.append(T(534, 101, 'Claude', 14, 600, '#fff')); o.append(T(534, 120, '중계(Apps Script)', 10, 400, '#fff'))
    o.append(f'<line x1="588" y1="92" x2="616" y2="62" stroke="{MUTED}" stroke-width="1.5" marker-end="url(#ah)"/>')
    o.append(f'<line x1="588" y1="118" x2="616" y2="150" stroke="{MUTED}" stroke-width="1.5" marker-end="url(#ah)"/>')
    o.append(f'<rect x="620" y="28" width="132" height="56" rx="8" fill="#fff" stroke="{PHC[1]}" stroke-width="1.5"/>')
    o.append(T(686, 50, '다음 질문', 12.5, 600, PHC[1])); o.append(T(686, 70, '학생의 말을 인용해 잇는다', 10, 400, MUTED))
    o.append(f'<rect x="620" y="124" width="132" height="56" rx="8" fill="#fff" stroke="{PHC[2]}" stroke-width="1.5"/>')
    o.append(T(686, 146, '단계 마침', 12.5, 600, PHC[2])); o.append(T(686, 166, '종료 조건 + 답 2개 이상', 10, 400, MUTED))
    o.append(f'<path d="M686,180 L686,218 L470,218" fill="none" stroke="{PHC[2]}" stroke-width="1.2" stroke-dasharray="4 4" marker-end="url(#ah)"/>')
    o.append(T(570, 213, '다음 단계가 열린다', 10.5, 500, PHC[2]))
    o.append('</g>')
    # 되돌아가는 고리: 다음 질문 → 학생의 답 (상자 위로 지나간다)
    o.append(f'<path d="M686,42 L686,8 L63,8 L63,82" fill="none" stroke="{PHC[1]}" stroke-width="1.2" stroke-dasharray="4 4" marker-end="url(#ah)"/>')
    o.append(f'<rect x="230" y="1" width="230" height="14" fill="#fff"/>')
    o.append(T(345, 12, '학생이 다시 멈추고 생각해 답한다', 10.5, 500, PHC[1]))
    o.append('</svg>')
    return ''.join(o)


def axes_html():
    return '<div class="axes">' + ''.join(f'<div class="ax"><span class="axn">{a["no"]}</span><div><b>{e(a["ko"])}</b><p>{e(a["desc"])}</p></div></div>' for a in AX) + '</div>'


def guide_table(example=True):
    w1 = WK[0]['steps']
    rows = []
    for i, s in enumerate(ST):
        c = PHC[s['phase']]
        ex = f'<td class="first">{e(w1[i]["script"][0].replace(chr(10), " "))}</td>' if example else ''
        rows.append(f'''<tr><td class="no" style="color:{c}">{s['no']:02d}</td>
<td><b>{e(s['ko'])}</b><span class="chip" style="background:{PHS[s['phase']]};color:{c}">{e(PH[s['phase']]['ko'])}</span><div class="en">{e(s['socratic'].split(' — ')[0])}</div></td>
<td>{e(s['guide'])}</td>{ex}</tr>''')
    head = '<th></th><th>단계</th><th>질문 가이드 (AI가 이대로 묻는다)</th>' + (f'<th>{WK[0]["no"]}주차 첫 질문 예시</th>' if example else '')
    return f'<table class="tbl gt"><thead><tr>{head}</tr></thead><tbody>{"".join(rows)}</tbody></table>'


def stage_table():
    rows = []
    for s in ST:
        c = PHC[s['phase']]
        rows.append(f'''<tr><td class="no" style="color:{c}">{s['no']:02d}</td>
<td><b>{e(s['ko'])}</b><div class="en">{e(s['en'])}</div><span class="chip" style="background:{PHS[s['phase']]};color:{c}">{e(PH[s['phase']]['ko'])}</span></td>
<td>{e(s['does'])}</td><td class="ask">{e(s['ask'])}</td><td>{e(s['socratic'])}</td><td>{e(s['role'])}</td></tr>''')
    return ('<table class="tbl"><thead><tr><th></th><th>단계</th><th>학생이 하는 일</th><th>질문의 모양</th><th>소크라테스식 질문 유형</th><th>AI·교수자의 역할</th></tr></thead><tbody>'
            + ''.join(rows) + '</tbody></table>')


def phase_table():
    rows = []
    for i, p in enumerate(PH):
        stg = ', '.join(f"{s['no']:02d}" + ' ' + s['ko'] for s in ST if s['phase'] == i)
        dots = '●' * p['support'] + '○' * (4 - p['support'])
        rows.append(f'<tr><td><b style="color:{PHC[i]}">{e(p["ko"])}</b><div class="en">{e(p["en"])}</div></td><td>{e(stg)}</td><td>{e(p["how"])}</td><td class="dots" style="color:{PHC[i]}">{dots}</td></tr>')
    return ('<table class="tbl"><thead><tr><th>스캐폴딩</th><th>적용 단계</th><th>AI의 질문 방식</th><th>지원</th></tr></thead><tbody>'
            + ''.join(rows) + '</tbody></table>')


def week_purpose(w):
    team = w.get('type') == 'team'
    c = PHC[3] if team else PHC[0]
    if team:
        flow = ' → '.join(t['ko'] for t in TM)
    else:
        flow = ' → '.join(x['ko'] for x in w['stages'])
    reads = []
    for i, st in enumerate(w.get('steps') or []):
        if st.get('explain'): reads.append(f"{i + 1}단계 읽기 자료 「{st['explain']['title'].replace('읽어 보기 · ', '')}」")
    if w.get('insights'): reads.append('Weekly Insight ' + ' · '.join(f"「{x['t'].split(':')[0]}」" for x in w['insights']))
    rd = f'<div class="wp-r"><b>함께 읽을 자료</b><span>{e(" / ".join(reads))}</span></div>' if reads else ''
    return f'''<div class="wp" style="border-left-color:{c}"><div class="wp-h"><span style="color:{c}">{w['no']}주차{' · 팀 학습' if team else ''}</span> {e(w['title'])}</div>
<div class="wp-p"><b>목적</b><span>{e(w['purpose'])}</span></div>
<div class="wp-r"><b>학습 흐름</b><span>{e(flow)}</span></div>
<div class="wp-r"><b>결과물</b><span>{e(w.get('teamOutput') or w['output'])}</span></div>{rd}</div>'''


def week_page(wk):
    rows = []
    for i, st in enumerate(wk['steps']):
        s = (wk.get('stages') or ST)[i]; c = PHC[s['phase']]
        refs = ''
        if st.get('refs'):
            refs = '<div class="ref">끌어오는 답: ' + ', '.join(f"{a}주차 {b:02d}" for a, b in st['refs']) + '</div>'
        first = st['script'][0].replace('\n', ' ')
        if st.get('explain'):
            refs += f'<div class="ref">읽기 자료: {e(st["explain"]["title"].replace("읽어 보기 · ", ""))} (' + ' · '.join(e(x['k'].split(' — ')[0]) for x in st['explain']['parts']) + ')</div>'
        rows.append(f'''<tr><td class="no" style="color:{c}">{s['no']:02d}</td>
<td><b>{e(s['ko'])}</b><span class="chip" style="background:{PHS[s['phase']]};color:{c}">{e(PH[s['phase']]['ko'])}</span></td>
<td><b>{e(st['q'])}</b><div class="first">{e(first)}</div>{refs}</td>
<td><ul>{''.join(f'<li>{e(x)}</li>' for x in st['check'])}</ul></td><td>{e(st['end'])}</td></tr>''')
    return f'''<section class="page">
<div class="eyebrow">6. 주차별 문답 설계 (개인 학습)</div>
<h2>{wk['no']}주차 · {e(wk['title'])}</h2>
<p class="out"><b>목적</b> {e(wk['purpose'])}</p>
<p class="out"><b>결과물</b> {e(wk['output'])}</p>
<p class="out"><b>이번 주의 물음</b> {e(' · '.join(wk.get('qs') or []))}</p>
<table class="tbl wk"><thead><tr><th></th><th>문답 단계</th><th>핵심 질문 · AI의 첫 질문</th><th>AI가 확인할 사항</th><th>단계 종료 조건</th></tr></thead><tbody>{''.join(rows)}</tbody></table>
</section>'''


CSS = f'''
@page {{ size: A4; margin: 16mm 15mm 16mm; }}
* {{ box-sizing: border-box; }}
body {{ margin: 0; font-family: "IBM Plex Sans KR", "Apple SD Gothic Neo", sans-serif; color: {INK}; font-size: 10.2pt; line-height: 1.62; word-break: keep-all; -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
.page {{ break-after: page; }}
.page:last-child {{ break-after: auto; }}
.wp {{ border-left: 4px solid; padding: 6px 10px 7px; margin: 0 0 8px; background: #fafbfc; break-inside: avoid; }}
.wp-h {{ font-weight: 600; font-size: 11.2pt; margin-bottom: 3px; }}
.wp-p, .wp-r {{ font-size: 9pt; line-height: 1.55; display: grid; grid-template-columns: 78px 1fr; }}
.wp b {{ color: {MUTED}; font-weight: 600; }}
.eyebrow {{ font-family: "IBM Plex Mono", monospace; font-size: 8.2pt; letter-spacing: .12em; text-transform: uppercase; color: {PHC[0]}; margin-bottom: 4px; }}
h1 {{ font-size: 25pt; line-height: 1.28; margin: 0 0 8px; letter-spacing: -.01em; }}
h2 {{ font-size: 16pt; margin: 0 0 8px; line-height: 1.35; }}
h3 {{ font-size: 11.5pt; margin: 18px 0 6px; }}
p {{ margin: 0 0 8px; }}
.lead {{ color: {MUTED}; font-size: 10.6pt; }}
.out {{ font-size: 9.6pt; margin-bottom: 10px; }} .out b {{ color: {PHC[3]}; margin-right: 6px; }}
.cover-top {{ border-top: 4px solid {PHC[0]}; padding-top: 14px; margin-bottom: 18px; }}
.meta {{ display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 4px; }}
.meta span {{ font-size: 8.8pt; padding: 2px 9px; border: 1px solid {LINE}; border-radius: 99px; color: {MUTED}; }}
figure {{ margin: 12px 0 14px; padding: 12px 12px 8px; border: 1px solid {LINE}; border-radius: 10px; break-inside: avoid; }}
figure svg {{ display: block; width: 100%; height: auto; }}
figcaption {{ font-size: 8.6pt; color: {MUTED}; margin-top: 6px; }}
figcaption b {{ color: {INK}; }}
.principles {{ display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 8px; }}
.principles div {{ padding: 10px 12px; background: {TINT}; border-radius: 8px; font-size: 9.4pt; }}
.principles b {{ display: block; font-size: 10pt; margin-bottom: 2px; }}
.cards {{ display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }}
.card {{ padding: 10px 12px; border: 1px solid {LINE}; border-left: 4px solid var(--c); border-radius: 8px; font-size: 9.4pt; break-inside: avoid; }}
.card b {{ display: block; font-size: 10.4pt; color: var(--c); }}
.tbl {{ width: 100%; border-collapse: collapse; font-size: 8.9pt; line-height: 1.5; }}
.tbl th {{ text-align: left; font-weight: 600; font-size: 8.4pt; color: {MUTED}; border-bottom: 1.5px solid {INK}; padding: 5px 6px; }}
.tbl td {{ border-bottom: 1px solid {LINE}; padding: 7px 6px; vertical-align: top; }}
.tbl tr {{ break-inside: avoid; }}
.tbl .no {{ font-family: "IBM Plex Mono", monospace; font-weight: 600; width: 26px; }}
.tbl .en {{ font-size: 8pt; color: {MUTED}; font-style: italic; }}
.tbl .ask {{ color: {PHC[0]}; }}
.tbl .dots {{ letter-spacing: 1px; white-space: nowrap; }}
.tbl ul {{ margin: 0; padding-left: 14px; }}
.tbl.wk {{ font-size: 8.2pt; line-height: 1.45; }}
.tbl.wk td {{ padding: 5px 6px; }}
.tbl.wk td:nth-child(2) {{ width: 92px; }}
.tbl.wk td:nth-child(3) {{ width: 36%; }}
.first {{ color: {MUTED}; margin-top: 3px; }}
.ref {{ margin-top: 4px; font-size: 7.9pt; color: {PHC[3]}; }}
.chip {{ display: inline-block; margin-top: 3px; padding: 0 6px; border-radius: 4px; font-size: 7.8pt; font-weight: 600; }}
ol.rules {{ margin: 0; padding-left: 18px; }} ol.rules li {{ margin-bottom: 5px; }}
.box {{ padding: 12px 14px; border-radius: 10px; background: {TINT}; margin: 10px 0; break-inside: avoid; }}

.lit {{ padding: 8px 10px; border: 1px solid {LINE}; border-left: 3px solid {PHC[2]}; border-radius: 6px; margin-bottom: 6px; font-size: 8.6pt; line-height: 1.5; break-inside: avoid; }}
.lit p {{ margin: 2px 0; }} .lit b {{ color: {PHC[2]}; font-size: 8pt; margin-right: 4px; }}
.lit-h b {{ color: {INK}; font-size: 9.6pt; }} .lit-h span {{ font-size: 7.8pt; color: {MUTED}; font-style: italic; margin-left: 6px; }}
.lit .apa {{ color: {MUTED}; font-size: 7.9pt; }} .lit .chk {{ font-weight: 600; }}
.axes {{ display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin: 8px 0 4px; }}
.ax {{ display: flex; gap: 8px; padding: 8px 10px; border: 1px solid {LINE}; border-left: 3px solid {PHC[0]}; border-radius: 6px; font-size: 8.8pt; line-height: 1.5; }}
.ax p {{ margin: 2px 0 0; color: {MUTED}; }}
.axn {{ flex: none; display: grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; background: {PHC[0]}; color: #fff; font-size: 9pt; font-weight: 600; }}
.tbl.gt {{ font-size: 8pt; line-height: 1.42; }} .tbl.gt td {{ padding: 4px 6px; }} .tbl.gt td:nth-child(2) {{ width: 118px; }}
.qp figure {{ margin: 8px 0 8px; padding: 6px 8px 4px; }} .qp figure svg {{ max-height: 60mm; }} .qp .axes {{ gap: 4px; }} .qp .ax {{ padding: 5px 8px; font-size: 8.4pt; }}
.foot {{ margin-top: 16px; padding-top: 8px; border-top: 1px solid {LINE}; font-size: 8.4pt; color: {MUTED}; }}
code {{ font-family: "IBM Plex Mono", monospace; font-size: 9pt; background: {TINT}; padding: 0 4px; border-radius: 3px; }}
'''

pages = []
pages.append(f'''<section class="page">
<div class="cover-top"><div class="eyebrow">DET0000 AI와 인간의 학습 · 수업 구성안</div>
<h1>질문으로 스스로 개념을 세우는 수업<br>— 수업 구조와 교수기법</h1>
<p class="lead">이 수업에서는 학생이 자기 경험에서 출발해 먼저 생각한다. AI는 정답을 알려 주지 않고, 학생의 답에 이어 소크라테스식 질문을 던진다. 문답은 QBL에 따라 5단계(경험 떠올리기 → 경험 재구성 → 수업 목표와 연결 → 사고 검증 → 도식화)로 짠다. 처음에는 스캐폴딩으로 생각을 받쳐 주다가 뒤로 갈수록 거두어들이고(페이딩), 마지막 도식화 단계에서 사고한 것을 도식으로 표현해 개념을 정립한다. 기본 흐름은 같지만, 2~4단계의 이름과 질문은 주차의 목적에 맞게 바꾼다(예: 3·12주차의 경험 성찰은 대처와 느낌 돌아보기 → 학습 과정으로 읽기 → 문제 해결 과정으로 성찰). 9주차와 14주차에는 팀원들이 그동안 쌓은 개인 기록을 보며 팀의 협력학습 정의와 AI 활용 조직학습 모델을 함께 만든다.</p>
<div class="meta"><span>학부</span><span>27-1</span><span>개인 학습 9개 주차 · 팀 학습 2개 주차</span><span>개인 학습 → 팀 학습</span><span>PRO AnalytiX Lab · 한양대학교 교육공학과</span></div></div>
<figure>{fig_overview()}<figcaption><b>그림 1. 교수기법의 전체 구조.</b> 매 주차는 경험을 떠올리는 1단계에서 시작해 도식화(Mind Conceptualization)인 5단계에서 끝난다. 스캐폴딩 국면은 단계에 따라 바뀌고, AI의 도움은 뒤로 갈수록 줄어든다.</figcaption></figure>
<div class="principles">
<div><b>경험에서 출발한다</b>정의를 먼저 배우지 않는다. 질문 앞에서 멈추고, 내가 겪은 경험을 나의 말로 떠올리는 것에서 시작한다.</div>
<div><b>질문이 이끈다 (QBL)</b>한 번에 질문 하나. 학생의 답을 인용해 다음 질문을 만든다.</div>
<div><b>받쳤다가 거둔다</b>생각 활성화에서 개념 정립까지, 도움은 점점 줄인다(페이딩).</div>
<div><b>개념으로 맺는다</b>나의 정의와 개념 도식(Mind Conceptualization)이 매 주차의 결과물이다.</div>\n<div><b>스스로 검증한다</b>4단계에서 반례와 SSCI 논문의 정의·근거에 내 생각을 비추어 보고 고친다.</div>\n<div><b>함께 세운다</b>9·14주차에 개인의 개념을 모아 팀의 정의와 모델로 넓힌다.</div>
</div>
</section>''')

pages.append(f'''<section class="page">
<div class="eyebrow">0. 수업 전체 구조</div>
<h2>개인 학습 주차가 쌓여 팀 학습 주차로 모인다</h2>
<p class="lead">개인 학습은 2~7주차와 11~13주차에 한다. 학생은 이름을 적고 주차마다 Conceptualization 5단계를 끝낸 다음, 화면에 나온 학습 요약을 읽고 PDF로 내려받는다. 기록은 학생의 브라우저에 쌓인다. 9주차와 14주차는 팀 학습 주차다. 팀원들은 팀 페이지에서 지금까지 쓴 자기 기록을 열어 보며 아이디어 모으기 → 키워드 → 생각의 변화(학습 과정) → 조정·합의 → 최종 도식을 차례로 세우고, 팀 학습 요약도 PDF로 남긴다.</p>
<figure>{fig_cycle()}<figcaption><b>그림 0. 한 학기의 수업 흐름.</b> 주차마다 개인 학습의 결과(정의·도식)가 쌓이고, 앞 주차의 정의는 다음 주차의 비교·검증 단계에서 다시 쓰인다. 9·14주차에는 쌓인 개인 기록이 팀 학습의 재료가 된다.</figcaption></figure>
<table class="tbl"><thead><tr><th>수업 페이지 메뉴</th><th>하는 일</th><th>남는 것</th></tr></thead><tbody>
<tr><td><b>Course Materials</b></td><td>강의자료와 수업 구성안 · 질문 구조 및 작동 원리 1·2 · 개인·팀 학습 매뉴얼(PDF)을 내려받는다.</td><td>—</td></tr>
<tr><td><b>과제 제출</b></td><td>과제를 제출한다(준비 중).</td><td>—</td></tr>
<tr><td><b>개인 Conceptualization</b></td><td>이름을 적으면 수업의 목적과 방법을 설명하는 안내 페이지가 먼저 나오고, 읽은 뒤 시작한다. 주차를 골라 5단계(기본: 경험 떠올리기 → 경험 재구성 → 수업 목표와 연결 → 사고 검증 → 도식화, 2~4단계는 주차 목적에 맞게 바뀐다)를 진행한다. 답은 100자 이상, 보낸 답은 고칠 수 없고, 화면 오른쪽에 나의 앞 단계 답이 보인다. 4단계는 반례와 SSCI 논문으로 검증하고, 5단계 도식화는 두 질문 → AI 정리 → 과정 도식 → 도식 설명(경험·성찰, 300자) → 대화 요약 → 부분별 수정 → 최종 개념 순서로 진행한다.</td><td>5단계 도식화를 마치면 <b>나의 최종 개념 PDF</b>, 주차를 마치면 <b>나의 학습 요약</b>(최종 개념, 처음 생각 → 나의 정의, 과정 도식, 단계별 답, 읽은 문헌)과 <b>PDF</b></td></tr>
<tr><td><b>Team Collaboration</b></td><td>9·14주차에 쓴다. 한 사람이 팀을 만들어 팀 코드를 알려 주면 나머지는 그 코드로 들어오고, 팀원들이 쓴 내용은 실시간으로 공유된다. 각자 [내가 지금까지 쓴 개인 학습 기록 보기]로 앞선 주차의 기록을 보고, [내 개인 학습 불러오기]로 바탕 주차(9주차는 7주차, 14주차는 13주차)의 기록을 넣는다. 1 팀 아이디어 모으기 → 2 핵심 키워드 공유 → 3 학습 과정 공유(생각의 변화) → 4 팀 의견 조정과 합의 → 5 팀 최종 의견 도식화를 단계 카드로 진행한다. 단계마다 AI 질문이 먼저 나오고, 팀이 이야기한 뒤 칸을 채운다.</td><td><b>팀 학습 요약</b>(팀의 정의, 최종 과정 모형, 키워드, 준비 요소, 과정과 학습 요소, 팀원별 개념의 확장, 함께 답한 질문)과 <b>PDF</b></td></tr>
</tbody></table>
</section>''')

pages.append(f'''<section class="page">
<div class="eyebrow">1. 교수기법의 네 층</div>
<h2>QBL 위에 문답을 세우고, 스캐폴딩으로 받치고, 개념으로 맺는다</h2>
<figure>{fig_layers()}<figcaption><b>그림 2. 네 층의 관계.</b> 아래층이 위층을 받친다. QBL은 수업 전체를 이끄는 방법이고, 소크라테스식 문답은 질문의 순서를 정한다. 질문이 얼마나 도와줄지는 스캐폴딩·페이딩이 정하며, Mind Conceptualization은 수업이 도달할 지점이다.</figcaption></figure>
<div class="cards">
<div class="card" style="--c:{INK}"><b>QBL 질문 기반 학습</b>교수자가 설명하는 대신 질문으로 수업을 끌고 간다. 학생의 답은 다음 질문의 재료가 된다. 보낸 답은 고칠 수 없어서 생각이 지나온 자리가 그대로 남는다.</div>
<div class="card" style="--c:{PHC[0]}"><b>소크라테스식 질문 5단계</b>경험 떠올리기 → 경험 재구성 → 수업 목표와 연결 → 사고 검증 → 도식화. 단계마다 명료화, 근거·가정 탐색, 관점·함의, 반례·함의 같은 질문 유형으로 묻는다.</div>
<div class="card" style="--c:{PHC[1]}"><b>스캐폴딩</b>생각 활성화 → 사고 확장 → 연결·검증 유도 → 개념 정립. 막히면 질문을 쪼개거나 장면을 제시하되, 답은 주지 않는다.</div>
<div class="card" style="--c:{PHC[3]}"><b>페이딩과 Mind Conceptualization</b>뒤로 갈수록 힌트를 거두고 확인 질문만 남긴다. 학생은 핵심 개념과 관계를 도식으로 그려 개념을 스스로 정립한다.</div>
</div>
<h3>왜 이 순서인가</h3>
<p>학생은 정의가 아니라 자기가 겪은 경험에서 출발한다(1단계). 그 경험을 왜 그렇게 생각했는지 따지고 수업 주제에 맞게 다시 짜 보면(2단계) 경험 속의 생각이 구체화된다. 구체화한 경험을 이번 주의 수업 목표와 이으면(3단계) 문제를 풀 방법이나 의미가 학생 스스로의 말로 나온다. 4단계에서는 그 생각을 반례와 문헌으로 시험해 고치면서 자신의 답을 만든다. 5단계 도식화에서는 꼭 필요한 요소와 순서를 정해 과정을 그리고, 정리된 내 생각을 스스로 고쳐 최종 개념으로 세운다.</p>
</section>''')

pages.append(f'''<section class="page">
<div class="eyebrow">2. 소크라테스식 질문 5단계</div>
<h2>단계마다 학생이 하는 일과 질문의 모양</h2>
<p class="lead">아래는 기본 5단계다. ○○ 자리에는 그 주차의 주제가 들어가고, 2~4단계의 이름과 질문은 주차 목적에 맞게 바꾼다(6. 주차별 문답 설계). 1단계는 늘 경험에서 시작하고, 5단계는 늘 도식화로 맺는다.</p>
{stage_table()}
</section>''')


pages.append(f'''<section class="page qp">
<div class="eyebrow">2-1. 질문 구조와 작동 원리</div>
<h2>AI는 학생의 답을 읽고, 네 가지 원칙과 단계별 가이드에 따라 묻는다</h2>
<p class="lead">질문은 미리 써 둔 문장을 차례로 읽는 방식이 아니다. 학생이 답을 보내면 수업 페이지가 그 답과 함께 아래 원칙, 이 단계의 질문 가이드, 앞 단계의 답을 Claude에 보내고, Claude가 그 답에 이어지는 다음 질문을 만든다.</p>
{axes_html()}
<figure>{fig_qflow()}<figcaption><b>그림 2-1. 질문이 만들어지는 길.</b> 단계의 첫 질문은 정해 둔 질문으로 시작하고, 그 뒤의 질문은 학생의 답에서 만들어진다. 한 단계에서 학생 답이 두 개가 되기 전에는 단계를 끝내지 않는다.</figcaption></figure>
{guide_table(example=False)}
</section>''')

pages.append(f'''<section class="page">
<div class="eyebrow">3. 스캐폴딩과 페이딩</div>
<h2>도움은 많이 주고 시작해서, 스스로 서도록 거둔다</h2>
<figure>{fig_fading()}<figcaption><b>그림 3. 단계별 AI 지원과 학생 주도.</b> 막대는 AI가 주는 도움(예시·장면·쪼갠 질문)의 양, 점선은 학생이 스스로 생각을 이끄는 정도다.</figcaption></figure>
{phase_table()}
<div class="box"><b>지키는 것</b> — 어느 국면에서도 정답이나 정의를 먼저 알려 주지 않고, 학생의 답을 평가하거나 칭찬하지 않는다. 도움은 ‘생각할 거리’로만 준다.</div>
</section>''')

pages.append(f'''<section class="page">
<div class="eyebrow">4. 5단계 · 도식화 (Mind Conceptualization)</div>
<h2>꼭 필요한 요소와 순서를 정하고, 과정을 그린 뒤, 스스로 고쳐 최종 개념을 세운다</h2>
<p>도식화(MC)는 매 주차의 마지막 5단계다. 이 단계는 자유 문답 대신 정해진 순서를 따른다. 먼저 두 가지를 묻는다. ‘○○을 정의할 때 꼭 들어가야 하는 요소(조건)는 무엇인가’, 그리고 ‘가장 중요한 요소, 곧 첫 번째 순서에 와야 할 요소는 무엇이고 왜 그런가’. 두 답이 들어오면 AI는 더 묻지 않고 학생의 답만으로 필수 요소와 과정을 정리해 보여 준다(“이렇게 정리하고 계시군요!”). 이어 “그럼 도식으로 만들어 볼까요?”라는 안내와 함께 학생이 그 주차 주제의 과정(예: 인간의 학습이 일어나는 과정, 내 경험에서 조직학습이 일어난 과정)을 순서대로 도식으로 만든다.</p>
<figure>{fig_mcflow()}<figcaption><b>그림 4. MC의 진행 흐름.</b> 남색은 학생이 하는 일, 보라색은 AI가 하는 일이다. AI는 이 단계에서 새 내용을 더하지 않고, 학생이 쓴 답만 정리한다.</figcaption></figure>
<div class="cards">
<div class="card" style="--c:{PHC[0]}"><b>④ 과정을 도식으로</b>연구 도움(Research help)과 같은 도구를 쓴다. ① 글로 쓰면 도식으로: <code>A → B : 관계</code>를 한 줄에 하나씩 적으면 Graphviz로 그려진다(③ 정리의 과정이 미리 채워진다). ② 그림판(Excalidraw)에서 그리기 ③ 손그림 사진 올리기. ②③을 고르면 과정의 순서를 한 줄 글로도 적는다.</div>
<div class="card" style="--c:{PHC[2]}"><b>⑤ 도식을 경험과 성찰로 설명</b>도식을 완성하면, 앞에서 떠올린 나의 경험과 성찰을 바탕으로 도식이 무슨 뜻인지 설명한다. 300자 이내이고, 도식에 나온 모든 용어(상자의 개념)를 한 번 이상 써야 완성할 수 있다. 용어를 쓰면 화면에서 하나씩 표시된다.</div>
<div class="card" style="--c:{PHC[3]}"><b>⑥ 대화 전체 요약</b>도식과 함께 “당신이 생각하는 ○○의 정의는 이렇군요. 그리고 그 과정은 이렇게 정리하셨습니다”를 보여 준다. 정리는 이 주차 5단계에서 학생이 쓴 답과 도식 설명만 가지고 만들며 네 부분으로 나눈다: 정의 · 꼭 필요한 요소 · 가장 먼저 오는 요소와 이유 · 과정.</div>
<div class="card" style="--c:{PHC[0]}"><b>⑦ 부분별로 스스로 고치기</b>네 부분마다 오른쪽 칸에 고칠 내용을 적거나, 고칠 것이 없으면 [없음]을 누른다. 네 칸이 모두 채워져야 다음으로 넘어간다.</div>
<div class="card" style="--c:{PHC[3]}"><b>⑧ 최종 개념 도출</b>[최종 개념 도출해 보기]를 누르면 고칠 내용을 반영한 ‘나의 최종 개념’(정의·요소·첫 요소·과정)과 도식이 나온다. 최종 개념 PDF에는 그 주차의 세 물음(예: 2주차는 내가 생각하는 인간의 학습이란 무엇인가 · 필요한 요소 · 과정, 6주차는 AI 활용 학습의 한계 · 한계를 만드는 요소와 유의점 · 한계가 생기는 과정)에 대한 나의 답과 도식, 도식 설명이 담기고, 화면에서 먼저 미리 볼 수 있다. 과정 도식 PNG도 내려받을 수 있고 주차 요약에도 들어간다.</div>
</div>
<h3>보는 것</h3>
<p>꼭 필요한 요소를 자신의 말로 고르는가 · 첫 번째 요소와 그 이유를 말하는가 · 과정의 순서와 요소 사이의 관계가 드러나는가 · 정리된 내용을 스스로 고쳐 최종 개념으로 만드는가</p>
</section>''')

pages.append(f'''<section class="page">
<div class="eyebrow">5. 주차 구성</div>
<h2>개인 학습 9개 주차와 팀 학습 2개 주차</h2>
<p class="lead">1부(2~9주차)는 인간의 학습에서 출발해 AI의 학습, 함께 학습, 그 한계를 거쳐 내가 생각하는 협력학습에 이르고, 9주차에 팀의 협력학습으로 모은다. 2부(11~14주차)는 개인을 넘어 조직학습으로 넓히고, 14주차에 팀이 AI를 활용한 조직학습 모델을 설계한다. 개인 학습 주차는 모두 5단계지만 2~4단계는 주차 목적에 맞게 짰다. 앞 주차에서 세운 정의와 과정은 다음 주차 질문의 기준으로 다시 꺼내 쓴다.</p>
<figure>{fig_weeks()}<figcaption><b>그림 5. 한 학기의 흐름.</b> 실선 상자는 개인 학습, 점선 상자는 팀 학습 주차다. AI는 앞 주차의 답을 인용해 질문한다.</figcaption></figure>
</section>
<section class="page">
<div class="eyebrow">5. 주차 구성 · 주차별 수업 제목과 목적</div>
<h2>주차별 수업 제목과 목적</h2>
<p class="lead">개인 학습 주차는 모두 5단계로 진행하되 2~4단계를 주차 목적에 맞게 짰다. 9·14주차는 팀 학습 주차다. 1·8·10·15·16주차(오리엔테이션, 중간, 휴강, 현상 분석·기말)는 이 학습 도구 밖에서 진행한다.</p>
{''.join(week_purpose(w) for w in WK)}
</section>''')


def lit_page():
    blocks = []
    for w in SOLO:
        lit = w['steps'][3].get('lit') or []
        items = ''.join(f'''<div class="lit"><div class="lit-h"><b>{e(L['concept'])}</b><span>{e(L['journal'])} · SSCI</span></div>
<p class="apa">{e(L['apa'])} https://doi.org/{e(L['doi'])}</p>
{''.join(f'<p><b>{e(x["k"])}</b> {e(x["t"])}</p>' for x in L.get('summary', []))}
<p><b>정의</b> {e(L['define'])}</p><p><b>근거</b> {e(L['why'])}</p><p class="chk"><b>검증 질문</b> {e(L['check'])}</p></div>''' for L in lit)
        blocks.append(f'<h3>{w["no"]}주차 · {e(w["title"])}</h3>{items}')
    return f'''<section class="page">
<div class="eyebrow">6-1. 4단계 · 사고 검증</div>
<h2>내가 세운 개념을 SSCI 논문의 정의와 견주어 검증한다</h2>
<p class="lead">4단계 ‘사고 검증’에서는 반례와 함께 관련 SSCI 논문을 읽는다. 논문마다 핵심 요약(연구 배경, 핵심 주장, 근거와 방법, 내 생각과 견주기)을 길게 보여 주어 논문의 핵심을 학습할 수 있게 했다. 학생 화면에는 논문의 APA 서지와 함께, 그 논문이 해당 개념을 어떻게 정의하고 왜 그렇게 정의하는지가 나온다. AI는 이 목록에 있는 논문만 가지고 학생의 생각과 견주는 질문을 한다. 논문을 정답으로 내미는 것은 아니며, 학생은 논문에 자기 생각을 비추어 보고 같은 점과 다른 점을 스스로 판단한다.</p>
{''.join(blocks)}
</section>'''

pages += [week_page(w) for w in SOLO]
pages.append(lit_page())

pages.append(f'''<section class="page">
<div class="eyebrow">7. 팀 학습</div>
<h2>개인의 개념을 팀에서 나누고 스스로 검증해, 더 넓고 분명한 개념으로</h2>
<p class="lead">{e(D['teamGoal'])} 팀 학습은 9주차(우리 팀이 생각하는 AI와 인간의 협력학습)와 14주차(우리 팀이 생각하는 AI를 활용한 조직학습 모델 설계)에 한다. 한 사람이 Team Collaboration 탭에서 팀을 만들어 팀 코드를 알려 주면 나머지는 그 코드로 들어오고, 팀원들이 쓴 내용은 실시간으로 공유된다. 개인 학습 기록은 학생마다 자기 브라우저에 있으므로, 각자 [내가 지금까지 쓴 개인 학습 기록 보기]로 앞선 주차의 기록을 보면서 학습하고, [내 개인 학습 불러오기]로 바탕 주차(9주차는 7주차, 14주차는 13주차)의 기록을 팀 아이디어에 넣는다.</p>
<figure>{fig_team()}<figcaption><b>그림 6. 팀 학습의 흐름.</b> 1 팀 아이디어 모으기 → 2 핵심 키워드 공유 → 3 학습 과정 공유(생각의 변화) → 4 팀 의견 조정과 합의 → 5 팀 최종 의견 도식화. 5에서는 팀원마다 자기 개념이 어떻게 넓어졌는지도 적는다.</figcaption></figure>
{team_axes_html()}
<p class="lead" style="margin-top:8px">○○ 자리에는 그 주차의 주제(9주차 AI와 인간의 협력학습, 14주차 AI를 활용한 조직학습 모델)가 들어간다. 단계별 AI 질문 가이드는 ‘질문 구조 및 작동 원리 2 (팀 학습)’에 정리했다.</p>
<div class="cards" style="margin-top:10px">
<div class="card" style="--c:{PHC[3]}"><b>3~4 · 생각의 변화와 조정·합의</b>3에서는 팀원마다 처음 생각이 어떤 경험·질문·논문을 만나 어떻게 바뀌었는지 나누고 팀의 학습 과정을 순서대로 적는다. 4에서는 갈린 의견, 근거를 대며 조정한 과정, 합의한 정의를 적는다. 개인 학습 4단계의 SSCI 논문과 학습 용어사전(학술지에서 그 개념을 설명한 학자 표기)을 근거로 참고한다.</div>
<div class="card" style="--c:{PHC[2]}"><b>5 · 최종 도식과 개념의 확장</b>4에서 합의한 정의를 바탕으로, 개인 학습과 같은 도식 도구(글로 쓰면 도식으로 · 그림판 · 손그림 사진)로 팀의 최종 도식을 그린다. 팀원마다 처음 개념과 비교해 넓어진 점을 적고, 팀 학습 요약을 PDF로 남긴다.</div>
</div>
</section>''')

pages.append(f'''<section class="page">
<div class="eyebrow">8. 운영 원칙</div>
<h2>AI 안내자와 수업 페이지가 지키는 것</h2>
<ol class="rules">
<li>한 번에 질문 하나만, 짧고 분명하게 묻는다.</li>
<li>정답이나 정의를 먼저 알려 주지 않고, 학생의 답을 평가하거나 칭찬하지 않는다.</li>
<li>학생이 방금 쓴 말을 인용해 소크라테스식 질문(명료화, 근거와 가정 탐색, 관점·함의, 반례)으로 생각을 한 걸음 더 잇게 한다. 단계마다 쓰는 질문 유형이 정해져 있다.</li>
<li>막히면 질문을 쪼개거나 장면을 제시한다(스캐폴딩). 뒤 단계로 갈수록 이 도움을 줄인다(페이딩).</li>
<li>단계 종료 조건을 채우면 그 단계를 마치고, 다음 단계는 앞 단계의 답을 이어받아 묻는다.</li>
<li>앞 주차의 정의·조건·첫 생각을 다음 주차의 비교·검증·성찰에 다시 꺼낸다(예: 3주차는 2주차 정의, 12주차는 11주차 정의를 기준으로 경험을 읽는다).</li>
<li>답은 100자 이상 쓴다. 한 단어로 끝내지 말고 생각과 그 이유, 떠오른 장면까지 풀어 쓰게 하려는 장치다.</li>
<li>보낸 답은 고칠 수 없다. 나중에 성찰할 때 생각이 바뀐 과정을 그대로 되짚어 보기 위해서다.</li>
<li>단계 카드를 누르면 그 단계의 질문으로 바로 가서 시작한다. 다만 문답이 생각이 나아가는 순서대로 짜여 있으므로 1단계부터 차례로 하기를 권한다.</li>
<li>답하는 동안 화면 오른쪽에는 앞 단계에서 쓴 내 답이 보인다. 학생은 그것을 확인하면서 왼쪽에 이번 단계의 답을 이어 쓴다.</li>
<li>4단계에서는 SSCI 논문의 정의와 근거를 함께 읽는다. AI는 제시된 논문 밖의 문헌을 지어내지 않는다.</li>
<li>한 단계에서 학생 답이 두 개가 되기 전에는 단계를 끝내지 않고, 답마다 생각을 한 걸음 더 하게 묻는다.</li>
<li>5단계 도식화에서 학생은 완성한 도식을 자신의 경험과 성찰로 설명한다(300자 이내, 도식의 모든 용어를 한 번 이상 사용해야 완성). AI가 보여 주는 정리와 요약은 학생이 쓴 답과 이 설명만으로 만든다. 학생은 그 정리를 부분별로 스스로 고쳐 최종 개념을 세운다.</li>
<li>5단계 도식화와 팀 학습 4단계에는 학습 용어사전이 함께 나온다. 스스로 답을 찾는 것이 먼저이므로, 도식화의 두 질문에 답하기 전에는 내 답과 이어지는 용어를 보여 주지 않는다. 용어는 전문 학술지에 실린 문헌만 참고하고, 그 개념을 설명한 학자만 표기한다.</li>
<li>팀 학습의 AI 질문은 팀 전체에게 묻고, 팀원 이름 대신 ‘팀원 1, 2…’로 보낸다. 팀원 생각의 공통점과 차이를 짚어 스스로 검증하고 개념을 넓히게 한다.</li>
<li>개인 학습은 이름을 적어야 시작하고, 이름을 적으면 수업의 목적과 방법을 설명하는 안내 페이지를 먼저 읽는다. 팀 학습은 팀 이름과 팀원 이름을 적어야 시작한다. 이름은 요약과 PDF에 들어간다.</li>
<li>주차를 마치면 학생은 자신의 학습 요약을 화면에서 보고 PDF로 내려받는다. 팀 학습도 요약과 PDF로 남긴다.</li>
</ol>
<div class="box"><b>수업 페이지</b> — hrdpro.hanyang.ac.kr/ai-human-learning/ 의 개인 Conceptualization 탭과 Team Collaboration 탭. 개인 학습의 답과 도식은 학생의 브라우저에 저장되고 팀 학습 기록은 팀 코드로 공유된다. 교수자가 모아 보려면 학생이 내려받은 PDF를 제출받는다.</div>
<div class="foot">AI와 인간의 학습(DET0000) · 수업 구성안 · PRO AnalytiX Lab, 한양대학교 교육공학과</div>
</section>''')

doc = f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>AI와 인간의 학습 — 수업 구성안 · 교수기법</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap">
<style>{CSS}</style></head><body>{''.join(pages)}</body></html>'''

QCSS = CSS.replace('@page {{ size: A4; margin: 16mm 15mm 16mm; }}'.replace('{{','{').replace('}}','}'), '@page { size: A4 landscape; margin: 9mm 11mm; }')
qdoc = f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>질문 구조 및 작동 원리 1 (개인 학습)</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap">
<style>{QCSS}
body {{ font-size: 8.6pt; line-height: 1.45; }} h1 {{ font-size: 16pt; margin: 0 0 2px; }} .lead {{ font-size: 8.8pt; margin-bottom: 4px; }}
.q-top {{ display: grid; grid-template-columns: 1.05fr 1fr; gap: 10px; align-items: start; }}
.q-top figure {{ margin: 0; padding: 4px 6px 0; }} .q-top svg {{ max-height: 52mm; }} .axes {{ margin-top: 0; gap: 5px; }} .ax {{ padding: 5px 8px; font-size: 8.2pt; }}
.tbl.gt {{ font-size: 7.5pt; line-height: 1.36; margin-top: 6px; }} .tbl.gt td {{ padding: 3px 5px; }} .tbl.gt td:nth-child(3) {{ width: 50%; }} .tbl.gt .chip {{ font-size: 7pt; }}
.foot {{ margin-top: 6px; padding-top: 4px; }}
</style></head><body><section class="page">
<div class="eyebrow">DET0000 AI와 인간의 학습 · 질문 구조 및 작동 원리 1 (개인 학습)</div>
<h1>AI는 학생의 답을 읽고, 네 가지 원칙과 단계별 가이드에 따라 묻는다</h1>
<p class="lead">학생이 답을 보내면 수업 페이지가 그 답과 함께 4원칙, 이 단계의 질문 가이드, 스캐폴딩 국면, 앞 단계의 답(4단계는 SSCI 논문까지)을 Claude에 보낸다. Claude는 학생의 말을 인용해 다음 질문을 만들고, 종료 조건을 채우고 답이 두 개 이상이면 단계를 마친다.</p>
<div class="q-top">{axes_html()}<figure>{fig_qflow()}</figure></div>
{guide_table(example=True)}
<div class="foot">○○ 자리에는 그 주차의 주제(예: 2주차 인간의 학습 · 6주차 AI 활용 학습의 한계와 유의점 · 11주차 조직학습)가 들어가고, 2~4단계의 이름과 질문은 주차 목적에 맞게 바뀐다. · PRO AnalytiX Lab, 한양대학교 교육공학과</div>
</section></body></html>'''

q2doc = f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>질문 구조 및 작동 원리 2 (팀 학습)</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap">
<style>{QCSS}
body {{ font-size: 8.4pt; line-height: 1.42; }} h1 {{ font-size: 15.5pt; margin: 0 0 2px; }} .lead {{ font-size: 8.6pt; margin-bottom: 4px; }}
.q-top {{ display: grid; grid-template-columns: 1fr 1.05fr; gap: 10px; align-items: start; }}
.q-top figure {{ margin: 0; padding: 4px 6px 0; }} .q-top svg {{ max-height: 58mm; }} .axes {{ margin-top: 0; gap: 5px; }} .ax {{ padding: 5px 8px; font-size: 8.1pt; }}
.tbl.tg {{ font-size: 7.4pt; line-height: 1.36; margin-top: 6px; }} .tbl.tg td {{ padding: 3px 5px; }} .tbl.tg td:nth-child(3) {{ width: 22%; }} .tbl.tg td:nth-child(4) {{ width: 30%; }} .tbl.tg td:nth-child(5) {{ width: 22%; }}
.foot {{ margin-top: 6px; padding-top: 4px; }}
</style></head><body><section class="page">
<div class="eyebrow" style="color:{PHC[3]}">DET0000 AI와 인간의 학습 · 질문 구조 및 작동 원리 2 (팀 학습)</div>
<h1>팀의 생각을 서로 견주고 조정·합의해, 개인의 개념을 넓힌다</h1>
<p class="lead">{e(D['teamGoal'])} 단계를 열면 정해 둔 첫 질문이 맨 위에 먼저 나온다. 팀이 함께 생각하고 이야기한 뒤 칸을 채우고 [다음 질문 받기]를 누르면, 수업 페이지가 팀 질문 4원칙, 이 단계의 질문 가이드, 팀원 개인 정의(이름 대신 ‘팀원 1, 2…’), 팀이 지금까지 쓴 내용을 함께 Claude에 보내고, Claude가 팀이 쓴 내용에서 다음 질문을 만든다.</p>
<div class="q-top">{team_axes_html()}<figure>{fig_team()}</figure></div>
{team_guide_table()}
<div class="foot">○○ 자리에는 그 주차의 주제(9주차 AI와 인간의 협력학습 · 14주차 AI를 활용한 조직학습 모델)가 들어간다. · PRO AnalytiX Lab, 한양대학교 교육공학과</div>
</section></body></html>'''

STEPS_M = [
 ('시작 전', '개인 학습을 먼저 마쳐요', '팀 학습은 9주차와 14주차에 합니다. 그 전에 개인 Conceptualization에서 앞선 주차(9주차는 2~7주차, 특히 7주차 / 14주차는 11~13주차, 특히 13주차)를 마쳐 둡니다. 개인 학습을 한 기기(브라우저)로 팀 학습에 들어와야 내 기록이 보여요.'),
 ('시작', '팀을 만들거나 팀 코드로 들어가요', '한 사람이 Team Collaboration 탭의 [새 팀 만들기]에서 팀 이름과 팀원 이름(2명 이상)을 적고 팀 코드를 정한 뒤 [팀 저장하고 시작하기]를 누릅니다. 그 코드를 팀원에게 알려 주면, 나머지는 [팀 코드로 들어가기]에서 코드를 넣고 ‘나는 누구인가요?’에서 자기 이름을 고릅니다. 팀원이 쓴 내용은 몇 초 안에 서로의 화면에 나타나요. 주차(9 또는 14)를 고르고 단계 카드를 눌러 진행합니다.'),
 ('1', '팀 아이디어 모으기', '먼저 위쪽 [내가 지금까지 쓴 개인 학습 기록 보기]를 열어 앞선 주차에 내가 쓴 정의, 도식, 단계별 답을 다시 읽어요(나에게만 보입니다). 그다음 자기 칸에서 [내 개인 학습 불러오기]를 누르면 바탕 주차(9주차는 7주차, 14주차는 13주차)의 내 기록이 들어갑니다. 기록이 없으면 내 생각을 직접 적어도 돼요. 아래 ‘팀 아이디어 한눈에 보기’에 팀원마다 처음 생각, 나의 정의, 필요 요소, 도식 설명이 모입니다.'),
 ('2', '핵심 키워드 공유', '맨 위 AI 질문을 함께 생각한 뒤, 각자 ○○을 정의하는 데 필요하다고 본 키워드를 모두 적습니다(Enter 또는 쉼표로 여러 개). [개인 학습에서 키워드 가져오기]로 내 과정의 개념을 불러올 수 있습니다. 팀 키워드 보드에 모든 키워드가 몇 명이 꺼냈는지와 함께 모입니다. 왜 그 키워드를 골랐는지 서로 말해 봅니다.'),
 ('3', '학습 과정 공유', '○○을 이해하기까지 각자 어떤 과정을 거쳤는지, 생각이 어떻게 바뀌었는지를 나눕니다. 위쪽에 팀원마다 처음 생각 → 지금 정의가 보입니다. 팀원마다 ‘바뀐 과정’을 쓰고, 팀의 학습 과정을 순서대로 적습니다(↑↓로 순서 바꾸기). 단계마다 생각이 어떻게 바뀌는지 설명에 적습니다.'),
 ('4', '팀 의견 조정과 합의', '팀원들의 키워드·생각의 변화·정의를 보며 의견이 갈린 부분을 적습니다. 각자 어떤 근거를 대며 어떻게 조정했는지 적고, 합의한 정의를 한두 문장으로 씁니다. 필요하면 개인 학습 4단계의 SSCI 논문과 학습 용어사전을 근거로 참고합니다.'),
 ('5', '팀 최종 의견 도식화', '합의한 정의를 요소와 과정의 도식으로 그립니다(① 글로 쓰면 도식으로: 3의 과정이 미리 들어옴 · ② 그림판 · ③ 손그림 사진). 도식 설명을 적고, 팀원마다 ‘내 개념이 어떻게 넓어지고 분명해졌는지’를 적습니다.'),
 ('마무리', '팀 학습 요약과 PDF', '마지막 ✓ 팀 요약 · PDF 카드를 눌러 요약을 확인하고 [팀 학습 PDF 내려받기]를 누릅니다. 과제로 제출할 때 이 PDF를 씁니다.'),
]
mdoc = f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>팀 학습 매뉴얼</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap">
<style>{CSS}
.mstep {{ display: grid; grid-template-columns: 62px 1fr; gap: 10px; padding: 10px 0; border-bottom: 1px solid {LINE}; break-inside: avoid; }}
.mstep .tag {{ display: grid; place-items: center; height: 34px; border-radius: 8px; background: {PHS[3]}; color: {PHC[3]}; font-weight: 600; font-size: 10pt; }}
.mstep.pre .tag {{ background: {PHS[0]}; color: {PHC[0]}; }}
.mstep b {{ font-size: 11pt; }} .mstep p {{ margin: 3px 0 0; }}
.tips li {{ margin-bottom: 4px; }}
</style></head><body><section class="page">
<div class="cover-top"><div class="eyebrow" style="color:{PHC[3]}">DET0000 AI와 인간의 학습 · 학생용</div>
<h1>팀 학습 매뉴얼</h1>
<p class="lead">{e(D['teamGoal'])} 아래 순서대로 함께 진행하세요. 주소: hrdpro.hanyang.ac.kr/ai-human-learning/ → Team Collaboration 탭</p></div>
{''.join(f'<div class="mstep{" pre" if t in ("시작 전", "시작", "마무리") else ""}"><div class="tag">{e(t)}</div><div><b>{e(h)}</b><p>{e(d)}</p></div></div>' for t, h, d in STEPS_M)}
<h3>AI 촉진 질문 쓰는 법</h3>
<ul class="tips">
<li>2~5 단계를 열면 맨 위에 AI 질문이 먼저 나옵니다. 팀이 함께 생각하고 이야기한 뒤 칸을 채우고 [다음 질문 받기]를 누르면, AI가 팀이 쓴 내용을 읽고 이어서 묻습니다.</li>
<li>주차 제목 아래 ‘이번 주 함께 읽을 Weekly Insight’에 팀 토론에 참고할 글이 있어요.</li>
<li>AI는 답을 알려 주지 않습니다. 팀원 생각의 공통점과 차이를 짚고, 왜 그렇게 보았는지 스스로 확인하게 묻습니다.</li>
<li>AI에는 팀원 이름이 가지 않습니다(‘팀원 1, 2…’로 보냄). 팀 기록은 팀 코드로 공유되니 코드는 팀원끼리만 나누고, 끝나면 꼭 PDF로 남기세요.</li>
</ul>
<div class="foot">○○ 자리에는 그 주차의 주제가 들어갑니다. · PRO AnalytiX Lab, 한양대학교 교육공학과</div>
</section></body></html>'''

STEPS_I = [
 ('시작', '이름을 적고 수업 안내를 읽어요', '개인 Conceptualization 탭에서 이름을 적고 [이름 저장하고 시작하기]를 누르면, 수업의 목적과 방법을 설명하는 안내가 나옵니다. 읽은 뒤 [시작하기]를 누르고 2주차부터 차례로 진행합니다. 9주차와 14주차는 팀 학습 주차라 Team Collaboration 탭에서 합니다.'),
 ('1', '경험 떠올리기', '주제와 관련해 내가 직접 겪은 경험을 두 차례 질문에 답하며 떠올립니다. 정의를 쓰려고 하지 말고, 언제·어디서·누구와 있었는지 장면을 적어요. 질문마다 바로 답하지 말고 잠시 멈춰 생각한 뒤 100자 이상 씁니다. 보낸 답은 고칠 수 없어요.'),
 ('2~4', '주차 목적에 맞는 세 단계', '기본은 경험 재구성(왜 그렇게 생각했는지 따지기) → 수업 목표와 연결 → 사고 검증입니다. 주차마다 이름과 질문이 조금씩 달라요. 예를 들어 3·12주차(경험 성찰하기)는 대처와 느낌 돌아보기 → 학습 과정으로 읽기(왜 그 경험이 학습이었는가) → 문제 해결 과정으로 성찰이고, 6주차는 문제 짚어 보기 → 한계의 원리 찾기 → 연구로 검증하기입니다. 단계 카드에 그 주차의 단계 이름과 핵심 질문이 나와요.'),
 ('4', '논문으로 검증', '4단계에서는 화면에 나오는 SSCI 논문(논문 핵심 요약, 정의, 근거)과 반례에 비추어 내 생각을 검증하고, 고치면서 이번 주의 물음에 대한 나의 답을 만듭니다.'),
 ('5', '도식화', '두 질문(꼭 필요한 요소 → 가장 먼저 오는 요소와 이유)에 답하면 AI가 내 답만으로 정리해 줍니다. 이어서 그 주차 주제의 과정을 도식으로 만들고, 완성하면 내 경험과 성찰로 도식을 설명합니다(300자 이내, 도식의 모든 용어를 한 번 이상 사용). 도식은 ① 글로 쓰면 도식으로 ② 그림판 ③ 손그림 사진 중 하나로 만들어요. 두 질문에 답하는 동안 ‘도식 도구 미리 보기’로 도구를 연습해 볼 수 있어요.'),
 ('5', '스스로 고쳐 최종 개념 세우기', 'AI가 내 답만으로 정의·꼭 필요한 요소·가장 먼저 오는 요소·과정을 정리해 보여 줍니다. 오른쪽 칸에 고칠 내용을 쓰거나 [없음]을 누른 뒤 [최종 개념 도출해 보기]를 누르면, 내 답으로 만든 정리(이번 주의 세 물음에 대한 나의 답, 도식과 설명)를 미리 보고 PDF로 내려받을 수 있어요. 아래 학습 용어사전에서 내 개념과 이어지는 학습 개념도 확인해 보세요.'),
 ('오른쪽', '앞 단계 답을 보며 이어 써요', '화면 오른쪽(좁은 화면에서는 위쪽)에 앞 단계에서 쓴 내 답이 보입니다. 확인하면서 이번 단계의 답을 이어 씁니다. AI는 답을 알려 주지 않고 내 답을 인용해 한 걸음 더 묻습니다.'),
 ('마무리', '나의 학습 요약과 PDF', '5단계를 마치면 위쪽에 ‘나의 학습 요약’이 나옵니다. [나의 답 PDF 내려받기]로 저장합니다. 기록은 이 브라우저에 남아 9·14주차 팀 학습에서 다시 볼 수 있으니, 같은 기기로 이어서 학습하세요.'),
]
midoc = mdoc.replace('<div class="eyebrow" style="color:{c}">'.format(c=PHC[3]), '<div class="eyebrow">').replace('<title>팀 학습 매뉴얼</title>', '<title>개인 학습 매뉴얼</title>').replace('<h1>팀 학습 매뉴얼</h1>', '<h1>개인 학습 매뉴얼</h1>')
_a = midoc.index('<p class="lead">'); _b = midoc.index('<h3>AI 촉진 질문 쓰는 법</h3>')
midoc = midoc[:_a] + '<p class="lead">질문에 답하며 스스로 개념을 세우는 활동입니다. 정답을 먼저 배우지 않고, 먼저 내가 생각하고 AI의 질문에 답하며 개념을 세웁니다. 주소: hrdpro.hanyang.ac.kr/ai-human-learning/ → 개인 Conceptualization 탭</p></div>' + ''.join(f'<div class="mstep{" pre" if t in ("시작", "마무리", "오른쪽") else ""}"><div class="tag">{e(t)}</div><div><b>{e(h)}</b><p>{e(d)}</p></div></div>' for t, h, d in STEPS_I) + \
    '<h3>알아 두면 좋은 것</h3><ul class="tips"><li>단계 카드를 누르면 그 단계로 바로 갈 수 있지만, 1단계부터 차례로 하는 것이 좋아요. [수업 안내 다시 보기]로 안내를 다시 읽을 수 있어요.</li><li>[이 단계 기록 지우고 처음부터], [이번 주차 모든 단계 지우고 다시 작성하기]로 다시 시작할 수 있어요.</li><li>4주차 3단계와 6주차 4단계에는 질문 위에 ‘읽어 보기’ 자료가 먼저 나와요. 읽고 나서 답하세요.</li><li>주차 제목 아래 ‘이번 주 함께 읽을 Weekly Insight’를 열면 그 주 주제와 이어지는 글을 새 창으로 읽을 수 있어요.</li><li>답은 이 브라우저에만 저장됩니다. 끝나면 꼭 PDF로 남기세요.</li></ul>' + \
    midoc[midoc.index('<div class="foot">'):]

tmp = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(tempfile.mkdtemp()) / 'method.html'
tmp.write_text(doc, encoding='utf-8')
OUT.parent.mkdir(parents=True, exist_ok=True)
subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--virtual-time-budget=15000',
                f'--print-to-pdf={OUT}', tmp.as_uri()], check=True, capture_output=True)
print(OUT, OUT.stat().st_size, 'bytes')
qtmp = tmp.with_name(tmp.stem + '-q.html')
qtmp.write_text(qdoc, encoding='utf-8')
subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--virtual-time-budget=15000',
                f'--print-to-pdf={OUT_Q}', qtmp.as_uri()], check=True, capture_output=True)
print(OUT_Q, OUT_Q.stat().st_size, 'bytes')
for doc, out, nm in ((q2doc, OUT_Q2, '-q2.html'), (mdoc, OUT_M, '-m.html'), (midoc, OUT_MI, '-mi.html')):
    t2 = tmp.with_name(tmp.stem + nm); t2.write_text(doc, encoding='utf-8')
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--virtual-time-budget=15000',
                    f'--print-to-pdf={out}', t2.as_uri()], check=True, capture_output=True)
    print(out, out.stat().st_size, 'bytes')
