// ===================== CONFIG =====================
const GEOJSON_FILE = 'Data_Fukuoka.geojson';
const CENTER = [33.59, 130.40];
const ZOOM = 12;

// Map layerId -> groupId
const layerGroupMap = {};

// Layer colors & weights
const HIGHWAY_STYLE = {
  motorway:      { color:'#ef4444', weight:4, opacity:.9 },
  motorway_link: { color:'#ef4444', weight:2.5, opacity:.8 },
  trunk:         { color:'#f97316', weight:3.5, opacity:.9 },
  trunk_link:    { color:'#f97316', weight:2, opacity:.8 },
  primary:       { color:'#f59e0b', weight:3, opacity:.9 },
  primary_link:  { color:'#f59e0b', weight:2, opacity:.8 },
  secondary:     { color:'#eab308', weight:2.5, opacity:.85 },
  secondary_link:{ color:'#eab308', weight:1.5, opacity:.8 },
  tertiary:      { color:'#84cc16', weight:2, opacity:.8 },
  tertiary_link: { color:'#84cc16', weight:1.5, opacity:.75 },
  residential:   { color:'#3b82f6', weight:1.5, opacity:.7 },
  unclassified:  { color:'#6366f1', weight:1.2, opacity:.65 },
  service:       { color:'#8b5cf6', weight:1, opacity:.6 },
  footway:       { color:'#a78bfa', weight:1, opacity:.55, dashArray:'4,3' },
  path:          { color:'#c4b5fd', weight:1, opacity:.5, dashArray:'3,4' },
  pedestrian:    { color:'#818cf8', weight:1.2, opacity:.6 },
  cycleway:      { color:'#34d399', weight:1.2, opacity:.7, dashArray:'6,3' },
  track:         { color:'#6ee7b7', weight:1, opacity:.55, dashArray:'5,4' },
  steps:         { color:'#93c5fd', weight:1, opacity:.6, dashArray:'2,3' },
  busway:        { color:'#fbbf24', weight:2, opacity:.8, dashArray:'8,4' },
  living_street: { color:'#60a5fa', weight:1.2, opacity:.65 },
  road:          { color:'#94a3b8', weight:1, opacity:.6 },
  construction:  { color:'#fb923c', weight:1.5, opacity:.6, dashArray:'6,6' },
};

const RAILWAY_STYLE = {
  rail:     { color:'#06b6d4', weight:2.5, opacity:.9 },
  subway:   { color:'#10b981', weight:2, opacity:.9 },
  monorail: { color:'#f472b6', weight:2, opacity:.9 },
  abandoned:{ color:'#6b7280', weight:1, opacity:.5, dashArray:'6,4' },
  razed:    { color:'#4b5563', weight:1, opacity:.4, dashArray:'4,6' },
  disused:  { color:'#6b7280', weight:1, opacity:.45, dashArray:'5,5' },
};

const AEROWAY_STYLE = {
  runway:           { color:'#f59e0b', weight:6, opacity:.85 },
  taxiway:          { color:'#fcd34d', weight:3, opacity:.8 },
  parking_position: { color:'#fde68a', weight:1.5, opacity:.7 },
  apron:            { color:'rgba(253,230,138,.3)', fillOpacity:.3, weight:1 },
};

// ===================== STATE =====================
let map, currentBasemap;
const layers = {};
const layerGroups = {};
const layerVisible = {};
let allFeatures = [];
let totalVisible = 0;

// ===================== INIT MAP =====================
map = L.map('map', {
  center: CENTER, zoom: ZOOM,
  zoomControl: true,
  renderer: L.canvas({ tolerance: 3 })
});
map.zoomControl.setPosition('bottomleft');

const basemaps = {
  dark: L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution:'&copy; OpenStreetMap &copy; CARTO', subdomains:'abcd', maxZoom:20
  }),
  osm: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution:'&copy; OpenStreetMap contributors', maxZoom:19
  }),
  satellite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution:'Tiles &copy; Esri', maxZoom:20
  }),
};
basemaps.dark.addTo(map);
currentBasemap = 'dark';

// ===================== LAYER DEFINITIONS =====================
const LAYER_DEFS = [
  {
    id:'motorways', name:'Motorways / Trunks', color:'#ef4444', group:'roads',
    filter: f => ['motorway','motorway_link','trunk','trunk_link'].includes(f.properties.highway),
    style: f => HIGHWAY_STYLE[f.properties.highway] || {color:'#ef4444',weight:2}
  },
  {
    id:'primary', name:'Primary Roads', color:'#f59e0b', group:'roads',
    filter: f => ['primary','primary_link'].includes(f.properties.highway),
    style: f => HIGHWAY_STYLE[f.properties.highway] || {color:'#f59e0b',weight:2}
  },
  {
    id:'secondary', name:'Secondary Roads', color:'#eab308', group:'roads',
    filter: f => ['secondary','secondary_link','tertiary','tertiary_link'].includes(f.properties.highway),
    style: f => HIGHWAY_STYLE[f.properties.highway] || {color:'#eab308',weight:1.5}
  },
  {
    id:'residential', name:'Residential / Unclassified', color:'#3b82f6', group:'roads',
    filter: f => ['residential','unclassified','living_street'].includes(f.properties.highway),
    style: f => HIGHWAY_STYLE[f.properties.highway] || {color:'#3b82f6',weight:1.2}
  },
  {
    id:'service', name:'Service Roads', color:'#8b5cf6', group:'roads',
    filter: f => ['service','road','busway'].includes(f.properties.highway),
    style: f => HIGHWAY_STYLE[f.properties.highway] || {color:'#8b5cf6',weight:1}
  },
  {
    id:'pedestrian', name:'Footways / Pedestrian', color:'#a78bfa', group:'roads',
    filter: f => ['footway','pedestrian','path','steps','corridor'].includes(f.properties.highway),
    style: f => HIGHWAY_STYLE[f.properties.highway] || {color:'#a78bfa',weight:1}
  },
  {
    id:'cycleway', name:'Cycleways / Tracks', color:'#34d399', group:'roads',
    filter: f => ['cycleway','track'].includes(f.properties.highway),
    style: f => HIGHWAY_STYLE[f.properties.highway] || {color:'#34d399',weight:1}
  },
  {
    id:'rail', name:'Railway Lines', color:'#06b6d4', group:'railway',
    filter: f => f.properties.railway && ['rail','subway','monorail','abandoned','razed','disused'].includes(f.properties.railway),
    style: f => RAILWAY_STYLE[f.properties.railway] || {color:'#06b6d4',weight:2}
  },
  {
    id:'aeroway_lines', name:'Aeroway (Taxiway / Runway)', color:'#f59e0b', group:'airport',
    filter: f => f.properties.aeroway && ['runway','taxiway','parking_position'].includes(f.properties.aeroway) && f.geometry && f.geometry.type !== 'Point',
    style: f => AEROWAY_STYLE[f.properties.aeroway] || {color:'#f59e0b',weight:2}
  },
  {
    id:'aeroway_poly', name:'Aeroway Areas (Apron)', color:'rgba(253,230,138,0.4)', group:'airport',
    filter: f => f.properties.aeroway && ['apron'].includes(f.properties.aeroway),
    style: () => ({color:'#fde68a',weight:1,fillColor:'#fde68a',fillOpacity:.2,opacity:.7})
  },
];

