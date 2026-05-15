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
    const wrap = document.createElement('div');
    wrap.className = 'layer-group';
    wrap.id = 'lg-' + gid;

    const hdr = document.createElement('div');
    hdr.className = 'lg-header';
    hdr.innerHTML = `
      <div class="lg-dot" style="background:${gmeta.color}"></div>
      <span class="lg-name">${gmeta.icon} ${gmeta.name}</span>
      <span class="lg-count">${defs.length}</span>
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
  btn.style.left = sb.classList.contains('collapsed') ? '0' : '320px';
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

// ===================== START =====================
loadAndBuild();
