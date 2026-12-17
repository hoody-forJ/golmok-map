// 성수동 소상공인 현장 의견조사 데이터 (상호 비공개, 확정 협약 아닌 사전 의견조사)
// 내일(12/18) 대면 조사 및 DM 회신이 들어오면 아래 숫자만 수정하면 UI에 즉시 반영됩니다.
(function (A) {
  A.survey = {
    updatedAt: '2026. 12. 17. 16:00 기준 (12/18 대면 조사 업데이트 예정)',
    // 본선 타깃 상권 (성수동 100% 실제 접촉 수치 — 절대 타 상권과 합산 금지)
    seongsu: {
      coldCall: {
        tried: 30,
        answered: 1,
        declined: 29,
        insight: '영업 중(15~16시) 개별 콜드콜 전환율 3%(1/30) → 개별 영업이 아닌 성동구·상인회 공동마케팅(B2G) 채널 진입의 현장 실증 근거'
      },
      dmSent: 8,
      // 12/18 대면 + DM 회신 확보 시 아래 숫자를 실제 응답 수로 교체하세요
      dmAndVisit: {
        asked: 1,        // 현재 응답 완료 1곳 (성수동 카페 A)
        yes: 0,
        conditional: 1,  // 조건부 검토
        no: 0,
        pledgesMedian: null, // 예: 10 (실제 응답 입력 시 표시)
        shopsMedian: null    // 예: 5  (실제 응답 입력 시 표시)
      },
      qrPartner: {
        asked: 0,
        yes: 0,
        conditional: 0,
        no: 0
      },
      quotes: [
        {
          role: '성수동 1차 전화 접촉 30곳 요약',
          text: '오후 영업 중 낯선 전화는 응대 여력이 부족해 29곳이 통화 불가·거절 — 개별 가게 설득 대신 상인회·자치구 일괄 안내 구조가 현실적임을 확인.'
        }
        // 내일 12/18 대면 조사 후 아래 형식으로 실제 익명 인용구 2~3줄 추가:
        // { role: '성수2가 카페 A', text: '“혼자 열기는 인건비가 부담되지만, 손님 약속이 모이고 이웃 가게가 같이 열면 해볼 만하다”' }
      ]
    },
    // 확산 참고용 분리 표기 (성수동 수치와 절대 합산하지 않음)
    otherDistricts: {
      label: '서울 타 골목 확산 참고 (강북·성동 6권역)',
      preparedList: 30,
      asked: 0,
      positive: 0
    }
  };
  if (typeof module !== 'undefined') module.exports = A.survey;
})(globalThis.Alley = globalThis.Alley || {});