// Point layer defs (use marker clusters)
const POINT_LAYER_DEFS = [
  {
    id:'bus_stops', name:'Bus Stops', color:'#f59e0b', icon:'🚌', group:'transport',
    filter: f => f.properties.highway === 'bus_stop' || f.properties.amenity === 'bus_station',
  },
  {
    id:'rail_stations', name:'Rail / Subway Stations', color:'#06b6d4', icon:'🚉', group:'railway',
    filter: f => (f.properties.railway === 'station') || (f.properties.building === 'train_station'),
  },
  {
    id:'ferry', name:'Ferry Terminals', color:'#8b5cf6', icon:'⛴️', group:'transport',
    filter: f => f.properties.amenity === 'ferry_terminal',
  },
  {
    id:'airport_pts', name:'Airport Points (Gates / Helipads)', color:'#f59e0b', icon:'✈️', group:'airport',
    filter: f => f.properties.aeroway && ['gate','helipad','heliport','terminal','navigationaid'].includes(f.properties.aeroway),
  },
  {
    id:'pt_platforms', name:'Transit Platforms', color:'#10b981', icon:'🚏', group:'transport',
    filter: f => f.properties.public_transport === 'platform' || f.properties.public_transport === 'stop_position',
  },
  {
    id:'subway_entrance', name:'Subway Entrances', color:'#10b981', icon:'🚇', group:'railway',
    filter: f => f.properties.railway === 'subway_entrance' || f.properties.railway === 'train_station_entrance',
  },
];

// Group meta
const GROUP_META = {
  roads:     { name:'Road Network', icon:'🛣️', color:'#3b82f6' },
  railway:   { name:'Rail Network', icon:'🚂', color:'#06b6d4' },
  airport:   { name:'Airport', icon:'✈️', color:'#f59e0b' },
  transport: { name:'Public Transport', icon:'🚌', color:'#10b981' },
};

// ===================== BUILD LAYERS =====================
function setLoadStatus(msg, pct) {
  document.getElementById('load-status').textContent = msg;
  document.getElementById('load-bar').style.width = pct + '%';
}

function buildPopup(props, geomType) {
  const skip = new Set(['osm_id','osm_type','@id','source','created_by']);
  let rows = '';
  const priority = ['name','highway','railway','aeroway','public_transport','amenity','building','surface','ref','operator','network'];
  const shown = new Set();
  [...priority, ...Object.keys(props)].forEach(k => {
    if (shown.has(k) || skip.has(k) || props[k] == null || props[k] === '') return;
    shown.add(k);
    rows += `<div class="popup-row"><span class="popup-key">${k}</span><span class="popup-val">${props[k]}</span></div>`;
  });
  const title = props.name || props.highway || props.railway || props.aeroway || props.amenity || 'Feature';
  return `<div class="popup-content"><div class="popup-title">${title}</div>${rows}</div>`;
}

function makeIcon(icon, color) {
  return L.divIcon({
    html: `<div style="background:${color};border:2px solid rgba(255,255,255,.3);border-radius:50%;width:24px;height:24px;display:flex;align-items:center;justify-content:center;font-size:12px;box-shadow:0 2px 8px rgba(0,0,0,.5)">${icon}</div>`,
    className:'', iconSize:[24,24], iconAnchor:[12,12]
  });
}

async function loadAndBuild() {
  setLoadStatus('Fetching GeoJSON data…', 10);
  let data;
  try {
    const resp = await fetch(GEOJSON_FILE);
    setLoadStatus('Parsing data…', 40);
    data = await resp.json();
  } catch(e) {
    setLoadStatus('❌ Error loading data. Run via HTTP server.', 0);
    return;
  }

  allFeatures = data.features;
  setLoadStatus(`Processing ${allFeatures.length.toLocaleString()} features…`, 55);

  // Update stats
  document.getElementById('s-total').textContent = allFeatures.length.toLocaleString();

  // Build line layers
  let roadCount = 0, railCount = 0;
  setLoadStatus('Building road layers…', 60);

  for (const def of LAYER_DEFS) {
    const filtered = allFeatures.filter(def.filter);
    if (def.group === 'roads') roadCount += filtered.length;
    if (def.group === 'railway') railCount += filtered.length;

    const gl = L.geoJSON({ type:'FeatureCollection', features: filtered }, {
      style: def.style,
      onEachFeature: (f, layer) => {
        layer.bindPopup(() => buildPopup(f.properties, f.geometry?.type), { maxWidth:280 });
      }
    });
    layers[def.id] = gl;
    layerGroupMap[def.id] = def.group;
    layerVisible[def.id] = true;
    if (!layerGroups[def.group]) layerGroups[def.group] = L.layerGroup();
    gl.addTo(layerGroups[def.group]);
  }

  setLoadStatus('Building point layers…', 75);

  // Build point layers (clustered)
  for (const def of POINT_LAYER_DEFS) {
    const filtered = allFeatures.filter(f => f.geometry && f.geometry.type === 'Point' && def.filter(f));
    const cluster = L.markerClusterGroup({
      maxClusterRadius: 40,
      iconCreateFunction: (c) => L.divIcon({
        html:`<div style="background:${def.color};color:#fff;border-radius:50%;width:30px;height:30px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:.8rem;border:2px solid rgba(255,255,255,.4);box-shadow:0 2px 8px rgba(0,0,0,.4)">${c.getChildCount()}</div>`,
        className:'', iconSize:[30,30]
      })
    });
    const icon = makeIcon(def.icon, def.color);
    filtered.forEach(f => {
      const [lng, lat] = f.geometry.coordinates;
      const m = L.marker([lat, lng], { icon });
      m.bindPopup(() => buildPopup(f.properties, 'Point'), { maxWidth:280 });
      cluster.addLayer(m);
    });
    layers[def.id] = cluster;
    layerGroupMap[def.id] = def.group;
    layerVisible[def.id] = true;
    if (!layerGroups[def.group]) layerGroups[def.group] = L.layerGroup();
    cluster.addTo(layerGroups[def.group]);
  }

  document.getElementById('s-roads').textContent = roadCount.toLocaleString();
  document.getElementById('s-rail').textContent = railCount.toLocaleString();

  setLoadStatus('Adding to map…', 88);
  Object.values(layerGroups).forEach(lg => lg.addTo(map));
  updateVisibleCount();

  setLoadStatus('Building UI…', 94);
  buildLayerUI();

  setLoadStatus('Done!', 100);
  setTimeout(() => {
    document.getElementById('loading').style.opacity = '0';
    document.getElementById('loading').style.transition = 'opacity .5s';
    setTimeout(() => document.getElementById('loading').style.display = 'none', 500);
  }, 400);
}

