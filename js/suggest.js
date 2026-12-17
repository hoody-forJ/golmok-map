// 가게가 늦게 열 때 몇 건의 약속을 걸면 좋을지 계산한다.
// [개선] 5인 이상+직원 야간가산 시 방문율이 근거 없이 50%로 뛰던 모순을 제거하고,
// 모든 조건의 기본 방문율을 30%로 통일하되 20% / 30% / 50% 민감도를 투명하게 비교한다.
(function (A) {
  const TRADES = Object.freeze({
    cafe: Object.freeze({ name: '카페', ticket: 14224, stat: '커피·음료', people: 1, icon: '☕' }),
    dessert: Object.freeze({ name: '디저트', ticket: 13086, stat: '제과점', people: 1, icon: '🥐' }),
    food: Object.freeze({ name: '식당', ticket: 62976, stat: '한식음식점', people: 2, icon: '🍜' }),
    goods: Object.freeze({ name: '소품점', ticket: null, stat: null, people: 1, icon: '🛍️' })
  });
  const HOURLY_WAGE = 10700;
  const EXTRA_HOURS = 1.5;
  const VAT = 1.1;
  const FOOD_COST = 0.407;
  const MAX_PLEDGES = 20;
  const TICKET_MIN = 1000;
  const TICKET_MAX = 1000000;
  const COST_MAX = 0.95;
  const RATE_OPTIONS = Object.freeze([20, 30, 50]);

  const isTrade = (t) => typeof t === 'string' && Object.prototype.hasOwnProperty.call(TRADES, t);
  const isNum = (n) => typeof n === 'number' && Number.isFinite(n);
  const ceilDiv = (a, b) => Math.floor((a + b - 1) / b);
  const validTicket = (n) => isNum(n) && n >= TICKET_MIN && n <= TICKET_MAX;
  const validCost = (n) => isNum(n) && n >= 0 && n <= COST_MAX;

  function leftOf(ticket, costRate) {
    const ppm = Math.round(costRate * 1e6);
    return Math.round((ticket * (1e6 - ppm)) / (VAT * 1e6));
  }

  function wagesOf(people, premium) {
    const base = HOURLY_WAGE * EXTRA_HOURS * people;
    return premium ? { min: (base * 3) / 2, max: base * 2 } : { min: base, max: base };
  }

  function empty() {
    return {
      ready: false, ticket: null, costRate: null, left: null,
      wageMin: null, wageMax: null, needMin: null, needMax: null,
      visitRate: 0.3, visitRatePct: 30, pledges: null, required: null,
      over: false, shortfall: null, sensitivity: null
    };
  }

  function calc(input) {
    const o = input && typeof input === 'object' ? input : {};
    if (!isTrade(o.trade)) return empty();
    const trade = TRADES[o.trade];
    const ticket = o.trade === 'goods' ? o.ticket : trade.ticket;
    const costRate = o.trade === 'goods' ? o.costRate : FOOD_COST;
    if (!validTicket(ticket) || !validCost(costRate)) return empty();

    const people = o.people === 1 || o.people === 2 ? o.people : trade.people;
    const premium = o.stayer === 'staff' && o.big === true;
    const left = leftOf(ticket, costRate);
    const wage = wagesOf(people, premium);
    const needMin = ceilDiv(wage.min, left);
    const needMax = ceilDiv(wage.max, left);

    // 기본 방문율은 모든 조건에서 30% 통일 (선택 시 20/30/50% 민감도 비교)
    const pct = RATE_OPTIONS.includes(o.visitRatePct) ? o.visitRatePct : 30;
    const rate10 = pct / 10;

    const required = ceilDiv(needMax * 10, rate10);
    const over = required > MAX_PLEDGES;
    const pledges = over ? null : required;
    const shortfall = Math.max(0, wage.max - (left * MAX_PLEDGES * rate10) / 10);

    const sensitivity = {};
    RATE_OPTIONS.forEach((p) => {
      const req = ceilDiv(needMax * 10, p / 10);
      sensitivity[p] = {
        pct: p,
        required: req,
        over: req > MAX_PLEDGES,
        pledges: req > MAX_PLEDGES ? null : req
      };
    });

    return {
      ready: true, ticket, costRate, left,
      wageMin: wage.min, wageMax: wage.max,
      needMin, needMax,
      visitRate: pct / 100, visitRatePct: pct,
      pledges, required, over, shortfall,
      pledgesAt30: sensitivity[30].required,
      sensitivity
    };
  }

  // 실측 방문율(10~60%)에 따른 다음 주 권장 약속 수 자동 보정 계산
  function recalibrate(wageMax, left, actualRatePct) {
    if (!left || !wageMax || !actualRatePct || actualRatePct <= 0) return null;
    const need = ceilDiv(wageMax, left);
    return ceilDiv(need * 100, actualRatePct);
  }

  A.suggest = {
    TRADES, HOURLY_WAGE, EXTRA_HOURS, VAT, FOOD_COST, MAX_PLEDGES,
    TICKET_MIN, TICKET_MAX, COST_MAX, RATE_OPTIONS,
    calc, recalibrate, isTrade, validTicket, validCost
  };
  if (typeof module !== 'undefined') module.exports = A.suggest;
})(globalThis.Alley = globalThis.Alley || {});
