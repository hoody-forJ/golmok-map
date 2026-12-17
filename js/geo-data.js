// 성수동2가(상상플래닛·연무장길·성수이로) 실제 좌표 및 서울 확산 후보 상권 데이터
// [규정 준수] 시범 상권(성수2가)의 익명 시연 매장 8곳과 타 상권 확산 참고 후보를 명확히 분리한다.
(function (A) {
  const SEONGSU_VIEW = Object.freeze({
    center: [127.0564, 37.5429],
    zoom: 16.0,
    pitch: 44,
    bearing: -12
  });

  // 성수2가 익명 시연 매장 8곳 (연무장길·성수이로 실제 골목 좌표)
  const SHOP_GEO = Object.freeze({
    A: Object.freeze({ lng: 127.0549, lat: 37.5435, street: '연무장길 초입', openHours: '평소 21:00 마감' }),
    B: Object.freeze({ lng: 127.0558, lat: 37.5433, street: '성수이로12길', openHours: '평소 21:00 마감' }),
    C: Object.freeze({ lng: 127.0569, lat: 37.5431, street: '연무장길 중앙', openHours: '평소 20:30 마감' }),
    D: Object.freeze({ lng: 127.0579, lat: 37.5428, street: '연무장길 동쪽', openHours: '평소 21:30 마감' }),
    E: Object.freeze({ lng: 127.0545, lat: 37.5426, street: '연무장3길', openHours: '평소 21:00 마감' }),
    F: Object.freeze({ lng: 127.0556, lat: 37.5422, street: '성수이로7길', openHours: '평소 21:30 마감' }),
    G: Object.freeze({ lng: 127.0572, lat: 37.5421, street: '연무장7가길', openHours: '평소 20:30 마감' }),
    H: Object.freeze({ lng: 127.0585, lat: 37.5420, street: '성수이로20길', openHours: '평소 21:00 마감' })
  });

  // 저녁 식사 후 2차 유입을 만드는 QR 파트너 식당(연장 없이 QR만 비치)
  const SPOTS_GEO = Object.freeze({
    r1: Object.freeze({ id: 'r1', name: '이웃 식당 1 (연무장길 초입)', short: '이웃 식당 1', lng: 127.0541, lat: 37.5438 }),
    r2: Object.freeze({ id: 'r2', name: '이웃 식당 2 (성수이로 중앙)', short: '이웃 식당 2', lng: 127.0565, lat: 37.5425 }),
    sns: Object.freeze({ id: 'sns', name: 'SNS · 지도 링크', short: 'SNS', lng: null, lat: null })
  });

  // 본선 현장 및 인근 랜드마크
  const LANDMARKS = Object.freeze([
    { id: 'planet', name: 'KT&G 상상플래닛 (본선 현장)', short: '상상플래닛', lng: 127.0563, lat: 37.5439, type: 'venue' },
    { id: 'station', name: '성수역 3번출구', short: '성수역 3번', lng: 127.0560, lat: 37.5446, type: 'subway' }
  ]);

  // 점등 실패 시 손님 이탈 완충용 인근 상시 심야 매장 안내 (시연 예시)
  const FALLBACK_LATE_SPOTS = Object.freeze([
    { name: '성수역 인근 상시 심야 로스터리 (예시)', walkMin: 4, until: '24:00', tag: '상시 심야' },
    { name: '연무장길 와인·티 라운지 (예시)', walkMin: 5, until: '01:00', tag: '상시 심야' }
  ]);

  // 서울 단계별 확산 지도 (강북·성동 6개 권역 30곳 예비 리서치 분리 표기)
  const EXPANSION_ZONES = Object.freeze([
    {
      id: 'seongsu',
      stage: '1단계 · 8주 시범 (본선 타깃)',
      name: '성수2가 (카페거리·성수초 골목)',
      district: '성동구',
      center: [127.0563, 37.5429],
      zoom: 16.5,
      pitch: 46,
      bearing: -14,
      color: '#F59E0B',
      summary: '저녁 식사 후 2차 공백이 뚜렷한 핵심 시범 골목. 연장 후보 10곳 + QR 파트너 식당 20곳 목표.',
      researchCount: '본선 타깃 상권 (시범 집중)',
      status: 'pilot'
    },
    {
      id: 'ttukseom',
      stage: '2단계 · 성동구 1차 확산',
      name: '뚝섬 · 서울숲역 권역',
      district: '성동구',
      center: [127.0468, 37.5472],
      zoom: 15.8,
      pitch: 42,
      bearing: -8,
      color: '#38BDF8',
      summary: '성수1가·서울숲길 인접 상권. 같은 성동구 행정권으로 시범 성공 시 가장 자연스러운 1순위 확산지.',
      researchCount: '예비 리서치 5곳 (성수 수치와 분리)',
      status: 'next'
    },
    {
      id: 'wangsimni',
      stage: '2단계 · 성동구 2차 확산',
      name: '왕십리 · 한양대 권역',
      district: '성동구',
      center: [127.0385, 37.5608],
      zoom: 15.6,
      pitch: 40,
      bearing: 10,
      color: '#38BDF8',
      summary: '대학가·환승역 야간 유동인구가 풍부한 성동구 인접 골목상권.',
      researchCount: '예비 리서치 5곳 (성수 수치와 분리)',
      status: 'next'
    },
    {
      id: 'yeonnam',
      stage: '3단계 · 서울시 확산',
      name: '연남동 · 성미산로 권역',
      district: '마포구',
      center: [126.9252, 37.5625],
      zoom: 15.7,
      pitch: 42,
      bearing: -12,
      color: '#A78BFA',
      summary: '디저트·소품샵·독립서점이 밀집한 대표 야간 산책 골목상권.',
      researchCount: '예비 리서치 5곳 (성수 수치와 분리)',
      status: 'scale'
    },
    {
      id: 'mangwon',
      stage: '3단계 · 서울시 확산',
      name: '망원동 · 포은로 권역',
      district: '마포구',
      center: [126.9045, 37.5558],
      zoom: 15.7,
      pitch: 40,
      bearing: 6,
      color: '#A78BFA',
      summary: '주거지 인접 소규모 로스터리·심야서점 중심 골목상권.',
      researchCount: '예비 리서치 5곳 (성수 수치와 분리)',
      status: 'scale'
    },
    {
      id: 'hyehwa',
      stage: '3단계 · 서울시 확산',
      name: '혜화 · 대학로 권역',
      district: '종로구',
      center: [127.0020, 37.5826],
      zoom: 15.7,
      pitch: 42,
      bearing: -10,
      color: '#A78BFA',
      summary: '공연 종료(21~22시) 직후 관람객의 야간 2차 수요가 집중되는 문화 골목.',
      researchCount: '예비 리서치 5곳 (성수 수치와 분리)',
      status: 'scale'
    },
    {
      id: 'sungshin',
      stage: '3단계 · 서울시 확산',
      name: '성신여대 · 동선동 권역',
      district: '성북구',
      center: [127.0182, 37.5924],
      zoom: 15.7,
      pitch: 40,
      bearing: 8,
      color: '#A78BFA',
      summary: '대학가 소규모 디저트·카페·서점 밀집 골목상권.',
      researchCount: '예비 리서치 5곳 (성수 수치와 분리)',
      status: 'scale'
    }
  ]);

  // Haversine 거리(m) 및 도보 시간(분당 67m)
  function walkBetween(lng1, lat1, lng2, lat2) {
    if (lng1 == null || lat1 == null || lng2 == null || lat2 == null) {
      return { distance: null, minutes: null };
    }
    const R = 6371000;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    const raw = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = Math.max(15, Math.round(raw / 5) * 5);
    return { distance, minutes: Math.max(1, Math.ceil(distance / 67)) };
  }

  A.geo = {
    SEONGSU_VIEW,
    SHOP_GEO,
    SPOTS_GEO,
    LANDMARKS,
    FALLBACK_LATE_SPOTS,
    EXPANSION_ZONES,
    walkBetween
  };
  if (typeof module !== 'undefined') module.exports = A.geo;
})(globalThis.Alley = globalThis.Alley || {});
