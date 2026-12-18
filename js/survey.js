// 성수 가게에 직접 물어본 답. 가게 이름 없이 수만 적는다.
// 연장 대상과 식당의 QR 비치 응답을 합치지 않는다. 날짜가 없거나 합계가 맞지 않으면 숨긴다.
(function (A) {
  const data = {
    asked: 0,            // 물어본 가게 수
    yes: 0,              // 시범을 하면 참여하고 싶다
    conditional: 0,      // 조건이 맞으면
    no: 0,               // 아니다
    pledgesMedian: null, // 늦게 여는 데 필요하다고 한 약속 수의 가운데 값
    qr: { asked: 0, yes: 0, conditional: 0, no: 0 }, // 식당 QR 비치 응답만 따로 합산
    when: ''             // 물어본 날
  };
  // 처음 화면과 보고서에 넣을 문장. 물어본 가게가 없으면 빈 목록
  const lines = (d) => {
    const s = d || data;
    const valid = row => row && [row.asked, row.yes, row.conditional, row.no]
      .every(x => Number.isSafeInteger(x) && x >= 0) && row.asked === row.yes + row.conditional + row.no;
    if (!A.copy || !s.when || !String(s.when).trim() || !valid(s) || (s.qr && !valid(s.qr))) return [];
    if (s.pledgesMedian != null && !(Number.isFinite(s.pledgesMedian) && s.pledgesMedian > 0)) return [];
    return A.copy.survey.lines(s);
  };
  // 12월 17~18일 성수동 현장 사전 접촉 기록 (상호 비공개, 참여 약속 수와 분리)
  const outreach = {
    when: '2026년 12월 17~18일',
    calls: { tried: 20, answered: 1 },
    dm: { tried: 10, answered: 1 },
    note: '개별 접촉 30곳(전화 20곳 중 1곳, DM 10곳 중 1곳)에서 답을 들었어요. 한 곳씩 모으기 어려워 상인회·구청 단위로 진입하려 해요.',
    disclaimer: '사전 의견 조사 기록이며, 참여를 약속한 수가 아니에요.'
  };
  const outreachLines = () => {
    if (A.copy && A.copy.survey && typeof A.copy.survey.outreachLines === 'function') {
      return A.copy.survey.outreachLines(outreach);
    }
    return [
      outreach.when + ' · 전화 ' + outreach.calls.tried + '곳 중 ' + outreach.calls.answered + '곳, DM ' + outreach.dm.tried + '곳 중 ' + outreach.dm.answered + '곳 응답',
      outreach.note,
      outreach.disclaimer
    ];
  };
  A.survey = { data, lines, outreach, outreachLines };
  if (typeof module !== 'undefined') module.exports = A.survey;
})(globalThis.Alley = globalThis.Alley || {});
