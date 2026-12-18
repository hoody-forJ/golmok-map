// 화면에 나오는 모든 한국어 문구. 화면 코드는 문구를 직접 쓰지 않고 여기서 가져온다.
(function (A) {
  const num = (n) => Math.round(n).toLocaleString('ko-KR');
  const won = (n) => num(n) + '원';
  const range = (a, b, unit) => (a === b ? num(a) + unit : num(a) + '~' + num(b) + unit);
  // '2026-12-07' -> '12월 7일'
  const day = (iso) => Number(iso.slice(5, 7)) + '월 ' + Number(iso.slice(8, 10)) + '일';
  // 가게 이름 뒤의 은/는. L은 '엘'로 읽는다
  const is = (shop) => shop + (/L$/.test(shop) ? '은' : '는');

  A.copy = {
    num, won, range, day,

    header: {
      roleLabel: '역할 바꾸기', shop: '사장님', guest: '손님',
      together: '휴대폰 여러 대로', restart: '처음부터', sources: '데이터 출처', close: '닫기',
      themeLabel: '화면 테마 바꾸기', themeDark: '다크 모드', themeLight: '라이트 모드',
      langLabel: '언어 바꾸기', langKo: '한국어', langEn: 'EN'
    },

    timeline: [
      { id: 'condition', time: '16시', name: '조건' },
      { id: 'pledge', time: '17시부터', name: '약속' },
      { id: 'result', time: '20시 30분', name: '결과' },
      { id: 'report', time: '다음 날', name: '보고서' }
    ],

    tag: { virtual: '가상', real: '실제 기록' },

    intro: {
      body: "가게가 조건을 걸고 손님은 QR로 ‘갈게요’를 눌러요. 20시 30분에 조건이 맞는 가게가 5곳 이상이면 그 가게들만 23시 30분까지 열어요.",
      virtual: '가게와 약속은 가상이고, 지도와 밤 기록은 실제예요.',
      howTitle: '어떻게 하는 건가요?',
      steps: [
        { title: '가게가 조건을 정해요', text: '‘10명이 약속하면 늦게 열게요’ 하고 걸어요.' },
        { title: '손님이 ‘갈게요’를 눌러요', text: '저녁 먹은 식당에 있는 QR만 찍으면 돼요. 앱 설치도 결제도 없어요.' },
        { title: '5곳이 모이면 골목이 켜져요', text: '20시 30분에 확인해서 조건이 맞은 가게끼리 23시 30분까지 열어요.' }
      ],
      whyTitle: '혼자서는 왜 늦게 못 열까요?',
      why: [
        { big: '하루 23건', text: '성수동카페거리 카페 48곳의 밤 결제를 모두 합친 추정치예요. 한 곳에 0.48건꼴이에요.' },
        { big: '3~5건 필요', text: '한 사람이 90분 더 일하는 비용을 한 가게가 채우려면 이만큼 필요해요. 사장님이나 작은 가게의 직원이 남으면 3건이에요. 그래서 약속이 모인 밤에만, 이웃과 함께 열어요.' }
      ],
      whySource: '서울시 상권분석서비스(길단위인구, 추정매출, 점포), 2025년\u00a04분기',
      // 다섯 밤의 기록과 다른 자료다. 어느 자료의 어느 때 값인지 문장 안에서 밝힌다
      whyMore: '같은 자료에서 성수동카페거리의 밤은 저녁과 견주어 유동인구 45.2%, 커피·음료 결제 10.9%예요. 직접 기록한 밤과는 기간, 장소, 업종이 달라서 값도 달라요.',
      diffTitle: '무엇이 다른가요?',
      diff: [
        '예약 앱은 한 가게의 자리를 잡아 줘요. 여기서는 이웃 가게가 함께 늦게 열지를 그날 손님의 약속으로 정해요.',
        '날짜를 정해 여는 행사와 달리, 조건이 맞지 않은 밤에는 늦게 열지 않아서 연장 인건비가 들지 않아요.'
      ]
    },

    // 범위: 가운데와 반경. 첫 화면의 지도 위와 목록 위에 있다
    place: {
      label: '걸어갈 범위',
      radius: (m) => num(m) + 'm까지', walk: (n) => '걸어서 약 ' + n + '분',
      smaller: '범위 줄이기', bigger: '범위 늘리기', open: (m) => '범위 ' + num(m) + 'm, 직접 넣기',
      here: '내 위치', station: '성수역으로',
      privacy: '정확한 위치는 저장하거나 보내지 않아요.',
      locating: '위치를 확인하고 있어요.',
      refused: '위치를 볼 수 없어서 성수역으로 왔어요.',
      late: '위치 확인이 오래 걸려서 성수역으로 왔어요.',
      outside: '지금 위치가 성수 지도 밖이라 성수역으로 왔어요.',
      found: '내 위치에서 가까운 자리예요.',
      // 지도를 누르면 가상 가게도 함께 옮겨 온다. 실제 가게처럼 보이지 않게 그렇다고 말한다
      again: '가상 가게를 여기 둘레에 다시 놓았어요.',
      moved: '가까운 길로 옮기고, 가상 가게를 그 둘레에 다시 놓았어요.',
      few: (n) => '이 범위에는 가게가 ' + n + '곳이에요. 5곳이 모여야 함께 열어요.',
      widen: (m) => m + 'm까지 늘리기',
      // 약속한 뒤에 범위를 바꾸려 할 때
      ask: (shop) => '범위를 바꾸면 ' + shop + ' 약속이 없어져요.', askPhones: (n) => '범위를 바꾸면 휴대폰 약속 ' + n + '건이 없어져요.',
      move: '범위 바꾸기', keep: '그대로 두기',
      // 직접 넣기
      title: '범위 직접 넣기', size: '범위', step: '한 번에 바꾸는 크기', unit: '단위', units: { m: 'm', km: 'km' },
      hint: (lo, hi, unit) => lo + unit + '에서 ' + hi + unit + '까지 넣을 수 있어요.',
      grid: '10m 단위로 맞춰요.', apply: '이대로 하기',
      presetLabel: '빠른 거리 선택', presets: [150, 300, 500]
    },
    // 이 동네의 실제 밤 기록
    night: {
      title: '성수의 실제 밤 기록',
      // 첫 화면에 늘 보이는 근거 한 줄
      why: (pay) => '성수의 밤 결제는 저녁의 ' + pay + '%뿐이에요', whyOpen: '그래프로 보기',
      line: (place, pop, pay) => '직접 기록한 밤의 평균이에요. ' + place + '의 사람은 저녁의 ' + pop + '%가 남고, 음식·음료 결제는 ' + pay + '%만 남아요.',
      evening: '저녁', people: '밤 사람', paid: '밤 결제',
      how: '저녁(17~21시)을 100으로 본 밤(21~24시)의 한 시간 평균이에요. 지금 값이 아니라 기록한 값이에요.',
      days: (n, from, to) => day(from) + '부터 ' + day(to) + '까지 기록한 밤 ' + n + '일이에요.',
      last: (d, pop, pay) => '마지막으로 기록한 ' + day(d) + ' 밤에는 사람 ' + pop + '%, 결제 ' + pay + '%였어요.',
      source: '서울시 실시간 도시데이터의 추정 인구와 공개된 음식·음료 결제예요.',
      more: '그래프로 보기', back: '지도로 가기'
    },

    condition: {
      eyebrow: (shop) => shop + ' 사장님 · 16시까지 정해요',
      title: '몇 명이 약속하면 늦게 열까요?',
      trade: '업종', staff: '상시 근로자 수', small: '5인 미만', big: '5인 이상',
      stayer: '남는 사람', owner: '사장', employee: '직원', people: (n) => n + '명', peopleLabel: '남는 사람 수',
      ticket: '결제 1건 금액', ticketUnit: '원', cost: '원가 비율', costUnit: '%',
      goods: '소품점은 공공 통계에 원가 비율이 없어서 직접 넣어요.',
      goodsEmpty: '두 값을 넣으면 약속 수를 추천해요.',
      ownOn: '내 가게 금액 직접 넣기', ownOff: '성수의 평균으로 다시 계산하기',
      ownNote: '성수의 평균에서 시작해요. 내 가게에 맞게 바꿔 주세요.',
      wage: (owner, n) => '22시~23시 30분 ' + (n > 1 ? (owner ? '사장님 포함 ' : '직원 ') + n + '명' : owner ? '사장님' : '직원') + ' 인건비',
      left: (w) => '결제 1건(' + w + ')에서 남는\u00a0돈',
      need: (a, b) => '결제 ' + range(a, b, '건') + '이면 인건비를 넘어요',
      lastNight: (l, n) => '지난번에 약속한 ' + l.promised + '명 중 ' + l.came + '명이 왔어요. 그 비율이면 ' + n + '명이에요.',
      suggest: (n, rate) => '약속한 10명 중 ' + Math.round(rate * 10) + '명이 온다고 보고 ' + n + '명을 추천해요.',
      pledges: '약속', pledgesValue: (n) => n + '명 이상',
      neighbors: '같이 여는 이웃', neighborsValue: (n) => n + '곳 이상', withMe: (n) => '나 포함 ' + n + '곳',
      safe: '약속이 모이지 않은 밤에는 늦게 열지 않아서 추가 인건비가 0원이에요.',
      suggested: (n) => '추천 ' + n + '명', toSuggested: '추천으로 되돌리기',
      less: '줄이기', more: '늘리기',
      submit: '이 조건 걸기',
      alone: '한 사람만 남기', aloneWhy: (two, one) => '두 사람이 남으면 약속이 ' + two + '명 필요해요. 한 사람만 남으면 ' + one + '명이면 돼요.',
      fitTitle: '내 가게에 맞게 바꾸기',
      fitNow: (trade, big, owner, n) => [trade, big ? '5인 이상' : '5인 미만', (owner ? (n > 1 ? '사장 포함 ' : '사장 ') : '직원 ') + n + '명'].join(' · '),
      basisTitle: '어떻게 계산했나요?',
      basis: {
        ticket: (won1, stat) => '결제 1건 ' + won1 + ': 성수동카페거리 ' + stat + '의 21~24시 평균이에요(추정매출, 2025년 4분기). 한 번에 계산한 금액이라 일행 몫이 들어 있을 수 있어요.',
        leftOwn: '남는 돈: 직접 넣은 금액에서 부가세 10%와 원가를 뺀 값이에요.',
        left: '결제액을 1.1로 나눈 뒤 외식업 전체 평균 식재료비 비율 40.7%를 뺐어요. 가게마다 달라요.',
        leftGoods: '남는 돈: 부가세 10%와 직접 넣은 원가 비율을 뺀 값이에요.',
        wage: '2027년 최저시급 10,700원으로 계산해요. 사장님 시간도 같은 금액으로 봤어요.',
        premium: '상시 5인 이상 가게의 직원은 야간 50% 가산, 법정 연장이 겹치면 50%를 더한 예시예요. 실제 시급과 근무시간은 따로 확인해요.',
        rate: '오는 비율은 가정이에요. 어느 가게나 10명 중 3명으로 계산해요. 시범에서 실제 값으로 고칠 거예요.',
        compare: '오는 비율에 따라 필요한 약속', compareRate: (p) => p + '% 오면', compareValue: (n) => n + '명',
        loss: '전기·난방비는 넣지 않았어요. 아무도 안 오면 인건비와 전기·난방비를 잃어요.'
      }
    },

    guest: {
      title: '약속이 모인 밤에만 함께 늦게 여는 가게들', ask: '오늘 밤 늦게 어디 갈까요?', promised: (shop) => shop + '에 약속했어요',
      list: '가까운 가게', free: '무료예요. 20시 30분에 여는지 알려 드려요. 못 가게 되면 그 전에 취소해 주세요.',
      distance: (m, min) => '걸어서 ' + min + '분',
      missing: (n) => n + '명 더 필요해요', rule: (shop, m, k) => is(shop) + ' 손님 ' + m + '명과 이웃 ' + k + '곳이 모이면 23시 30분까지 열어요.', full: '이웃도 모여야 켜져요', ready: '함께 열 수 있어요', short: (n) => '이웃 ' + n + '곳도 모여야 켜져요',
      // 다 모인 가게는 분수 대신 체크로 보인다. 12/10명은 잘못된 수처럼 읽힌다
      count: (n, m) => (n < m ? n + '/' + m + '명' : n + '명 ✓'),
      lights: (n) => '내가 가면 ' + n + '곳이 켜져요',
      go: '갈게요', goTo: (shop) => shop + '에 갈게요', going: '약속했어요', cancel: '취소', move: '여기로 바꾸기',
      rulesTitle: '‘약속’이 뭔가요? (결제·예약금 0원)',
      rules: '‘약속’은 좌석 예약이나 선결제가 아니에요. “오늘 밤 늦게 열면 갈게요”라고 미리 알려 주는 무료 의사 표시예요. 못 가도 벌칙이 없고 20시 30분 전까지 바꿀 수 있어요.',
      privacy: '전화번호·정확한 위치 같은 개인정보는 서버에 저장하지 않아요. 도배 방지와 28줄 공개 규칙으로 안전하게 동작해요.',
      guide: [
        { step: '1. 무료 의사 표시', desc: '좌석 예약·결제 0원' },
        { step: '2. 20:30 함께 판정', desc: '5곳 이상만 23:30 연장' },
        { step: '3. 열리면 방문', desc: '안 열리면 비용 0원' }
      ],
      meterOff: (n, open, shop) => (shop ? shop + '에 ' : '') + (n === 1 ? '1명만' : n + '명이') + ' 더 약속하면 ' + open + '곳이 함께 열어요.',
      meterOthers: '이대로면 우리 가게는 함께 열지 못해요.',
      meterFar: '아직 함께 열 조건이 맞지 않아요.',
      meterOn: (n) => n + '곳이 함께 열 수 있어요.',
      meterOnRoom: (n) => '지금 약속이면 ' + n + '곳이 함께 열 수 있어요.',
      gathering: '손님들이 약속하는 중이에요.',
      pick: '가게를 눌러 보세요',
      be: '손님이 되어 약속하기', judge: '20시 30분 결과 보기', judgeAlone: '약속 없이 결과 보기',
      filterLabel: '오늘 밤 취향 키워드',
      tagAll: '전체',
      tagReset: '초기화',
      tagHint: (n) => '취향 일치 × 임계치 근접순 · 맞는 가게 ' + n + '곳',
      tagHintTip: (shop, open) => '취향 일치 × 임계치 집중 추천 · ' + shop + '에 1명 더 모이면 ' + open + '곳 점등',
      tagEmpty: '고른 키워드에 맞는 가게가 이 범위 안에 없어요.',
      tagScore: (s) => '추천 ' + s + '%',
      tags: [
        { id: 'no_alcohol', name: '#술없이2차' },
        { id: 'quiet_talk', name: '#조용한대화' },
        { id: 'decaf', name: '#디카페인' },
        { id: 'late_dessert', name: '#심야디저트' },
        { id: 'solo_work', name: '#혼자작업' },
        { id: 'goods_walk', name: '#감성소품' }
      ],
      filters: [
        { id: 'all', name: '전체' },
        { id: 'cafe', name: '카페' },
        { id: 'dessert', name: '디저트' },
        { id: 'etc', name: '소품·식당' }
      ]
    },

    // 여러 명이 같이: 휴대폰 여러 대가 한 골목에서 약속한다
    together: {
      title: '휴대폰으로 찍어 보세요',
      how: '다른 휴대폰으로 QR을 찍고 ‘갈게요’를 눌러요. 이 지도에 바로 보여요.',
      wait: 'QR을 준비하고 있어요.',
      alone: '지금은 휴대폰과 연결이 안 돼요. 여기서 혼자 해도 결과는 같아요.',
      people: '들어온 사람', pledges: '휴대폰 약속', solo: '휴대폰 한 대로 해 보기'
    },

    shop: {
      eyebrow: (shop) => shop + ' 사장님 · 약속 받는 중',
      title: (n, m) => (n >= m ? '우리 가게 약속은 다 모였어요. 이웃도 모이면 열어요' : m - n === 1 ? '1명만 더 약속하면 돼요' : (m - n) + '명이 더 약속하면 돼요'),
      count: (n, m) => '약속 ' + m + '명 중 ' + n + '명',
      qrTitle: '우리 가게 QR',
      qrBody: '손님이 휴대폰으로 찍으면 바로 약속해요. 앱을 깔지 않아요.',
      qrLive: (n) => '휴대폰 ' + n + '대가 이 골목에 들어왔어요',
      qrBig: '크게 보기', qrBigTitle: '휴대폰으로 찍어 보세요', qrBigBody: '앱도 로그인도 없이 바로 이 골목의 손님이 돼요.',
      // 식당 식탁이나 계산대에 둘 안내지. 인쇄할 때만 나온다
      print: '종이로 인쇄하기',
      poster: {
        title: '저녁 드시고,\n한 곳 더 들를까요?', body: '손님이 약속한 밤에만 이 골목 가게들이 23시 30분까지 함께 열어요.',
        steps: ['휴대폰으로 찍어요', '가고 싶은 가게에서 ‘갈게요’를 눌러요', '20시 30분에 여는 가게를 알려 드려요'],
        free: '무료예요. 앱을 깔지 않고, 못 가게 되어도 벌칙이 없어요.', note: '시연용이에요. 가게와 먼저 모인 약속은 가상이에요.'
      },
      qrCount: (phones, n) => '휴대폰 ' + phones + '대 · 약속 ' + n + '건',
      demoPlus: '시연 +1 약속',
      lower: '조건 낮추기', lowerNote: '16시가 지나면 조건은 낮출 수만 있어요.',
      neighbors: '이웃 가게',
      needs: (m) => m + '명이면 열어요',
      condition: (k, m) => m + '명이 약속하고 이웃 ' + k + '곳이 함께하면 열어요'
    },

    card: {
      crowdTitle: '가상 손님 수 바꿔 보기',
      crowd: '가상 손님', crowdNote: '손님이 더 오거나 덜 오면 어떻게 되는지 바꿔 볼 수 있어요.',
      more: '한 명 늘리기', less: '한 명 줄이기'
    },

    judge: {
      title: '약속이 모였는지 보고 있어요',
      round: (n) => n + '차 확인', now: (n) => n + '차 확인 중', wait: '잠시만 기다려 주세요.',
      checking: (n) => n + '곳의 조건을 확인해요',
      allOk: (n) => '남은 ' + n + '곳 모두 조건이 맞아요',
      none: '남은 가게가 없어요',
      skip: '바로 결과 보기',
      shortPledges: (miss) => '약속 ' + miss + '건 부족',
      shortShops: (miss) => '이웃 ' + miss + '곳 부족',
      longPledges: (need, have) => '약속 ' + need + '건이 필요한데 ' + have + '건 모였어요',
      longShops: (need, have) => '이웃 ' + need + '곳이 필요한데 ' + have + '곳만 남았어요'
    },

    result: {
      sample: (shop) => '예시 · ' + shop + '에 약속한 밤', eyebrow: '20시 30분 결과',
      litTitle: (n) => n + '곳이 23시 30분까지 열어요',
      litBody: '약속이 모인 가게끼리만 열어요. 22시 이후에는 가게 안에서만 만나요.',
      goingOpen: (shop) => '내가 약속한 ' + shop + '도 열어요. 22시 이후에는 가게 안에서 만나요.',
      goingShut: (shop, why) => '내가 약속한 ' + is(shop) + ' 오늘 늦게 열지 않아요. ' + why,
      // 사장님으로 보는 결과
      ownTitle: (open) => (open ? '우리 가게, 23시 30분까지 열어요' : '우리 가게, 오늘은 늦게 열지 않아요'),
      ownCome: (n, come) => '약속 ' + n + '건이면 ' + come + '명쯤 온다고 보고 준비해요.',
      ownSafe: '추가 인건비는 0원이에요.',
      ownOpen: (shop, others) => '내 가게 ' + shop + '도 이웃 ' + others + '곳과 함께 열어요.',
      ownShut: (shop, why) => '내 가게 ' + is(shop) + ' 오늘 늦게 열지 않아요. ' + why,
      fewPledges: (n) => n + '명이 모자랐어요.', fewShops: (n) => '함께 열 이웃이 ' + n + '곳 모자랐어요.',
      offTitle: '오늘은 늦게 열지 않아요',
      closest: (list, open) => list + '만 더 약속했으면 ' + open + '곳이 켜졌어요.',
      closestItem: (shop, n) => shop + '에 ' + n + '명', us: '우리 가게',
      closestFar: '손님이 더 와도 켜지지 않아요. 가게가 조건을 낮춰야 켜져요.',
      closestFew: (n) => '이 범위에는 가게가 ' + n + '곳뿐이에요. 5곳이 모여야 함께 열어요.',
      // 이웃끼리는 켜질 뻔했어도 우리 가게가 빠져 있으면 우리 가게 이야기를 한다
      ownFewPledges: (n) => '우리 가게는 약속 ' + n + '명이 모자랐어요.', ownFewShops: (n) => '우리 가게는 함께 열 이웃 ' + n + '곳이 모자랐어요.',
      swap: (shop) => shop + '로 바꿔 다시 보기',
      openList: '오늘 늦게 여는 가게',
      whyLit: '왜 이 가게들만 열까요?', whyOff: '왜 켜지지 않았나요?',
      noticeTitle: '받는 알림 보기',
      why: '이렇게 확인했어요',
      rule: 'AI가 정하지 않아요. 공개된 규칙으로 확인하고, 어느 가게부터 확인해도 결과가 같아요.',
      notOpen: '못 여는 가게',
      noticeTime: '20시 30분 알림',
      noticeNote: '시연이라 화면으로 보여 드려요. 시범부터는 문자로 보낼 계획이에요.',
      report: '다음 날 보고서 보기',
      owner: '이번에는 사장님이 되어 보기',
      retry: '다시 해 보기',
      // 내 약속을 뺀 밤과 견준 수. 같은 규칙으로 센다
      effect: (a, b) => '내 약속 한 건으로 ' + a + '곳 → ' + b + '곳',
      effectSame: (n) => (n ? '내 약속이 없어도 ' + n + '곳이 열어요.' : '내 약속을 더해도 그대로 0곳이에요.'),
      other: '다른 가게에 약속했다면?',
      wider: '더 넓은 골목 보기', later: '다음에 다시', reportShort: '보고서 보기',
      // 실제로 가는 것이 아니다. 가게 계산대의 QR을 찍는 일을 단추로 대신한다
      leave: '지금 가요', arrive: '가게에 왔어요',
      onWay: (shop) => shop + '에 가는 중이에요. 계산대의 QR을 찍으면 왔다고 남아요. 여기서는 버튼으로 대신해요.',
      came: (shop) => shop + '에 왔어요. 시연이라 버튼으로 대신했어요.',
      cameBadge: '도착 확인 완료 · 골목 신뢰 기록 +1',
      cameNote: '무료 진입장벽은 지키되, 도착 확인 기록과 카드사 야간 캐시백(협의 전 제안)으로 노쇼를 줄이려 해요.',
      fallbackTitle: '인근 상시 심야 매장 (가상 예시)',
      fallbackNote: '약속이 모이지 않은 밤에도 헛걸음하지 않도록, 근처에 열려 있는 상시 심야 매장을 함께 안내해요.',
      fallbackShops: [
        { name: '성수역 앞 24시 카페 (가상)', sub: '걸어서 3분 · 24시간 영업' },
        { name: '연무장길 심야 디저트 (가상)', sub: '걸어서 4분 · 01시까지 영업' }
      ]
    },

    // 같은 약속 수에서 내 약속만 다른 가게로 옮긴 밤
    other: {
      title: (shop, n) => shop + '에 약속했다면 ' + (n ? n + '곳이 열어요' : '한 곳도 못 열어요'),
      dark: (total, list) => '약속 수는 ' + total + '건으로 똑같아요. 그런데 ' + list + '이 모자라서 함께 못 열어요.',
      every: (shop, n) => shop + ' 말고 다른 ' + n + '곳 중 어디에 약속해도 같아요.',
      lit: (total) => '약속 수는 ' + total + '건으로 똑같아요. 이번에는 함께 열 수 있어요.',
      versus: '내 약속에 따라 달라지는 밤', pick: (shop) => shop + '에 약속', open: (n) => (n ? n + '곳이 열어요' : '0곳'),
      differ: '예약 앱은 한 가게의 자리를 잡아요. 여기서는 골목이 함께 열지를 손님의 약속이 정해요.',
      back: (shop) => shop + '로 돌아가기'
    },

    notice: {
      shopOpen: { title: '오늘 23시 30분까지 열어요', body: (n, others) => '약속 ' + n + '건이 모였고 이웃 ' + others + '곳이 함께 열어요.' },
      shopPledges: { title: '오늘은 늦게 열지 않아요', body: (miss) => '약속이 ' + miss + '건 모자랐어요. 연장 인건비는 들지 않아요.' },
      shopShops: { title: '오늘은 늦게 열지 않아요', body: '약속은 찼지만 함께 열 이웃이 모자랐어요. 연장 인건비는 들지 않아요.' },
      guestOpen: { title: (shop) => (/L$/.test(shop) ? shop + '이' : shop + '가') + ' 23시 30분까지 열어요', body: '22시 이후에는 실내에서 만나요. 못 가게 되어도 괜찮아요.' },
      guestClosed: { title: (shop) => is(shop) + ' 오늘 늦게 열지 않아요', pledges: (miss) => '약속이 ' + miss + '건 모자랐어요.', shops: '함께 열 이웃이 모자랐어요.' },
      guestNone: { title: '오늘 늦게 여는 가게를 알려 드려요' },
      openList: (list) => '오늘 늦게 여는 곳: ' + list,
      openNone: '오늘 늦게 여는 가게는 없어요. 헛걸음하지 않게 미리 알려 드려요.'
    },

    report: {
      title: '다음 날 보고서', titleReal: (name) => name + '의 실제 밤',
      tonight: '골목 전체 결과 보기',
      opened: '문 연 가게', openedValue: (n) => n + '곳', until: '닫은 시각', untilValue: '23시 30분', untilNone: '평소대로',
      pledges: '모인 약속', pledgesValue: (n) => n + '건', pledgesOpen: (n) => '문 연 가게에 ' + n + '건',
      openedNone: '못 연 밤도 같은 양식으로 남겨요.',
      mineOpen: (shop) => shop + ' 사장님에게 남는 돈',
      path: { promised: '약속한 사람', left: '출발한 사람', came: '다녀간 손님' },
      // 처음 보는 사람은 '10명이 약속했는데 왜 3명뿐이지?'라고 읽는다. 그렇게 보고 건 조건이라고 먼저 말한다
      pathNote: '약속한 10명 중 3명꼴로 온다고 보고 시작한 예시예요.', pathMe: '내가 도착해서 한 명 늘었어요.',
      // 조언에는 까닭을 함께 적는다
      next: {
        keep: (t) => t.need + '명이 오면 인건비를 넘어요. 다음에도 약속 ' + t.n + '명이면 돼요.',
        less: (t) => t.need + '명만 와도 인건비를 넘는데 ' + t.came + '명이 왔어요. 다음에는 약속을 ' + t.n + '명으로 낮춰도 돼요.',
        more: (t) => (t.came < t.need ? '인건비를 넘으려면 ' + t.need + '명이 와야 해요. 이번처럼 오면 ' : '약속이 ' + t.m + '명만 모인 밤에는 모자랄 수 있어요. ') + '다음에는 약속이 ' + t.n + '명 필요해요.',
        over: (t) => '인건비를 넘으려면 ' + t.need + '명이 와야 해요. 이번처럼 오면 약속이 ' + t.n + '명 필요해서, 하루 쉬는 편이 나을 수 있어요.',
        none: () => '아무도 안 오면 다음 약속 수를 계산할 수 없어요.'
      },
      visits: '다녀간 손님', visitsValue: (n) => n + '명',
      ratePresets: [
        { pct: 20, name: '20% 보수' },
        { pct: 30, name: '30% 기본' },
        { pct: 50, name: '50% 목표' }
      ],
      rate: (n) => '방문율 (약속 ' + n + '건 중)', rateValue: (r) => r + '%',
      visitsNote: '손님 수를 바꿔 보세요.', visitsHow: '손님 한 명이 한 번씩 결제한다고 본 예시예요.',
      sales: '22시 이후 매출', afterCost: '부가세와 식재료비를 빼면', afterCostGoods: '부가세와 원가를 빼면', wage: '인건비',
      plus: (w) => w === '0원' ? '딱 맞았어요' : w + ' 남아요', minus: (w) => w + ' 모자라요', shut: '늦게 열지 않았어요', mineShut: (shop) => shop + '의 22시 이후',
      profitNote: '인건비는 뺐어요. 전기·난방비와 결제 수수료는 아직 빼기 전이에요.',
      offNight: ['약속이 모자란 밤이었다면', '추가 인건비 0원'],
      mineClosed: (shop) => is(shop) + ' 평소에 문 닫는 시각에 마쳤다고 보고 추가 인건비를 0원으로 잡았어요.',

      realMean: (n, name, pop, pay) => '직접 기록한 ' + n + '일 밤의 평균이에요. ' + name + '에서 밤의 인구는 저녁의 ' + pop + '%, 공개된 음식·음료 결제는 ' + pay + '%였어요.',
      realFold: (name) => name + '의 실제 밤 보기', realSource: '실제 기록은 서울 열린데이터광장의 자료예요.',
      realTitle: '밤이 되면 결제가 더 크게 줄어요', realTitlePlain: '저녁과 밤을 비교했어요',
      realBody: (n, name) => day(n.date) + ' ' + n.dow + '요일 ' + name + '에서 밤의 평균 인구는 저녁의 ' + n.popRatio + '%, 공개된 음식·음료 결제는 ' + n.payRatio + '%였어요.',
      realRange: (count, r) => count + '일 모두 같은 경향이었어요. 인구는 ' + r.popRatio[0] + '~' + r.popRatio[1] + '%, 공개 결제는 ' + r.payRatio[0] + '~' + r.payRatio[1] + '%였어요.',
      realSo: '남아 있는 사람이 늦게까지 소비할지는 이 기록만으로 알 수 없어요. 그래서 먼저 약속을 받아요.',
      indexTitle: '저녁(17~21시)을 100으로 보면 밤(21~24시)은',
      indexPop: '평균 인구', indexPay: '공개 음식·음료 결제',
      indexMax: (n) => '안 보이는 결제까지 어림하면 ' + n,
      popTitle: (name) => name + '에 있던 사람', popUnit: '명', popNote: '통신 신호로 추정한 범위의 가운데 값이고, 사는 사람도 들어 있어요.',
      payTitle: '10분마다 공개된 음식·음료 결제', payUnit: '건', payNote: '신한카드 내국인 기록이에요. 표의 기록 칸은 1시간에 6칸이며, 미기록 시각은 평균에서 빼고 공개 건수만 합쳤어요. 그래프의 빈 점은 기록이 없거나 전 업종이 비공개인 시각이에요.',
      hidden: (value, n, all) => {
        const seen = q => q.pay.slice(24).filter(w => w[1] !== null).length;
        const note = n && all ? '밤 결제는 이날 18칸 중 ' + seen(n) + '칸, 전체 ' + (all.length * 18) + '칸 중 ' + all.reduce((s, q) => s + seen(q), 0) + '칸을 기록했어요. 빠진 시각은 평균에서 뺐어요. ' : '';
        return note + '남은 밤의 비공개 업종 칸마다 3건을 넣어 보면 저녁의 ' + value + '%예요. 가정에 따른 비교예요.';
      },
      hiddenMark: '기록 없음·비공개',
      otherRatio: '‘어떻게 하는 건가요?’에 적은 45.2%는 2025년 4분기 상권 유동인구예요. 이 기록과 장소 경계·기간·집계 방법이 달라요.',
      evening: '저녁 17~21시', night: '밤 21~24시', average: '시간당 환산',
      crowd: (level) => "이날 17시 이후 가장 높은 혼잡도는 ‘" + level + "’이었어요. 시범에서는 ‘붐빔’일 때 홍보를 멈출 계획이에요.",
      rain: '비 온 날', dry: '맑거나 흐림',
      nightLabel: (n) => day(n.date) + ' ' + n.dow,
      table: '표로 보기', tableTime: '시각', tablePop: '인구(명)', tablePay: '공개 건수', payTableTitle: '시간대별 공개 결제와 기록 수',
      collected: (d) => {
        const t = (s) => day(s) + ' ' + s.slice(11, 16);
        const cut = d.gaps.map((g) => t(g[0]) + '부터 ' + t(g[1]) + '까지').join(', ');
        return d.from.slice(0, 4) + '년 ' + t(d.from) + '부터 ' + t(d.to) + '까지 5~10분마다 기록했어요.' + (cut ? ' ' + cut + '는 기록이 끊겼어요.' : '');
      },
      again: '처음부터 다시 해 보기',
      calcTitle: '어떻게 계산했나요?', moreTitle: '그래프와 자세한 기록 보기',
      planTitle: '실제 골목에서는',
      plan: [
        '가게와 손님은 무료예요. 연간 이용료는 시범 보고서를 들고 상인회에 제안할 계획이에요.',
        '2027년 4~5월 성수 두 골목에서 8주 시범을 제안하려고 해요. 골목마다 연장 후보 10곳과 QR을 둘 이웃 식당 20곳이 목표예요. 아직 협의 전이에요.',
        '방문율 가정과 실제 값을 비교하고 개점·종료 시각과 전기·난방비까지 기록해요. 근무에 동의한 성인만 남고, 민원이 오면 대응 후 다음 회차는 쉴 계획이에요.'
      ]
    },

    // 보고서의 끝: 이 밤의 결과로 다음 밤을 정한다 (js/decide.js)
    next: {
      title: '다음에는 어떻게 할까요?',
      same: '같은 조건으로 한 번 더', lower: '조건 낮추기', raise: '조건 올리기', rest: '하루 쉴게요',
      sameGain: (w) => '이번에는 인건비를 빼고 ' + w + '이 남았어요. 새 저녁의 약속을 받아요.',
      sameLoss: (w) => '이번에는 ' + w + '이 모자랐어요. 손님이 더 와야 해요. 새 저녁의 약속을 받아요.',
      sameShut: '이번에는 늦게 열지 않아서 추가 인건비가 0원이에요. 새 저녁의 약속을 받아요.',
      samePlain: '새 저녁의 약속을 받아요.',
      lowerM: (a, b) => '약속을 ' + a + '명에서 ' + b + '명으로 낮춰요. 인건비를 못 채울 수도 있어요.',
      lowerK: (a, b) => '같이 여는 이웃을 ' + a + '곳에서 ' + b + '곳으로 낮춰요.',
      lowerFit: (a, b) => '약속을 ' + a + '명에서 ' + b + '명으로 낮춰요. 이번처럼 오면 인건비를 넘어요.',
      raiseM: (a, b) => '약속을 ' + a + '명에서 ' + b + '명으로 올려요. 이번처럼 와도 인건비를 넘어요.',
      raiseNone: '걸 수 있는 20명을 넘어요.', noneCame: '온 손님이 없어서 계산할 수 없어요.',
      lowerNone: '조건이 이미 가장 낮아요.', lowestK: '이웃 조건은 이미 가장 낮아요. 이웃 가게에 약속이 더 모여야 해요.',
      fewShops: (n) => '범위 안 가게가 ' + n + '곳뿐이라 조건을 바꿔도 함께 열 수 없어요.',
      restText: '조건을 걸지 않아요. 추가 인건비도 없어요. 처음 화면으로 가요.'
    },

    // 보고서의 둘째 보기: 상인회와 자치구가 볼 것 (js/buyer.js)
    buyer: {
      switchLabel: '누가 보는 보고서인가요?', shop: '가게용', town: '상인회·자치구용',
      title: '이 밤이 기록에 남기는 것', lead: '상인회와 구청에 밤마다 이 기록을 드리려 해요. 가게와 손님은 무료예요.',
      city: '서울시도 2026년 달빛야장 시범의 매출을 같은 도시데이터로 쟀어요. 거기에 없는 ‘그날 연 가게 수와 손익’을 이 기록이 채워요.',
      lit: '늦게 연 밤', litYes: (n) => '열었어요. 가게 ' + n + '곳', litNo: '안 열었어요',
      covered: '인건비를 채운 가게', coveredValue: (a, b) => b + '곳 중 ' + a + '곳', coveredNone: '늦게 연 가게가 없어요',
      unknown: (n) => '소품점 ' + n + '곳은 결제 한 건에 얼마가 남는지 자료가 없어서 이 계산에서 뺐어요.',
      came: '약속하고 온 사람', cameValue: (a, b) => num(b) + '명 중 ' + num(a) + '명', cameRate: (p) => '10명 중 ' + Math.round(p / 10) + '명꼴로 왔다고 본 예시예요.', cameNone: '늦게 열지 않아서 0명이에요',
      goals: '8주 시범 뒤에 이렇게 정해요', tune: '숫자를 바꿔 보기', sample: '예시 수', goal: (p) => '목표(가설) ' + p + '% 이상',
      of: (a, b) => a + '/' + b, met: (p) => p + '% · 목표 달성', short: (p) => p + '% · 목표 미달',
      // 이름, 몇 개 중인지, 처음 예시 수, 목표. 수는 화면에서 바꿔 본다
      goalList: [
        { id: 'nights', name: '함께 연 밤', of: 16, start: 8, step: 1, target: 50 },
        { id: 'visits', name: '방문한 손님', of: 100, start: 30, step: 10, target: 50 },
        { id: 'noloss', name: '연 가게 중 손해 없는 곳', of: 20, start: 14, step: 1, target: 70 },
        { id: 'again', name: '다시 참여한 가게', of: 20, start: 12, step: 1, target: 60 }
      ],
      passed: (n, all) => '목표 ' + all + '개 중 ' + n + '개를 채웠어요.',
      decide: {
        grow: ['넓히기', '목표를 모두 채우면 골목을 더해요.'],
        fix: ['조건을 고쳐서 계속', '일부만 채우면 조건을 바꿔서 다시 해요.'],
        stop: ['멈추기', '거의 못 채우면 그만해요.']
      },
      rate: '약속 수를 제안할 때는 방문율을 목표보다 낮은 30%로 잡아요.',
      note: '제안하려는 계획이에요. 아직 협의 전이에요.',
      presetDemo: '시연 가정 30% 보기',
      presetGoal: '시범 목표 50% 달성 보기',
      townsTitle: '왜 성수부터 시작하나요? (8개 동네 5밤 비교)',
      townsNote: '저녁(17~21시)을 100으로 본 밤(21~24시) 공개 음식·음료 결제 비율이에요. 성수가 가장 크게 줄었고, 다음 확산 후보는 연남과 혜화예요.',
      towns: [
        { name: '성수', pay: 24.0, pop: 55.8, badge: '1순위 시범' },
        { name: '연남', pay: 28.1, pop: 80.8, badge: '2순위 후보' },
        { name: '혜화', pay: 32.0, pop: 68.1, badge: '3순위 후보' },
        { name: '신촌·이대', pay: 37.0, pop: 79.8, badge: '' },
        { name: '가로수길', pay: 43.8, pop: 66.1, badge: '' },
        { name: '홍대', pay: 49.3, pop: 69.8, badge: '' },
        { name: '수유', pay: 53.7, pop: 86.7, badge: '' },
        { name: '건대', pay: 55.4, pop: 86.8, badge: '' }
      ],
      bizTitle: '사업 모델과 수익 구조 (3단계 확장)',
      bizTag: '제안 · 협의 전',
      simTitle: '유료 상권 규모별 수익 가정 시뮬레이터',
      simNote: '상권당 연 이용료 400만 원(300~500만 원 중간값), 연 운영 원가 136.5만 원 가정(개발비 제외). 일회성 야간 축제 1회(약 3,000만 원) 예산이면 골목점등 7곳 상권을 1년(350밤) 운영해요.',
      simTiers: [
        { n: 10, label: '10곳 (첫해 목표)' },
        { n: 30, label: '30곳 (수도권)' },
        { n: 75, label: '75곳 (서울 전체)' },
        { n: 200, label: '200곳 (전국 9%)' }
      ],
      simRev: '연 구독 매출(가정)',
      simCost: '연 운영 원가(가정)',
      simMargin: '개발비 전 남는 금액',
      simFmt: (man) => (man >= 10000 ? (man / 10000).toFixed(2).replace(/\.00$/, '') + '억 원' : num(Math.round(man)) + '만 원'),
      simMarginFmt: (man) => '+' + (man >= 10000 ? (man / 10000).toFixed(2).replace(/\.00$/, '') + '억 원' : num(Math.round(man)) + '만 원') + ' (약 66%)',
      bizCards: [
        {
          title: '1층 · B2G 상권 구독 (개별 영업 한계 해결)',
          body: '개별 접촉 30곳 중 2곳만 답해 한 곳씩 모으기는 어려웠어요. 그래서 상인회·구청·달빛야장 2기(2027년 2월) 단위로 한 골목(연장 10곳+식당 20곳)을 묶어 연 300~500만 원(하룻밤 6~10만 원)을 제안해요.'
        },
        {
          title: '2층 · 카드사 야간 캐시백 시험 (스케일업)',
          body: '신한카드에 두 골목 교차 캐시백 시험을 제안해 순수 추가 결제를 검증하고, 추가 결제 건당 성과형 수수료와 점포별 야간 개점·손익 리포트로 확장해요. 아직 협의 전이에요.'
        },
        {
          title: '3층 · 저녁 식당 20곳 무료 QR 모객 해자',
          body: '식당은 연장 영업과 인건비가 0원이고, 테이블 QR만 두면 앱 내 ‘저녁 추천 식당’으로 무료 노출돼요. 향후 야간 연계 쿠폰·스폰서 슬롯으로 수익을 더할 수 있어요.'
        },
        {
          title: '개발·보안 · 개인정보 0 · 공개 규칙 검증',
          body: '전화번호·정확한 위치를 저장하지 않고 위치는 100m 단위로만 써요. 콘텐츠 보안 정책(CSP), 입력 검증, 도배 차단, 28줄 공개 규칙 12만 번 검산으로 안전하게 운영해요.'
        }
      ]
    },

    // 성수 가게에 직접 물어본 답 (js/survey.js). 물어본 가게가 없으면 화면에 나오지 않는다
    survey: {
      title: '성수 가게에 물어봤어요',
      outreachTitle: '성수동 현장 접촉 기록 (상호 비공개)',
      outreachLines: (o) => [
        o.when + ' · 전화 ' + o.calls.tried + '곳 중 ' + o.calls.answered + '곳, DM ' + o.dm.tried + '곳 중 ' + o.dm.answered + '곳 응답',
        o.note,
        o.disclaimer
      ],
      lines: (s) => [
        s.asked ? s.when + ' 연장영업 응답 ' + s.asked + '곳 중 희망 ' + s.yes + '곳, 조건부 ' + s.conditional + '곳, 거절 ' + s.no + '곳이에요.' : '',
        s.asked && s.pledgesMedian ? '약속이 몇 건이면 늦게 열지 물으니 가운데 값은 ' + s.pledgesMedian + '건이었어요.' : '',
        s.qr && s.qr.asked ? s.when + ' 식당 QR 비치 응답 ' + s.qr.asked + '곳 중 희망 ' + s.qr.yes + '곳, 조건부 ' + s.qr.conditional + '곳, 거절 ' + s.qr.no + '곳이에요.' : ''
      ].filter(Boolean)
    },

    sources: {
      title: '데이터 출처',
      intro: '서울 열린데이터광장의 자료를 이렇게 썼어요.',
      open: '서울 열린데이터광장에서 보기',
      period: '기간', used: '쓴 곳',
      mapTitle: '지도', license: '조건', mapOpen: 'OpenStreetMap에서 보기',
      otherTitle: '그 밖의 자료'
    },

    room: {
      joined: '이 골목의 손님이 되었어요',
      note: '시연이라 가게와 먼저 모인 손님은 가상이에요.',
      waitTitle: '잠시만 기다려 주세요',
      early: '가게가 조건을 정하고 있어요. 17시가 되면 약속할 수 있어요.',
      waitReport: '보고서는 가게 화면에서 열어요. 열리면 여기에도 나와요.',
      waiting: '결과는 가게 화면에서 열어요. 나오면 바로 알려 드려요.',
      connecting: '골목에 들어가는 중이에요',
      lost: '연결이 끊겼어요. 다시 잇는 중이에요.',
      gone: '이 골목은 지금 열려 있지 않아요.',
      goneBody: '혼자서도 가게와 손님을 모두 해 볼 수 있어요.',
      missed: '방금 누른 것이 가게에 닿지 않았어요. 다시 눌러 주세요.',
      alone: '혼자 해 보기'
    },

    scene: {
      map: '성수 지도. 방향키로 옮기고 +와 −로 크기를 바꿔요. Enter로 범위를 지도 가운데로 옮겨요.',
      bigger: '지도 크게', smaller: '지도 작게', reset: '처음 자리로',
      virtualShops: '가상 가게', virtual: (name) => '가상 ' + name,
      shop: (name, n, m, state) => name + ', ' + m + '명 중 ' + n + '명 약속' + (state ? ', ' + state : ''),
      plain: (name, state) => name + (state ? ', ' + state : ''),
      open: '열어요', moved: '내 약속', here: '왔어요', short: '이웃 부족', miss: (n) => n + '명 부족', mine: '내 가게',
      pick: (n, open) => '약속 ' + n + '건 · ' + (open ? '여는 곳 ' + open + '곳' : '아직 여는 곳 없음'), tap: '가게를 눌러 보세요', near: '내 가게와 이웃',
      lit: '23시 30분까지 여는 가게', unlit: '오늘은 늦게 열지 않아요'
    },

    // 추가한 문구
    reportMore: {
      // 17시부터 센 분을 '19시 30분'처럼 쓴다
      clock: (min) => (17 + Math.floor(min / 60)) + '시' + (min % 60 ? ' ' + (min % 60) + '분' : ''),
      mean: '평균',
      moneyNone: '결제 1건 금액과 원가 비율을 넣지 않아서 돈은 계산하지 않았어요.',
      tableHidden: '비공개 칸',
      // 표에는 30분마다 한 줄만 있지만 평균은 5분마다 적은 기록을 모두 써서 낸다
      tableMean: '기록 전체 평균'
    },
    // index.html의 <noscript>에 그대로 쓴다 (tests/head.test.js가 같은지 본다)
    page: {
      noscript: '이 페이지는 자바스크립트를 켜야 볼 수 있어요.',
      boot: ['성수 골목 지도를 불러오고 있어요', '인터넷이 느리면 조금 더 걸려요.']
    }
  };
  if (typeof module !== 'undefined') module.exports = A.copy;
})(globalThis.Alley = globalThis.Alley || {});
