// MapLibre GL JS 기반 성수동2가 실제 야간 지도 & 앰버 점등 글로우 엔진
(function (A) {
  let map = null;
  let ready = false;
  let storeMarkers = {};
  let spotMarkers = {};
  let landmarkMarkers = [];
  let zoneMarkers = [];
  let activeZone = 'seongsu';
  let onSelectShop = null;
  let lastRender = null;

  // OpenFreeMap 'fiord' 다크 벡터 스타일 (100% 무료·API 키/워터마크 없음·실제 서울 도로/건물 벡터)
  const MAP_STYLE = 'https://tiles.openfreemap.org/styles/fiord';

  function getMapPadding() {
    if (typeof window === 'undefined') return { top: 80, right: 440, bottom: 40, left: 30 };
    if (window.innerWidth <= 900) {
      return { top: 150, right: 20, bottom: Math.round(window.innerHeight * 0.56), left: 20 };
    }
    return { top: 96, right: 456, bottom: 42, left: 34 };
  }

  function emptyFC() {
    return { type: 'FeatureCollection', features: [] };
  }

  function init(containerId, opts) {
    onSelectShop = (opts && opts.onSelectShop) || null;
    const el = document.getElementById(containerId);
    if (!el || typeof maplibregl === 'undefined') return false;

    const V = A.geo.SEONGSU_VIEW;
    try {
      map = new maplibregl.Map({
        container: containerId,
        style: MAP_STYLE,
        center: V.center,
        zoom: V.zoom,
        pitch: V.pitch,
        bearing: V.bearing,
        antialias: true,
        attributionControl: false
      });
    } catch (e) {
      el.classList.add('map-fallback');
      return false;
    }

    map.addControl(new maplibregl.NavigationControl({ showCompass: true, showZoom: true }), 'bottom-left');
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');

    map.on('load', () => {
      ready = true;
      map.setPadding(getMapPadding());
      setupGlowLayers();
      setupStaticMarkers();
      if (lastRender) updateScene(lastRender);
    });

    return true;
  }

  function setupGlowLayers() {
    // 1. 점등된 가게 주변 따뜻한 앰버 광원(Glow Halo)
    map.addSource('alley-glow', { type: 'geojson', data: emptyFC() });
    map.addLayer({
      id: 'alley-glow-outer',
      type: 'circle',
      source: 'alley-glow',
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 14, 34, 16.5, 86, 18, 125],
        'circle-color': ['case', ['get', 'lit'], '#F59E0B', '#334155'],
        'circle-opacity': ['case', ['get', 'lit'], 0.34, 0.12],
        'circle-blur': 1.0
      }
    });
    map.addLayer({
      id: 'alley-glow-inner',
      type: 'circle',
      source: 'alley-glow',
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 14, 14, 16.5, 36, 18, 54],
        'circle-color': ['case', ['get', 'lit'], '#FDE68A', '#475569'],
        'circle-opacity': ['case', ['get', 'lit'], 0.42, 0.08],
        'circle-blur': 0.85
      }
    });

    // 2. 점등 성공 시 이웃 가게들을 잇는 황금 골목 빛줄기
    map.addSource('alley-corridor', { type: 'geojson', data: emptyFC() });
    map.addLayer({
      id: 'alley-corridor-glow',
      type: 'line',
      source: 'alley-corridor',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': '#F59E0B',
        'line-width': 12,
        'line-opacity': 0.28,
        'line-blur': 8
      }
    });
    map.addLayer({
      id: 'alley-corridor-core',
      type: 'line',
      source: 'alley-corridor',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': '#FDE68A',
        'line-width': 2.5,
        'line-opacity': 0.82,
        'line-dasharray': [2, 2]
      }
    });

    // 3. QR 파트너 식당 → 선택 가게 도보 동선 점선
    map.addSource('walk-line', { type: 'geojson', data: emptyFC() });
    map.addLayer({
      id: 'walk-line-layer',
      type: 'line',
      source: 'walk-line',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': '#38BDF8',
        'line-width': 2.5,
        'line-opacity': 0.78,
        'line-dasharray': [1.5, 2]
      }
    });

    // 4. 타 상권 확산 구역 펄스 원
    map.addSource('expansion-circles', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: A.geo.EXPANSION_ZONES.map((z) => ({
          type: 'Feature',
          properties: { id: z.id, color: z.color, pilot: z.status === 'pilot' },
          geometry: { type: 'Point', coordinates: z.center }
        }))
      }
    });
    map.addLayer({
      id: 'expansion-halo',
      type: 'circle',
      source: 'expansion-circles',
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 18, 15, 45, 16.5, 0],
        'circle-color': ['get', 'color'],
        'circle-opacity': ['interpolate', ['linear'], ['zoom'], 11, 0.45, 15.5, 0.25, 16.3, 0],
        'circle-blur': 0.7
      }
    });
  }

  function setupStaticMarkers() {
    // 랜드마크 (KT&G 상상플래닛, 성수역 3번출구)
    A.geo.LANDMARKS.forEach((lm) => {
      const el = document.createElement('div');
      el.className = 'map-landmark ' + (lm.type === 'venue' ? 'is-venue' : 'is-subway');
      el.innerHTML = (lm.type === 'venue' ? '<span class="lm-dot"></span>' : '<span class="lm-sub">2</span>') +
        '<span>' + lm.short + '</span>';
      el.title = lm.name;
      const m = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([lm.lng, lm.lat])
        .addTo(map);
      landmarkMarkers.push(m);
    });

    // QR 파트너 식당 마커 2곳
    ['r1', 'r2'].forEach((id) => {
      const sp = A.geo.SPOTS_GEO[id];
      const el = document.createElement('div');
      el.className = 'map-spot-pin';
      el.innerHTML = '<span class="spot-badge">QR</span><span class="spot-name">' + sp.short + '</span>';
      const m = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([sp.lng, sp.lat])
        .addTo(map);
      spotMarkers[id] = { marker: m, el };
    });

    // 8개 시연 매장 마커 (클릭 가능!)
    Object.keys(A.geo.SHOP_GEO).forEach((id) => {
      const g = A.geo.SHOP_GEO[id];
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'map-shop-pin';
      el.setAttribute('data-shop-id', id);
      el.innerHTML =
        '<div class="pin-halo"></div>' +
        '<div class="pin-card">' +
          '<div class="pin-top"><span class="pin-bulb"></span><span class="pin-name"></span></div>' +
          '<div class="pin-meta"></div>' +
        '</div>' +
        '<div class="pin-stem"></div>';
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (onSelectShop) onSelectShop(id);
      });
      const m = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([g.lng, g.lat])
        .addTo(map);
      storeMarkers[id] = { marker: m, el };
    });

    // 서울 확산 구역 라벨 마커 (줌 아웃 / 타 상권 이동 시 보임)
    A.geo.EXPANSION_ZONES.filter((z) => z.id !== 'seongsu').forEach((z) => {
      const el = document.createElement('div');
      el.className = 'map-zone-pin is-' + z.status;
      el.innerHTML = '<span class="z-dot" style="background:' + z.color + '"></span><span>' + z.name.split(' ')[0] + ' · 후보 5곳</span>';
      const m = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat(z.center)
        .addTo(map);
      zoneMarkers.push(m);
    });
  }

  function updateScene(cfg) {
    lastRender = cfg;
    if (!ready || !map) return;

    const { shops, counts, openIds, offMap, selectedId, activeSpot, previewLit, phase } = cfg;
    const openSet = new Set(openIds || []);
    const trades = A.suggest.TRADES;

    // 1. 각 가게 마커 상태 갱신
    const glowFeatures = [];
    const litCoords = [];

    shops.forEach((s) => {
      const g = A.geo.SHOP_GEO[s.id];
      const entry = storeMarkers[s.id];
      if (!g || !entry) return;
      const c = counts[s.id] || 0;
      const isLit = previewLit !== null ? previewLit && openSet.has(s.id) : openSet.has(s.id);
      const isOff = offMap && offMap[s.id];
      const isSelected = selectedId === s.id;
      const isMine = s.mine === true;

      const el = entry.el;
      el.classList.toggle('is-lit', isLit);
      el.classList.toggle('is-dim', !isLit);
      el.classList.toggle('is-selected', isSelected);
      el.classList.toggle('is-mine', isMine);

      const tradeInfo = trades[s.trade] || { name: '가게', icon: '🏪' };
      el.querySelector('.pin-name').textContent = tradeInfo.name + ' ' + s.id + (isMine ? ' (내 가게)' : '');

      let metaText = c + '/' + s.m + '건';
      if (phase === 'intro') {
        metaText = isLit ? '23:30 점등' : '21:00 마감';
      } else if (phase === 'result' || phase === 'report') {
        metaText = isLit ? '✨ 23:30 점등' : (isOff ? A.alley.shortReason(isOff) : '미점등');
      } else {
        metaText = c >= s.m ? ('약속 충족 ' + c + '/' + s.m) : ('약속 ' + c + '/' + s.m + '건');
      }
      el.querySelector('.pin-meta').textContent = metaText;
      el.setAttribute('aria-label', tradeInfo.name + ' ' + s.id + ', ' + metaText);

      glowFeatures.push({
        type: 'Feature',
        properties: { id: s.id, lit: isLit },
        geometry: { type: 'Point', coordinates: [g.lng, g.lat] }
      });
      if (isLit) litCoords.push([g.lng, g.lat]);
    });

    // 2. 점등 광원 & 황금 골목 연결선 갱신
    const glowSrc = map.getSource('alley-glow');
    if (glowSrc) glowSrc.setData({ type: 'FeatureCollection', features: glowFeatures });

    const corridorSrc = map.getSource('alley-corridor');
    if (corridorSrc) {
      if (litCoords.length >= 2) {
        // 서쪽에서 동쪽으로 이어지는 골목 빛줄기
        const sorted = litCoords.slice().sort((a, b) => a[0] - b[0]);
        corridorSrc.setData({
          type: 'FeatureCollection',
          features: [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: sorted } }]
        });
      } else {
        corridorSrc.setData(emptyFC());
      }
    }

    // 3. QR 파트너 식당 강조 & 도보 연결선
    ['r1', 'r2'].forEach((id) => {
      if (spotMarkers[id]) {
        spotMarkers[id].el.classList.toggle('is-active', activeSpot === id);
      }
    });

    const walkSrc = map.getSource('walk-line');
    if (walkSrc) {
      const sp = A.geo.SPOTS_GEO[activeSpot];
      const sh = selectedId ? A.geo.SHOP_GEO[selectedId] : null;
      if (sp && sp.lng && sh && (phase === 'pledge' || phase === 'result')) {
        walkSrc.setData({
          type: 'FeatureCollection',
          features: [{
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates: [[sp.lng, sp.lat], [sh.lng, sh.lat]] }
          }]
        });
      } else {
        walkSrc.setData(emptyFC());
      }
    }
  }

  function focusShop(shopId) {
    if (!ready || !map || !A.geo.SHOP_GEO[shopId]) return;
    const g = A.geo.SHOP_GEO[shopId];
    activeZone = 'seongsu';
    map.easeTo({ center: [g.lng, g.lat], zoom: 16.6, pitch: 46, padding: getMapPadding(), duration: 650 });
  }

  function resetSeongsu() {
    if (!ready || !map) return;
    activeZone = 'seongsu';
    const V = A.geo.SEONGSU_VIEW;
    map.flyTo({ center: V.center, zoom: V.zoom, pitch: V.pitch, bearing: V.bearing, padding: getMapPadding(), duration: 900, essential: true });
  }

  function flyToZone(zoneId) {
    if (!ready || !map) return;
    const z = A.geo.EXPANSION_ZONES.find((item) => item.id === zoneId);
    if (!z) return;
    activeZone = zoneId;
    map.flyTo({ center: z.center, zoom: z.zoom, pitch: z.pitch, bearing: z.bearing, padding: getMapPadding(), duration: 1300, essential: true });
  }

  function flySeoulOverview() {
    if (!ready || !map) return;
    activeZone = 'seoul';
    map.flyTo({ center: [126.995, 37.562], zoom: 11.4, pitch: 35, bearing: 0, padding: getMapPadding(), duration: 1300, essential: true });
  }

  function resize() {
    if (map) {
      map.resize();
      if (ready) map.setPadding(getMapPadding());
    }
  }

  A.mapView = { init, updateScene, focusShop, resetSeongsu, flyToZone, flySeoulOverview, resize, getZone: () => activeZone };
})(globalThis.Alley = globalThis.Alley || {});
