// 서울다발광 · 골목점등 — 성수동 실제 야간 지도 앱 메인 컨트롤러
(function (A) {
  const won = (n) => Math.round(n).toLocaleString('ko-KR') + '원';
  const num = (n) => Math.round(n).toLocaleString('ko-KR');
  const day = (iso) => Number(iso.slice(5, 7)) + '월 ' + Number(iso.slice(8, 10)) + '일';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const VISITOR_ID = (() => {
    try {
      let id = sessionStorage.getItem('golmok_vid');
      if (!id) {
        id = 'u_' + Math.random().toString(36).slice(2, 10);
        sessionStorage.setItem('golmok_vid', id);
      }
      return id;
    } catch (e) {
      return 'u_' + Math.random().toString(36).slice(2, 10);
    }
  })();

  let state = A.alley.create();
  let selectedShopId = 'A';
  let introPreviewLit = true;
  let judgeAnim = null; // { step, timer }
  let reportTab = 'pnl'; // 'pnl' | 'b2g' | 'expand'
  let selectedNightIdx = (A.nights && A.nights.nights ? A.nights.nights.length - 1 : 0);
  let simVisitRatePct = 30;
  let activeZoneId = 'seongsu';

  // 노쇼 방어 체험 상태
  let checkinState = { departed: false, checkedIn: false, badgeCount: 0 };

  // Supabase 라이브 방 상태
  let live = {
    mode: 'solo', // 'solo' | 'host' | 'guest'
    code: '',
    status: 'idle', // 'idle' | 'connecting' | 'open' | 'fallback' | 'lost' | 'gone'
    people: 0,
    ev: 1,
    handle: null,
    fallbackTimer: null,
    localAdds: 0
  };

  const TIMELINE = [
    { id: 'condition', label: '16시 조건' },
    { id: 'pledge', label: '17시 약속' },
    { id: 'result', label: '20:30 판정' },
    { id: 'report', label: '보고서' }
  ];

  // ---------- 초기화 ----------
  function boot() {
    setupDialogLightDismissFallback();
    A.mapView.init('map', {
      onSelectShop: (shopId) => {
        selectedShopId = shopId;
        A.mapView.focusShop(shopId);
        render();
        const card = document.querySelector('[data-card-shop="' + shopId + '"]');
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });

    bindGlobalEvents();
    checkHashGuestMode();
    checkPresenterMode();
    render();
  }

  // Modern Web Guidance: Safari 등 closedby 미지원 브라우저용 Light-Dismiss 폴백
  function setupDialogLightDismissFallback() {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
      dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e, dialog)) dialog.close(); });
    });
  }

  function bindGlobalEvents() {
    document.getElementById('btn-brand').addEventListener('click', restartAll);
    document.getElementById('btn-restart').addEventListener('click', restartAll);
    document.getElementById('btn-live-top').addEventListener('click', openLiveModal);
    document.getElementById('btn-sources').addEventListener('click', openSourcesModal);

    // 역할 스위치
    document.getElementById('role-switch').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-role]');
      if (!btn || live.mode === 'guest') return;
      const role = btn.dataset.role;
      state = A.alley.setRole(state, role);
      publishIfHost();
      render();
    });

    // 랜딩 지도 미리보기 토글 (평소 밤 vs 약속 모인 밤)
    document.getElementById('intro-map-toggle').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-preview]');
      if (!btn) return;
      introPreviewLit = btn.dataset.preview === 'on';
      render();
    });

    // 모바일 바텀시트 확장/축소 토글
    document.getElementById('sheet-toggle').addEventListener('click', () => {
      document.getElementById('side-panel').classList.toggle('is-expanded');
    });

    window.addEventListener('resize', () => A.mapView.resize());
  }

  function checkHashGuestMode() {
    const parsed = A.room && A.room.parse(window.location.hash);
    if (!parsed) return;
    live.mode = 'guest';
    live.code = parsed.code;
    state = A.alley.setSpot(A.alley.setPhase(state, 'pledge'), parsed.spot);
    state = A.alley.setRole(state, 'guest');
    if (A.room.available()) {
      live.status = 'connecting';
      live.handle = A.room.join(parsed.code, VISITOR_ID, {
        onStatus: (s) => { live.status = s; render(); },
        onState: (packed) => {
          const next = A.alley.unpack(packed);
          if (!next) return;
          let g = A.alley.forGuest(next);
          if (packed.mark && packed.mark[A.alley.tag(VISITOR_ID)]) {
            g = A.alley.adopt(g, VISITOR_ID, packed.mark[A.alley.tag(VISITOR_ID)]);
          }
          g = A.alley.setSpot(g, state.spot);
          state = g;
          if (typeof packed.ev === 'number') live.ev = packed.ev;
          render();
        }
      });
    } else {
      live.status = 'fallback';
    }
  }

  // ?present=1 발표자 리모컨 단축키
  function checkPresenterMode() {
    const q = new URLSearchParams(window.location.search);
    if (q.get('present') !== '1') return;
    document.getElementById('presenter-bar').hidden = false;
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === '1') { closeDialogs(); restartAll(); }
      else if (e.key === '2') {
        closeDialogs();
        state = A.alley.setPhase(A.alley.create(), 'pledge');
        state = A.alley.setPhase(state, 'result'); // 카페 A 9/10 → 실패 시연
        stopJudgeAnim();
        A.mapView.resetSeongsu();
        render();
      } else if (e.key === '3') {
        closeDialogs();
        state = A.alley.setPhase(A.alley.create(), 'pledge');
        state = A.alley.pledge(state, VISITOR_ID, 'A'); // 10/10 → 5곳 점등!
        state = A.alley.setPhase(state, 'result');
        stopJudgeAnim();
        A.mapView.resetSeongsu();
        render();
      } else if (e.key === '4') {
        const d = document.getElementById('dialog-live');
        if (d.open) d.close(); else openLiveModal();
      } else if (e.key === '5') {
        closeDialogs();
        reportTab = 'pnl';
        state = A.alley.setPhase(state, 'report');
        A.mapView.resetSeongsu();
        render();
      } else if (e.key === '6') {
        closeDialogs();
        reportTab = 'expand';
        state = A.alley.setPhase(state, 'report');
        A.mapView.flySeoulOverview();
        render();
      }
    });
  }

  function closeDialogs() {
    ['dialog-live', 'dialog-sources'].forEach((id) => {
      const d = document.getElementById(id);
      if (d && d.open) d.close();
    });
  }

  function restartAll() {
    stopJudgeAnim();
    if (live.handle) { live.handle.close(); live.handle = null; }
    clearTimeout(live.fallbackTimer);
    live.mode = 'solo';
    live.status = 'idle';
    live.people = 0;
    live.ev += 1;
    live.localAdds = 0;
    state = A.alley.create();
    selectedShopId = 'A';
    introPreviewLit = true;
    checkinState = { departed: false, checkedIn: false, badgeCount: 0 };
    simVisitRatePct = 30;
    activeZoneId = 'seongsu';
    if (window.location.hash) {
      try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) {}
    }
    A.mapView.resetSeongsu();
    render();
  }

  // ---------- Supabase 라이브 호스트 + 3초 자동 폴백 ----------
  function startHostRoom() {
    if (state.phase === 'intro' || state.phase === 'condition') {
      state = A.alley.setPhase(state, 'pledge');
      state = A.alley.setRole(state, 'shop');
    }
    if (live.mode === 'host' && live.code) {
      publishIfHost();
      return;
    }
    live.mode = 'host';
    live.code = A.room.newCode();
    live.people = 0;
    live.localAdds = 0;
    clearTimeout(live.fallbackTimer);

    if (A.room && A.room.available()) {
      live.status = 'connecting';
      live.handle = A.room.host(live.code, {
        onStatus: (s) => {
          live.status = s;
          if (s === 'open') clearTimeout(live.fallbackTimer);
          render();
          renderLiveModal();
        },
        onPeople: (n) => {
          live.people = n;
          render();
          renderLiveModal();
        },
        onPledge: (vid, shopId) => {
          state = A.alley.pledge(state, vid, shopId);
          if (shopId) selectedShopId = shopId;
          publishIfHost();
          render();
          renderLiveModal();
        }
      });
      publishIfHost();
      // 현장 Wi-Fi 지연 대비 3.5초 내 미연결 시 자동 로컬 폴백 배지 전환
      live.fallbackTimer = setTimeout(() => {
        if (live.status === 'connecting') {
          live.status = 'fallback';
          render();
          renderLiveModal();
        }
      }, 3500);
    } else {
      live.status = 'fallback';
    }
    render();
  }

  function publishIfHost() {
    if (live.mode === 'host' && live.handle) {
      const packed = A.alley.pack(state, live.ev);
      if (packed) live.handle.publish(packed);
    }
  }

  function triggerLocalFallbackPledge() {
    if (state.phase !== 'pledge') state = A.alley.setPhase(state, 'pledge');
    live.localAdds += 1;
    const simVisitor = 'demo_phone_' + live.localAdds;
    // 카페 A가 모자라면 A에 먼저 넣어 즉시 5곳 점등 연출!
    const cnt = A.alley.counts(state);
    const mine = A.alley.mineShop(state);
    const target = cnt[mine.id] < mine.m ? mine.id : 'F';
    state = A.alley.pledge(state, simVisitor, target);
    selectedShopId = target;
    publishIfHost();
    render();
    renderLiveModal();
  }

  // ---------- 20:30 연쇄 탈락 판정 애니메이션 ----------
  function startJudgement() {
    stopJudgeAnim();
    state = A.alley.setPhase(state, 'result');
    publishIfHost();
    const rounds = (state.result && state.result.rounds) || [];
    if (rounds.length <= 1) {
      render();
      return;
    }
    judgeAnim = { step: 0, total: rounds.length, timer: null };
    render();
    const advance = () => {
      if (!judgeAnim) return;
      judgeAnim.step += 1;
      if (judgeAnim.step >= judgeAnim.total) {
        judgeAnim = null;
        render();
        return;
      }
      render();
      judgeAnim.timer = setTimeout(advance, 950);
    };
    judgeAnim.timer = setTimeout(advance, 950);
  }

  function stopJudgeAnim() {
    if (judgeAnim && judgeAnim.timer) clearTimeout(judgeAnim.timer);
    judgeAnim = null;
  }

  // ---------- 메인 렌더 ----------
  function render() {
    renderTopBar();
    renderMapAndHud();
    renderPanel();
  }

  function renderTopBar() {
    // Live 상태 뱃지
    const livePill = document.getElementById('live-pill');
    const liveText = document.getElementById('live-pill-text');
    if (live.mode !== 'solo') {
      livePill.hidden = false;
      const statusMap = {
        open: live.mode === 'host' ? 'LIVE · 폰 ' + live.people + '대' : 'LIVE 참여 중',
        connecting: 'LIVE 연결 중…',
        fallback: '로컬 데모 폴백',
        lost: '재연결 중…',
        gone: '방 종료됨'
      };
      liveText.textContent = statusMap[live.status] || 'LIVE';
    } else {
      livePill.hidden = true;
    }

    // 스텝퍼
    const stepper = document.getElementById('stepper');
    const order = ['intro', 'condition', 'pledge', 'result', 'report'];
    const curIdx = order.indexOf(state.phase);
    stepper.innerHTML = TIMELINE.map((t) => {
      const idx = order.indexOf(t.id);
      const cls = idx === curIdx ? 'is-active' : (idx < curIdx ? 'is-done' : '');
      return '<button type="button" class="step-chip ' + cls + '" data-step="' + t.id + '">' + esc(t.label) + '</button>';
    }).join('');
    stepper.querySelectorAll('[data-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (live.mode === 'guest') return;
        const target = btn.dataset.step;
        stopJudgeAnim();
        if (target === 'result') { startJudgement(); return; }
        state = A.alley.setPhase(state, target);
        if (target !== 'report') A.mapView.resetSeongsu();
        publishIfHost();
        render();
      });
    });

    // 역할 토글 vs 보고서 배지 (버그 수정: 보고서/판정에서는 역할 혼선 제거)
    const roleSwitch = document.getElementById('role-switch');
    const phaseBadge = document.getElementById('phase-badge');
    if (state.phase === 'report') {
      roleSwitch.hidden = true;
      phaseBadge.hidden = false;
      phaseBadge.textContent = state.result ? '사장님 · 상인회 보고서' : '성수의 실제 밤';
    } else if (state.phase === 'intro' || state.phase === 'condition' || live.mode === 'guest') {
      roleSwitch.hidden = live.mode === 'guest';
      phaseBadge.hidden = live.mode !== 'guest';
      if (live.mode === 'guest') phaseBadge.textContent = '손님 LIVE 참여';
    } else {
      roleSwitch.hidden = false;
      phaseBadge.hidden = true;
    }
    roleSwitch.querySelectorAll('[data-role]').forEach((b) => {
      b.setAttribute('aria-checked', String(b.dataset.role === state.role));
    });
  }

  function renderMapAndHud() {
    const cnt = A.alley.counts(state);
    const j = state.result || A.alley.judge(state);
    let openIds = j.open;
    let offMap = j.off;
    let previewLit = null;

    if (state.phase === 'intro') {
      // 첫 화면 미리보기: 약속 모인 밤 = 5곳 점등(A,B,C,D,E), 평소 밤 = 암전
      openIds = ['A', 'B', 'C', 'D', 'E'];
      previewLit = introPreviewLit;
    } else if (state.phase === 'result' && judgeAnim) {
      const r = j.rounds[judgeAnim.step];
      openIds = r ? r.on : [];
      offMap = {};
      for (let i = 0; i <= judgeAnim.step; i += 1) {
        (j.rounds[i].failed || []).forEach((f) => { offMap[f.id] = f; });
      }
    }

    A.mapView.updateScene({
      shops: state.shops,
      counts: cnt,
      openIds,
      offMap,
      selectedId: selectedShopId,
      activeSpot: state.spot,
      previewLit,
      phase: state.phase
    });

    // HUD 업데이트
    const introToggle = document.getElementById('intro-map-toggle');
    introToggle.hidden = state.phase !== 'intro';
    introToggle.querySelectorAll('[data-preview]').forEach((b) => {
      const on = (b.dataset.preview === 'on') === introPreviewLit;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });

    const hudClock = document.getElementById('hud-clock');
    const hudCount = document.getElementById('hud-count');
    const hudDesc = document.getElementById('hud-desc');

    if (state.phase === 'intro') {
      hudClock.textContent = '22시 이후 미리보기';
      hudCount.textContent = introPreviewLit ? '✨ 5곳 동시 점등 (23:30까지)' : '🌑 평소 밤 (대부분 21시 마감)';
      hudDesc.textContent = '가게 핀을 클릭하거나 아래 버튼으로 직접 켜 보세요';
    } else if (state.phase === 'condition') {
      hudClock.textContent = '16시 조건 설정';
      const mine = A.alley.mineShop(state);
      hudCount.textContent = A.alley.label(mine) + ' · 약속 ' + mine.m + '건 / 이웃 ' + mine.k + '곳';
      hudDesc.textContent = '조건을 정하면 17시부터 손님 약속을 받습니다';
    } else if (state.phase === 'pledge') {
      hudClock.textContent = '17:00~20:25 약속 중';
      const cl = A.alley.closest(state);
      if (j.lit) {
        hudCount.textContent = '✨ 지금 판정하면 ' + j.open.length + '곳 점등!';
        hudDesc.textContent = '20시 30분 판정을 눌러 연쇄 검증을 확인하세요';
      } else if (cl && cl.total > 0) {
        hudCount.textContent = '현재 0곳 · 약속 ' + cl.total + '건 더 필요';
        hudDesc.textContent = '카페 A에 1건만 더 모이면 5곳이 동시에 켜집니다';
      } else {
        hudCount.textContent = '아직 공동 점등 조건 미충족';
        hudDesc.textContent = '약속을 더 모으거나 조건을 낮춰 보세요';
      }
    } else if (state.phase === 'result') {
      hudClock.textContent = judgeAnim ? (judgeAnim.step + 1) + '차 확인 중…' : '20:30 판정 완료';
      hudCount.textContent = judgeAnim
        ? openIds.length + '곳 조건 검증 중'
        : (j.lit ? '✨ ' + j.open.length + '곳이 23시 30분까지 열어요' : '🌑 오늘은 켜지 않아요');
      hudDesc.textContent = judgeAnim
        ? '약속·이웃 조건 미달 가게를 반복 제외하고 있어요'
        : (j.lit ? '지도 위 황금 빛줄기로 연결된 5곳이 함께 엽니다' : '조건 미달로 연장 인건비 손실 0원');
    } else if (state.phase === 'report') {
      if (reportTab === 'expand') {
        const z = A.geo.EXPANSION_ZONES.find((x) => x.id === activeZoneId);
        hudClock.textContent = '서울 확산 지도';
        hudCount.textContent = z ? z.name : '서울시 전역 확산 뷰';
        hudDesc.textContent = z ? z.researchCount : '성수 시범 후 단계별 확산 후보';
      } else {
        hudClock.textContent = '다음 날 보고서';
        hudCount.textContent = state.result
          ? (j.lit ? '문 연 가게 ' + j.open.length + '곳 · 성수 실측 대조' : '미점등 기록 · 추가 인건비 0원')
          : '성수카페거리 실제 5밤 기록';
        hudDesc.textContent = '서울 열린데이터 5종 + 성수 현장 검증 포함';
      }
    }
  }

  function renderPanel() {
    const body = document.getElementById('panel-body');
    const footer = document.getElementById('panel-footer');
    if (state.phase === 'intro') renderIntro(body, footer);
    else if (state.phase === 'condition') renderCondition(body, footer);
    else if (state.phase === 'pledge') renderPledge(body, footer);
    else if (state.phase === 'result') renderResult(body, footer);
    else if (state.phase === 'report') renderReport(body, footer);
  }

  // ---------- PHASE 1: INTRO ----------
  function renderIntro(body, footer) {
    body.innerHTML =
      '<div class="eyebrow">서울다발광 · 성수동2가 실제 지도 시연</div>' +
      '<h1 class="panel-title">약속이 모인 밤에만<br>성수 골목이 켜져요</h1>' +
      '<p class="panel-lead">가게가 최소 조건을 걸고 손님은 QR로 <strong>‘갈게요’</strong>를 눌러요. 20시 30분에 조건이 맞는 가게가 <strong>5곳 이상</strong>이면 그 가게들만 23시 30분까지 함께 열어요.</p>' +

      '<div class="glass-card is-amber">' +
        '<div class="card-label"><span>실제 성수동 공공데이터 (2025년 4분기)</span><span class="pill pill-amber">OA-15568 · 15572</span></div>' +
        '<div class="stat-grid-2">' +
          '<div class="stat-box"><div class="stat-big">45.2%</div><div class="stat-desc">밤(21~24시) 유동인구는 저녁의 절반인데, 커피·음료 결제는 <strong>10.9%</strong>로 급감</div></div>' +
          '<div class="stat-box"><div class="stat-big">하루 23건</div><div class="stat-desc">카페 48곳 밤 결제 합계(점당 0.48건). 90분 연장 인건비엔 <strong>3~5건</strong> 필요</div></div>' +
        '</div>' +
        '<div class="small">혼자 열기 무서운 ‘죄수의 딜레마’를 <strong>조건부 공동 점등 규칙</strong>으로 풉니다.</div>' +
      '</div>' +

      '<div class="glass-card">' +
        '<div class="card-label"><span>기존 예약 앱 · 야간 축제와 무엇이 다른가요?</span></div>' +
        '<ul class="check-list">' +
          '<li>• <strong>한 가게 예약이 아닌 골목 점등:</strong> 내 약속 1건이 이웃 5곳의 동시 개점을 결정합니다.</li>' +
          '<li>• <strong>손실 방어 구조:</strong> 조건이 모자란 밤엔 열지 않아 연장 인건비가 들지 않습니다.</li>' +
          '<li>• <strong>투명한 검증:</strong> 가게·약속은 시연이며, 성수 통계·현장 접촉 수치는 실제 기록입니다.</li>' +
        '</ul>' +
      '</div>';

    footer.innerHTML =
      '<button type="button" class="btn btn-primary" id="cta-start">✨ 직접 켜 보기 (1인 빠른 체험)</button>' +
      '<button type="button" class="btn btn-live" id="cta-live">📱 현장 QR로 다 같이 켜기 (LIVE)</button>' +
      '<button type="button" class="btn btn-ghost" id="cta-real">📊 성수의 실제 밤 데이터 먼저 보기</button>';

    document.getElementById('cta-start').addEventListener('click', () => {
      state = A.alley.setPhase(state, 'condition');
      A.mapView.focusShop('A');
      render();
    });
    document.getElementById('cta-live').addEventListener('click', openLiveModal);
    document.getElementById('cta-real').addEventListener('click', () => {
      reportTab = 'pnl';
      state = A.alley.setPhase(state, 'report');
      render();
    });
  }

  // ---------- PHASE 2: CONDITION (16시 조건 + 방문율 20/30/50% 민감도) ----------
  function renderCondition(body, footer) {
    const mine = A.alley.mineShop(state);
    const s = A.suggest.calc(state.my);
    const trades = A.suggest.TRADES;

    let goodsFields = '';
    if (state.my.trade === 'goods') {
      goodsFields =
        '<div class="stat-grid-2">' +
          '<div class="ctrl-group"><div class="ctrl-label"><span>결제 1건 금액(원)</span></div>' +
            '<input type="number" id="inp-ticket" class="num-input" min="1000" max="1000000" step="1000" placeholder="예: 18000" value="' + (state.my.ticket || '') + '">' +
          '</div>' +
          '<div class="ctrl-group"><div class="ctrl-label"><span>원가 비율(%)</span></div>' +
            '<input type="number" id="inp-cost" class="num-input" min="0" max="95" step="1" placeholder="예: 45" value="' + (state.my.costRate != null ? Math.round(state.my.costRate * 100) : '') + '">' +
          '</div>' +
        '</div>';
    }

    let calcCard = '';
    if (!s.ready) {
      calcCard = '<div class="glass-card is-rose"><div class="small">소품점은 공공 통계에 원가 비율이 없어 결제 금액과 원가 비율을 직접 넣어야 계산됩니다.</div></div>';
    } else {
      const sen = s.sensitivity;
      calcCard =
        '<div class="glass-card is-amber">' +
          '<div class="card-label"><span>90분(22:00~23:30) 손익분기 계산</span><span class="pill pill-amber">기준 방문율 ' + s.visitRatePct + '%</span></div>' +
          '<div class="stat-grid-2">' +
            '<div class="stat-box"><div class="stat-big is-white">' + won(s.wageMax) + '</div><div class="stat-desc">연장 인건비 (최저시급 10,700원' + (state.my.stayer === 'staff' && state.my.big ? ' · 가산 포함' : '') + ')</div></div>' +
            '<div class="stat-box"><div class="stat-big">' + s.needMax + '건</div><div class="stat-desc">인건비 돌파 필요 결제 (건당 마진 ' + won(s.left) + ')</div></div>' +
          '</div>' +
          '<div class="ctrl-label" style="margin-top:6px;"><span>방문율 가정 민감도 비교 (인건비와 무관하게 투명 비교)</span></div>' +
          '<div class="seg-row" id="rate-seg">' +
            [20, 30, 50].map((p) => {
              const info = sen[p];
              const lbl = (p === 20 ? '보수 ' : p === 30 ? '기본 ' : '목표 ') + p + '% (' + (info.over ? info.required + '건·초과' : info.pledges + '건') + ')';
              return '<button type="button" class="seg-btn" data-rate="' + p + '" aria-pressed="' + (state.my.visitRatePct === p) + '">' + lbl + '</button>';
            }).join('') +
          '</div>' +
          (s.over
            ? '<div class="small" style="color:#FDA4AF; margin-top:7px;">※ 현재 가정(' + s.visitRatePct + '%)에서는 필요 약속이 <strong>' + s.required + '건</strong>으로 시연 상한(20건)을 넘어요. 인원을 줄이거나 목표 방문율을 비교해 보세요.</div>'
            : '<div class="small" style="margin-top:7px;">약속한 10명 중 <strong>' + (s.visitRatePct / 10) + '명</strong> 방문 가정 시 <strong>' + s.pledges + '건</strong>을 제안해요. (전기·난방비·수수료 제외 기준)</div>') +
        '</div>';
    }

    body.innerHTML =
      '<div class="eyebrow">' + esc(A.alley.label(mine)) + ' 사장님 · 16시 조건 설정</div>' +
      '<h1 class="panel-title">약속이 몇 건이면 늦게 열까요?</h1>' +

      '<div class="glass-card">' +
        '<div class="ctrl-group"><div class="ctrl-label"><span>업종</span></div>' +
          '<div class="seg-row" id="trade-seg">' +
            Object.keys(trades).map((k) =>
              '<button type="button" class="seg-btn" data-trade="' + k + '" aria-pressed="' + (state.my.trade === k) + '">' + trades[k].icon + ' ' + trades[k].name + '</button>'
            ).join('') +
          '</div>' +
        '</div>' +
        goodsFields +
        '<div class="stat-grid-2">' +
          '<div class="ctrl-group" style="margin-bottom:0;"><div class="ctrl-label"><span>상시 근로자 수</span></div>' +
            '<div class="seg-row" id="big-seg">' +
              '<button type="button" class="seg-btn" data-big="false" aria-pressed="' + (!state.my.big) + '">5인 미만</button>' +
              '<button type="button" class="seg-btn" data-big="true" aria-pressed="' + (state.my.big) + '">5인 이상</button>' +
            '</div>' +
          '</div>' +
          '<div class="ctrl-group" style="margin-bottom:0;"><div class="ctrl-label"><span>남는 사람</span></div>' +
            '<div class="seg-row" id="stayer-seg">' +
              '<button type="button" class="seg-btn" data-stayer="owner" aria-pressed="' + (state.my.stayer === 'owner') + '">사장</button>' +
              '<button type="button" class="seg-btn" data-stayer="staff" aria-pressed="' + (state.my.stayer === 'staff') + '">직원</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      calcCard +

      '<div class="glass-card">' +
        '<div class="stat-grid-2" style="margin-bottom:0;">' +
          '<div><div class="ctrl-label"><span>최소 손님 약속</span></div>' +
            '<div class="stepper-input">' +
              '<button type="button" id="m-dec" aria-label="약속 줄이기">−</button>' +
              '<span class="stepper-val">' + mine.m + '건</span>' +
              '<button type="button" id="m-inc" aria-label="약속 늘리기">+</button>' +
            '</div>' +
          '</div>' +
          '<div><div class="ctrl-label"><span>함께 열 이웃 수</span></div>' +
            '<div class="stepper-input">' +
              '<button type="button" id="k-dec" aria-label="이웃 줄이기">−</button>' +
              '<span class="stepper-val">' + mine.k + '곳</span>' +
              '<button type="button" id="k-inc" aria-label="이웃 늘리기">+</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="small" style="margin-top:7px;">나까지 총 <strong>' + (mine.k + 1) + '곳 이상</strong>이 동시에 조건을 만족할 때만 엽니다.</div>' +
      '</div>';

    footer.innerHTML =
      '<button type="button" class="btn btn-primary" id="btn-set-cond" ' + (!A.alley.canAdvance(state) ? 'disabled' : '') + '>이 조건 걸고 17시 약속 받기 →</button>';

    body.querySelectorAll('[data-trade]').forEach((b) => b.addEventListener('click', () => {
      state = A.alley.setMy(state, { trade: b.dataset.trade });
      render();
    }));
    body.querySelectorAll('[data-big]').forEach((b) => b.addEventListener('click', () => {
      state = A.alley.setMy(state, { big: b.dataset.big === 'true' });
      render();
    }));
    body.querySelectorAll('[data-stayer]').forEach((b) => b.addEventListener('click', () => {
      state = A.alley.setMy(state, { stayer: b.dataset.stayer });
      render();
    }));
    body.querySelectorAll('[data-rate]').forEach((b) => b.addEventListener('click', () => {
      const p = Number(b.dataset.rate);
      simVisitRatePct = p;
      state = A.alley.setMy(state, { visitRatePct: p });
      render();
    }));

    const inpT = document.getElementById('inp-ticket');
    const inpC = document.getElementById('inp-cost');
    if (inpT) inpT.addEventListener('change', () => { state = A.alley.setMy(state, { ticket: Number(inpT.value) || null }); render(); });
    if (inpC) inpC.addEventListener('change', () => { state = A.alley.setMy(state, { costRate: inpC.value === '' ? null : Number(inpC.value) / 100 }); render(); });

    document.getElementById('m-dec').addEventListener('click', () => { state = A.alley.setCondition(state, { m: mine.m - 1 }); render(); });
    document.getElementById('m-inc').addEventListener('click', () => { state = A.alley.setCondition(state, { m: mine.m + 1 }); render(); });
    document.getElementById('k-dec').addEventListener('click', () => { state = A.alley.setCondition(state, { k: mine.k - 1 }); render(); });
    document.getElementById('k-inc').addEventListener('click', () => { state = A.alley.setCondition(state, { k: mine.k + 1 }); render(); });

    document.getElementById('btn-set-cond').addEventListener('click', () => {
      state = A.alley.setPhase(state, 'pledge');
      state = A.alley.setRole(state, 'guest');
      A.mapView.resetSeongsu();
      publishIfHost();
      render();
    });
  }

  // ---------- PHASE 3: PLEDGE (17시 약속 — 손님 / 가게 뷰) ----------
  function renderPledge(body, footer) {
    const j = A.alley.judge(state);
    const cl = A.alley.closest(state);
    const isGuest = state.role === 'guest' || live.mode === 'guest';

    if (isGuest) {
      const rec = A.alley.recommend(state, VISITOR_ID);
      const allRows = rec.list.concat(rec.others);
      const spots = A.geo.SPOTS_GEO;

      body.innerHTML =
        '<div class="eyebrow">' + (live.mode === 'guest' ? 'LIVE 골목 손님 참여 중' : '손님 체험 · 무료 약속, 좌석 예약 없음') + '</div>' +
        '<h1 class="panel-title">22시 이후에 어디로 갈까요?</h1>' +

        '<div class="glass-card ' + (j.lit ? 'is-emerald' : 'is-amber') + '">' +
          '<div class="card-title">' + (j.lit ? '✨ 지금 판정하면 ' + j.open.length + '곳이 함께 열어요!' : (cl && cl.total > 0 ? '⚡ 약속 ' + cl.total + '건만 더 모이면 ' + cl.open + '곳이 켜져요' : '아직 함께 열 조건이 모자라요')) + '</div>' +
          '<div class="small">무료 약속이며 안 와도 벌칙은 없어요. 20시 30분 전까지 언제든 바꿀 수 있어요.</div>' +
        '</div>' +

        '<div class="ctrl-group">' +
          '<div class="ctrl-label"><span>QR을 찍은 위치 (지도 도보거리 실시간 계산)</span></div>' +
          '<div class="seg-row">' +
            ['r1', 'r2', 'sns'].map((id) =>
              '<button type="button" class="seg-btn" data-spot="' + id + '" aria-pressed="' + (state.spot === id) + '">' + esc(spots[id].short) + '</button>'
            ).join('') +
          '</div>' +
        '</div>' +

        allRows.map((r) => {
          const pct = Math.min(100, Math.round((r.count / r.m) * 100));
          const g = A.geo.SHOP_GEO[r.id];
          const badge = r.helps > 0
            ? '<span class="pill pill-amber">🔥 이 약속이면 ' + r.helps + '곳 점등!</span>'
            : (r.missing === 0
              ? (r.short > 0 ? '<span class="pill pill-rose">이웃 ' + r.short + '곳 부족</span>' : '<span class="pill pill-emerald">약속 충족</span>')
              : '<span class="pill pill-slate">' + r.missing + '건 부족</span>');
          const dist = r.distance != null ? (r.distance + 'm · 도보 ' + r.minutes + '분') : g.street;
          return (
            '<div class="shop-item ' + (selectedShopId === r.id ? 'is-selected ' : '') + (r.helps > 0 ? 'is-helps' : '') + '" data-card-shop="' + r.id + '">' +
              '<div class="shop-item-head">' +
                '<div><div class="shop-name">' + esc(r.label) + (r.isUserShop ? ' <span class="pill pill-sky">내 가게</span>' : '') + '</div>' +
                '<div class="shop-sub">' + esc(g.street) + ' · ' + esc(dist) + '</div></div>' +
                badge +
              '</div>' +
              '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%;"></div></div>' +
              '<div class="shop-item-foot">' +
                '<span class="small">약속 <strong>' + r.count + '/' + r.m + '건</strong> (이웃 ' + r.k + '곳 조건)</span>' +
                '<button type="button" class="pledge-btn ' + (r.mine ? 'is-mine' : '') + '" data-pledge="' + r.id + '">' +
                  (r.mine ? '✓ 약속했어요 (취소)' : '갈게요') +
                '</button>' +
              '</div>' +
            '</div>'
          );
        }).join('');

      body.querySelectorAll('[data-spot]').forEach((b) => b.addEventListener('click', () => {
        state = A.alley.setSpot(state, b.dataset.spot);
        render();
      }));
      body.querySelectorAll('[data-card-shop]').forEach((card) => card.addEventListener('click', (e) => {
        if (e.target.closest('[data-pledge]')) return;
        selectedShopId = card.dataset.cardShop;
        A.mapView.focusShop(selectedShopId);
        render();
      }));
      body.querySelectorAll('[data-pledge]').forEach((b) => b.addEventListener('click', () => {
        const shopId = b.dataset.pledge;
        const already = state.pledges[VISITOR_ID] === shopId;
        const nextShop = already ? null : shopId;
        state = A.alley.pledge(state, VISITOR_ID, nextShop);
        if (nextShop) { selectedShopId = nextShop; A.mapView.focusShop(nextShop); }
        if (live.mode === 'guest' && live.handle) live.handle.pledge(nextShop, live.ev);
        publishIfHost();
        render();
      }));
    } else {
      // 가게(호스트) 뷰
      const mine = A.alley.mineShop(state);
      const cnt = A.alley.counts(state);
      const cur = cnt[mine.id];
      body.innerHTML =
        '<div class="eyebrow">' + esc(A.alley.label(mine)) + ' 사장님 · 약속 받는 중</div>' +
        '<h1 class="panel-title">' + (cur >= mine.m ? '약속 수를 채웠어요!' : '약속이 ' + (mine.m - cur) + '건 더 필요해요') + '</h1>' +

        '<div class="glass-card is-amber">' +
          '<div class="card-label"><span>현장 QR 라이브 연동</span><span class="pill pill-emerald">' + (live.mode === 'host' ? '방 코드 ' + live.code : '클릭 즉시 오픈') + '</span></div>' +
          '<div class="small" style="margin-bottom:8px;">발표장 관객이나 심사위원이 휴대폰으로 QR을 찍으면 앱 설치·로그인 없이 즉시 이 지도 위 약속 수가 올라갑니다.</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-live" id="btn-open-live-inline">📱 대형 QR 띄우기</button>' +
            '<button type="button" class="btn btn-ghost" id="btn-fallback-plus">+1 손님 시뮬레이션</button>' +
          '</div>' +
        '</div>' +

        '<div class="glass-card">' +
          '<div class="card-label"><span>우리 가게 조건 낮추기 (16시 이후엔 하향만 가능)</span></div>' +
          '<div class="stat-grid-2" style="margin-bottom:0;">' +
            '<button type="button" class="btn btn-ghost" id="lower-m" ' + (mine.m <= 1 ? 'disabled' : '') + '>약속 ' + mine.m + ' → ' + (mine.m - 1) + '건</button>' +
            '<button type="button" class="btn btn-ghost" id="lower-k" ' + (mine.k <= 4 ? 'disabled' : '') + '>이웃 ' + mine.k + ' → ' + (mine.k - 1) + '곳</button>' +
          '</div>' +
        '</div>' +

        '<div class="glass-card">' +
          '<div class="card-label"><span>이웃 가게 8곳 실시간 현황</span></div>' +
          state.shops.map((sh) =>
            '<div style="display:flex; justify-content:space-between; padding:5px 0; border-bottom:1px solid rgba(148,163,184,0.12); font-size:12.5px;">' +
              '<span><strong>' + esc(A.alley.label(sh)) + '</strong> <span class="muted">(' + esc(A.geo.SHOP_GEO[sh.id].street) + ')</span></span>' +
              '<span>' + cnt[sh.id] + '/' + sh.m + '건 · 이웃 ' + sh.k + '곳</span>' +
            '</div>'
          ).join('') +
        '</div>';

      document.getElementById('btn-open-live-inline').addEventListener('click', openLiveModal);
      document.getElementById('btn-fallback-plus').addEventListener('click', triggerLocalFallbackPledge);
      document.getElementById('lower-m').addEventListener('click', () => {
        state = A.alley.setCondition(state, { m: mine.m - 1 });
        publishIfHost();
        render();
      });
      document.getElementById('lower-k').addEventListener('click', () => {
        state = A.alley.setCondition(state, { k: mine.k - 1 });
        publishIfHost();
        render();
      });
    }

    if (live.mode === 'guest') {
      footer.innerHTML = '<div class="small" style="text-align:center;">가게(호스트) 화면에서 20시 30분 판정을 누르면 결과가 자동으로 도착해요.</div>';
    } else {
      footer.innerHTML =
        '<button type="button" class="btn btn-primary" id="btn-judge">🔔 20시 30분, 공동 점등 판정하기</button>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-live" id="btn-live-pledge">📱 현장 LIVE QR</button>' +
          '<button type="button" class="btn btn-ghost" id="btn-plus-one">+1 로컬 데모 약속</button>' +
        '</div>';
      document.getElementById('btn-judge').addEventListener('click', startJudgement);
      document.getElementById('btn-live-pledge').addEventListener('click', openLiveModal);
      document.getElementById('btn-plus-one').addEventListener('click', triggerLocalFallbackPledge);
    }
  }

  // ---------- PHASE 4: RESULT (20:30 판정 + 노쇼 방어 체크인 + 실패 완충) ----------
  function renderResult(body, footer) {
    const j = state.result || A.alley.judge(state);

    // 애니메이션 진행 중
    if (judgeAnim) {
      const r = j.rounds[judgeAnim.step];
      body.innerHTML =
        '<div class="eyebrow">20시 30분 · 결정론적 연쇄 판정 진행 중</div>' +
        '<h1 class="panel-title">' + (judgeAnim.step + 1) + '차 확인 중…</h1>' +
        '<div class="glass-card is-amber">' +
          '<div class="card-title">남은 ' + r.on.length + '곳의 약속·이웃 조건을 동시에 검사해요</div>' +
          (r.failed.length
            ? '<ul class="check-list">' + r.failed.map((f) => '<li>• <strong>' + esc(A.alley.label(A.alley.shopOf(state, f.id))) + '</strong> 제외 — ' + esc(A.alley.longReason(f)) + '</li>').join('') + '</ul>'
            : '<div class="small">남은 ' + r.on.length + '곳 모두 조건 충족!</div>') +
        '</div>';
      // [버그 수정 완료] '바로 결과 보기'는 보고서가 아니라 20:30 판정 결과 화면으로 즉시 전환!
      footer.innerHTML = '<button type="button" class="btn btn-primary" id="btn-skip-anim">바로 판정 결과 보기</button>';
      document.getElementById('btn-skip-anim').addEventListener('click', () => {
        stopJudgeAnim();
        render();
      });
      return;
    }

    const cl = A.alley.closest(state);
    const roundsHtml = j.rounds.map((r) => {
      if (!r.failed.length) {
        return '<div class="small" style="padding:5px 0; color:#6EE7B7;"><strong>' + r.n + '차 확정:</strong> 남은 ' + r.on.length + '곳 모두 조건 충족 (' + (j.lit ? '최소 5곳 이상 점등 성공' : '5곳 미만이라 전체 미점등') + ')</div>';
      }
      return '<div class="small" style="padding:5px 0; border-bottom:1px solid rgba(148,163,184,0.14);"><strong>' + r.n + '차 제외:</strong> ' +
        r.failed.map((f) => esc(A.alley.label(A.alley.shopOf(state, f.id))) + ' (' + esc(A.alley.shortReason(f)) + ')').join(', ') + '</div>';
    }).join('');

    // 노쇼 방어 & 손님 체크인 카드 (성공 시) vs 상시 심야 매장 완충 카드 (실패 시)
    let actionCard = '';
    if (j.lit) {
      actionCard =
        '<div class="glass-card is-emerald">' +
          '<div class="card-label"><span>20:30 손님 알림 · 노쇼 방어 3단계 체험</span><span class="pill pill-emerald">단골 배지 +' + checkinState.badgeCount + '</span></div>' +
          '<div class="card-title">“성수2가 골목 ' + j.open.length + '곳이 23시 30분까지 열어요!”</div>' +
          '<div class="small" style="margin-bottom:9px;">무료 진입장벽은 유지하되, <strong>20:30 1탭 출발 재확인 → 매장 도착 QR 체크인 리워드 → 실측 방문율 자동 보정</strong>으로 노쇼를 낮춥니다.</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn ' + (checkinState.departed ? 'btn-emerald' : 'btn-live') + '" id="btn-depart">' +
              (checkinState.departed ? '✓ 출발 확정됨' : '🚶 1탭 확정: 지금 출발') +
            '</button>' +
            '<button type="button" class="btn ' + (checkinState.checkedIn ? 'btn-emerald' : 'btn-ghost') + '" id="btn-checkin">' +
              (checkinState.checkedIn ? '🏅 체크인 완료!' : '📷 매장 QR 체크인 체험') +
            '</button>' +
          '</div>' +
          (checkinState.checkedIn
            ? '<div class="small" style="margin-top:8px; color:#6EE7B7;">도착 확인 완료! <strong>성수 골목 단골 배지 (+1)</strong> 적립 · 다음 점등 우선 알림 및 웰컴 혜택이 활성화됩니다.</div>'
            : '') +
        '</div>';
    } else {
      actionCard =
        '<div class="glass-card is-sky">' +
          '<div class="card-label"><span>미점등 시 손님 이탈 완충 UX</span><span class="pill pill-sky">헛걸음 0건</span></div>' +
          '<div class="card-title">아쉽지만 오늘은 열지 않아요 · 인근 상시 심야 매장 안내</div>' +
          A.geo.FALLBACK_LATE_SPOTS.map((sp) =>
            '<div style="display:flex; justify-content:space-between; padding:5px 0; font-size:12px; border-bottom:1px solid rgba(148,163,184,0.14);">' +
              '<span><strong>' + esc(sp.name) + '</strong></span>' +
              '<span class="pill pill-slate">도보 ' + sp.walkMin + '분 · ~' + sp.until + '</span>' +
            '</div>'
          ).join('') +
        '</div>';
    }

    body.innerHTML =
      '<div class="eyebrow">20시 30분 최종 판정 완료</div>' +
      '<h1 class="panel-title">' + (j.lit ? '✨ ' + j.open.length + '곳이 23시 30분까지 열어요' : '🌑 오늘은 켜지 않아요') + '</h1>' +
      '<p class="panel-lead">' + (j.lit
        ? '지도 위 황금 빛줄기로 이어진 ' + j.open.length + '곳이 동시에 점등되었습니다. 22시 이후에는 실내 위주로 조용히 이용해요.'
        : (cl && cl.total > 0
          ? '<strong>' + cl.adds.map((a) => esc(A.alley.label(A.alley.shopOf(state, a.id))) + '에 ' + a.n + '건').join(', ') + '</strong>만 더 있었으면 ' + cl.open + '곳이 켜졌어요. 무리하게 열지 않아 추가 인건비는 0원입니다.'
          : '함께 열 이웃 조건이 부족해 오늘은 쉬어가며 추가 인건비가 들지 않아요.')) + '</p>' +

      actionCard +

      '<div class="glass-card">' +
        '<div class="card-label"><span>어떻게 정했나요? (설명 가능한 결정론적 규칙)</span><span class="pill pill-slate">67개 테스트 검증</span></div>' +
        '<div class="small" style="margin-bottom:6px;">AI가 임의로 뽑지 않아요. 모든 가게가 조건을 만족할 때까지 반복 제외하는 공개 규칙이라 순서와 무관하게 결과가 항상 같습니다.</div>' +
        roundsHtml +
      '</div>';

    footer.innerHTML =
      '<button type="button" class="btn btn-primary" id="btn-to-report">📊 다음 날 보고서 &amp; 상인회 리포트 보기 →</button>' +
      '<button type="button" class="btn btn-ghost" id="btn-retry-pledge">← 약속 수 바꿔 다시 판정해 보기</button>';

    const btnDep = document.getElementById('btn-depart');
    const btnChk = document.getElementById('btn-checkin');
    if (btnDep) btnDep.addEventListener('click', () => { checkinState.departed = true; render(); });
    if (btnChk) btnChk.addEventListener('click', () => {
      checkinState.departed = true;
      if (!checkinState.checkedIn) checkinState.badgeCount += 1;
      checkinState.checkedIn = true;
      render();
    });

    document.getElementById('btn-to-report').addEventListener('click', () => {
      reportTab = 'pnl';
      state = A.alley.setPhase(state, 'report');
      publishIfHost();
      render();
    });
    document.getElementById('btn-retry-pledge').addEventListener('click', () => {
      state = A.alley.setPhase(state, 'pledge');
      state = A.alley.setRole(state, 'guest');
      publishIfHost();
      render();
    });
  }

  // ---------- PHASE 5: REPORT (3-Tab: 손익&실측 / 상인회·B2G·PoC / 서울 확산 Fly-to) ----------
  function renderReport(body, footer) {
    const tabs = [
      { id: 'pnl', label: '손익 · 성수 실측' },
      { id: 'b2g', label: '상인회 · PoC 리포트' },
      { id: 'expand', label: '서울 확산 지도' }
    ];

    const tabHeader =
      '<div class="eyebrow">밤별 보고서 · 공공데이터 &amp; 사업성 검증</div>' +
      '<div class="tablist" role="tablist" aria-label="보고서 섹션" id="report-tablist">' +
        tabs.map((t) =>
          '<button type="button" class="tab-btn" role="tab" id="tab-' + t.id + '" data-tab="' + t.id + '" aria-selected="' + (reportTab === t.id) + '">' + esc(t.label) + '</button>'
        ).join('') +
      '</div>';

    let content = '';
    if (reportTab === 'pnl') content = buildPnlAndRealHtml();
    else if (reportTab === 'b2g') content = buildB2gReportHtml();
    else content = buildExpansionHtml();

    body.innerHTML = tabHeader + '<div role="tabpanel" aria-labelledby="tab-' + reportTab + '" tabindex="0">' + content + '</div>';

    // 탭 클릭 및 화살표 키 네비게이션
    const tabBtns = Array.from(body.querySelectorAll('[role="tab"]'));
    tabBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => selectReportTab(btn.dataset.tab));
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const next = tabBtns[(idx + (e.key === 'ArrowRight' ? 1 : -1) + tabBtns.length) % tabBtns.length];
          next.focus();
          selectReportTab(next.dataset.tab);
        }
      });
    });

    // 탭 내부 인터랙션 바인딩
    if (reportTab === 'pnl') {
      const slider = document.getElementById('visit-slider');
      if (slider) {
        slider.addEventListener('input', () => {
          simVisitRatePct = Number(slider.value);
          renderPanel();
        });
      }
      body.querySelectorAll('[data-night-idx]').forEach((b) => b.addEventListener('click', () => {
        selectedNightIdx = Number(b.dataset.nightIdx);
        renderPanel();
      }));
    } else if (reportTab === 'expand') {
      body.querySelectorAll('[data-zone]').forEach((b) => b.addEventListener('click', () => {
        activeZoneId = b.dataset.zone;
        A.mapView.flyToZone(activeZoneId);
        render();
      }));
      const btnAll = document.getElementById('btn-seoul-overview');
      if (btnAll) btnAll.addEventListener('click', () => {
        activeZoneId = 'seoul';
        A.mapView.flySeoulOverview();
        render();
      });
    }

    footer.innerHTML =
      '<div class="btn-row">' +
        '<button type="button" class="btn btn-primary" id="btn-report-restart">✨ 처음부터 다시 켜기</button>' +
        '<button type="button" class="btn btn-live" id="btn-report-live">📱 현장 LIVE QR</button>' +
      '</div>';
    document.getElementById('btn-report-restart').addEventListener('click', restartAll);
    document.getElementById('btn-report-live').addEventListener('click', openLiveModal);
  }

  function selectReportTab(tabId) {
    reportTab = tabId;
    if (tabId === 'expand') {
      A.mapView.flyToZone(activeZoneId === 'seoul' ? 'seongsu' : activeZoneId);
    } else {
      A.mapView.resetSeongsu();
    }
    render();
  }

  function buildPnlAndRealHtml() {
    let pnlHtml = '';
    if (state.result) {
      const n = A.alley.night(state, simVisitRatePct);
      const m = n.mine;
      const isProfit = m.profit >= 0;
      pnlHtml =
        '<div class="glass-card ' + (m.open ? (isProfit ? 'is-emerald' : 'is-rose') : '') + '">' +
          '<div class="card-label"><span>' + esc(m.label) + ' 22시 이후 가상 손익</span><span class="pill ' + (m.open ? 'pill-amber' : 'pill-slate') + '">' + (m.open ? '점등 성공 (' + n.openCount + '곳)' : '미점등 (비용 0원)') + '</span></div>' +
          (m.open
            ? '<div class="stat-grid-2">' +
                '<div class="stat-box"><div class="stat-big ' + (isProfit ? 'is-emerald' : 'is-rose') + '">' + (isProfit ? '+' : '') + won(m.profit) + '</div><div class="stat-desc">인건비(' + won(m.wage) + ') 제외 순이익</div></div>' +
                '<div class="stat-box"><div class="stat-big is-white">' + m.payments + '명 (' + m.rate + '%)</div><div class="stat-desc">약속 ' + m.count + '건 중 실방문 · 매출 ' + won(m.sales) + '</div></div>' +
              '</div>' +
              '<div class="ctrl-label"><span>실제 방문율(노쇼) 민감도 슬라이더</span><strong>' + simVisitRatePct + '%</strong></div>' +
              '<input type="range" id="visit-slider" class="range-slider" min="10" max="60" step="5" value="' + simVisitRatePct + '">' +
              '<div class="small" style="margin-top:6px;">' +
                (isProfit
                  ? '방문율 ' + simVisitRatePct + '%에서 흑자입니다. (전기·난방·결제수수료 제외 기준)'
                  : '⚠️ 방문율이 ' + simVisitRatePct + '%로 떨어지면 적자 위험이 있습니다. → <strong>다음 주 권장 약속 수를 자동으로 ' + m.recalibrated + '건으로 상향 보정</strong>합니다.') +
              '</div>'
            : '<div class="small">조건이 모자라 연장 영업하지 않았으므로 추가 인건비 손실이 0원입니다.</div>') +
        '</div>';
    }

    // 서울 열린데이터광장 실제 5밤 차트
    const nightsData = A.nights;
    const item = nightsData.nights[selectedNightIdx] || nightsData.nights[0];
    const nightTabs = nightsData.nights.map((q, i) =>
      '<button type="button" class="seg-btn" style="min-width:56px; padding:5px 6px; font-size:11px;" data-night-idx="' + i + '" aria-pressed="' + (i === selectedNightIdx) + '">' + day(q.date) + '(' + q.dow + ')</button>'
    ).join('');

    const realHtml =
      '<div class="glass-card">' +
        '<div class="card-label"><span>성수카페거리 실제 5밤 기록</span><span class="pill pill-sky">서울 열린데이터 OA-21285</span></div>' +
        '<div class="seg-row" style="margin-bottom:8px;">' + nightTabs + '</div>' +
        '<div class="stat-grid-2">' +
          '<div class="stat-box"><div class="stat-big is-sky">' + item.popRatio + '%</div><div class="stat-desc">저녁 대비 밤 평균 인구 (' + num(item.popNight) + '명)</div></div>' +
          '<div class="stat-box"><div class="stat-big">' + item.payRatio + '%</div><div class="stat-desc">저녁 대비 밤 공개 결제 (비공개 보정 시 ' + item.payRatioMax + '%)</div></div>' +
        '</div>' +
        '<div class="chart-wrap">' + buildNightSvgChart(item) + '</div>' +
        '<div class="small">17~21시(저녁) 대비 21~24시(밤)에 인구는 절반 이상 남지만 결제가 급감합니다. 첫 화면 45.2%(2025 4Q)와는 집계 기간·범위가 다릅니다.</div>' +
      '</div>';

    // 성수동 현장 검증 (js/survey.js)
    const sv = A.survey;
    const ss = sv.seongsu;
    const surveyHtml =
      '<div class="glass-card is-amber">' +
        '<div class="card-label"><span>성수동 현장 검증 (상호 비공개)</span><span class="pill pill-amber">실제 접촉 기록</span></div>' +
        '<div class="stat-grid-2">' +
          '<div class="stat-box"><div class="stat-big is-white">30곳 → 1곳</div><div class="stat-desc">오후 콜드콜 전환율 <strong>3%</strong> → 개별 영업 한계, B2G 상인회 진입 근거</div></div>' +
          '<div class="stat-box"><div class="stat-big">DM ' + ss.dmSent + '곳+</div><div class="stat-desc">DM 회신 대기 + 12/18 대면 조사 반영 (현재 응답 ' + ss.dmAndVisit.asked + '곳)</div></div>' +
        '</div>' +
        ss.quotes.map((q) =>
          '<div style="padding:7px 9px; border-radius:8px; background:rgba(2,6,23,0.45); margin-top:6px; font-size:12px;">' +
            '<div style="font-weight:800; color:#FCD34D; margin-bottom:2px;">' + esc(q.role) + '</div>' +
            '<div style="color:#E2E8F0;">' + esc(q.text) + '</div>' +
          '</div>'
        ).join('') +
        '<div class="muted" style="margin-top:6px;">※ 확정 협약이 아닌 사전 의견조사(' + esc(sv.updatedAt) + '). 타 상권 30곳 예비 리스트는 합산하지 않음.</div>' +
      '</div>';

    return pnlHtml + realHtml + surveyHtml;
  }

  function buildNightSvgChart(n) {
    const W = 360, H = 108, padL = 26, padR = 8, padT = 12, padB = 22;
    const iw = W - padL - padR, ih = H - padT - padB;
    const pops = n.pop.map((p) => ({ m: p[0], v: (p[1] + p[2]) / 2 }));
    const maxPop = Math.max(...pops.map((p) => p.v), 1);
    const pays = n.pay.filter((p) => p[1] !== null).map((p) => ({ m: p[0], v: p[1] }));
    const maxPay = Math.max(...pays.map((p) => p.v), 1);

    const xOf = (m) => padL + (m / 415) * iw;
    const popPts = pops.map((p) => xOf(p.m).toFixed(1) + ',' + (padT + ih - (p.v / maxPop) * ih).toFixed(1)).join(' ');
    const payPts = pays.map((p) => xOf(p.m).toFixed(1) + ',' + (padT + ih - (p.v / maxPay) * ih).toFixed(1)).join(' ');
    const x21 = xOf(240).toFixed(1);

    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="성수 시간대별 인구와 결제 추이">' +
      '<rect x="' + x21 + '" y="' + padT + '" width="' + (W - padR - Number(x21)).toFixed(1) + '" height="' + ih + '" fill="rgba(245,158,11,0.10)"/>' +
      '<line x1="' + x21 + '" y1="' + padT + '" x2="' + x21 + '" y2="' + (padT + ih) + '" stroke="#F59E0B" stroke-dasharray="3 3" stroke-width="1"/>' +
      '<polyline fill="none" stroke="#38BDF8" stroke-width="2" points="' + popPts + '"/>' +
      '<polyline fill="none" stroke="#FBBF24" stroke-width="2.2" points="' + payPts + '"/>' +
      '<text x="' + padL + '" y="' + (H - 5) + '" fill="#94A3B8" font-size="9.5">17시</text>' +
      '<text x="' + (Number(x21) - 10) + '" y="' + (H - 5) + '" fill="#FCD34D" font-size="9.5" font-weight="700">21시(밤)</text>' +
      '<text x="' + (W - 26) + '" y="' + (H - 5) + '" fill="#94A3B8" font-size="9.5">24시</text>' +
      '<text x="' + padL + '" y="9" fill="#38BDF8" font-size="9">● 인구</text>' +
      '<text x="' + (padL + 42) + '" y="9" fill="#FBBF24" font-size="9">● 음식·음료 결제</text>' +
    '</svg>';
  }

  function buildB2gReportHtml() {
    return (
      '<div class="glass-card is-amber">' +
        '<div class="card-label"><span>구매자용 성과 뷰 · 성동구청 · 골목형상점가 상인회</span><span class="pill pill-amber">8주 시범 목표(가정)</span></div>' +
        '<div class="stat-grid-2">' +
          '<div class="stat-box"><div class="stat-big">월 5~6밤</div><div class="stat-desc">금·토 8밤 중 점등 성공 목표 (조건 미달 밤 비용 0원)</div></div>' +
          '<div class="stat-box"><div class="stat-big is-emerald">상시 ROI</div><div class="stat-desc">일회성 야간축제 1회 예산 대비 소액으로 16밤 상시 운영</div></div>' +
        '</div>' +
        '<div class="small">가게와 손님은 무료이며, <strong>자치구·상인회 공동마케팅 예산</strong>으로 판정·알림·성과리포트 구독료를 제안합니다. (현재 협의 전)</div>' +
      '</div>' +

      '<div class="glass-card is-emerald">' +
        '<div class="card-label"><span>8주 무료 시범 → 유료 전환 Go/No-Go 기준</span></div>' +
        '<ul class="check-list">' +
          '<li>☑ <strong>점등 성공률 50% 이상</strong> (8주 16밤 중 8밤 이상 5곳 동시 개점)</li>' +
          '<li>☑ <strong>실측 방문율 30% 이상</strong> (도착 QR 체크인·결제 기준 검증)</li>' +
          '<li>☑ <strong>참여 매장 재참여율 60% 이상</strong> (사장님 체감 수익·피로도 충족)</li>' +
        '</ul>' +
      '</div>' +

      '<div class="glass-card is-sky">' +
        '<div class="card-label"><span>대·중견기업 PoC 연동 시나리오</span><span class="pill pill-sky">제안 모델(미확정)</span></div>' +
        '<ul class="check-list">' +
          '<li>• <strong>카드사 PoC:</strong> 점등 성공 밤 22시 이후 골목 결제 캐시백 연계 및 실결제 증분 측정</li>' +
          '<li>• <strong>지도·로컬 플랫폼 API:</strong> ‘오늘 밤 점등 확정 골목’ 실시간 23:30 영업시간 연동</li>' +
          '<li>• <strong>로컬 팝업·KT&amp;G 연계:</strong> 주간 팝업 방문객에게 저녁 2차 골목 QR 동선 제공</li>' +
        '</ul>' +
      '</div>'
    );
  }

  function buildExpansionHtml() {
    return (
      '<div class="glass-card is-sky">' +
        '<div class="card-label"><span>서울 골목상권 단계별 확산 지도 (Fly-to)</span><span class="pill pill-sky">규정 준수 분리 표기</span></div>' +
        '<div class="small" style="margin-bottom:8px;">아래 권역을 클릭하면 <strong>실제 서울 지도 카메라가 해당 상권으로 이동</strong>합니다. 타 상권 30곳 예비 리스트는 성수동 시범 수치와 절대 합산하지 않습니다.</div>' +
        '<button type="button" class="btn btn-ghost" id="btn-seoul-overview" style="padding:7px 10px; font-size:12px;">🗺️ 서울시 전체 7개 권역 한눈에 보기</button>' +
      '</div>' +

      A.geo.EXPANSION_ZONES.map((z) =>
        '<button type="button" class="zone-card ' + (activeZoneId === z.id ? 'is-active' : '') + '" data-zone="' + z.id + '">' +
          '<div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:3px;">' +
            '<span style="font-size:11px; font-weight:800; color:' + z.color + ';">' + esc(z.stage) + '</span>' +
            '<span class="pill pill-slate">' + esc(z.district) + '</span>' +
          '</div>' +
          '<div style="font-size:13.5px; font-weight:800; color:#fff; margin-bottom:2px;">' + esc(z.name) + '</div>' +
          '<div class="small">' + esc(z.summary) + '</div>' +
          '<div class="muted" style="margin-top:3px;">• ' + esc(z.researchCount) + '</div>' +
        '</button>'
      ).join('')
    );
  }

  // ---------- Modal 1: LIVE QR ----------
  function openLiveModal() {
    startHostRoom();
    renderLiveModal();
    const d = document.getElementById('dialog-live');
    if (!d.open) d.showModal();
  }

  function renderLiveModal() {
    const body = document.getElementById('live-modal-body');
    if (!body) return;
    const url = A.room.link(live.code || 'DEMO01', state.spot || 'r1');
    const qrSvg = A.qr.svg(url, { level: 'M', margin: 3, dark: '#0F172A', light: '#FFFFFF', label: '골목점등 라이브 참여 QR' });
    const cnt = A.alley.counts(state);
    const mine = A.alley.mineShop(state);
    const j = A.alley.judge(state);

    const statusBadge = live.status === 'open'
      ? '<span class="pill pill-emerald">● Supabase 실시간 연결됨</span>'
      : (live.status === 'connecting'
        ? '<span class="pill pill-amber">● 방 연결 중… (3초 후 자동 폴백)</span>'
        : '<span class="pill pill-sky">● 로컬 데모 모드 (오프라인 안전 폴백)</span>');

    body.innerHTML =
      '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">' +
        statusBadge +
        '<span class="small">방 코드: <strong>' + esc(live.code || 'LOCAL') + '</strong></span>' +
      '</div>' +
      '<div class="qr-frame">' + qrSvg + '</div>' +
      '<div class="stat-grid-2">' +
        '<div class="stat-box"><div class="stat-big is-sky">' + live.people + '대</div><div class="stat-desc">현재 접속한 휴대폰</div></div>' +
        '<div class="stat-box"><div class="stat-big">' + cnt[mine.id] + '/' + mine.m + '건</div><div class="stat-desc">' + esc(A.alley.label(mine)) + ' 약속 (' + (j.lit ? j.open.length + '곳 점등 가능!' : '1건 더 필요') + ')</div></div>' +
      '</div>' +
      '<div class="small" style="margin-bottom:10px;">관객·심사위원이 폰으로 QR을 찍어 <strong>‘갈게요’</strong>를 누르면 뒤쪽 성수동 지도의 불이 실시간으로 켜집니다. 현장 Wi-Fi가 불안정할 때는 아래 폴백 버튼으로 0초 만에 시연할 수 있습니다.</div>' +
      '<div class="btn-row">' +
        '<button type="button" class="btn btn-primary" id="modal-plus-one">⚡ +1 손님 약속 (폴백)</button>' +
        '<button type="button" class="btn btn-ghost" id="modal-copy-link">🔗 링크 복사</button>' +
      '</div>';

    document.getElementById('modal-plus-one').addEventListener('click', triggerLocalFallbackPledge);
    document.getElementById('modal-copy-link').addEventListener('click', () => {
      if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {});
      const b = document.getElementById('modal-copy-link');
      b.textContent = '✓ 복사됨';
    });
  }

  // ---------- Modal 2: Data Sources ----------
  function openSourcesModal() {
    const body = document.getElementById('sources-modal-body');
    const src = A.sources;
    body.innerHTML =
      '<div class="small" style="margin-bottom:10px;">서울 열린데이터광장 <strong>5종</strong>과 공공 통계를 투명하게 연결했습니다.</div>' +
      src.open.map((s) =>
        '<div class="glass-card" style="padding:10px 12px; margin-bottom:8px;">' +
          '<div style="display:flex; justify-content:space-between; gap:6px; margin-bottom:3px;">' +
            '<strong style="font-size:13px; color:#fff;">' + esc(s.name) + '</strong>' +
            '<span class="pill pill-sky">' + esc(s.id) + '</span>' +
          '</div>' +
          '<div class="small">' + esc(s.used) + '</div>' +
          '<div class="muted" style="margin-top:3px;">기간: ' + esc(s.period || (A.nights.from + ' ~ ' + A.nights.to)) + '</div>' +
        '</div>'
      ).join('') +
      '<div class="card-label" style="margin-top:10px;"><span>산식 기준 및 기타 공공 출처</span></div>' +
      '<ul class="check-list">' +
        src.other.map((o) => '<li>• <strong>' + esc(o.name) + '</strong> — ' + esc(o.used) + '</li>').join('') +
      '</ul>';

    const d = document.getElementById('dialog-sources');
    if (!d.open) d.showModal();
  }

  document.addEventListener('DOMContentLoaded', boot);
})(globalThis.Alley = globalThis.Alley || {});