// ===================== LAYER UI =====================
const groupDefs = {}; // store which layer ids belong to which group

function buildLayerUI() {
  const container = document.getElementById('layer-controls');
  const allDefs = [...LAYER_DEFS, ...POINT_LAYER_DEFS];

  // Group by group id
  const grouped = {};
  allDefs.forEach(def => {
    if (!grouped[def.group]) grouped[def.group] = [];
    grouped[def.group].push(def);
  });

  Object.entries(GROUP_META).forEach(([gid, gmeta]) => {
    const defs = grouped[gid] || [];
    groupDefs[gid] = defs.map(d => d.id);
    const wrap = document.createElement('div');
    wrap.className = 'layer-group';
    wrap.id = 'lg-' + gid;

    const hdr = document.createElement('div');
    hdr.className = 'lg-header';
    hdr.innerHTML = `
      <div class="lg-dot" style="background:${gmeta.color}"></div>
      <span class="lg-name">${gmeta.icon} ${gmeta.name}</span>
      <span class="lg-count">${defs.length}</span>
      <button class="lg-toggle-all" id="tgl-all-${gid}" onclick="event.stopPropagation();toggleGroupLayers('${gid}')" title="Toggle all layers in this group">All</button>
      <span class="lg-arrow" id="arrow-${gid}">▼</span>
    `;
    hdr.onclick = () => toggleGroup(gid);
    wrap.appendChild(hdr);

    const body = document.createElement('div');
    body.className = 'lg-body';
    body.id = 'lgb-' + gid;

    defs.forEach(def => {
      const item = document.createElement('div');
      item.className = 'layer-item';
      item.id = 'li-' + def.id;
      const cnt = layers[def.id] ? (layers[def.id].getLayers ? layers[def.id].getLayers().length : '?') : 0;
      item.innerHTML = `
        <div class="layer-color" style="background:${def.color}"></div>
        <span class="layer-label">${def.name}</span>
        <span class="layer-cnt">${cnt.toLocaleString()}</span>
        <label class="toggle"><input type="checkbox" id="chk-${def.id}" checked onchange="toggleLayer('${def.id}',this.checked)"><span class="toggle-slider"></span></label>
      `;
      body.appendChild(item);
    });

    wrap.appendChild(body);
    container.appendChild(wrap);
  });
}

const groupOpen = {};
function toggleGroup(gid) {
  const body = document.getElementById('lgb-' + gid);
  const arrow = document.getElementById('arrow-' + gid);
  if (groupOpen[gid] === false) {
    body.style.display = '';
    arrow.textContent = '▼';
    groupOpen[gid] = true;
  } else {
    body.style.display = 'none';
    arrow.textContent = '▶';
    groupOpen[gid] = false;
  }
}

function toggleLayer(id, visible) {
  layerVisible[id] = visible;
  const gid = layerGroupMap[id];
  if (visible) {
    if (gid && layerGroups[gid] && layers[id]) {
      layerGroups[gid].addLayer(layers[id]);
    }
  } else {
    if (layers[id]) {
      if (gid && layerGroups[gid]) layerGroups[gid].removeLayer(layers[id]);
      if (map.hasLayer(layers[id])) map.removeLayer(layers[id]);
    }
  }
  updateVisibleCount();
  updateGroupToggleBtn(gid);
}

function toggleGroupLayers(gid) {
  const ids = groupDefs[gid] || [];
  // Check if all are currently ON
  const allOn = ids.every(id => layerVisible[id]);
  const newState = !allOn;
  ids.forEach(id => {
    toggleLayer(id, newState);
    const chk = document.getElementById('chk-' + id);
    if (chk) chk.checked = newState;
  });
  updateGroupToggleBtn(gid);
}

function updateGroupToggleBtn(gid) {
  if (!gid || !groupDefs[gid]) return;
  const ids = groupDefs[gid];
  const allOff = ids.every(id => !layerVisible[id]);
  const btn = document.getElementById('tgl-all-' + gid);
  if (btn) {
    btn.classList.toggle('all-off', allOff);
    btn.textContent = allOff ? 'Off' : 'All';
  }
}

function updateVisibleCount() {
  let vis = 0;
  Object.entries(layerVisible).forEach(([id, v]) => {
    if (v && layers[id]) {
      try {
        if (layers[id].getLayers) vis += layers[id].getLayers().length;
      } catch(e){}
    }
  });
  document.getElementById('s-visible').textContent = vis.toLocaleString();
  document.getElementById('feat-badge').textContent = vis.toLocaleString() + ' features visible';
}

// ===================== BASEMAP SWITCH =====================
function switchBasemap(id, el) {
  document.querySelectorAll('.bm-btn').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  map.removeLayer(basemaps[currentBasemap]);
  basemaps[id].addTo(map);
  map.attributionControl.setPrefix('');
  currentBasemap = id;
}

