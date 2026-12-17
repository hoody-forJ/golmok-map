// 데이터 출처. '데이터 출처' 화면과 보고서 아래에 그대로 나온다.
(function (A) {
  A.sources = {
    open: [
      {
        name: '서울시 실시간 도시데이터', id: 'OA-21285',
        url: 'https://data.seoul.go.kr/dataList/OA-21285/A/1/datasetView.do',
        period: null, // 기록 기간은 js/nights.js에서 읽어 보여 준다
        used: '밤별 보고서의 성수카페거리 인구와 음식·음료 결제, 날씨, 혼잡도'
      },
      {
        name: '상권분석서비스(추정매출-상권)', id: 'OA-15572',
        url: 'https://data.seoul.go.kr/dataList/OA-15572/S/1/datasetView.do',
        period: '2025년 4분기 (2026년 12월 3일 받음)',
        used: '업종별 밤 결제 1건 금액으로 약속 수 제안, 카페 밤 결제 하루 23건'
      },
      {
        name: '상권분석서비스(길단위인구-상권)', id: 'OA-15568',
        url: 'https://data.seoul.go.kr/dataList/OA-15568/S/1/datasetView.do',
        period: '2025년 4분기 (2026년 12월 4일 받음)',
        used: '성수동카페거리 밤 유동인구 45.2%'
      },
      {
        name: '상권분석서비스(점포-상권)', id: 'OA-15577',
        url: 'https://data.seoul.go.kr/dataList/OA-15577/S/1/datasetView.do',
        period: '2025년 4분기 (2026년 12월 5일 받음)',
        used: '성수동카페거리 카페 48곳'
      },
      {
        name: '서울 생활인구(250m 격자, 내국인)', id: 'OA-22784',
        url: 'https://data.seoul.go.kr/dataList/OA-22784/A/1/datasetView.do',
        period: '시범 때 받을 자료',
        used: '시범에서 켜진 밤과 못 켠 밤을 견줄 자료. 이 시연에는 쓰지 않았어요'
      }
    ],
    other: [
      { name: '최저임금위원회, 2027년 최저임금 시간급 10,700원', used: '1시간 30분 인건비' },
      { name: '농림축산식품부·한국농촌경제연구원, 2025년 외식업체 경영실태조사', used: '식재료비 비중 40.7%' },
      { name: '근로기준법 제56조', used: '야간·연장근로 가산' }
    ]
  };
  if (typeof module !== 'undefined') module.exports = A.sources;
})(globalThis.Alley = globalThis.Alley || {});
