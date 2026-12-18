// Theme (dark glass default + light toggle) and full KO/EN bilingual copy overlay.
(function (A) {
  const THEME_KEY = 'golmok-theme';
  const LANG_KEY = 'golmok-lang';
  const KO_COPY = A.copy;
  const KO_BRAND = A.brand ? Object.assign({}, A.brand) : null;

  const numEn = (n) => Math.round(n).toLocaleString('en-US');
  const wonEn = (n) => 'KRW ' + numEn(n);
  const rangeEn = (a, b, unit) => (a === b ? numEn(a) + unit : numEn(a) + '-' + numEn(b) + unit);
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dayEn = (iso) => MONTHS[Math.max(0, Number(iso.slice(5, 7)) - 1)] + ' ' + Number(iso.slice(8, 10));
  const fmtMoneyEn = (man) => {
    if (man >= 10000) return 'KRW ' + (man / 10000).toFixed(2).replace(/\.00$/, '') + 'B';
    if (man >= 100) return 'KRW ' + (man / 100).toFixed(1).replace(/\.0$/, '') + 'M';
    return 'KRW ' + numEn(Math.round(man * 10)) + 'K';
  };

  const EN_TRADES = {
    cafe: { name: 'Cafe', stat: 'Coffee & Beverage' },
    dessert: { name: 'Dessert', stat: 'Bakery' },
    goods: { name: 'Goods', stat: '' },
    food: { name: 'Dining', stat: 'Korean Dining' }
  };

  const EN_COPY = {
    num: numEn, won: wonEn, range: rangeEn, day: dayEn,

    header: {
      roleLabel: 'Switch role', shop: 'Owner', guest: 'Visitor',
      together: 'Multi-Phone Live', restart: 'Restart', sources: 'Data Sources', close: 'Close',
      themeLabel: 'Switch color theme', themeDark: 'Dark mode', themeLight: 'Light mode',
      langLabel: 'Switch language', langKo: 'KO', langEn: 'EN'
    },

    timeline: [
      { id: 'condition', time: '16:00', name: 'Terms' },
      { id: 'pledge', time: '17:00', name: 'Pledge' },
      { id: 'result', time: '20:30', name: 'Result' },
      { id: 'report', time: 'Next Day', name: 'Report' }
    ],

    tag: { virtual: 'Demo', real: 'Measured Data' },

    intro: {
      body: 'Shops set a nightly threshold and visitors tap "I\'ll go" via QR. At 20:30, if 5+ nearby shops meet their terms, only those shops stay open until 23:30.',
      virtual: 'Shops and pledges are simulated; the Seongsu map and 5-night records are real.',
      howTitle: 'How does it work?',
      steps: [
        { title: 'Shops set their terms', text: 'For example: "Stay open late if 10 visitors pledge and 4 neighbors join."' },
        { title: 'Visitors tap "I\'ll go"', text: 'Just scan a QR at your dinner table. No app download, no payment.' },
        { title: '5+ shops light up the alley', text: 'At 20:30, a public 28-line rule confirms which shops stay open until 23:30.' }
      ],
      whyTitle: 'Why can\'t one shop stay open alone?',
      why: [
        { big: '23 orders / night', text: 'Estimated late-night card orders across all 48 cafes on Seongsu Cafe Street — just 0.48 per cafe.' },
        { big: '3-5 orders needed', text: 'A single shop needs 3-5 orders to cover 90 minutes of late labor. That is why shops open together only when pledges gather.' }
      ],
      whySource: 'Seoul Commercial Area Analysis (Floating Pop, Sales, Stores), Q4 2025',
      whyMore: 'In the same Q4 2025 dataset, Seongsu Cafe Street retains 45.2% floating population at night vs. evening, yet coffee & beverage orders drop to 10.9%.',
      diffTitle: 'What makes this different?',
      diff: [
        'Reservation apps book a seat at one shop. AlleyLight coordinates whether an entire cluster of neighbors opens late tonight.',
        'Unlike fixed-date night festivals, shops stay closed on quiet nights — keeping extra labor cost at zero.'
      ]
    },

    place: {
      label: 'Walking radius',
      radius: (m) => 'Up to ' + numEn(m) + 'm',
      walk: (n) => '~' + n + ' min walk',
      smaller: 'Decrease radius', bigger: 'Increase radius',
      open: (m) => 'Radius ' + numEn(m) + 'm, enter custom',
      here: 'My location', station: 'Seongsu Stn',
      privacy: 'Exact location is never stored or transmitted.',
      locating: 'Checking your location.',
      refused: 'Location unavailable, centered on Seongsu Station.',
      late: 'Location timed out, centered on Seongsu Station.',
      outside: 'Outside Seongsu map bounds, centered on Seongsu Station.',
      found: 'Centered near your current area.',
      again: 'Simulated shops placed around this point.',
      moved: 'Snapped to nearest street and placed simulated shops.',
      few: (n) => 'Only ' + n + ' shops in this radius. At least 5 are needed to light up together.',
      widen: (m) => 'Expand to ' + m + 'm',
      ask: (shop) => 'Changing the radius will clear your pledge to ' + shop + '.',
      askPhones: (n) => 'Changing the radius will clear ' + n + ' phone pledges.',
      move: 'Change radius', keep: 'Keep current',
      title: 'Custom walking radius', size: 'Radius', step: 'Step size', unit: 'Unit', units: { m: 'm', km: 'km' },
      hint: (lo, hi, unit) => 'Enter between ' + lo + unit + ' and ' + hi + unit + '.',
      grid: 'Snapped to 10m increments.', apply: 'Apply radius',
      presetLabel: 'Quick radius presets', presets: [150, 300, 500]
    },

    night: {
      title: 'Seongsu Measured Night Data',
      why: (pay) => 'Late-night card orders in Seongsu drop to ' + pay + '% of evening',
      whyOpen: 'View chart',
      line: (place, pop, pay) => '5-night measured average: ' + place + ' keeps ' + pop + '% of evening visitors at night, while food & beverage orders fall to ' + pay + '%.',
      evening: 'Evening', people: 'Night Visitors', paid: 'Night Orders',
      how: 'Hourly average at night (21:00-24:00) indexed to evening (17:00-21:00) = 100. Recorded historical data.',
      days: (n, from, to) => n + ' recorded nights from ' + dayEn(from) + ' to ' + dayEn(to) + '.',
      last: (d, pop, pay) => 'Latest recorded night (' + dayEn(d) + '): visitors ' + pop + '%, orders ' + pay + '%.',
      source: 'Seoul Open Data Plaza City Data (estimated population & public F&B card orders).',
      more: 'View chart', back: 'Back to map'
    },

    condition: {
      eyebrow: (shop) => shop + ' Owner · Set terms by 16:00',
      title: 'How many pledges to stay open late?',
      trade: 'Category', staff: 'Regular staff size', small: 'Under 5', big: '5 or more',
      stayer: 'Who stays late', owner: 'Owner', employee: 'Staff', people: (n) => n + (n === 1 ? ' person' : ' people'), peopleLabel: 'Staff staying',
      ticket: 'Avg. order value', ticketUnit: 'KRW', cost: 'Cost ratio', costUnit: '%',
      goods: 'Retail goods lack public cost-ratio stats — enter your own.',
      goodsEmpty: 'Enter both figures to see the recommended pledge threshold.',
      ownOn: 'Enter my own numbers', ownOff: 'Reset to Seongsu average',
      ownNote: 'Starts from Seongsu averages. Adjust to fit your shop.',
      wage: (owner, n) => '22:00-23:30 labor (' + (n > 1 ? (owner ? 'incl. owner, ' : 'staff ') + n : owner ? 'owner' : 'staff') + ')',
      left: (w) => 'Margin per order (' + w + ')',
      need: (a, b) => rangeEn(a, b, ' orders') + ' cover late labor cost',
      lastNight: (l, n) => 'Last night ' + l.came + ' of ' + l.promised + ' pledged visitors arrived. At that rate, ' + n + ' pledges are needed.',
      suggest: (n, rate) => 'Assuming ' + Math.round(rate * 10) + ' in 10 pledged visitors arrive, we suggest ' + n + ' pledges.',
      pledges: 'Min. pledges', pledgesValue: (n) => n + '+ visitors',
      neighbors: 'Min. open neighbors', neighborsValue: (n) => n + '+ shops', withMe: (n) => n + ' total incl. me',
      safe: 'If thresholds aren\'t met, you stay closed — extra late labor cost is KRW 0.',
      suggested: (n) => 'Suggested: ' + n, toSuggested: 'Reset to suggested',
      less: 'Decrease', more: 'Increase',
      submit: 'Lock these terms',
      alone: 'Stay with 1 person', aloneWhy: (two, one) => 'Staying with 2 people needs ' + two + ' pledges. With 1 person, only ' + one + ' pledges are needed.',
      fitTitle: 'Customize for my shop',
      fitNow: (trade, big, owner, n) => [trade, big ? '5+ staff' : '<5 staff', (owner ? 'Owner ' : 'Staff ') + n].join(' · '),
      basisTitle: 'How is this calculated?',
      basis: {
        ticket: (won1, stat) => 'Avg. order ' + won1 + ': Q4 2025 Seongsu Cafe Street 21:00-24:00 average (' + stat + ').',
        leftOwn: 'Margin per order: custom ticket minus 10% VAT and custom cost ratio.',
        left: 'Ticket divided by 1.1 (VAT) minus 40.7% average food-service ingredient ratio.',
        leftGoods: 'Margin per order: minus 10% VAT and custom goods cost ratio.',
        wage: 'Calculated with 2027 minimum wage KRW 10,700/hr (owner time valued equally).',
        premium: 'For 5+ staff shops, illustrates 50% night premium + 50% statutory overtime.',
        rate: 'Arrival rate is a conservative 30% assumption (3 in 10), to be calibrated in pilot.',
        compare: 'Pledges needed by arrival rate', compareRate: (p) => 'At ' + p + '% arrival', compareValue: (n) => n + ' pledges',
        loss: 'Utilities are excluded. If zero visitors arrive, labor & utility costs are incurred.'
      }
    },

    guest: {
      title: 'Shops that open late together only when pledges gather',
      ask: 'Where will you head tonight?',
      promised: (shop) => 'Pledged to ' + shop,
      list: 'Nearby shops',
      free: 'Free to pledge — no reservation fee or penalty. We notify you at 20:30.',
      distance: (m, min) => min + ' min walk',
      missing: (n) => 'Needs ' + n + ' more',
      rule: (shop, m, k) => shop + ' stays open until 23:30 when ' + m + ' visitors pledge and ' + k + ' neighbors join.',
      full: 'Needs neighbors too', ready: 'Ready to open together', short: (n) => 'Needs ' + n + ' more neighbors',
      count: (n, m) => (n < m ? n + '/' + m : n + ' ✓'),
      lights: (n) => 'Your pledge lights ' + n + ' shops',
      go: 'I\'ll go', goTo: (shop) => 'Pledge to ' + shop, going: 'Pledged', cancel: 'Cancel', move: 'Switch here',
      rulesTitle: 'What is a "Pledge"? (KRW 0 · No booking)',
      rules: 'A "Pledge" is not a paid booking or seat hold — it is a free visit intent ("I\'ll come if you stay open"). Zero penalty if plans change before 20:30.',
      privacy: 'No phone number or exact GPS is stored. Protected by burst rate-limiting and a public 28-line rule.',
      guide: [
        { step: '1. Free Visit Intent', desc: 'KRW 0 · No booking fee' },
        { step: '2. 20:30 Group Rule', desc: '5+ shops open till 23:30' },
        { step: '3. Visit If Lit', desc: 'Zero cost if unlit' }
      ],
      meterOff: (n, open, shop) => (shop ? 'Just ' + n + ' more at ' + shop : n + ' more pledges') + ' lights up ' + open + ' shops together.',
      meterOthers: 'Our shop won\'t open under current pledges.',
      meterFar: 'Alley threshold is not met yet.',
      meterOn: (n) => n + ' shops are ready to open together.',
      meterOnRoom: (n) => 'Current pledges light up ' + n + ' shops together.',
      gathering: 'Visitors are gathering pledges.',
      pick: 'Select a shop on the map',
      be: 'Try pledging as a visitor', judge: 'See 20:30 Verdict', judgeAlone: 'See Verdict Without Pledge',
      filterLabel: 'Tonight\'s vibe #keywords',
      tagAll: 'All',
      tagReset: 'Reset',
      tagHint: (n) => 'Taste match × threshold proximity · ' + n + ' matching shops',
      tagHintTip: (shop, open) => 'Demand focus · +1 pledge at ' + shop + ' lights ' + open + ' shops',
      tagEmpty: 'No shops match all selected keywords in this radius.',
      tagScore: (s) => 'Match ' + s + '%',
      tags: [
        { id: 'no_alcohol', name: '#ZeroAlcohol' },
        { id: 'quiet_talk', name: '#QuietTalk' },
        { id: 'decaf', name: '#Decaf' },
        { id: 'late_dessert', name: '#LateDessert' },
        { id: 'solo_work', name: '#SoloWork' },
        { id: 'goods_walk', name: '#NightGoods' }
      ],
      filters: [
        { id: 'all', name: 'All' },
        { id: 'cafe', name: 'Cafe' },
        { id: 'dessert', name: 'Dessert' },
        { id: 'etc', name: 'Goods & Dining' }
      ]
    },

    together: {
      title: 'Scan with another phone',
      how: 'Scan the QR on another phone and tap "I\'ll go". Watch this map update live.',
      wait: 'Preparing live QR.',
      alone: 'Live room unavailable right now. Solo mode gives the exact same result.',
      people: 'Phones joined', pledges: 'Phone pledges', solo: 'Try on one device'
    },

    shop: {
      eyebrow: (shop) => shop + ' Owner · Receiving pledges',
      title: (n, m) => (n >= m ? 'Pledge goal met! Waiting on neighbors' : m - n === 1 ? 'Just 1 more pledge needed' : (m - n) + ' more pledges needed'),
      count: (n, m) => n + ' of ' + m + ' pledges',
      qrTitle: 'Shop Table QR',
      qrBody: 'Visitors scan and pledge in 1 tap. No app install required.',
      qrLive: (n) => n + ' phones connected to this alley',
      qrBig: 'Enlarge QR', qrBigTitle: 'Scan with your phone', qrBigBody: 'Join this alley instantly — no app or sign-in required.',
      print: 'Print A5 Poster',
      poster: {
        title: 'After dinner,\none more stop?', body: 'Shops in this alley stay open together until 23:30 only on nights when pledges gather.',
        steps: ['Scan the QR with your phone', 'Tap "I\'ll go" on a shop you want to visit', 'Get notified at 20:30 which shops open'],
        free: 'Free to use. No app install and zero penalty if plans change.', note: 'Demo poster. Simulated shops and initial pledges.'
      },
      qrCount: (phones, n) => phones + ' phones · ' + n + ' pledges',
      demoPlus: 'Demo +1 Pledge',
      lower: 'Lower terms', lowerNote: 'After 16:00, terms can only be lowered.',
      neighbors: 'Neighboring shops',
      needs: (m) => 'Opens at ' + m,
      condition: (k, m) => 'Opens with ' + m + ' pledges & ' + k + ' neighbors'
    },

    card: {
      crowdTitle: 'Adjust simulated visitors',
      crowd: 'Simulated pledges', crowdNote: 'Test how the alley verdict changes with more or fewer pledges.',
      more: 'Add one', less: 'Remove one'
    },

    judge: {
      title: 'Checking tonight\'s thresholds',
      round: (n) => 'Round ' + n, now: (n) => 'Checking Round ' + n, wait: 'Please wait a moment.',
      checking: (n) => 'Checking conditions for ' + n + ' shops',
      allOk: (n) => 'All ' + n + ' remaining shops meet every condition',
      none: 'No shops remain',
      skip: 'Skip to result',
      shortPledges: (miss) => miss + ' pledges short',
      shortShops: (miss) => miss + ' neighbors short',
      longPledges: (need, have) => 'Needed ' + need + ' pledges, gathered ' + have,
      longShops: (need, have) => 'Needed ' + need + ' neighbors, only ' + have + ' left'
    },

    result: {
      sample: (shop) => 'Demo · Night pledged to ' + shop, eyebrow: '20:30 Verdict',
      litTitle: (n) => n + ' shops stay open until 23:30',
      litBody: 'Only threshold-met shops stay open. After 22:00, please gather indoors.',
      goingOpen: (shop) => 'Your pledged shop ' + shop + ' is open tonight! Meet indoors after 22:00.',
      goingShut: (shop, why) => 'Your pledged shop ' + shop + ' is closed tonight. ' + why,
      ownTitle: (open) => (open ? 'Our shop stays open until 23:30' : 'Our shop stays closed tonight'),
      ownCome: (n, come) => 'With ' + n + ' pledges, expect around ' + come + ' visitors.',
      ownSafe: 'Extra late labor cost: KRW 0.',
      ownOpen: (shop, others) => 'Our shop ' + shop + ' opens alongside ' + others + ' neighbors.',
      ownShut: (shop, why) => 'Our shop ' + shop + ' stays closed tonight. ' + why,
      fewPledges: (n) => n + ' pledges short.', fewShops: (n) => n + ' neighbors short.',
      offTitle: 'Alley stays closed tonight',
      closest: (list, open) => 'Just ' + list + ' more would have lit up ' + open + ' shops.',
      closestItem: (shop, n) => n + ' at ' + shop, us: 'our shop',
      closestFar: 'More pledges alone won\'t light it — shops must lower thresholds.',
      closestFew: (n) => 'Only ' + n + ' shops in radius; 5+ are required.',
      ownFewPledges: (n) => 'Our shop was ' + n + ' pledges short.', ownFewShops: (n) => 'Our shop was ' + n + ' neighbors short.',
      swap: (shop) => 'Retry with ' + shop,
      openList: 'Open tonight until 23:30',
      whyLit: 'Why only these shops?', whyOff: 'Why didn\'t it light up?',
      noticeTitle: 'Preview notification',
      why: 'Round-by-round verification',
      rule: 'No black-box AI. Verified by a public 28-line rule whose result is order-independent.',
      notOpen: 'Staying closed',
      noticeTime: '20:30 Alert',
      noticeNote: 'Shown on screen for demo; SMS alerts planned for pilot.',
      report: 'View Next-Day Report',
      owner: 'Try as Shop Owner',
      retry: 'Try again',
      effect: (a, b) => 'Your single pledge: ' + a + ' -> ' + b + ' open shops',
      effectSame: (n) => (n ? n + ' shops open even without your pledge.' : 'Still 0 shops even with your pledge.'),
      other: 'What if I pledged elsewhere?',
      wider: 'Expand alley radius', later: 'Try later', reportShort: 'View Report',
      leave: 'Heading there now', arrive: 'I arrived at the shop',
      onWay: (shop) => 'On your way to ' + shop + '. Scan the counter QR on arrival (simulated via button here).',
      came: (shop) => 'Checked in at ' + shop + ' (demo button).',
      cameBadge: 'Check-in verified · Alley Trust +1',
      cameNote: 'Keeps entry KRW 0 while reducing no-shows via arrival check-ins and proposed card cashback.',
      fallbackTitle: 'Nearby Always-Open Late Spots (Demo)',
      fallbackNote: 'Even on unlit nights, visitors see nearby late-night venues so no trip is wasted.',
      fallbackShops: [
        { name: 'Seongsu Stn 24h Cafe (Demo)', sub: '3 min walk · Open 24h' },
        { name: 'Yeonmujang Late Dessert (Demo)', sub: '4 min walk · Open till 01:00' }
      ]
    },

    other: {
      title: (shop, n) => 'If you pledged to ' + shop + ', ' + (n ? n + ' shops open' : '0 shops open'),
      dark: (total, list) => 'Same ' + total + ' total pledges — yet ' + list + ' is short, so the whole alley stays dark.',
      every: (shop, n) => 'Same outcome across all ' + n + ' other shops besides ' + shop + '.',
      lit: (total) => 'Same ' + total + ' total pledges — this time the alley lights up together.',
      versus: 'How one pledge changes the night', pick: (shop) => 'Pledge ' + shop, open: (n) => (n ? n + ' open' : '0 open'),
      differ: 'Booking apps reserve one seat. Here, visitor pledges unlock an entire alley together.',
      back: (shop) => 'Back to ' + shop
    },

    notice: {
      shopOpen: { title: 'Open until 23:30 tonight', body: (n, others) => n + ' pledges gathered and ' + others + ' neighbors are joining.' },
      shopPledges: { title: 'Closed at regular hours tonight', body: (miss) => miss + ' pledges short. Extra late labor cost is KRW 0.' },
      shopShops: { title: 'Closed at regular hours tonight', body: 'Pledges met, but not enough neighbors. Extra labor cost is KRW 0.' },
      guestOpen: { title: (shop) => shop + ' stays open until 23:30', body: 'Gather indoors after 22:00. Zero penalty if plans change.' },
      guestClosed: { title: (shop) => shop + ' closes at regular hours', pledges: (miss) => miss + ' pledges short.', shops: 'Not enough neighboring shops.' },
      guestNone: { title: 'Tonight\'s late-open alley update' },
      openList: (list) => 'Open tonight: ' + list,
      openNone: 'No shops are extending hours tonight — notified early to prevent wasted trips.'
    },

    report: {
      title: 'Next-Day Report', titleReal: (name) => name + ' Measured Nights',
      tonight: 'Alley Summary',
      opened: 'Shops Open', openedValue: (n) => n + ' shops', until: 'Closing Time', untilValue: '23:30', untilNone: 'Regular',
      pledges: 'Total Pledges', pledgesValue: (n) => String(n), pledgesOpen: (n) => n + ' at open shops',
      openedNone: 'Unlit nights are logged in the same format.',
      mineOpen: (shop) => shop + ' Net Late-Night P&L',
      path: { promised: 'Pledged', left: 'Headed Out', came: 'Arrived' },
      pathNote: 'Baseline assumes 3 in 10 pledged visitors arrive (30%).', pathMe: 'Includes +1 from your demo check-in.',
      next: {
        keep: (t) => t.need + ' visitors cover labor. Keep next threshold at ' + t.n + ' pledges.',
        less: (t) => t.came + ' arrived (only ' + t.need + ' needed). You can lower next threshold to ' + t.n + '.',
        more: (t) => 'Need ' + t.need + ' arrivals to cover labor. Raise next threshold to ' + t.n + ' pledges.',
        over: (t) => 'Requires ' + t.n + ' pledges at this arrival rate — taking a night off may be safer.',
        none: () => 'Cannot calibrate next threshold with zero arrivals.'
      },
      visits: 'Arrived visitors', visitsValue: (n) => String(n),
      ratePresets: [
        { pct: 20, name: '20% Conservative' },
        { pct: 30, name: '30% Baseline' },
        { pct: 50, name: '50% Target' }
      ],
      rate: (n) => 'Arrival rate (of ' + n + ' pledges)', rateValue: (r) => r + '%',
      visitsNote: 'Adjust arrival count to stress-test P&L.', visitsHow: 'Assumes 1 order per arriving visitor.',
      sales: 'Post-22:00 Sales', afterCost: 'After VAT & ingredients', afterCostGoods: 'After VAT & COGS', wage: 'Late Labor Cost',
      plus: (w) => (w === 'KRW 0' ? 'Exact break-even' : '+' + w + ' net'), minus: (w) => '-' + w + ' short', shut: 'Stayed closed', mineShut: (shop) => shop + ' post-22:00',
      profitNote: 'Labor deducted. Utilities and card fees not yet subtracted.',
      offNight: ['On an unlit night', 'Extra labor cost: KRW 0'],
      mineClosed: (shop) => shop + ' closed at normal hours, keeping extra labor cost at KRW 0.',
      realMean: (n, name, pop, pay) => n + '-night measured average in ' + name + ': night population holds at ' + pop + '% of evening, while public F&B orders drop to ' + pay + '%.',
      realFold: (name) => 'View ' + name + ' measured nights', realSource: 'Measured data from Seoul Open Data Plaza.',
      realTitle: 'Card orders fall far steeper than foot traffic', realTitlePlain: 'Evening vs. Night comparison',
      realBody: (n, name) => dayEn(n.date) + ' in ' + name + ': night population ' + n.popRatio + '%, public F&B orders ' + n.payRatio + '%.',
      realRange: (count, r) => 'Consistent across all ' + count + ' nights: population ' + r.popRatio[0] + '-' + r.popRatio[1] + '%, public orders ' + r.payRatio[0] + '-' + r.payRatio[1] + '%.',
      realSo: 'Data alone cannot prove late willingness to spend — that is why we collect pledges first.',
      indexTitle: 'Night (21-24h) indexed to Evening (17-21h) = 100',
      indexPop: 'Avg. Population', indexPay: 'Public F&B Orders',
      indexMax: (n) => 'Incl. masked cells estimate: ' + n,
      popTitle: (name) => 'Estimated visitors in ' + name, popUnit: '', popNote: 'Telecom midpoint estimate (includes residents).',
      payTitle: 'Public F&B card orders (10-min intervals)', payUnit: '', payNote: 'Shinhan Card domestic transactions. Missing/masked slots excluded from average.',
      hidden: (value) => 'Imputing 3 orders per masked category slot gives ' + value + '% of evening (sensitivity check).',
      hiddenMark: 'No record / masked',
      otherRatio: 'The 45.2% figure in "How it works" is Q4 2025 floating population (different boundary & period).',
      evening: 'Evening 17-21h', night: 'Night 21-24h', average: 'Hourly equiv.',
      crowd: (level) => 'Peak crowding after 17:00 was "' + level + '". Pilot pauses promo when crowded.',
      rain: 'Rain', dry: 'Clear / Cloudy',
      nightLabel: (n) => dayEn(n.date),
      table: 'View data table', tableTime: 'Time', tablePop: 'Population', tablePay: 'Public orders', payTableTitle: 'Hourly public orders & sample counts',
      collected: (d) => 'Recorded every 5-10 min from ' + dayEn(d.from) + ' to ' + dayEn(d.to) + '.',
      again: 'Start over',
      calcTitle: 'Calculation details', moreTitle: 'Charts & raw 5-night logs',
      planTitle: 'In real districts',
      plan: [
        'Free for shops and visitors. Annual district subscription proposed to merchant associations after pilot.',
        'Proposed 8-week pilot across 2 Seongsu alleys (Apr-May 2027): 10 late shops + 20 QR partner restaurants per alley (pre-agreement).',
        'Tracks real vs. assumed arrival rates, actual hours, utilities, consenting adult staff, and noise complaint pause rules.'
      ]
    },

    next: {
      title: 'What will you do next night?',
      same: 'Run same terms again', lower: 'Lower terms', raise: 'Raise terms', rest: 'Take a night off',
      sameGain: (w) => 'Cleared labor with ' + w + ' net margin. Ready for next evening.',
      sameLoss: (w) => 'Fell ' + w + ' short of labor. Try another evening.',
      sameShut: 'Stayed closed with KRW 0 extra labor. Ready for next evening.',
      samePlain: 'Open pledges for a new evening.',
      lowerM: (a, b) => 'Lower pledges from ' + a + ' to ' + b + '. May not cover labor.',
      lowerK: (a, b) => 'Lower required neighbors from ' + a + ' to ' + b + '.',
      lowerFit: (a, b) => 'Lower pledges from ' + a + ' to ' + b + ' (still covers labor at this arrival rate).',
      raiseM: (a, b) => 'Raise pledges from ' + a + ' to ' + b + ' to safely cover labor.',
      raiseNone: 'Exceeds max cap of 20 pledges.', noneCame: 'Cannot compute with zero arrivals.',
      lowerNone: 'Already at minimum threshold.', lowestK: 'Neighbors already at minimum.',
      fewShops: (n) => 'Only ' + n + ' shops in radius.',
      restText: 'Set no terms tonight. Zero extra labor. Back to start.'
    },

    buyer: {
      switchLabel: 'Report audience', shop: 'For Shops', town: 'For Districts & B2G',
      title: 'What tonight logs for the district', lead: 'Delivered nightly to merchant associations & districts. Always free for shops and visitors.',
      city: 'Seoul measured 2026 Night Market sales with the same city data — AlleyLight fills the missing "open shop count & shop-level P&L" gap.',
      lit: 'Alley Lit Tonight', litYes: (n) => 'Yes · ' + n + ' shops open', litNo: 'No · Stayed closed',
      covered: 'Shops Covering Labor', coveredValue: (a, b) => a + ' of ' + b + ' shops', coveredNone: 'No shops extended',
      unknown: (n) => n + ' goods shop(s) excluded (no public margin baseline).',
      came: 'Verified Arrivals', cameValue: (a, b) => numEn(a) + ' of ' + numEn(b), cameRate: (p) => 'Assumes ~' + Math.round(p / 10) + ' in 10 arrive.', cameNone: '0 (unlit night)',
      goals: '8-Week Pilot Go / No-Go Gate', tune: 'Adjust sample metrics', sample: 'Sample', goal: (p) => 'Target >= ' + p + '%',
      of: (a, b) => a + '/' + b, met: (p) => p + '% · Met', short: (p) => p + '% · Below',
      goalList: [
        { id: 'nights', name: 'Nights alley lit up', of: 16, start: 8, step: 1, target: 50 },
        { id: 'visits', name: 'Pledge-to-visit rate', of: 100, start: 30, step: 10, target: 50 },
        { id: 'noloss', name: 'Shops with zero loss', of: 20, start: 14, step: 1, target: 70 },
        { id: 'again', name: 'Repeat shop participation', of: 20, start: 12, step: 1, target: 60 }
      ],
      passed: (n, all) => n + ' of ' + all + ' pilot targets met.',
      decide: {
        grow: ['Expand', 'All targets met — scale to additional alleys.'],
        fix: ['Iterate & Retest', 'Partial pass — tune thresholds and continue.'],
        stop: ['Stop', 'Targets missed — wind down without sunk cost.']
      },
      rate: 'Shop recommendations use conservative 30% arrival vs. 50% pilot target.',
      note: 'Proposed pilot gate — pre-agreement.',
      presetDemo: 'View 30% Demo Assumption',
      presetGoal: 'View 50% Pilot Target Met',
      townsTitle: 'Why start in Seongsu? (8 Districts · 5-Night Benchmark)',
      townsNote: 'Night (21-24h) public F&B orders indexed to Evening (17-21h) = 100. Seongsu has the steepest drop, followed by Yeonnam and Hyehwa.',
      towns: [
        { name: 'Seongsu', pay: 24.0, pop: 55.8, badge: '#1 Pilot' },
        { name: 'Yeonnam', pay: 28.1, pop: 80.8, badge: '#2 Next' },
        { name: 'Hyehwa', pay: 32.0, pop: 68.1, badge: '#3 Next' },
        { name: 'Sinchon·Ewha', pay: 37.0, pop: 79.8, badge: '' },
        { name: 'Garosu-gil', pay: 43.8, pop: 66.1, badge: '' },
        { name: 'Hongdae', pay: 49.3, pop: 69.8, badge: '' },
        { name: 'Suyu', pay: 53.7, pop: 86.7, badge: '' },
        { name: 'Konkuk', pay: 55.4, pop: 86.8, badge: '' }
      ],
      bizTitle: '3-Layer Business Model & Unit Economics',
      bizTag: 'Proposal · Pre-agreement',
      simTitle: 'Annual Revenue & Margin Simulator by District Scale',
      simNote: 'Assumes KRW 4M/yr subscription (midpoint of KRW 3-5M) and KRW 1.365M/yr operating cost per district (excl. R&D). One KRW 30M one-off night festival funds 7 districts for a full year (350 nights).',
      simTiers: [
        { n: 10, label: '10 Districts (Yr 1)' },
        { n: 30, label: '30 (Metro)' },
        { n: 75, label: '75 (All Seoul)' },
        { n: 200, label: '200 (National 9%)' }
      ],
      simRev: 'Est. Annual Revenue',
      simCost: 'Est. Operating Cost',
      simMargin: 'Gross Margin (Pre-R&D)',
      simFmt: fmtMoneyEn,
      simMarginFmt: (man) => '+' + fmtMoneyEn(man) + ' (~66%)',
      bizCards: [
        {
          title: 'Layer 1 · B2G District Subscription',
          body: 'Cold outreach (2 replies of 30) proved 1-by-1 sales don\'t scale. We onboard whole alleys (10 late shops + 20 QR diners) via merchant associations & districts at KRW 3-5M/yr (KRW 60-100K/night).'
        },
        {
          title: 'Layer 2 · Card Cashback Uplift (Scale)',
          body: 'Propose A/B night cashback trials with Shinhan Card to verify incremental late spend, expanding into performance fees and shop-level night P&L analytics (pre-agreement).'
        },
        {
          title: 'Layer 3 · Zero-Cost Dinner QR Moat',
          body: '20 dinner restaurants pay KRW 0 labor and simply place table QRs in exchange for free "Dinner Picks" exposure — creating a low-CAC acquisition engine.'
        },
        {
          title: 'Engineering & Security · Zero PII',
          body: 'Zero phone numbers or exact GPS stored (100m grid quantization). Strict CSP, input sanitization, burst rate-limiter, and 120,000-permutation verified 28-line pure rule.'
        }
      ]
    },

    survey: {
      title: 'Seongsu Field Feedback',
      outreachTitle: 'Seongsu Field Outreach Log (Anonymized)',
      lines: KO_COPY.survey.lines,
      outreachLines: (o) => [
        'Dec 17-18, 2026 · Phone: ' + o.calls.answered + ' replied of ' + o.calls.tried + ' · Instagram DM: ' + o.dm.answered + ' replied of ' + o.dm.tried,
        'Only 2 of 30 individual cold contacts replied — validating our pivot to B2G district & merchant-association block onboarding.',
        'Pre-pilot market discovery log; not committed shop sign-ups.'
      ]
    },

    sources: {
      title: 'Data Sources',
      intro: 'Public datasets from Seoul Open Data Plaza used in this prototype.',
      open: 'Open on Seoul Open Data Plaza',
      period: 'Period', used: 'Used in',
      mapTitle: 'Base Map', license: 'License', mapOpen: 'View on OpenStreetMap',
      otherTitle: 'Other References'
    },

    room: {
      joined: 'Joined this alley live',
      note: 'Demo mode: shops and initial crowd are simulated.',
      waitTitle: 'Please wait a moment',
      early: 'Shop owner is setting terms. Pledges open at 17:00.',
      waitReport: 'Report opens from the host screen.',
      waiting: 'Waiting for host to open the 20:30 verdict.',
      connecting: 'Connecting to alley...',
      lost: 'Connection lost. Reconnecting...',
      gone: 'This live alley session has ended.',
      goneBody: 'You can still try both Visitor and Owner flows solo.',
      missed: 'That tap did not reach the host. Please tap again.',
      alone: 'Continue solo'
    },

    scene: {
      map: 'Seongsu map. Use arrow keys to pan, + and - to zoom, Enter to recenter radius.',
      bigger: 'Zoom in', smaller: 'Zoom out', reset: 'Reset view',
      virtualShops: 'Demo Shops', virtual: (name) => 'Demo ' + name,
      shop: (name, n, m, state) => name + ', ' + n + ' of ' + m + ' pledges' + (state ? ', ' + state : ''),
      plain: (name, state) => name + (state ? ', ' + state : ''),
      open: 'Open', moved: 'My pledge', here: 'Arrived', short: 'Needs neighbors', miss: (n) => n + ' short', mine: 'My shop',
      pick: (n, open) => n + ' pledges · ' + (open ? open + ' ready' : 'none lit yet'),
      tap: 'Tap a shop', near: 'My shop & neighbors',
      lit: 'Open until 23:30 tonight', unlit: 'Closed at regular hours'
    },

    reportMore: {
      clock: (min) => (17 + Math.floor(min / 60)) + ':' + String(min % 60).padStart(2, '0'),
      mean: 'Avg',
      moneyNone: 'Enter order value and cost ratio to compute P&L.',
      tableHidden: 'Masked',
      tableMean: 'Full recorded average'
    },

    page: {
      noscript: 'Please enable JavaScript to view this page.',
      boot: ['Loading Seongsu alley map', 'May take a moment on slow networks.']
    }
  };

  let curTheme = 'dark';
  let curLang = 'ko';
  const listeners = [];

  function readStore(key, fallback) {
    try { return window.localStorage.getItem(key) || fallback; } catch (e) { return fallback; }
  }
  function writeStore(key, val) {
    try { window.localStorage.setItem(key, val); } catch (e) { /* ignore blocked storage */ }
  }

  function applyTheme(theme, persist) {
    curTheme = theme === 'light' ? 'light' : 'dark';
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', curTheme);
      const meta = document.querySelector('meta[name="color-scheme"]');
      if (meta) meta.setAttribute('content', curTheme);
      const tc = document.querySelector('meta[name="theme-color"]');
      if (tc) tc.setAttribute('content', curTheme === 'light' ? '#F5F7FC' : '#0B1226');
    }
    if (persist) writeStore(THEME_KEY, curTheme);
    listeners.forEach((fn) => { try { fn({ theme: curTheme, lang: curLang }); } catch (e) { /* noop */ } });
    return curTheme;
  }

  let KO_TRADES = null;
  let EN_TRADES_FULL = null;
  function syncTrades(lang) {
    if (!A.suggest || !A.suggest.TRADES) return;
    if (!KO_TRADES) {
      KO_TRADES = A.suggest.TRADES;
      const built = {};
      Object.keys(KO_TRADES).forEach((k) => {
        built[k] = Object.freeze(Object.assign({}, KO_TRADES[k], EN_TRADES[k] || {}));
      });
      EN_TRADES_FULL = Object.freeze(built);
    }
    A.suggest.TRADES = lang === 'en' ? EN_TRADES_FULL : KO_TRADES;
  }

  function applyLang(lang, persist) {
    curLang = lang === 'en' ? 'en' : 'ko';
    A.copy = curLang === 'en' ? EN_COPY : KO_COPY;
    if (A.brand && KO_BRAND) {
      A.brand.name = curLang === 'en' ? 'AlleyLight' : KO_BRAND.name;
    }
    syncTrades(curLang);
    if (A.nights) {
      if (!A.nights._koPlace) A.nights._koPlace = A.nights.place;
      A.nights.place = curLang === 'en' ? 'Seongsu' : A.nights._koPlace;
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = curLang;
    }
    if (persist) writeStore(LANG_KEY, curLang);
    listeners.forEach((fn) => { try { fn({ theme: curTheme, lang: curLang }); } catch (e) { /* noop */ } });
    return curLang;
  }

  function init() {
    applyTheme(readStore(THEME_KEY, 'dark'), false);
    applyLang(readStore(LANG_KEY, 'ko'), false);
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (e.key === THEME_KEY && e.newValue) applyTheme(e.newValue, false);
        if (e.key === LANG_KEY && e.newValue) applyLang(e.newValue, false);
      });
    }
  }

  A.i18n = {
    init,
    theme: () => curTheme,
    lang: () => curLang,
    setTheme: (t) => applyTheme(t, true),
    toggleTheme: () => applyTheme(curTheme === 'dark' ? 'light' : 'dark', true),
    setLang: (l) => applyLang(l, true),
    toggleLang: () => applyLang(curLang === 'ko' ? 'en' : 'ko', true),
    onChange: (fn) => { if (typeof fn === 'function') listeners.push(fn); }
  };

  if (typeof module !== 'undefined') module.exports = A.i18n;
})(globalThis.Alley = globalThis.Alley || {});