// ===================== SIDEBAR TOGGLE =====================
function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  const btn = document.getElementById('toggle-sb');
  sb.classList.toggle('collapsed');
  btn.textContent = sb.classList.contains('collapsed') ? '▶' : '◀';
  btn.style.left = sb.classList.contains('collapsed') ? '0' : '300px';
}

// ===================== SEARCH =====================
function filterSearch(val) {
  const v = val.toLowerCase();
  document.querySelectorAll('.layer-item').forEach(el => {
    const label = el.querySelector('.layer-label')?.textContent.toLowerCase() || '';
    el.style.display = (!v || label.includes(v)) ? '' : 'none';
  });
}

// ===================== UTILITIES =====================
function resetView() { map.setView(CENTER, ZOOM); }
function toggleFullscreen() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen();
  else document.exitFullscreen();
}

// ===================== MEASURE TOOL =====================
let measureActive = false;
let measurePoints = [];
let measureMarkers = [];
let measureLine = null;

function toggleMeasure() {
  measureActive = !measureActive;
  const btn = document.getElementById('btn-measure');
  const badge = document.getElementById('measure-badge');
  btn.classList.toggle('active', measureActive);
  if (measureActive) {
    // Deactivate spatial query if active
    if (sqActive) toggleSpatialQuery();
    badge.style.display = 'flex';
    document.getElementById('measure-text').textContent = '📏 Click on the map to add points';
    map.getContainer().style.cursor = 'crosshair';
  } else {
    clearMeasure();
    badge.style.display = 'none';
    map.getContainer().style.cursor = '';
  }
}

function clearMeasure() {
  measurePoints = [];
  measureMarkers.forEach(m => map.removeLayer(m));
  measureMarkers = [];
  if (measureLine) { map.removeLayer(measureLine); measureLine = null; }
  document.getElementById('measure-text').textContent = '📏 Click on the map to add points';
}

function formatDist(m) {
  return m >= 1000 ? (m / 1000).toFixed(2) + ' km' : m.toFixed(0) + ' m';
}

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = x => x * Math.PI / 180;
  const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

map.on('click', function(e) {
  if (!measureActive || sqActive) return;
  const ll = e.latlng;
  measurePoints.push(ll);

  const marker = L.circleMarker(ll, {
    radius: 5, color: '#06b6d4', fillColor: '#06b6d4', fillOpacity: 1, weight: 2
  }).addTo(map);
  measureMarkers.push(marker);

  if (measureLine) map.removeLayer(measureLine);
  if (measurePoints.length > 1) {
    measureLine = L.polyline(measurePoints, {
      color: '#06b6d4', weight: 3, opacity: .85, dashArray: '8,6'
    }).addTo(map);
    let total = 0;
    for (let i = 1; i < measurePoints.length; i++) {
      total += haversine(
        measurePoints[i-1].lat, measurePoints[i-1].lng,
        measurePoints[i].lat, measurePoints[i].lng
      );
    }
    document.getElementById('measure-text').textContent =
      '📏 Total: ' + formatDist(total) + '  (' + measurePoints.length + ' pts)';
  }
});

// ===================== ANALYTICS PANEL =====================
let analyticsOpen = false;
let analyticsBuilt = false;

function toggleAnalytics() {
  analyticsOpen = !analyticsOpen;
  const panel = document.getElementById('analytics-panel');
  const btn = document.getElementById('btn-analytics');
  panel.classList.toggle('open', analyticsOpen);
  btn.classList.toggle('active', analyticsOpen);
  if (analyticsOpen && !analyticsBuilt) buildAnalytics();
}

function buildAnalytics() {
  analyticsBuilt = true;
  const body = document.getElementById('an-body');
  if (!allFeatures.length) { body.innerHTML = '<div style="color:var(--muted);padding:20px;text-align:center">No data loaded</div>'; return; }

  // Count highways
  const hwCounts = {};
  let totalRoads = 0, totalRail = 0, totalAero = 0, totalPt = 0;
  allFeatures.forEach(f => {
    const p = f.properties;
    if (p.highway) { hwCounts[p.highway] = (hwCounts[p.highway]||0) + 1; totalRoads++; }
    if (p.railway) totalRail++;
    if (p.aeroway) totalAero++;
    if (p.public_transport || p.amenity === 'bus_station' || p.amenity === 'ferry_terminal') totalPt++;
  });

  // Count railways
  const rlCounts = {};
  allFeatures.forEach(f => {
    if (f.properties.railway) rlCounts[f.properties.railway] = (rlCounts[f.properties.railway]||0) + 1;
  });

  // Sort by count desc
  const hwSorted = Object.entries(hwCounts).sort((a,b) => b[1]-a[1]);
  const rlSorted = Object.entries(rlCounts).sort((a,b) => b[1]-a[1]);
  const hwMax = hwSorted.length ? hwSorted[0][1] : 1;
  const rlMax = rlSorted.length ? rlSorted[0][1] : 1;

  const colors = ['#06b6d4','#3b82f6','#8b5cf6','#f59e0b','#ef4444','#10b981','#f97316','#ec4899','#84cc16','#6366f1'];

  let html = '';

  // Summary cards
  html += '<div class="an-section">';
  html += '<div class="an-section-title">Overview</div>';
  html += '<div class="an-stat-grid">';
  html += `<div class="an-stat-card"><div class="an-stat-val">${allFeatures.length.toLocaleString()}</div><div class="an-stat-lbl">Total Features</div></div>`;
  html += `<div class="an-stat-card"><div class="an-stat-val">${totalRoads.toLocaleString()}</div><div class="an-stat-lbl">Road Features</div></div>`;
  html += `<div class="an-stat-card"><div class="an-stat-val">${totalRail.toLocaleString()}</div><div class="an-stat-lbl">Rail Features</div></div>`;
  html += `<div class="an-stat-card"><div class="an-stat-val">${totalAero.toLocaleString()}</div><div class="an-stat-lbl">Aeroway Features</div></div>`;
  html += '</div></div>';

  // Highway breakdown
  html += '<div class="an-section">';
  html += '<div class="an-section-title">Highway Types</div>';
  hwSorted.slice(0, 15).forEach(([type, count], i) => {
    const pct = (count / hwMax * 100).toFixed(1);
    const c = colors[i % colors.length];
    html += `<div class="an-row">
      <div class="an-label" title="${type}">${type}</div>
      <div class="an-bar-wrap"><div class="an-bar" style="width:0%;background:${c}" data-w="${pct}%"></div></div>
      <div class="an-count">${count.toLocaleString()}</div>
    </div>`;
  });
  html += '</div>';

  // Railway breakdown
  if (rlSorted.length) {
    html += '<div class="an-section">';
    html += '<div class="an-section-title">Railway Types</div>';
    rlSorted.forEach(([type, count], i) => {
      const pct = (count / rlMax * 100).toFixed(1);
      const c = colors[(i + 3) % colors.length];
      html += `<div class="an-row">
        <div class="an-label" title="${type}">${type}</div>
        <div class="an-bar-wrap"><div class="an-bar" style="width:0%;background:${c}" data-w="${pct}%"></div></div>
        <div class="an-count">${count.toLocaleString()}</div>
      </div>`;
    });
    html += '</div>';
  }

  body.innerHTML = html;

  // Animate bars
  requestAnimationFrame(() => {
    setTimeout(() => {
      body.querySelectorAll('.an-bar').forEach(bar => {
        bar.style.width = bar.dataset.w;
      });
    }, 50);
  });
}

// ===================== COORDINATE TRACKER =====================
let lastCoordLat = null, lastCoordLng = null;

map.on('mousemove', function(e) {
  lastCoordLat = e.latlng.lat;
  lastCoordLng = e.latlng.lng;
  document.getElementById('coord-lat').textContent = lastCoordLat.toFixed(6);
  document.getElementById('coord-lng').textContent = lastCoordLng.toFixed(6);
});

map.on('zoomend', function() {
  document.getElementById('coord-zoom').textContent = map.getZoom();
});

map.on('load moveend', function() {
  document.getElementById('coord-zoom').textContent = map.getZoom();
});

// Set initial zoom
document.getElementById('coord-zoom').textContent = map.getZoom();

function copyCoords() {
  if (lastCoordLat == null) return;
  const text = `${lastCoordLat.toFixed(6)}, ${lastCoordLng.toFixed(6)}`;
  navigator.clipboard.writeText(text).then(() => {
    showToast('✓ Copied: ' + text);
  }).catch(() => {
    // fallback
    showToast('✓ ' + text);
  });
}

function showToast(msg) {
  const toast = document.getElementById('copy-toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 1800);
}

// ===================== SPATIAL QUERY =====================
let sqActive = false;
let sqRadius = 500;
let sqCircle = null;
let sqMarker = null;
let sqResultMarkers = [];

function toggleSpatialQuery() {
  sqActive = !sqActive;
  const panel = document.getElementById('sq-panel');
  const btn = document.getElementById('btn-spatial');
  const badge = document.getElementById('sq-badge');
  panel.classList.toggle('open', sqActive);
  btn.classList.toggle('active', sqActive);

  // Close analytics if open (they share the same side)
  if (sqActive && analyticsOpen) toggleAnalytics();
  // Deactivate measure if active
  if (sqActive && measureActive) toggleMeasure();

  if (sqActive) {
    badge.style.display = 'flex';
    map.getContainer().style.cursor = 'crosshair';
  } else {
    badge.style.display = 'none';
    map.getContainer().style.cursor = '';
    clearSpatialQuery();
  }
}

function updateSqRadius(val) {
  sqRadius = parseInt(val);
  const label = sqRadius >= 1000 ? (sqRadius/1000).toFixed(1) + 'km' : sqRadius + 'm';
  document.getElementById('sq-radius-val').textContent = label;
  // Re-run query if there's an active point
  if (sqCircle) {
    const center = sqCircle.getLatLng();
    sqCircle.setRadius(sqRadius);
    runSpatialQuery(center);
  }
}

function clearSpatialQuery() {
  if (sqCircle) { map.removeLayer(sqCircle); sqCircle = null; }
  if (sqMarker) { map.removeLayer(sqMarker); sqMarker = null; }
  sqResultMarkers.forEach(m => map.removeLayer(m));
  sqResultMarkers = [];
  document.getElementById('sq-body').innerHTML = '<div class="sq-empty">👆 Click on the map to start a spatial query</div>';
  document.getElementById('sq-stats').style.display = 'none';
  document.getElementById('sq-badge-text').textContent = '🔍 Click on the map to query';
}

function getFeatureCenter(f) {
  const g = f.geometry;
  if (!g) return null;
  if (g.type === 'Point') return { lat: g.coordinates[1], lng: g.coordinates[0] };
  if (g.type === 'LineString') {
    const mid = g.coordinates[Math.floor(g.coordinates.length / 2)];
    return { lat: mid[1], lng: mid[0] };
  }
  if (g.type === 'MultiLineString') {
    const line = g.coordinates[0];
    if (!line || !line.length) return null;
    const mid = line[Math.floor(line.length / 2)];
    return { lat: mid[1], lng: mid[0] };
  }
  if (g.type === 'Polygon') {
    const ring = g.coordinates[0];
    if (!ring || !ring.length) return null;
    let latS = 0, lngS = 0;
    ring.forEach(c => { latS += c[1]; lngS += c[0]; });
    return { lat: latS / ring.length, lng: lngS / ring.length };
  }
  if (g.type === 'MultiPolygon') {
    const ring = g.coordinates[0]?.[0];
    if (!ring || !ring.length) return null;
    let latS = 0, lngS = 0;
    ring.forEach(c => { latS += c[1]; lngS += c[0]; });
    return { lat: latS / ring.length, lng: lngS / ring.length };
  }
  return null;
}

function getFeatureType(f) {
  const p = f.properties;
  if (p.railway === 'station' || p.building === 'train_station') return { type: 'Rail Station', icon: '🚉', color: '#06b6d4' };
  if (p.railway === 'subway_entrance') return { type: 'Subway Entrance', icon: '🚇', color: '#10b981' };
  if (p.railway) return { type: 'Railway (' + p.railway + ')', icon: '🛤️', color: '#06b6d4' };
  if (p.highway === 'bus_stop' || p.amenity === 'bus_station') return { type: 'Bus Stop', icon: '🚌', color: '#f59e0b' };
  if (p.amenity === 'ferry_terminal') return { type: 'Ferry Terminal', icon: '⛴️', color: '#8b5cf6' };
  if (p.aeroway) return { type: 'Aeroway (' + p.aeroway + ')', icon: '✈️', color: '#f59e0b' };
  if (p.public_transport) return { type: 'Transit (' + p.public_transport + ')', icon: '🚏', color: '#10b981' };
  if (p.highway) return { type: 'Road (' + p.highway + ')', icon: '🛣️', color: '#3b82f6' };
  return { type: 'Other', icon: '📍', color: '#94a3b8' };
}

function runSpatialQuery(center) {
  // Clear old result markers
  sqResultMarkers.forEach(m => map.removeLayer(m));
  sqResultMarkers = [];

  const results = [];
  allFeatures.forEach(f => {
    const c = getFeatureCenter(f);
    if (!c) return;
    const dist = haversine(center.lat, center.lng, c.lat, c.lng);
    if (dist <= sqRadius) {
      const typeInfo = getFeatureType(f);
      const name = f.properties.name || f.properties.highway || f.properties.railway || f.properties.aeroway || f.properties.amenity || 'Unnamed';
      results.push({ feature: f, dist, center: c, name, ...typeInfo });
    }
  });

  // Sort by distance
  results.sort((a, b) => a.dist - b.dist);

  // Update stats
  document.getElementById('sq-stats').style.display = 'grid';
  document.getElementById('sq-total').textContent = results.length.toLocaleString();
  document.getElementById('sq-nearest').textContent = results.length ? formatDist(results[0].dist) : '—';
  const typeSet = new Set(results.map(r => r.type));
  document.getElementById('sq-types').textContent = typeSet.size;

  // Update badge
  document.getElementById('sq-badge-text').textContent = '🔍 ' + results.length + ' features found within ' + (sqRadius >= 1000 ? (sqRadius/1000).toFixed(1)+'km' : sqRadius+'m');

  // Group by type
  const grouped = {};
  results.forEach(r => {
    if (!grouped[r.type]) grouped[r.type] = { items: [], icon: r.icon, color: r.color };
    grouped[r.type].items.push(r);
  });

  // Render
  const body = document.getElementById('sq-body');
  if (!results.length) {
    body.innerHTML = '<div class="sq-empty">No features found within this radius.<br><span style="font-size:.65rem;color:var(--muted)">Try increasing the radius or clicking a different area.</span></div>';
    return;
  }

  let html = '';
  Object.entries(grouped).forEach(([type, data]) => {
    html += `<div class="sq-group">`;
    html += `<div class="sq-group-title">${data.icon} ${type} <span class="sq-group-count">${data.items.length}</span></div>`;
    data.items.slice(0, 20).forEach((r, i) => {
      const distStr = formatDist(r.dist);
      html += `<div class="sq-result" onclick="flyToResult(${r.center.lat},${r.center.lng})" title="${r.name}">
        <div class="sq-result-icon" style="background:${r.color}22;color:${r.color}">${data.icon}</div>
        <div class="sq-result-info">
          <div class="sq-result-name">${r.name}</div>
          <div class="sq-result-type">${type}</div>
        </div>
        <div class="sq-result-dist">${distStr}</div>
      </div>`;
    });
    if (data.items.length > 20) {
      html += `<div style="font-size:.62rem;color:var(--muted);padding:4px 8px">+ ${data.items.length - 20} more…</div>`;
    }
    html += `</div>`;
  });

  body.innerHTML = html;

  // Add highlight markers for point results (top 50)
  results.slice(0, 50).forEach(r => {
    if (r.feature.geometry?.type === 'Point') {
      const pulse = L.circleMarker([r.center.lat, r.center.lng], {
        radius: 6, color: r.color, fillColor: r.color, fillOpacity: 0.6, weight: 2, opacity: 0.9
      }).addTo(map);
      sqResultMarkers.push(pulse);
    }
  });
}

function flyToResult(lat, lng) {
  map.flyTo([lat, lng], 17, { duration: 0.8 });
}

// Hook into map click for spatial query
map.on('click', function(e) {
  if (!sqActive) return;
  const ll = e.latlng;

  // Draw buffer circle
  if (sqCircle) map.removeLayer(sqCircle);
  if (sqMarker) map.removeLayer(sqMarker);

  sqCircle = L.circle(ll, {
    radius: sqRadius,
    color: '#8b5cf6',
    weight: 2,
    opacity: 0.7,
    fillColor: '#8b5cf6',
    fillOpacity: 0.08,
    dashArray: '6,4'
  }).addTo(map);

  sqMarker = L.circleMarker(ll, {
    radius: 7, color: '#8b5cf6', fillColor: '#8b5cf6', fillOpacity: 1, weight: 3
  }).addTo(map);

  runSpatialQuery(ll);
});

// ===================== HEATMAP LAYER =====================
let heatLayer = null;
let heatActive = false;

function toggleHeatmap() {
  heatActive = !heatActive;
  const btn = document.getElementById('btn-heatmap');
  btn.classList.toggle('heat-active', heatActive);

  if (heatActive) {
    if (!heatLayer) buildHeatmap();
    heatLayer.addTo(map);
    showToast('🔥 Heatmap enabled');
  } else {
    if (heatLayer) map.removeLayer(heatLayer);
    showToast('Heatmap disabled');
  }
}

function buildHeatmap() {
  const heatPoints = [];
  allFeatures.forEach(f => {
    if (!f.geometry) return;
    const p = f.properties;
    // Weight different features
    let weight = 0.3;
    if (p.railway === 'station' || p.building === 'train_station') weight = 1.0;
    else if (p.highway === 'bus_stop' || p.amenity === 'bus_station') weight = 0.8;
    else if (p.railway === 'subway_entrance') weight = 0.9;
    else if (p.public_transport === 'platform' || p.public_transport === 'stop_position') weight = 0.7;
    else if (p.amenity === 'ferry_terminal') weight = 0.85;
    else if (p.aeroway) weight = 0.6;
    else if (['motorway','trunk','primary'].includes(p.highway)) weight = 0.4;
    else return; // Skip minor features for cleaner heatmap

    const c = getFeatureCenter(f);
    if (c) heatPoints.push([c.lat, c.lng, weight]);
  });

  heatLayer = L.heatLayer(heatPoints, {
    radius: 28,
    blur: 20,
    maxZoom: 16,
    max: 1.0,
    gradient: {
      0.0: '#0b0f1a',
      0.2: '#1e3a5f',
      0.4: '#06b6d4',
      0.6: '#10b981',
      0.8: '#f59e0b',
      1.0: '#ef4444'
    }
  });
}

// ===================== TRANSIT ACCESSIBILITY INDEX =====================
let accToolActive = false;
let accMarker = null;
let accCircle = null;
let lastAccReport = null;

function toggleAccessTool() {
  accToolActive = !accToolActive;
  const btn = document.getElementById('btn-access');
  btn.classList.toggle('active', accToolActive);

  if (accToolActive) {
    if (measureActive) toggleMeasure();
    if (sqActive) toggleSpatialQuery();
    map.getContainer().style.cursor = 'crosshair';
    showToast('♿ Click on map to analyze accessibility');
  } else {
    map.getContainer().style.cursor = '';
    if (accMarker) { map.removeLayer(accMarker); accMarker = null; }
    if (accCircle) { map.removeLayer(accCircle); accCircle = null; }
  }
}

function closeAccModal() {
  document.getElementById('acc-modal').classList.remove('open');
}

const ACC_RADIUS = 1000; // 1km analysis radius
const FACTOR_DEFS = [
  {
    id: 'rail', name: 'Rail Station Proximity', icon: '🚉', weight: 30, color: '#06b6d4',
    desc: 'Proximity to nearest rail/subway station',
    calc: (lat, lng) => {
      let nearest = Infinity;
      let count = 0;
      allFeatures.forEach(f => {
        const p = f.properties;
        if (!(p.railway === 'station' || p.building === 'train_station' || p.railway === 'subway_entrance')) return;
        const c = getFeatureCenter(f);
        if (!c) return;
        const d = haversine(lat, lng, c.lat, c.lng);
        if (d <= ACC_RADIUS) count++;
        if (d < nearest) nearest = d;
      });
      // Score: 100 if <200m, 0 if >2000m, linear between
      const distScore = nearest > 2000 ? 0 : Math.max(0, 100 - (nearest / 2000) * 100);
      const countBonus = Math.min(count * 5, 20);
      return { score: Math.min(100, Math.round(distScore + countBonus)), detail: `Nearest: ${formatDist(nearest)}, ${count} within 1km` };
    }
  },
  {
    id: 'bus', name: 'Bus Stop Density', icon: '🚌', weight: 25, color: '#f59e0b',
    desc: 'Number and proximity of bus stops nearby',
    calc: (lat, lng) => {
      let nearest = Infinity;
      let count = 0;
      allFeatures.forEach(f => {
        const p = f.properties;
        if (!(p.highway === 'bus_stop' || p.amenity === 'bus_station' || (p.public_transport === 'platform') || (p.public_transport === 'stop_position'))) return;
        const c = getFeatureCenter(f);
        if (!c) return;
        const d = haversine(lat, lng, c.lat, c.lng);
        if (d <= ACC_RADIUS) count++;
        if (d < nearest) nearest = d;
      });
      const distScore = nearest > 1000 ? 0 : Math.max(0, 100 - (nearest / 1000) * 100);
      const densityScore = Math.min(count * 4, 60);
      return { score: Math.min(100, Math.round(distScore * 0.4 + densityScore)), detail: `Nearest: ${formatDist(nearest)}, ${count} stops within 1km` };
    }
  },
  {
    id: 'road', name: 'Road Network Density', icon: '🛣️', weight: 20, color: '#3b82f6',
    desc: 'Density of major road infrastructure',
    calc: (lat, lng) => {
      let majorCount = 0;
      let minorCount = 0;
      const majors = ['motorway','motorway_link','trunk','trunk_link','primary','primary_link','secondary','secondary_link'];
      allFeatures.forEach(f => {
        if (!f.properties.highway) return;
        const c = getFeatureCenter(f);
        if (!c) return;
        const d = haversine(lat, lng, c.lat, c.lng);
        if (d > ACC_RADIUS) return;
        if (majors.includes(f.properties.highway)) majorCount++;
        else minorCount++;
      });
      const score = Math.min(100, majorCount * 3 + minorCount * 0.3);
      return { score: Math.round(score), detail: `${majorCount} major roads, ${minorCount} minor roads within 1km` };
    }
  },
  {
    id: 'ped', name: 'Pedestrian Infrastructure', icon: '🚶', weight: 15, color: '#8b5cf6',
    desc: 'Walkability — footways, paths, and pedestrian areas',
    calc: (lat, lng) => {
      let count = 0;
      const pedTypes = ['footway','pedestrian','path','steps','cycleway','living_street'];
      allFeatures.forEach(f => {
        if (!pedTypes.includes(f.properties.highway)) return;
        const c = getFeatureCenter(f);
        if (!c) return;
        const d = haversine(lat, lng, c.lat, c.lng);
        if (d <= ACC_RADIUS) count++;
      });
      const score = Math.min(100, count * 1.5);
      return { score: Math.round(score), detail: `${count} pedestrian segments within 1km` };
    }
  },
  {
    id: 'diversity', name: 'Transit Mode Diversity', icon: '🔀', weight: 10, color: '#10b981',
    desc: 'Variety of transportation modes available',
    calc: (lat, lng) => {
      const modes = new Set();
      allFeatures.forEach(f => {
        const c = getFeatureCenter(f);
        if (!c) return;
        const d = haversine(lat, lng, c.lat, c.lng);
        if (d > ACC_RADIUS) return;
        const p = f.properties;
        if (p.railway === 'station') modes.add('rail');
        if (p.railway === 'subway_entrance') modes.add('subway');
        if (p.highway === 'bus_stop' || p.amenity === 'bus_station') modes.add('bus');
        if (p.amenity === 'ferry_terminal') modes.add('ferry');
        if (p.aeroway) modes.add('air');
        if (p.highway === 'cycleway') modes.add('cycle');
        if (['footway','pedestrian'].includes(p.highway)) modes.add('walk');
      });
      const score = Math.min(100, modes.size * 15);
      return { score, detail: `${modes.size} modes: ${[...modes].join(', ') || 'none'}` };
    }
  }
];

function calcAccessibility(lat, lng) {
  const factors = FACTOR_DEFS.map(fd => {
    const result = fd.calc(lat, lng);
    return { ...fd, ...result, weighted: Math.round(result.score * fd.weight / 100) };
  });

  const totalScore = factors.reduce((s, f) => s + f.weighted, 0);
  const grade = totalScore >= 90 ? 'A+' : totalScore >= 80 ? 'A' : totalScore >= 70 ? 'B+' : totalScore >= 60 ? 'B' : totalScore >= 50 ? 'C+' : totalScore >= 40 ? 'C' : totalScore >= 30 ? 'D' : 'F';

  const gradeColors = { 'A+':'#10b981','A':'#10b981','B+':'#06b6d4','B':'#3b82f6','C+':'#f59e0b','C':'#f97316','D':'#ef4444','F':'#dc2626' };
  const verdicts = { 'A+':'Excellent Access','A':'Very Good','B+':'Good','B':'Above Average','C+':'Moderate','C':'Below Average','D':'Poor','F':'Very Poor' };
  const descs = {
    'A+':'This location has outstanding transit connectivity with multiple modes and short walking distances.',
    'A':'Very well connected with good access to most transit modes.',
    'B+':'Good transit access with room for minor improvements.',
    'B':'Above average connectivity. Some modes may require short trips.',
    'C+':'Moderate accessibility. Consider alternative transport for some trips.',
    'C':'Limited transit options. Car dependency may be higher.',
    'D':'Poor transit access. Few options within walking distance.',
    'F':'Very poor accessibility. Minimal public transit infrastructure nearby.'
  };

  return { totalScore, grade, gradeColor: gradeColors[grade], verdict: verdicts[grade], desc: descs[grade], factors };
}

function showAccModal(lat, lng) {
  const report = calcAccessibility(lat, lng);
  lastAccReport = { lat, lng, ...report };

  // Location
  document.getElementById('acc-location').textContent = `📍 ${lat.toFixed(5)}, ${lng.toFixed(5)} — Analysis radius: ${ACC_RADIUS}m`;

  // Score ring
  const circumference = 2 * Math.PI * 52; // ~326.73
  const offset = circumference - (report.totalScore / 100) * circumference;
  const ring = document.getElementById('acc-ring');
  ring.style.stroke = report.gradeColor;
  ring.style.strokeDashoffset = circumference; // reset first
  requestAnimationFrame(() => {
    setTimeout(() => { ring.style.strokeDashoffset = offset; }, 50);
  });

  document.getElementById('acc-score-num').textContent = report.totalScore;
  document.getElementById('acc-score-num').style.color = report.gradeColor;
  document.getElementById('acc-grade').textContent = report.grade;
  document.getElementById('acc-grade').style.color = report.gradeColor;
  document.getElementById('acc-verdict').textContent = report.verdict;
  document.getElementById('acc-desc').textContent = report.desc;

  // Factor bars
  let fhtml = '<div class="acc-factor-title">Score Breakdown (5 Factors)</div>';
  report.factors.forEach(f => {
    fhtml += `<div class="acc-factor">
      <div class="acc-f-head">
        <span class="acc-f-name">${f.icon} ${f.name} <span style="font-size:.55rem;color:var(--muted)">(${f.weight}%)</span></span>
        <span class="acc-f-score" style="color:${f.color}">${f.score}/100</span>
      </div>
      <div class="acc-f-bar-bg"><div class="acc-f-bar" style="width:0%;background:${f.color}" data-w="${f.score}%"></div></div>
      <div class="acc-f-detail">${f.detail}</div>
    </div>`;
  });
  document.getElementById('acc-factors').innerHTML = fhtml;

  // Show modal
  document.getElementById('acc-modal').classList.add('open');

  // Animate bars
  requestAnimationFrame(() => {
    setTimeout(() => {
      document.querySelectorAll('#acc-factors .acc-f-bar').forEach(bar => {
        bar.style.width = bar.dataset.w;
      });
    }, 100);
  });
}

function exportAccReport() {
  if (!lastAccReport) return;
  const r = lastAccReport;
  let text = `═══════════════════════════════════════\n`;
  text += `  TRANSIT ACCESSIBILITY INDEX REPORT\n`;
  text += `  Fukuoka WebGIS Analysis\n`;
  text += `═══════════════════════════════════════\n\n`;
  text += `Location: ${r.lat.toFixed(6)}, ${r.lng.toFixed(6)}\n`;
  text += `Analysis Radius: ${ACC_RADIUS}m\n`;
  text += `Date: ${new Date().toLocaleString()}\n\n`;
  text += `OVERALL SCORE: ${r.totalScore} / 100  [Grade: ${r.grade}]\n`;
  text += `Verdict: ${r.verdict}\n`;
  text += `${r.desc}\n\n`;
  text += `───────────────────────────────────────\n`;
  text += `  FACTOR BREAKDOWN\n`;
  text += `───────────────────────────────────────\n\n`;
  r.factors.forEach(f => {
    text += `  ${f.icon} ${f.name} (Weight: ${f.weight}%)\n`;
    text += `     Score: ${f.score}/100  |  Weighted: ${f.weighted}/${f.weight}\n`;
    text += `     ${f.detail}\n\n`;
  });
  text += `═══════════════════════════════════════\n`;
  text += `  Generated by Fukuoka WebGIS\n`;
  text += `═══════════════════════════════════════\n`;

  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `accessibility_report_${r.lat.toFixed(4)}_${r.lng.toFixed(4)}.txt`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('📄 Report exported!');
}

// Hook accessibility tool into map click
map.on('click', function(e) {
  if (!accToolActive) return;
  const ll = e.latlng;

  // Visual markers
  if (accMarker) map.removeLayer(accMarker);
  if (accCircle) map.removeLayer(accCircle);

  accCircle = L.circle(ll, {
    radius: ACC_RADIUS, color: '#10b981', weight: 2, opacity: 0.5,
    fillColor: '#10b981', fillOpacity: 0.06, dashArray: '8,4'
  }).addTo(map);

  accMarker = L.circleMarker(ll, {
    radius: 8, color: '#10b981', fillColor: '#10b981', fillOpacity: 1, weight: 3
  }).addTo(map);

  showAccModal(ll.lat, ll.lng);
});

// ===================== START =====================
loadAndBuild();
