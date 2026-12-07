(function (global) {
  'use strict';

  var TILE = 16;
  var GRID_W = 36;
  var GRID_H = 24;
  var WORLD_W = 576;
  var WORLD_H = 384;
  var ZOOM_STEPS = [1, 1.5, 2, 3, 4];

  function syncWorldMetrics() {
    var a = global.PixelAssets;
    if (!a) return;
    if (typeof a.TILE === 'number' && a.TILE > 0) TILE = a.TILE;
    if (typeof a.GRID_W === 'number' && a.GRID_W > 0) GRID_W = a.GRID_W;
    if (typeof a.GRID_H === 'number' && a.GRID_H > 0) GRID_H = a.GRID_H;
    WORLD_W = typeof a.WORLD_W === 'number' && a.WORLD_W > 0 ? a.WORLD_W : GRID_W * TILE;
    WORLD_H = typeof a.WORLD_H === 'number' && a.WORLD_H > 0 ? a.WORLD_H : GRID_H * TILE;
    if (worldCanvas && (worldCanvas.width !== WORLD_W || worldCanvas.height !== WORLD_H)) {
      worldCanvas.width = WORLD_W;
      worldCanvas.height = WORLD_H;
      if (worldCtx) worldCtx.imageSmoothingEnabled = false;
    }
    if (lightCanvas && (lightCanvas.width !== WORLD_W || lightCanvas.height !== WORLD_H)) {
      lightCanvas.width = WORLD_W;
      lightCanvas.height = WORLD_H;
      if (lightCtx) lightCtx.imageSmoothingEnabled = false;
    }
  }

  var NEED_LABELS = [
    { key: 'hunger', label: '饥饿' },
    { key: 'thirst', label: '口渴' },
    { key: 'energy', label: '精力' },
    { key: 'fun', label: '娱乐' },
    { key: 'hygiene', label: '卫生' },
    { key: 'social', label: '社交' },
  ];

  var SKILL_LABELS = [
    { key: 'cooking', label: '烹饪' },
    { key: 'coding', label: '编程' },
    { key: 'creativity', label: '绘画' },
  ];

  var MODE_TABS = [
    { id: 'live', label: '👆 生活控制', hint: '左键地面移动 · 点击家具互动(Shift加队列) · 点击居民聊天/切换' },
    { id: 'build', label: '🧱 建筑装修', hint: '左键点击或拖拽刷地板/建墙 · 支持木屋/别墅一键框架' },
    { id: 'furnish', label: '🛋️ 家具装饰', hint: '选择家具放置 · R键旋转 · 右键或Esc取消' },
    { id: 'move', label: '🔧 移动/出售', hint: '点击已放置的家具或地毯，选择免费移动或80%折价出售' },
  ];

  var FALLBACK_AREA_ICONS = {
    homestead: '🏡',
    meadow_plot: '🌱',
    lakeside_plot: '🌊',
    town_plaza: '🌸',
    pine_forest: '🌲',
    desert_canyon: '🏜️',
  };

  var PREVIEW_DIRS = ['down', 'left', 'up', 'right'];
  var PREVIEW_DIR_NAMES = {
    down: '正面',
    left: '左侧',
    up: '背面',
    right: '右侧',
  };

  var START_MAPS = [
    { id: 'homestead', icon: '🏡', name: '暖阳小屋', tag: '新手推荐', desc: '精装小屋与庭院' },
    { id: 'meadow_plot', icon: '🌱', name: '晨风空地', tag: '自由建造', desc: '开阔草地空地' },
    { id: 'lakeside_plot', icon: '🌊', name: '湖畔空地', tag: '湖景度假', desc: '沙滩栈桥空地' },
    { id: 'town_plaza', icon: '🌸', name: '樱花广场', tag: '社区社交', desc: '喷泉甜品与街机' },
    { id: 'pine_forest', icon: '🌲', name: '迷雾密林', tag: '野外求生', desc: '丰富野果与猎物' },
    { id: 'desert_canyon', icon: '🏜️', name: '落日峡谷', tag: '边境挖矿', desc: '红岩矿脉与绿洲' },
  ];

  var uiState = {
    mainMenuOpen: true,
    mainMenuView: 'title', // 'title' | 'setup'
    hasEnteredGame: false,
    speedBeforeMenu: 1,
    setupForm: null,
    menuPreviewDir: 'down',
    menuPreviewWalkFrame: 0,
    menuPreviewWalking: false,
    menuPreviewWalkAcc: 0,

    mode: 'live',
    buildSubTab: 'floor', // 'floor' | 'wall'
    selectedFloorId: 'wood',
    selectedWallId: 'wall_cream', // or '__eraser__'
    furnishCategory: 'bedroom',
    selectedFurnitureId: 'lamp',
    rot: 0,
    moveUid: null,

    hoverTile: null, // { gx, gy }
    isPainting: false,
    lastPaintKey: null,

    cam: {
      zoom: 2,
      panX: 0,
      panY: 0,
      initialized: false,
    },
    panDrag: null, // { button, startX, startY, origPanX, origPanY, moved }
    keysDown: Object.create(null),

    floatingMenu: null,
    walkRing: null, // { gx, gy, ttl }
    particles: [],
    toasts: [],

    rainDrops: [],
    fireflies: [],

    wishesOpen: false,
    raidPopoverOpen: false,
    policePopoverOpen: false,
    taxAlertModalOpen: false,
    craftModalOpen: false,
    craftTab: 'weapon', // 'weapon' | 'armor' | 'consumable' | 'armory'
    craftTargetCharId: null,
    attackTargetRing: null, // { raiderId, officerId, gx, gy, ttl }
    helpOpen: false,
    resetConfirmOpen: false,
    createModalOpen: false,
    createCharacterModalMode: 'create', // 'create' | 'edit'
    editingCharId: null,
    createForm: null,
    previewDir: 'down',
    previewWalkFrame: 0,
    previewWalking: false,
    previewWalkAcc: 0,

    lastHudSig: '',
    lastAreaSig: '',
    lastInspectorSig: '',
    lastWishSig: '',
    lastRaidSig: '',
    lastPoliceSig: '',
    lastThumbCache: Object.create(null),
  };

  var dom = {};
  var worldCanvas = null;
  var worldCtx = null;
  var lightCanvas = null;
  var lightCtx = null;
  var animTick = 0;
  var lastFrameTs = 0;
  var toastCounter = 0;

  function Assets() {
    return global.PixelAssets;
  }

  function AudioSys() {
    return global.PixelAudio;
  }

  function Sim() {
    return global.PixelSim;
  }

  function playSfx(name) {
    try {
      var a = AudioSys();
      if (a && typeof a.play === 'function') {
        a.unlock && a.unlock();
        a.play(name);
      }
    } catch (e) {}
  }

  function addToast(text) {
    if (!text) return;
    toastCounter += 1;
    uiState.toasts.push({ id: toastCounter, text: String(text), ttl: 2.6 });
    if (uiState.toasts.length > 4) uiState.toasts.shift();
    renderToasts();
  }

  function spawnParticle(wx, wy, text, color) {
    uiState.particles.push({
      wx: wx,
      wy: wy,
      vx: (Math.random() - 0.5) * 8,
      vy: -16 - Math.random() * 8,
      text: text,
      color: color || '#ffe680',
      life: 1.5,
      maxLife: 1.5,
    });
  }

  function getFloorAt(state, gx, gy) {
    if (!state || gx < 0 || gy < 0 || gx >= GRID_W || gy >= GRID_H) return 'grass';
    var f = state.floors;
    if (!f) return 'grass';
    if (Array.isArray(f[0])) return f[gy][gx] || 'grass';
    return f[gy * GRID_W + gx] || 'grass';
  }

  function getWallAt(state, gx, gy) {
    if (!state || gx < 0 || gy < 0 || gx >= GRID_W || gy >= GRID_H) return null;
    var w = state.walls;
    if (!w) return null;
    if (Array.isArray(w[0])) return w[gy][gx] || null;
    return w[gy * GRID_W + gx] || null;
  }

  function getItems(state) {
    if (!state) return [];
    return state.items || state.furniture || [];
  }

  function getChars(state) {
    if (!state) return [];
    return state.characters || state.residents || [];
  }

  function getCozyScore(state) {
    if (!state) return 0;
    if (typeof state.cozy === 'number') return state.cozy;
    if (typeof state.cozyScore === 'number') return state.cozyScore;
    return 0;
  }

  function getAreasSummaryList(state) {
    var sim = Sim();
    if (sim && typeof sim.getAreasSummary === 'function') {
      var list = sim.getAreasSummary();
      if (Array.isArray(list) && list.length) return list;
    }
    if (state && state.areas) {
      return Object.keys(state.areas).map(function (aid) {
        var a = state.areas[aid];
        return {
          id: a.id || aid,
          name: a.name || aid,
          icon: a.icon || FALLBACK_AREA_ICONS[aid] || '📍',
          kind: a.kind || 'home',
          desc: a.desc || '',
          cozyScore: a.cozyScore || 0,
          residentCount: getChars(state).filter(function (c) {
            return c.areaId === (a.id || aid);
          }).length,
        };
      });
    }
    return [
      {
        id: 'homestead',
        name: '暖阳小屋',
        icon: '🏡',
        kind: 'home',
        desc: '温暖齐备的初始小家',
        cozyScore: getCozyScore(state),
        residentCount: getChars(state).length,
      },
    ];
  }

  function getAreaMeta(areaId, state) {
    var areas = getAreasSummaryList(state);
    for (var i = 0; i < areas.length; i++) {
      if (areas[i].id === areaId) return areas[i];
    }
    return {
      id: areaId || 'homestead',
      name: areaId || '暖阳小屋',
      icon: FALLBACK_AREA_ICONS[areaId] || '🏡',
      kind: 'home',
      desc: '',
      cozyScore: 0,
      residentCount: 0,
    };
  }

  function getAmbientInfo() {
    var sim = Sim();
    if (!sim || typeof sim.getAmbientLight !== 'function') {
      return { alpha: 0, color: '#0d1533', isNight: false };
    }
    var val = sim.getAmbientLight();
    if (typeof val === 'number') {
      var a = Math.max(0, Math.min(0.75, val));
      return { alpha: a, color: '#0d1533', isNight: a >= 0.25 };
    }
    if (val && typeof val === 'object') {
      return {
        alpha: typeof val.alpha === 'number' ? val.alpha : 0,
        color: val.color || '#0d1533',
        isNight: typeof val.isNight === 'boolean' ? val.isNight : (val.alpha || 0) >= 0.25,
      };
    }
    return { alpha: 0, color: '#0d1533', isNight: false };
  }

  function formatClock(minutes) {
    var m = Math.floor(minutes || 0) % 1440;
    if (m < 0) m += 1440;
    var hh = Math.floor(m / 60);
    var mm = m % 60;
    return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
  }

  function getTimePresetFromMinutes(minutes) {
    var m = ((Math.floor(minutes || 0) % 1440) + 1440) % 1440;
    if (m >= 330 && m < 570) return 'morning';
    if (m >= 570 && m < 1020) return 'noon';
    if (m >= 1020 && m < 1200) return 'sunset';
    return 'night';
  }

  function getTraitInfo(traitId) {
    var opts = Assets() && Assets().APPEARANCE_OPTIONS;
    var list = (opts && opts.traits) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === traitId) return list[i];
    }
    return { id: traitId, name: traitId || '随和', desc: '' };
  }

  function getMoodBadge(ch) {
    if (!ch) return { label: '平静', cls: 'mood-ok' };
    if (typeof ch.mood === 'number') {
      var score = Math.round(ch.mood);
      if (score >= 76) return { label: '开心 ' + score, cls: 'mood-good' };
      if (score >= 48) return { label: '平稳 ' + score, cls: 'mood-ok' };
      return { label: '低落 ' + score, cls: 'mood-low' };
    }
    if (typeof ch.mood === 'string') {
      var low = ch.mood.indexOf('差') >= 0 || ch.mood.indexOf('累') >= 0 || ch.mood.indexOf('饿') >= 0;
      var good = ch.mood.indexOf('开心') >= 0 || ch.mood.indexOf('惬意') >= 0 || ch.mood.indexOf('棒') >= 0 || ch.mood.indexOf('佳') >= 0;
      return { label: ch.mood, cls: good ? 'mood-good' : low ? 'mood-low' : 'mood-ok' };
    }
    var n = ch.needs || {};
    var avg = ((n.hunger || 0) + (n.thirst != null ? n.thirst : 85) + (n.energy || 0) + (n.fun || 0) + (n.hygiene || 0) + (n.social || 0)) / 6;
    if (avg >= 72) return { label: '惬意开心', cls: 'mood-good' };
    if (avg >= 45) return { label: '状态平稳', cls: 'mood-ok' };
    return { label: '需要照料', cls: 'mood-low' };
  }

  function getThumb(kind, id) {
    var key = kind + ':' + id;
    if (uiState.lastThumbCache[key]) return uiState.lastThumbCache[key];
    var assets = Assets();
    if (!assets || typeof assets.getThumbnailDataURL !== 'function') return '';
    var url = assets.getThumbnailDataURL(kind, id) || '';
    uiState.lastThumbCache[key] = url;
    return url;
  }

  function getEraserIconDataURL() {
    var key = 'special:eraser';
    if (uiState.lastThumbCache[key]) return uiState.lastThumbCache[key];
    var c = document.createElement('canvas');
    c.width = 24;
    c.height = 24;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#252c3d';
    g.fillRect(0, 0, 24, 24);
    g.strokeStyle = '#ef7474';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(5, 5);
    g.lineTo(19, 19);
    g.moveTo(19, 5);
    g.lineTo(5, 19);
    g.stroke();
    var url = c.toDataURL();
    uiState.lastThumbCache[key] = url;
    return url;
  }

  function getEffectiveFootprint(spec, rot) {
    if (!spec) return { w: 1, h: 1 };
    var r = (rot || 0) % 4;
    if (spec.rotatable && (r === 1 || r === 3)) {
      return { w: spec.h || 1, h: spec.w || 1 };
    }
    return { w: spec.w || 1, h: spec.h || 1 };
  }

  function normalizeAppearance(app) {
    var opts = (Assets() && Assets().APPEARANCE_OPTIONS) || {};
    var a = app || {};
    var firstOutfit = opts.outfitStyles && opts.outfitStyles[0];
    return {
      skin: a.skin || (opts.skins && opts.skins[0]) || '#f7d3b5',
      hairStyle: a.hairStyle || (opts.hairStyles && opts.hairStyles[0]) || '短发',
      hairColor: a.hairColor || (opts.hairColors && opts.hairColors[0]) || '#2d232e',
      outfitStyle: a.outfitStyle || (firstOutfit && firstOutfit.id) || 'tshirt',
      shirtColor: a.shirtColor || (opts.shirtColors && opts.shirtColors[1]) || '#61afef',
      pantsColor: a.pantsColor || (opts.pantsColors && opts.pantsColors[0]) || '#3b4252',
      hat: a.hat || 'none',
      accessory: a.accessory || 'none',
      shoesColor: a.shoesColor || (opts.shoesColors && opts.shoesColors[0]) || '#2d2a32',
    };
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildShell() {
    syncWorldMetrics();
    var root = document.getElementById('app');
    root.innerHTML =
      '<header class="top-hud" id="top-hud"></header>' +
      '<nav class="area-ribbon" id="area-ribbon"></nav>' +
      '<div class="main-area">' +
      '  <aside class="left-inspector" id="left-inspector"></aside>' +
      '  <div class="right-column">' +
      '    <div class="stage-wrap" id="stage-wrap">' +
      '      <canvas id="game-canvas"></canvas>' +
      '      <div class="stage-hint" id="stage-hint"></div>' +
      '      <div class="stage-controls">' +
      '        <button class="px-btn" id="btn-zoom-out" title="缩小">－</button>' +
      '        <span class="hud-pill" id="zoom-label">1.5x</span>' +
      '        <button class="px-btn" id="btn-zoom-in" title="放大">＋</button>' +
      '        <button class="px-btn" id="btn-recenter" title="居中视图">⌖ 居中</button>' +
      '      </div>' +
      '      <div class="floating-menu" id="floating-menu" style="display:none;"></div>' +
      '      <div class="toast-stack" id="toast-stack"></div>' +
      '    </div>' +
      '    <footer class="bottom-dock" id="bottom-dock">' +
      '      <div class="dock-tray hidden" id="dock-tray"></div>' +
      '      <div class="mode-bar" id="mode-bar"></div>' +
      '    </footer>' +
      '  </div>' +
      '</div>' +
      '<div class="popover-panel hidden" id="wishes-popover"></div>' +
      '<div class="popover-panel raid-popover hidden" id="raid-popover"></div>' +
      '<div class="popover-panel police-popover hidden" id="police-popover"></div>' +
      '<div class="main-menu-overlay hidden" id="main-menu-overlay"></div>' +
      '<div class="modal-backdrop hidden" id="modal-backdrop"></div>';

    dom.topHud = document.getElementById('top-hud');
    dom.areaRibbon = document.getElementById('area-ribbon');
    dom.leftInspector = document.getElementById('left-inspector');
    dom.stageWrap = document.getElementById('stage-wrap');
    dom.canvas = document.getElementById('game-canvas');
    dom.stageHint = document.getElementById('stage-hint');
    dom.zoomLabel = document.getElementById('zoom-label');
    dom.floatingMenu = document.getElementById('floating-menu');
    dom.toastStack = document.getElementById('toast-stack');
    dom.dockTray = document.getElementById('dock-tray');
    dom.modeBar = document.getElementById('mode-bar');
    dom.wishesPopover = document.getElementById('wishes-popover');
    dom.raidPopover = document.getElementById('raid-popover');
    dom.policePopover = document.getElementById('police-popover');
    dom.mainMenuOverlay = document.getElementById('main-menu-overlay');
    dom.modalBackdrop = document.getElementById('modal-backdrop');

    worldCanvas = document.createElement('canvas');
    worldCanvas.width = WORLD_W;
    worldCanvas.height = WORLD_H;
    worldCtx = worldCanvas.getContext('2d');
    worldCtx.imageSmoothingEnabled = false;

    lightCanvas = document.createElement('canvas');
    lightCanvas.width = WORLD_W;
    lightCanvas.height = WORLD_H;
    lightCtx = lightCanvas.getContext('2d');
    lightCtx.imageSmoothingEnabled = false;

    initWeatherParticles();
  }

  function initWeatherParticles() {
    uiState.rainDrops = [];
    for (var i = 0; i < 65; i++) {
      uiState.rainDrops.push({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        len: 4 + Math.random() * 4,
        speed: 140 + Math.random() * 60,
      });
    }
    uiState.fireflies = [];
    for (var j = 0; j < 28; j++) {
      uiState.fireflies.push({
        x: Math.random() * WORLD_W,
        y: Math.random() * WORLD_H,
        phase: Math.random() * Math.PI * 2,
        vx: (Math.random() - 0.5) * 10,
        vy: (Math.random() - 0.5) * 7,
      });
    }
  }

  function autoFitCamera() {
    if (!dom.stageWrap) return;
    syncWorldMetrics();
    var rect = dom.stageWrap.getBoundingClientRect();
    var sw = Math.max(320, rect.width);
    var sh = Math.max(240, rect.height);
    var zoom = 1;
    for (var i = ZOOM_STEPS.length - 1; i >= 0; i--) {
      var z = ZOOM_STEPS[i];
      if (WORLD_W * z <= sw - 16 && WORLD_H * z <= sh - 16) {
        zoom = z;
        break;
      }
    }
    uiState.cam.zoom = zoom;
    uiState.cam.panX = Math.round((sw - WORLD_W * zoom) / 2);
    uiState.cam.panY = Math.round((sh - WORLD_H * zoom) / 2);
    uiState.cam.initialized = true;
    updateZoomLabel();
  }

  function resizeDisplayCanvas() {
    if (!dom.stageWrap || !dom.canvas) return;
    var rect = dom.stageWrap.getBoundingClientRect();
    var w = Math.max(1, Math.floor(rect.width));
    var h = Math.max(1, Math.floor(rect.height));
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    var targetW = Math.floor(w * dpr);
    var targetH = Math.floor(h * dpr);
    if (dom.canvas.width !== targetW || dom.canvas.height !== targetH) {
      dom.canvas.width = targetW;
      dom.canvas.height = targetH;
    }
    if (!uiState.cam.initialized) {
      autoFitCamera();
    }
  }

  function updateZoomLabel() {
    if (!dom.zoomLabel) return;
    var z = uiState.cam.zoom;
    dom.zoomLabel.textContent = (Math.abs(z - Math.round(z)) < 0.05 ? Math.round(z) : z.toFixed(1)) + 'x';
  }

  function setZoom(nextZoom, pivotClientX, pivotClientY) {
    var rect = dom.canvas.getBoundingClientRect();
    var px = typeof pivotClientX === 'number' ? pivotClientX - rect.left : rect.width / 2;
    var py = typeof pivotClientY === 'number' ? pivotClientY - rect.top : rect.height / 2;
    var oldZoom = uiState.cam.zoom;
    var clamped = ZOOM_STEPS[0];
    var bestDist = Infinity;
    for (var i = 0; i < ZOOM_STEPS.length; i++) {
      var d = Math.abs(ZOOM_STEPS[i] - nextZoom);
      if (d < bestDist) {
        bestDist = d;
        clamped = ZOOM_STEPS[i];
      }
    }
    if (clamped === oldZoom && nextZoom !== oldZoom) {
      var idx = ZOOM_STEPS.indexOf(oldZoom);
      if (idx >= 0) {
        if (nextZoom > oldZoom && idx < ZOOM_STEPS.length - 1) clamped = ZOOM_STEPS[idx + 1];
        else if (nextZoom < oldZoom && idx > 0) clamped = ZOOM_STEPS[idx - 1];
      }
    }
    if (clamped === oldZoom) return;
    var worldX = (px - uiState.cam.panX) / oldZoom;
    var worldY = (py - uiState.cam.panY) / oldZoom;
    uiState.cam.zoom = clamped;
    uiState.cam.panX = Math.round(px - worldX * clamped);
    uiState.cam.panY = Math.round(py - worldY * clamped);
    updateZoomLabel();
  }

  function clampPan() {
    if (!dom.stageWrap) return;
    var rect = dom.stageWrap.getBoundingClientRect();
    var ww = WORLD_W * uiState.cam.zoom;
    var wh = WORLD_H * uiState.cam.zoom;
    var margin = 80;
    uiState.cam.panX = Math.max(-ww + margin, Math.min(rect.width - margin, uiState.cam.panX));
    uiState.cam.panY = Math.max(-wh + margin, Math.min(rect.height - margin, uiState.cam.panY));
  }

  function screenToTile(clientX, clientY) {
    var rect = dom.canvas.getBoundingClientRect();
    var wx = (clientX - rect.left - uiState.cam.panX) / uiState.cam.zoom;
    var wy = (clientY - rect.top - uiState.cam.panY) / uiState.cam.zoom;
    var gx = Math.floor(wx / TILE);
    var gy = Math.floor(wy / TILE);
    if (gx < 0 || gy < 0 || gx >= GRID_W || gy >= GRID_H) return null;
    return { gx: gx, gy: gy, wx: wx, wy: wy };
  }

  function tileToStagePos(gx, gy) {
    return {
      x: Math.round(uiState.cam.panX + gx * TILE * uiState.cam.zoom),
      y: Math.round(uiState.cam.panY + gy * TILE * uiState.cam.zoom),
    };
  }

  function switchToArea(areaId) {
    var sim = Sim();
    if (!sim || typeof sim.switchArea !== 'function') return;
    sim.switchArea(areaId);
    uiState.moveUid = null;
    uiState.walkRing = null;
    uiState.particles = [];
    closeFloatingMenu();
    autoFitCamera();
    renderDockTray();
    refreshAllUI(true);
  }

  function runPlotTemplate(tplId) {
    var sim = Sim();
    if (!sim || typeof sim.applyPlotTemplate !== 'function') return;
    var state = sim.getState();
    sim.applyPlotTemplate(state.currentAreaId || 'homestead', tplId);
    closeFloatingMenu();
    playSfx(tplId === 'clear' ? 'remove' : 'place');
    refreshAllUI(true);
  }

  function setMode(modeId) {
    if (uiState.mode === modeId && modeId !== 'furnish') return;
    uiState.mode = modeId;
    if (modeId !== 'furnish') {
      uiState.moveUid = null;
    }
    closeFloatingMenu();
    playSfx('click');
    renderModeBar();
    renderDockTray();
    renderAreaRibbon(true);
    updateStageHint();
  }

  function updateStageHint() {
    var info = MODE_TABS.find(function (m) {
      return m.id === uiState.mode;
    });
    var text = info ? info.hint : '';
    if (uiState.mode === 'furnish' && uiState.moveUid) {
      text = '正在移动家具：左键点击新位置放置 · R键旋转 · 右键或Esc取消';
    } else if (uiState.mode === 'furnish' && uiState.selectedFurnitureId === 'guard_turret') {
      var st = Sim() && Sim().getState();
      var pending = (st && st.pendingCraftTurrets) || 0;
      if (pending > 0) {
        text = '免费放置已打造的守卫箭塔（剩余 ' + pending + ' 座）：左键点击空地放置 · 右键或Esc取消';
      }
    }
    dom.stageHint.textContent = text;
  }

  function closeFloatingMenu() {
    uiState.floatingMenu = null;
    if (dom.floatingMenu) dom.floatingMenu.style.display = 'none';
  }

  function positionFloatingMenu(stageX, stageY) {
    var el = dom.floatingMenu;
    var wrapRect = dom.stageWrap.getBoundingClientRect();
    el.style.display = 'flex';
    var menuW = el.offsetWidth || 200;
    var menuH = el.offsetHeight || 160;
    var left = Math.max(8, Math.min(wrapRect.width - menuW - 8, stageX + 8));
    var top = Math.max(36, Math.min(wrapRect.height - menuH - 8, stageY - 12));
    el.style.left = left + 'px';
    el.style.top = top + 'px';
  }

  function formatActionTags(act) {
    var tags = [];
    if (act.openDressUp) tags.push('👗 打开换装间');
    if (act.openCrafting) tags.push('⚒️ 打开锻造工坊');
    if (act.gather === 'wood') tags.push('🪵 采集木材');
    if (act.gather === 'stone') tags.push('🪨 开采石料');
    if (act.gather === 'ore') tags.push('💎 挖掘矿晶');
    if (act.forage === 'berries') tags.push('🫐 采集野果');
    if (act.forage === 'mushrooms') tags.push('🍄 采摘蘑菇');
    if (act.consumeFood === 'meat' || act.consumeMeat) tags.push('-' + (act.consumeMeat || 1) + '🍖');
    else if (act.consumeFood === 'berries') tags.push('-1🫐');
    else if (act.consumeFood === 'mushrooms') tags.push('-1🍄');
    else if (act.consumeFood === 'any_forage') tags.push('-1果/菇');
    else if (act.consumeFood === 'any') tags.push('-1食物');
    if (act.healHp) tags.push('+' + act.healHp + '❤️');
    if (act.money) tags.push((act.money > 0 ? '+' : '') + '💰' + act.money);
    if (act.skill) {
      var sk = SKILL_LABELS.find(function (s) {
        return s.key === act.skill;
      });
      tags.push('+' + (sk ? sk.label : act.skill));
    }
    if (act.needs) {
      Object.keys(act.needs).forEach(function (k) {
        var v = act.needs[k];
        if (!v) return;
        var nl = NEED_LABELS.find(function (n) {
          return n.key === k;
        });
        tags.push((v > 0 ? '+' : '') + Math.round(v) + (nl ? nl.label : k));
      });
    }
    return tags;
  }

  function openFurnitureActionMenu(item, gx, gy) {
    var assets = Assets();
    var spec = assets && assets.FURNITURE_MAP && assets.FURNITURE_MAP[item.typeId];
    if (!spec) return;
    var actions = spec.actions || [];
    if (!actions.length) {
      addToast(spec.name + '（舒适度 +' + (spec.cozy || 0) + '）');
      return;
    }

    var html =
      '<div class="floating-menu-header"><span>' +
      escapeHtml(spec.name) +
      '</span><button class="floating-menu-close" id="fm-close">×</button></div>' +
      '<div class="floating-menu-list">';

    actions.forEach(function (act) {
      var tags = formatActionTags(act);
      html +=
        '<div class="action-item">' +
        '  <button class="action-main-btn" data-act="' +
        escapeHtml(act.id) +
        '">' +
        '    <span>' +
        escapeHtml(act.label) +
        '</span>' +
        (tags.length ? '    <span class="action-tags">' + escapeHtml(tags.join(' · ')) + '</span>' : '') +
        '  </button>' +
        '  <button class="action-enqueue-btn" data-enqueue="' +
        escapeHtml(act.id) +
        '" title="加入行动队列">+队列</button>' +
        '</div>';
    });
    html += '</div>';

    dom.floatingMenu.innerHTML = html;
    var pos = tileToStagePos(gx + 1, gy);
    positionFloatingMenu(pos.x, pos.y);

    dom.floatingMenu.querySelector('#fm-close').onclick = closeFloatingMenu;
    dom.floatingMenu.querySelectorAll('[data-act]').forEach(function (btn) {
      btn.onclick = function (ev) {
        var actId = btn.getAttribute('data-act');
        var cur = Sim().getState();
        Sim().commandUseFurniture(cur.selectedCharId, item.uid, actId, !!ev.shiftKey);
        playSfx('click');
        closeFloatingMenu();
        refreshAllUI(true);
      };
    });
    dom.floatingMenu.querySelectorAll('[data-enqueue]').forEach(function (btn) {
      btn.onclick = function () {
        var actId = btn.getAttribute('data-enqueue');
        var cur = Sim().getState();
        Sim().commandUseFurniture(cur.selectedCharId, item.uid, actId, true);
        playSfx('click');
        closeFloatingMenu();
        refreshAllUI(true);
      };
    });
  }

  function openCharacterMenu(targetChar, gx, gy) {
    var state = Sim().getState();
    var isSelf = targetChar.id === state.selectedCharId;
    var html =
      '<div class="floating-menu-header"><span>' +
      escapeHtml(targetChar.name) +
      '</span><button class="floating-menu-close" id="fm-close">×</button></div>' +
      '<div class="floating-menu-list">';

    if (!isSelf) {
      html +=
        '<div class="action-item">' +
        '  <button class="action-main-btn" id="cm-chat"><span>💬 找TA聊天</span><span class="action-tags">+社交 · +娱乐</span></button>' +
        '  <button class="action-enqueue-btn" id="cm-chat-q">+队列</button>' +
        '</div>' +
        '<div class="action-item">' +
        '  <button class="action-main-btn" id="cm-spar"><span>⚔️ 切磋比武</span><span class="action-tags">+战斗经验 · +娱乐</span></button>' +
        '</div>' +
        '<div class="action-item">' +
        '  <button class="action-main-btn" id="cm-select"><span>👤 切换控制该居民</span></button>' +
        '</div>';
    } else {
      html +=
        '<div class="action-item">' +
        '  <button class="action-main-btn" id="cm-dressup"><span>👗 打开换装定制</span></button>' +
        '</div>' +
        '<div class="action-item">' +
        '  <button class="action-main-btn" id="cm-outfit"><span>🎲 随机换一套穿搭</span></button>' +
        '</div>';
    }
    html += '</div>';

    dom.floatingMenu.innerHTML = html;
    var pos = tileToStagePos(gx + 1, gy);
    positionFloatingMenu(pos.x, pos.y);

    dom.floatingMenu.querySelector('#fm-close').onclick = closeFloatingMenu;
    var chatBtn = dom.floatingMenu.querySelector('#cm-chat');
    if (chatBtn) {
      chatBtn.onclick = function (ev) {
        Sim().commandChat(state.selectedCharId, targetChar.id, !!ev.shiftKey);
        playSfx('chat');
        closeFloatingMenu();
        refreshAllUI(true);
      };
    }
    var chatQ = dom.floatingMenu.querySelector('#cm-chat-q');
    if (chatQ) {
      chatQ.onclick = function () {
        Sim().commandChat(state.selectedCharId, targetChar.id, true);
        playSfx('click');
        closeFloatingMenu();
        refreshAllUI(true);
      };
    }
    var sparBtn = dom.floatingMenu.querySelector('#cm-spar');
    if (sparBtn) {
      sparBtn.onclick = function () {
        var ok = typeof Sim().commandSpar === 'function' && Sim().commandSpar(state.selectedCharId, targetChar.id);
        if (ok) playSfx('sword');
        closeFloatingMenu();
        refreshAllUI(true);
      };
    }
    var selBtn = dom.floatingMenu.querySelector('#cm-select');
    if (selBtn) {
      selBtn.onclick = function () {
        Sim().selectCharacter(targetChar.id);
        playSfx('click');
        closeFloatingMenu();
        refreshAllUI(true);
      };
    }
    var dressBtn = dom.floatingMenu.querySelector('#cm-dressup');
    if (dressBtn) {
      dressBtn.onclick = function () {
        closeFloatingMenu();
        openEditCharacterModal(targetChar.id);
      };
    }
    var outfitBtn = dom.floatingMenu.querySelector('#cm-outfit');
    if (outfitBtn) {
      outfitBtn.onclick = function () {
        Sim().randomizeOutfit(targetChar.id);
        playSfx('click');
        closeFloatingMenu();
        refreshAllUI(true);
      };
    }
  }

  function openWildlifeMenu(animal, gx, gy) {
    var kindNames = { rabbit: '野兔', deer: '梅花鹿', boar: '野猪' };
    var name = animal.name || kindNames[animal.kind] || '野生动物';
    var hpStr = animal.maxHp ? ' ❤️' + Math.ceil(animal.hp || animal.maxHp) + '/' + animal.maxHp : '';
    dom.floatingMenu.innerHTML =
      '<div class="floating-menu-header"><span>' + escapeHtml(name + hpStr) + '</span><button class="floating-menu-close" id="fm-close">×</button></div>' +
      '<div class="floating-menu-list">' +
      '  <div class="action-item">' +
      '    <button class="action-main-btn" id="wl-hunt"><span>🏹 狩猎</span><span class="action-tags">+🍖鲜肉 · +战斗经验</span></button>' +
      '  </div>' +
      '</div>';
    var pos = tileToStagePos(gx + 1, gy);
    positionFloatingMenu(pos.x, pos.y);
    dom.floatingMenu.querySelector('#fm-close').onclick = closeFloatingMenu;
    dom.floatingMenu.querySelector('#wl-hunt').onclick = function () {
      var cur = Sim().getState();
      if (typeof Sim().commandHuntAnimal === 'function') {
        Sim().commandHuntAnimal(cur.selectedCharId, animal.id);
      }
      playSfx('click');
      closeFloatingMenu();
      refreshAllUI(true);
    };
  }

  function openWaterMenu(gx, gy) {
    dom.floatingMenu.innerHTML =
      '<div class="floating-menu-header"><span>清澈水域</span><button class="floating-menu-close" id="fm-close">×</button></div>' +
      '<div class="floating-menu-list">' +
      '  <div class="action-item">' +
      '    <button class="action-main-btn" id="wt-drink"><span>💧 喝水</span><span class="action-tags">+口渴 · 免费补水</span></button>' +
      '  </div>' +
      '</div>';
    var pos = tileToStagePos(gx + 1, gy);
    positionFloatingMenu(pos.x, pos.y);
    dom.floatingMenu.querySelector('#fm-close').onclick = closeFloatingMenu;
    dom.floatingMenu.querySelector('#wt-drink').onclick = function () {
      var cur = Sim().getState();
      if (typeof Sim().commandDrinkWater === 'function') {
        Sim().commandDrinkWater(cur.selectedCharId, gx, gy);
      }
      playSfx('click');
      closeFloatingMenu();
      refreshAllUI(true);
    };
  }

  function openMoveSellMenu(item, gx, gy) {
    var assets = Assets();
    var spec = assets && assets.FURNITURE_MAP && assets.FURNITURE_MAP[item.typeId];
    var name = spec ? spec.name : item.typeId;
    var refund = spec ? Math.round((spec.cost || 0) * 0.8) : 0;

    dom.floatingMenu.innerHTML =
      '<div class="floating-menu-header"><span>' +
      escapeHtml(name) +
      '</span><button class="floating-menu-close" id="fm-close">×</button></div>' +
      '<div class="floating-menu-list">' +
      '  <button class="action-main-btn" id="ms-move"><span>📦 移动位置（免费）</span></button>' +
      '  <button class="action-main-btn" id="ms-sell"><span>💰 出售家具（+💰' +
      refund +
      '）</span></button>' +
      '</div>';

    var pos = tileToStagePos(gx + 1, gy);
    positionFloatingMenu(pos.x, pos.y);

    dom.floatingMenu.querySelector('#fm-close').onclick = closeFloatingMenu;
    dom.floatingMenu.querySelector('#ms-move').onclick = function () {
      uiState.moveUid = item.uid;
      uiState.selectedFurnitureId = item.typeId;
      uiState.rot = item.rot || 0;
      if (spec && spec.category) uiState.furnishCategory = spec.category;
      uiState.mode = 'furnish';
      closeFloatingMenu();
      playSfx('click');
      renderModeBar();
      renderDockTray();
      renderAreaRibbon(true);
      updateStageHint();
    };
    dom.floatingMenu.querySelector('#ms-sell').onclick = function () {
      Sim().sellFurniture(item.uid);
      playSfx('coin');
      closeFloatingMenu();
      refreshAllUI(true);
    };
  }

  function applyBuildAt(gx, gy) {
    var sim = Sim();
    if (uiState.buildSubTab === 'floor') {
      sim.paintFloor(gx, gy, uiState.selectedFloorId);
    } else {
      var wallVal = uiState.selectedWallId === '__eraser__' ? null : uiState.selectedWallId;
      sim.placeWall(gx, gy, wallVal);
    }
    refreshAllUI(true);
  }

  function handleTileLeftClick(tile, ev) {
    if (!tile) return;
    var sim = Sim();
    var state = sim.getState();

    if (uiState.mode === 'live') {
      if (typeof sim.getRaiderAt === 'function') {
        var raider = sim.getRaiderAt(tile.gx, tile.gy);
        if (raider) {
          closeFloatingMenu();
          var atkOk = typeof sim.commandAttackRaider === 'function'
            ? sim.commandAttackRaider(state.selectedCharId, raider.id)
            : false;
          if (atkOk) {
            uiState.attackTargetRing = {
              raiderId: raider.id,
              gx: tile.gx,
              gy: tile.gy,
              ttl: 0.9,
            };
            playSfx('sword');
          }
          refreshAllUI(true);
          return;
        }
      }
      if (typeof sim.getPoliceAt === 'function') {
        var officer = sim.getPoliceAt(tile.gx, tile.gy);
        if (officer) {
          closeFloatingMenu();
          var polOk = typeof sim.commandAttackPolice === 'function'
            ? sim.commandAttackPolice(state.selectedCharId, officer.id)
            : false;
          if (polOk) {
            uiState.attackTargetRing = {
              officerId: officer.id,
              gx: tile.gx,
              gy: tile.gy,
              ttl: 0.9,
            };
            playSfx('sword');
          }
          refreshAllUI(true);
          return;
        }
      }
      if (typeof sim.getWildlifeAt === 'function') {
        var animal = sim.getWildlifeAt(tile.gx, tile.gy);
        if (animal) {
          openWildlifeMenu(animal, tile.gx, tile.gy);
          playSfx('click');
          return;
        }
      }
      var ch = sim.getCharAt(tile.gx, tile.gy);
      if (ch) {
        openCharacterMenu(ch, tile.gx, tile.gy);
        playSfx('click');
        return;
      }
      var item = sim.getItemAt(tile.gx, tile.gy);
      if (item) {
        openFurnitureActionMenu(item, tile.gx, tile.gy);
        playSfx('click');
        return;
      }
      if (getFloorAt(state, tile.gx, tile.gy) === 'water' && typeof sim.commandDrinkWater === 'function') {
        openWaterMenu(tile.gx, tile.gy);
        playSfx('click');
        return;
      }
      closeFloatingMenu();
      var walkRes = sim.commandWalk(state.selectedCharId, tile.gx, tile.gy, !!ev.shiftKey);
      if (walkRes) {
        uiState.walkRing = { gx: tile.gx, gy: tile.gy, ttl: 0.75 };
        playSfx('click');
      }
      refreshAllUI(true);
      return;
    }

    if (uiState.mode === 'build') {
      uiState.isPainting = true;
      uiState.lastPaintKey = tile.gx + ',' + tile.gy;
      applyBuildAt(tile.gx, tile.gy);
      return;
    }

    if (uiState.mode === 'furnish') {
      var typeId = uiState.selectedFurnitureId;
      if (!typeId) return;
      var res = sim.placeFurniture(typeId, tile.gx, tile.gy, uiState.rot, uiState.moveUid);
      if (!res) return;
      if (uiState.moveUid) {
        uiState.moveUid = null;
        setMode('move');
      } else if (typeId === 'guard_turret') {
        renderDockTray();
        updateStageHint();
      }
      refreshAllUI(true);
      return;
    }

    if (uiState.mode === 'move') {
      var placed = sim.getItemAt(tile.gx, tile.gy);
      if (placed) {
        openMoveSellMenu(placed, tile.gx, tile.gy);
        playSfx('click');
      } else {
        closeFloatingMenu();
      }
    }
  }

  /* ==================== HUD, RIBBON, INSPECTOR, DOCK & MODALS ==================== */

  function getRecipeMeta(recipeId) {
    if (!recipeId || !Assets() || !Assets().CRAFT_RECIPE_MAP) return null;
    return Assets().CRAFT_RECIPE_MAP[recipeId] || null;
  }

  function resolveEquippedRecipeId(state, uidOrRecipeId) {
    if (!uidOrRecipeId) return null;
    if (Assets() && Assets().CRAFT_RECIPE_MAP && Assets().CRAFT_RECIPE_MAP[uidOrRecipeId]) {
      return uidOrRecipeId;
    }
    var armory = (state && state.armory) || [];
    for (var i = 0; i < armory.length; i++) {
      if (armory[i] && armory[i].uid === uidOrRecipeId) {
        return armory[i].recipeId || null;
      }
    }
    return null;
  }

  function getEquippedMeta(state, uidOrRecipeId) {
    return getRecipeMeta(resolveEquippedRecipeId(state, uidOrRecipeId));
  }

  function formatCountdown(sec) {
    var s = Math.max(0, Math.ceil(sec || 0));
    var mm = Math.floor(s / 60);
    var ss = s % 60;
    return (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss;
  }

  function renderTopHud(force) {
    var state = Sim().getState();
    var wishes = state.wishes || [];
    var claimableCount = 0;
    var activeWish = null;
    for (var i = 0; i < wishes.length; i++) {
      var w = wishes[i];
      if (!w.claimed && w.completed) claimableCount += 1;
      if (!w.claimed && !activeWish) activeWish = w;
    }
    var doneCount = wishes.filter(function (w) {
      return w.claimed;
    }).length;
    var preset = state.timePhase || getTimePresetFromMinutes(state.timeMinutes);
    var muted = AudioSys() && AudioSys().muted;
    var res = state.resources || {};
    var wood = Math.floor(res.wood || 0);
    var stone = Math.floor(res.stone || 0);
    var ore = Math.floor(res.ore || 0);
    var meat = Math.floor(res.meat || 0);
    var berries = Math.floor(res.berries || 0);
    var mushrooms = Math.floor(res.mushrooms || 0);
    var totalFood = meat + berries + mushrooms;
    var pendingTurrets = Math.floor(state.pendingCraftTurrets || 0);
    var raid = state.raid || {};
    var raidActive = !!raid.active;
    var aliveRaiders = (raid.raiders || []).filter(function (r) {
      return r && (r.hp == null || r.hp > 0);
    }).length;
    var daysUntil =
      typeof raid.daysUntilRaid === 'number'
        ? raid.daysUntilRaid
        : Math.max(0, (raid.nextRaidDay || 10) - (state.day || 1));
    var tp = state.taxPolice || {};
    var tpActive = !!tp.active;
    var tpSec = Math.max(0, Math.ceil(tp.countdownSec != null ? tp.countdownSec : 180));
    var tpOfficers = (tp.officers || []).filter(function (o) {
      return o && (o.hp == null || o.hp > 0);
    }).length;

    var sig = [
      state.day,
      Math.floor(state.timeMinutes || 0),
      preset,
      state.weather,
      state.speed,
      state.autonomy ? 1 : 0,
      Math.floor(state.money || 0),
      wood,
      stone,
      ore,
      meat,
      berries,
      mushrooms,
      pendingTurrets,
      raidActive ? 1 : 0,
      aliveRaiders,
      daysUntil,
      tpActive ? 1 : 0,
      tpSec,
      tpOfficers,
      getCozyScore(state),
      doneCount,
      claimableCount,
      activeWish ? activeWish.id : '',
      muted ? 1 : 0,
    ].join('|');

    if (!force && sig === uiState.lastHudSig) return;
    uiState.lastHudSig = sig;

    var weatherIcon = state.weather === 'rain' ? '🌧️雨' : state.weather === 'fireflies' ? '✨萤' : '☀️晴';
    var wishText = claimableCount > 0
      ? '🎁 心愿(' + claimableCount + ')'
      : activeWish
      ? '🎯 ' + activeWish.title
      : '🌟 全达成';

    var foodCls = totalFood === 0 ? 'food-pill empty' : totalFood <= 3 ? 'food-pill low' : 'food-pill';
    var raidPillCls = raidActive ? 'raid-pill active' : daysUntil <= 1 ? 'raid-pill warning' : 'raid-pill';
    var raidPillText = raidActive ? '🚨 袭击!' + aliveRaiders + '人' : '⚔️ ' + daysUntil + '天';
    var policePillCls = tpActive ? 'police-pill active' : 'police-pill';
    var policePillText = tpActive ? '🚨 查税中!' : '🚔 查税 ' + formatCountdown(tpSec);

    dom.topHud.innerHTML =
      '<div class="hud-group">' +
      '  <button class="px-btn menu-home-btn" id="btn-main-menu" title="主菜单">🏠</button>' +
      '  <span class="brand-badge">像素小屋</span>' +
      '  <span class="hud-pill">第' + (state.day || 1) + '天 ' + formatClock(state.timeMinutes) + '</span>' +
      '  <div class="seg-group" title="切换时段">' +
      '    <button class="px-btn ' + (preset === 'morning' ? 'active' : '') + '" data-preset="morning">晨</button>' +
      '    <button class="px-btn ' + (preset === 'noon' ? 'active' : '') + '" data-preset="noon">昼</button>' +
      '    <button class="px-btn ' + (preset === 'sunset' ? 'active' : '') + '" data-preset="sunset">暮</button>' +
      '    <button class="px-btn ' + (preset === 'night' ? 'active' : '') + '" data-preset="night">夜</button>' +
      '  </div>' +
      '  <button class="px-btn sky ' + (state.weather !== 'sunny' ? 'active' : '') + '" id="btn-weather" title="切换天气">' + weatherIcon + '</button>' +
      '</div>' +
      '<div class="hud-group">' +
      '  <div class="seg-group" title="模拟速度">' +
      '    <button class="px-btn ' + (state.speed === 0 ? 'active' : '') + '" data-speed="0">⏸</button>' +
      '    <button class="px-btn ' + (state.speed === 1 ? 'active' : '') + '" data-speed="1">1x</button>' +
      '    <button class="px-btn ' + (state.speed === 2 ? 'active' : '') + '" data-speed="2">2x</button>' +
      '    <button class="px-btn ' + (state.speed === 4 ? 'active' : '') + '" data-speed="4">4x</button>' +
      '  </div>' +
      '  <button class="px-btn mint ' + (state.autonomy ? 'active' : '') + '" id="btn-autonomy" title="开关居民自主行动">' +
      (state.autonomy ? '🤖自主' : '🤖手动') +
      '</button>' +
      '  <span class="hud-pill money">💰' + Math.floor(state.money || 0) + '</span>' +
      '  <span class="res-chips" title="木材 / 石料 / 晶石">' +
      '    <span class="res-chip wood">🪵' + wood + '</span>' +
      '    <span class="res-chip stone">🪨' + stone + '</span>' +
      '    <span class="res-chip ore">💎' + ore + '</span>' +
      '  </span>' +
      '  <span class="' + foodCls + '" title="食物储备：鲜肉 🍖' + meat + ' · 野果 🫐' + berries + ' · 蘑菇 🍄' + mushrooms + ' (仅能通过狩猎/采集获取)">' +
      '    <span>🍽️ 食物 ' + totalFood + '</span>' +
      '    <span class="food-breakdown">(🍖' + meat + '🫐' + berries + '🍄' + mushrooms + ')</span>' +
      '  </span>' +
      '  <button class="px-btn forge-btn" id="btn-craft" title="打开锻造工坊与装备库">⚒️锻造' +
      (pendingTurrets > 0 ? '<span class="btn-badge">' + pendingTurrets + '</span>' : '') +
      '</button>' +
      '  <button class="' + raidPillCls + '" id="btn-raid" title="距下次掠夺者袭击天数 / 袭击详情">' + escapeHtml(raidPillText) + '</button>' +
      '  <button class="' + policePillCls + '" id="btn-police" title="税务稽查倒计时 / 缴税面板">' + escapeHtml(policePillText) + '</button>' +
      '  <span class="hud-pill cozy" title="舒适度">✨' + getCozyScore(state) + '</span>' +
      '  <button class="wish-pill ' + (claimableCount > 0 ? 'has-claim' : '') + '" id="btn-wishes" title="查看每日心愿">' +
      (claimableCount > 0 ? '<span class="wish-badge">' + claimableCount + '</span>' : '') +
      '<span>' + escapeHtml(wishText) + '</span>' +
      '  </button>' +
      '  <button class="px-btn" id="btn-mute" title="静音开关">' + (muted ? '🔇' : '🔊') + '</button>' +
      '  <button class="px-btn" id="btn-save" title="立即保存">💾</button>' +
      '  <button class="px-btn danger" id="btn-reset" title="重置存档">↺</button>' +
      '  <button class="px-btn" id="btn-help" title="操作说明">?</button>' +
      '</div>';

    dom.topHud.querySelector('#btn-main-menu').onclick = function () {
      openMainMenu('title');
    };
    dom.topHud.querySelectorAll('[data-preset]').forEach(function (btn) {
      btn.onclick = function () {
        Sim().setTimePreset(btn.getAttribute('data-preset'));
        playSfx('click');
        refreshAllUI(true);
      };
    });
    dom.topHud.querySelectorAll('[data-speed]').forEach(function (btn) {
      btn.onclick = function () {
        Sim().setSpeed(Number(btn.getAttribute('data-speed')));
        playSfx('click');
        refreshAllUI(true);
      };
    });
    dom.topHud.querySelector('#btn-weather').onclick = function () {
      var order = ['sunny', 'rain', 'fireflies'];
      var idx = order.indexOf(state.weather);
      var next = order[(idx + 1) % order.length];
      Sim().setWeather(next);
      playSfx('click');
      refreshAllUI(true);
    };
    dom.topHud.querySelector('#btn-autonomy').onclick = function () {
      Sim().toggleAutonomy();
      playSfx('click');
      refreshAllUI(true);
    };
    dom.topHud.querySelector('#btn-craft').onclick = function () {
      openCraftingModal(Sim().getState().selectedCharId, 'weapon');
    };
    dom.topHud.querySelector('#btn-raid').onclick = function () {
      uiState.raidPopoverOpen = !uiState.raidPopoverOpen;
      if (uiState.raidPopoverOpen) {
        if (uiState.wishesOpen) {
          uiState.wishesOpen = false;
          renderWishesPopover(true);
        }
        if (uiState.policePopoverOpen) {
          uiState.policePopoverOpen = false;
          renderPolicePopover(true);
        }
      }
      playSfx('click');
      renderRaidPopover(true);
    };
    dom.topHud.querySelector('#btn-police').onclick = function () {
      uiState.policePopoverOpen = !uiState.policePopoverOpen;
      if (uiState.policePopoverOpen) {
        if (uiState.wishesOpen) {
          uiState.wishesOpen = false;
          renderWishesPopover(true);
        }
        if (uiState.raidPopoverOpen) {
          uiState.raidPopoverOpen = false;
          renderRaidPopover(true);
        }
      }
      playSfx('click');
      renderPolicePopover(true);
    };
    dom.topHud.querySelector('#btn-wishes').onclick = function () {
      uiState.wishesOpen = !uiState.wishesOpen;
      if (uiState.wishesOpen) {
        if (uiState.raidPopoverOpen) {
          uiState.raidPopoverOpen = false;
          renderRaidPopover(true);
        }
        if (uiState.policePopoverOpen) {
          uiState.policePopoverOpen = false;
          renderPolicePopover(true);
        }
      }
      playSfx('click');
      renderWishesPopover(true);
    };
    dom.topHud.querySelector('#btn-mute').onclick = function () {
      if (AudioSys()) AudioSys().toggleMute();
      refreshAllUI(true);
    };
    dom.topHud.querySelector('#btn-save').onclick = function () {
      Sim().saveGame();
      playSfx('click');
      addToast('已保存小屋进度');
    };
    dom.topHud.querySelector('#btn-reset').onclick = function () {
      uiState.resetConfirmOpen = true;
      playSfx('click');
      renderModal();
    };
    dom.topHud.querySelector('#btn-help').onclick = function () {
      uiState.helpOpen = true;
      playSfx('click');
      renderModal();
    };
  }

  function getAreaDataObj(state, areaId) {
    if (!state) return null;
    var aid = areaId || state.currentAreaId || 'homestead';
    return (state.areas && state.areas[aid]) || null;
  }

  function getAreaWildlife(state, areaId) {
    var a = getAreaDataObj(state, areaId);
    if (a && Array.isArray(a.wildlife)) return a.wildlife;
    if (state && Array.isArray(state.wildlife)) return state.wildlife;
    return [];
  }

  function getAreaGraves(state, areaId) {
    var a = getAreaDataObj(state, areaId);
    if (a && Array.isArray(a.graves)) return a.graves;
    if (state && Array.isArray(state.graves)) return state.graves;
    return [];
  }

  function getAreaBuildPlan(state, areaId) {
    var a = getAreaDataObj(state, areaId);
    if (a && a.buildPlan) return a.buildPlan;
    if (state && state.buildPlan) return state.buildPlan;
    return null;
  }

  function startSelfBuildInArea(charId, areaId) {
    var sim = Sim();
    var state = sim.getState();
    var chars = getChars(state);
    var ch = chars.find(function (c) { return c.id === charId; }) || chars.find(function (c) { return !c.dead; });
    if (!ch) return;
    if (ch.dead) {
      playSfx('error');
      addToast('该居民已故，请先复活后再施工');
      return;
    }
    var targetArea = areaId || state.currentAreaId || 'homestead';
    if (ch.areaId !== targetArea && typeof sim.moveCharacterToArea === 'function') {
      sim.moveCharacterToArea(ch.id, targetArea);
    }
    if (typeof sim.commandBuildHouse === 'function') {
      sim.commandBuildHouse(ch.id, targetArea);
      playSfx('click');
      refreshAllUI(true);
    }
  }

  function renderAreaRibbon(force) {
    if (!dom.areaRibbon) return;
    var state = Sim().getState();
    var areas = getAreasSummaryList(state);
    var curAreaId = state.currentAreaId || (areas[0] && areas[0].id) || 'homestead';
    var curArea = getAreaMeta(curAreaId, state);
    var showTemplates =
      curArea.kind === 'empty_plot' || curArea.kind === 'home' || uiState.mode === 'build';
    var showSelfBuild = curArea.kind === 'empty_plot' || curArea.kind === 'wilderness' || showTemplates;
    var buildPlan = getAreaBuildPlan(state, curAreaId);
    var bpActive = !!(buildPlan && buildPlan.active);
    var bpDone = buildPlan ? (buildPlan.doneSteps || 0) : 0;
    var bpTotal = buildPlan ? (buildPlan.totalSteps || 0) : 0;

    var sig = [
      curAreaId,
      uiState.mode,
      showTemplates ? 1 : 0,
      bpActive ? 1 : 0,
      bpDone,
      bpTotal,
      areas
        .map(function (a) {
          return [a.id, a.residentCount || 0, a.cozyScore || 0].join(':');
        })
        .join(','),
    ].join('|');

    if (!force && sig === uiState.lastAreaSig) return;
    uiState.lastAreaSig = sig;

    var html = '<div class="area-tabs">';
    areas.forEach(function (area) {
      var active = area.id === curAreaId;
      html +=
        '<button class="area-tab ' +
        (active ? 'active' : '') +
        '" data-area-id="' +
        escapeHtml(area.id) +
        '" title="' +
        escapeHtml(area.desc || area.name) +
        '">' +
        '<span>' + escapeHtml((area.icon ? area.icon + ' ' : '') + area.name) + '</span>' +
        '<span class="area-count-pill">' + (area.residentCount || 0) + '</span>' +
        '<span class="area-cozy-pill">✨' + (area.cozyScore || 0) + '</span>' +
        '</button>';
    });
    html += '</div>';

    html += '<div class="plot-actions">';
    if (bpActive) {
      html += '<span class="build-progress-pill" title="居民正在自主盖房中">🔨 自建 ' + bpDone + '/' + bpTotal + '</span>';
    }
    if (showTemplates) {
      if (showSelfBuild && !bpActive) {
        html +=
          '<button class="px-btn compact build-house-btn" id="btn-ribbon-self-build" title="让当前居民亲自搬运材料并一步步盖出家具齐备的小屋">🏗️ 自主盖房</button>';
      }
      html +=
        '<button class="px-btn compact" data-ribbon-tpl="cabin" title="免费在建造区搭建木屋框架">🧱 木屋框架</button>' +
        '<button class="px-btn compact" data-ribbon-tpl="villa" title="免费在建造区搭建双房玻璃别墅">🪟 玻璃别墅</button>' +
        '<button class="px-btn compact danger" data-ribbon-tpl="clear" title="清空建造区墙体与家具并返还80%家具费">🧹 清空</button>';
    } else {
      if (showSelfBuild && !bpActive) {
        html += '<button class="px-btn compact build-house-btn" id="btn-ribbon-self-build" title="在当前区域自主盖房">🏗️ 自主盖房</button>';
      }
      if (curArea.desc) {
        html += '<span class="area-desc-pill">' + escapeHtml(curArea.desc) + '</span>';
      }
    }
    html += '</div>';

    dom.areaRibbon.innerHTML = html;

    dom.areaRibbon.querySelectorAll('[data-area-id]').forEach(function (btn) {
      btn.onclick = function () {
        var aid = btn.getAttribute('data-area-id');
        if (aid === curAreaId) return;
        switchToArea(aid);
      };
    });
    var selfBuildBtn = dom.areaRibbon.querySelector('#btn-ribbon-self-build');
    if (selfBuildBtn) {
      selfBuildBtn.onclick = function () {
        startSelfBuildInArea(Sim().getState().selectedCharId, curAreaId);
      };
    }
    dom.areaRibbon.querySelectorAll('[data-ribbon-tpl]').forEach(function (btn) {
      btn.onclick = function () {
        runPlotTemplate(btn.getAttribute('data-ribbon-tpl'));
      };
    });
  }

  function renderLeftInspector(force) {
    var state = Sim().getState();
    var chars = getChars(state);
    var sel = chars.find(function (c) {
      return c.id === state.selectedCharId;
    }) || chars[0];

    if (!sel) return;

    var curAreaId = state.currentAreaId || 'homestead';
    var selAreaId = sel.areaId || curAreaId;
    var maxRes = state.maxResidents || Sim().MAX_RESIDENTS || 8;
    var n = sel.needs || {};
    var sk = sel.skills || {};
    var q = sel.queue || [];
    var curLabel = sel.currentAction ? sel.currentAction.label || sel.currentAction.id || '行动中' : '闲逛休息中';

    var eq = sel.equipment || {};
    var hp = Math.max(0, Math.round(sel.hp != null ? sel.hp : 100));
    var maxHp = Math.max(1, Math.round(sel.maxHp != null ? sel.maxHp : 100));
    var atk = Math.round(sel.atk != null ? sel.atk : 10);
    var def = Math.round(sel.def != null ? sel.def : 2);
    var combatLv = Math.max(1, Math.floor(sel.combatLv != null ? sel.combatLv : 1));
    var koSec = Math.ceil(sel.koTimer || 0);
    var isDead = !!sel.dead;
    var buildPlan = getAreaBuildPlan(state, selAreaId);
    var bpActive = !!(buildPlan && buildPlan.active);
    var bpDone = buildPlan ? (buildPlan.doneSteps || 0) : 0;
    var bpTotal = buildPlan ? (buildPlan.totalSteps || 0) : 0;

    var iRes = state.resources || {};
    var iMeat = Math.floor(iRes.meat || 0);
    var iBerries = Math.floor(iRes.berries || 0);
    var iMushrooms = Math.floor(iRes.mushrooms || 0);
    var iTotalFood = iMeat + iBerries + iMushrooms;

    var sig = [
      curAreaId,
      chars.length,
      chars
        .map(function (c) {
          return c.id + ':' + (c.areaId || '') + ':' + c.name + ':' + (c.dead ? 1 : 0);
        })
        .join(','),
      sel.id,
      sel.name,
      sel.trait,
      selAreaId,
      isDead ? 1 : 0,
      sel.deathCause || '',
      JSON.stringify(sel.appearance || {}),
      curLabel,
      q.map(function (a) { return a.label || a.id; }).join(','),
      Math.round(n.hunger || 0),
      Math.round(n.thirst != null ? n.thirst : 85),
      Math.round(n.energy || 0),
      Math.round(n.fun || 0),
      Math.round(n.hygiene || 0),
      Math.round(n.social || 0),
      Math.floor(sk.cooking || 0),
      Math.floor(sk.coding || 0),
      Math.floor(sk.creativity || 0),
      Math.floor(state.money || 0),
      iMeat,
      iBerries,
      iMushrooms,
      hp,
      maxHp,
      atk,
      def,
      combatLv,
      koSec,
      eq.weapon || '',
      eq.armor || '',
      (state.armory || []).length,
      bpActive ? 1 : 0,
      bpDone,
      bpTotal,
    ].join('|');

    if (!force && sig === uiState.lastInspectorSig) return;
    uiState.lastInspectorSig = sig;

    var portraitUrl = '';
    if (Assets() && typeof Assets().getCharacterPortraitDataURL === 'function') {
      portraitUrl = Assets().getCharacterPortraitDataURL(normalizeAppearance(sel.appearance), 'down', 0) || '';
    }
    var trait = getTraitInfo(sel.trait);
    var mood = getMoodBadge(sel);
    var canCreate = chars.length < maxRes;

    var html =
      '<div class="section-label"><span>小镇居民</span><span>' + chars.length + '/' + maxRes + '</span></div>' +
      '<div class="resident-tabs">';
    chars.forEach(function (c) {
      var cArea = getAreaMeta(c.areaId || curAreaId, state);
      var inOther = (c.areaId || curAreaId) !== curAreaId;
      html +=
        '<button class="resident-pill ' +
        (c.id === sel.id ? 'active ' : '') +
        (inOther ? 'other-area ' : '') +
        (c.dead ? 'dead ' : '') +
        '" data-char-id="' +
        escapeHtml(c.id) +
        '" title="' +
        escapeHtml(c.name + (c.dead ? ' (已故)' : ' · ' + cArea.name)) +
        '">' +
        '<span>' + escapeHtml(c.dead ? '🪦' : (cArea.icon || '🏡')) + '</span>' +
        '<span>' + escapeHtml(c.name) + '</span>' +
        '</button>';
    });
    html += '</div>';

    html +=
      '<button class="invite-btn" id="btn-invite" ' +
      (!canCreate ? 'disabled' : '') +
      '>' +
      (!canCreate ? '居民已满 (' + maxRes + '/' + maxRes + ')' : '+ 创建新角色 (免费)') +
      '</button>';

    if (isDead) {
      var causeText = sel.deathCause === 'thirst' ? '极度口渴脱水' : '极度饥饿力竭';
      var canRevive = Math.floor(state.money || 0) >= 150;
      html +=
        '<div class="dead-banner">' +
        '  <div class="dead-banner-title">🪦 已故 · 死因：' + escapeHtml(causeText) + '</div>' +
        '  <div class="dead-banner-btns">' +
        '    <button class="px-btn active" id="btn-revive-char" ' + (!canRevive ? 'disabled' : '') + '>✨ 复活 (💰150)</button>' +
        '    <button class="px-btn danger" id="btn-remove-dead">移出名单</button>' +
        '  </div>' +
        '</div>';
    } else if (selAreaId !== curAreaId) {
      var selArea = getAreaMeta(selAreaId, state);
      html +=
        '<div class="cross-area-banner">' +
        '  <div class="cross-area-title">📍 TA目前位于 ' + escapeHtml((selArea.icon || '') + ' ' + selArea.name) + '</div>' +
        '  <div class="cross-area-btns">' +
        '    <button class="px-btn sky active" id="btn-goto-char-area">📍 切换到TA所在区域</button>' +
        '    <button class="px-btn mint active" id="btn-summon-char">✨ 传送TA到这里</button>' +
        '  </div>' +
        '</div>';
    }

    html +=
      '<div class="profile-card">' +
      '  <div class="portrait-box">' +
      (portraitUrl ? '<img src="' + portraitUrl + '" alt="' + escapeHtml(sel.name) + '" />' : '') +
      '  </div>' +
      '  <div class="profile-meta">' +
      '    <div class="profile-name-row">' +
      '      <span class="profile-name">' + escapeHtml(sel.name) + '</span>' +
      '      <button class="mini-icon-btn" id="btn-rand-outfit" title="随机换装">🎲</button>' +
      '    </div>' +
      '    <div class="badge-row">' +
      '      <span class="tag-badge" title="' + escapeHtml(trait.desc) + '">' + escapeHtml(trait.name) + '</span>' +
      '      <span class="tag-badge ' + mood.cls + '">' + escapeHtml(mood.label) + '</span>' +
      '    </div>' +
      '    <button class="dressup-cta" id="btn-dressup">👗 换装定制</button>' +
      '  </div>' +
      '</div>';

    var weaponMeta = getEquippedMeta(state, eq.weapon);
    var armorMeta = getEquippedMeta(state, eq.armor);
    var hpPct = Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100)));
    var hpCol = hpPct >= 55 ? '#6bd490' : hpPct >= 28 ? '#f2c14e' : '#ef7474';

    html +=
      '<div class="inspector-box combat-box">' +
      '  <div class="section-label">' +
      '    <span>⚔️ 战斗属性</span>' +
      '    <span style="display:inline-flex;align-items:center;gap:4px;">' +
      (isDead
        ? '<span class="combat-ko-pill">🪦 已故</span>'
        : koSec > 0
        ? '<span class="combat-ko-pill">眩晕 ' + koSec + 's</span>'
        : '') +
      '      <button class="mini-icon-btn" id="btn-quick-equip" title="打开锻造与装备库">⚒️ 装备</button>' +
      '    </span>' +
      '  </div>' +
      '  <div class="need-row">' +
      '    <span class="need-label">❤️ HP</span>' +
      '    <div class="need-track"><div class="need-fill" style="width:' + hpPct + '%;background:' + hpCol + ';"></div></div>' +
      '    <span class="need-val" style="width:auto;min-width:42px;">' + hp + '/' + maxHp + '</span>' +
      '  </div>' +
      '  <div class="combat-stats-row">' +
      '    <span class="combat-stat-chip atk">⚔️ ATK ' + atk + '</span>' +
      '    <span class="combat-stat-chip def">🛡️ DEF ' + def + '</span>' +
      '    <span class="combat-stat-chip lv">Lv.' + combatLv + '</span>' +
      '  </div>' +
      '  <div class="equip-mini-row">' +
      '    <span class="equip-mini-tag ' + (weaponMeta ? 'equipped' : '') + '" title="' + escapeHtml(weaponMeta ? weaponMeta.name + ' (' + weaponMeta.desc + ')' : '未装备武器') + '">' + (weaponMeta && weaponMeta.weaponType === 'gun' ? '🔫 ' : '⚔️ ') + escapeHtml(weaponMeta ? weaponMeta.name : '徒手') + '</span>' +
      '    <span class="equip-mini-tag ' + (armorMeta ? 'equipped' : '') + '" title="' + escapeHtml(armorMeta ? armorMeta.name + ' (' + armorMeta.desc + ')' : '未装备防具') + '">🛡️ ' + escapeHtml(armorMeta ? armorMeta.name : '无防具') + '</span>' +
      '  </div>' +
      (!isDead
        ? '<button class="px-btn build-house-btn" id="btn-insp-self-build" style="width:100%;" ' +
          (bpActive ? 'disabled' : '') +
          ' title="让居民在当前所在区域采集材料并自主建造小屋">' +
          (bpActive ? '🔨 自建中 ' + bpDone + '/' + bpTotal : '🏗️ 自主盖房') +
          '</button>'
        : '') +
      '</div>';

    html +=
      '<div class="inspector-box">' +
      '  <div class="section-label"><span>当前行动</span><span>队列 ' + q.length + '/3</span></div>' +
      '  <div class="profile-name-row">' +
      '    <div class="current-action-line">▶ ' + escapeHtml(curLabel) + '</div>' +
      (sel.currentAction ? '<button class="mini-icon-btn" id="btn-cancel-cur" title="取消当前行动">×</button>' : '') +
      '  </div>' +
      '  <div class="queue-chips">';
    if (q.length === 0) {
      html += '<span style="font-size:11px;color:var(--text-muted);">暂无排队行动</span>';
    } else {
      q.forEach(function (act, idx) {
        html +=
          '<span class="queue-chip">' +
          escapeHtml(act.label || act.id || '行动') +
          '<button data-cancel-q="' + idx + '" title="取消">×</button></span>';
      });
    }
    html += '  </div></div>';

    html += '<div class="inspector-box"><div class="section-label"><span>基本需求</span><span>🍽️ 食物 ' + iTotalFood + '</span></div>';
    NEED_LABELS.forEach(function (nl) {
      var raw = n[nl.key];
      var val = Math.max(0, Math.min(100, Math.round(raw != null ? raw : (nl.key === 'thirst' ? 85 : 0))));
      var col = nl.key === 'thirst'
        ? (val >= 50 ? '#5bc0ff' : val >= 25 ? '#f2c14e' : '#ef7474')
        : (val >= 60 ? '#6bd490' : val >= 30 ? '#f2c14e' : '#ef7474');
      html +=
        '<div class="need-row">' +
        '  <span class="need-label">' + nl.label + '</span>' +
        '  <div class="need-track"><div class="need-fill" style="width:' + val + '%;background:' + col + ';"></div></div>' +
        '  <span class="need-val">' + val + '</span>' +
        '</div>';
    });
    if (!isDead) {
      if (iTotalFood === 0) {
        html += '<div class="pantry-empty-warn">⚠️ 无食物：去狩猎/采集</div>';
      } else {
        html += '<div class="pantry-row">';
        if (iBerries > 0) html += '<button class="px-btn pantry-btn" data-eat-food="berries" title="直接吃野果 (+38饥饿 +12口渴)">🫐 吃野果(' + iBerries + ')</button>';
        if (iMushrooms > 0) html += '<button class="px-btn pantry-btn" data-eat-food="mushrooms" title="直接吃蘑菇 (+32饥饿)">🍄 吃蘑菇(' + iMushrooms + ')</button>';
        if (iMeat > 0) html += '<button class="px-btn pantry-btn" data-eat-food="meat" title="直接吃鲜肉 (+25饥饿，灶台/营火烤肉更佳)">🍖 吃烤肉(' + iMeat + ')</button>';
        html += '</div>';
      }
    }
    html += '</div>';

    html += '<div class="inspector-box"><div class="section-label"><span>生活技能</span></div><div class="skills-row">';
    SKILL_LABELS.forEach(function (sl) {
      var lv = Math.floor(sk[sl.key] || 0);
      html += '<div class="skill-chip">' + sl.label + ' <strong>Lv.' + lv + '</strong></div>';
    });
    html += '</div></div>';

    dom.leftInspector.innerHTML = html;

    dom.leftInspector.querySelectorAll('[data-char-id]').forEach(function (btn) {
      btn.onclick = function () {
        Sim().selectCharacter(btn.getAttribute('data-char-id'));
        playSfx('click');
        refreshAllUI(true);
      };
    });
    dom.leftInspector.querySelector('#btn-invite').onclick = function () {
      if (!canCreate) {
        playSfx('error');
        addToast('居民人数已达上限 (' + maxRes + '/' + maxRes + ')');
        return;
      }
      openCreateModal();
    };
    var gotoAreaBtn = dom.leftInspector.querySelector('#btn-goto-char-area');
    if (gotoAreaBtn) {
      gotoAreaBtn.onclick = function () {
        switchToArea(selAreaId);
      };
    }
    var summonBtn = dom.leftInspector.querySelector('#btn-summon-char');
    if (summonBtn && typeof Sim().moveCharacterToArea === 'function') {
      summonBtn.onclick = function () {
        Sim().moveCharacterToArea(sel.id, curAreaId);
        refreshAllUI(true);
      };
    }
    dom.leftInspector.querySelector('#btn-dressup').onclick = function () {
      openEditCharacterModal(sel.id);
    };
    var quickEquipBtn = dom.leftInspector.querySelector('#btn-quick-equip');
    if (quickEquipBtn) {
      quickEquipBtn.onclick = function () {
        var hasArmory = (Sim().getState().armory || []).length > 0;
        openCraftingModal(sel.id, hasArmory ? 'armory' : 'weapon');
      };
    }
    var inspSelfBuildBtn = dom.leftInspector.querySelector('#btn-insp-self-build');
    if (inspSelfBuildBtn) {
      inspSelfBuildBtn.onclick = function () {
        startSelfBuildInArea(sel.id, selAreaId);
      };
    }
    var reviveBtn = dom.leftInspector.querySelector('#btn-revive-char');
    if (reviveBtn) {
      reviveBtn.onclick = function () {
        if (typeof Sim().reviveCharacter === 'function') {
          Sim().reviveCharacter(sel.id);
          playSfx('wish');
          refreshAllUI(true);
        }
      };
    }
    var removeDeadBtn = dom.leftInspector.querySelector('#btn-remove-dead');
    if (removeDeadBtn) {
      removeDeadBtn.onclick = function () {
        if (typeof Sim().removeDeadCharacter === 'function') {
          Sim().removeDeadCharacter(sel.id);
          playSfx('click');
          refreshAllUI(true);
        }
      };
    }
    dom.leftInspector.querySelector('#btn-rand-outfit').onclick = function () {
      Sim().randomizeOutfit(sel.id);
      playSfx('click');
      refreshAllUI(true);
    };
    var cancelCurBtn = dom.leftInspector.querySelector('#btn-cancel-cur');
    if (cancelCurBtn) {
      cancelCurBtn.onclick = function () {
        Sim().cancelAction(sel.id, -1);
        refreshAllUI(true);
      };
    }
    dom.leftInspector.querySelectorAll('[data-eat-food]').forEach(function (btn) {
      btn.onclick = function () {
        var foodType = btn.getAttribute('data-eat-food');
        if (typeof Sim().eatForagedFood === 'function') {
          Sim().eatForagedFood(sel.id, foodType);
          playSfx('click');
          refreshAllUI(true);
        }
      };
    });
    dom.leftInspector.querySelectorAll('[data-cancel-q]').forEach(function (btn) {
      btn.onclick = function () {
        var idx = Number(btn.getAttribute('data-cancel-q'));
        Sim().cancelAction(sel.id, idx);
        playSfx('click');
        refreshAllUI(true);
      };
    });
  }

  function renderModeBar() {
    var html = '<div class="mode-buttons">';
    MODE_TABS.forEach(function (tab) {
      html +=
        '<button class="mode-btn ' +
        (uiState.mode === tab.id ? 'active' : '') +
        '" data-mode="' +
        tab.id +
        '">' +
        tab.label +
        '</button>';
    });
    html += '</div>';
    html += '<div class="mode-status">滚轮缩放 · 右键/中键拖拽或WASD平移视图</div>';
    dom.modeBar.innerHTML = html;

    dom.modeBar.querySelectorAll('[data-mode]').forEach(function (btn) {
      btn.onclick = function () {
        setMode(btn.getAttribute('data-mode'));
      };
    });
  }

  function renderDockTray() {
    var assets = Assets();
    if (uiState.mode !== 'build' && uiState.mode !== 'furnish') {
      dom.dockTray.classList.add('hidden');
      dom.dockTray.innerHTML = '';
      return;
    }

    dom.dockTray.classList.remove('hidden');

    if (uiState.mode === 'build') {
      var floors = (assets && assets.FLOORS) || {};
      var walls = (assets && assets.WALLS) || {};
      var floorKeys = Object.keys(floors);
      var wallKeys = Object.keys(walls);
      var html =
        '<div class="tray-toolbar">' +
        '  <div class="tray-tabs">' +
        '    <button class="px-btn ' + (uiState.buildSubTab === 'floor' ? 'active' : '') + '" data-bsub="floor">🪵 地板画笔 (' + floorKeys.length + ')</button>' +
        '    <button class="px-btn ' + (uiState.buildSubTab === 'wall' ? 'active' : '') + '" data-bsub="wall">🧱 墙体门窗 (' + wallKeys.length + ')</button>' +
        '  </div>' +
        '  <div class="hud-group">' +
        '    <button class="px-btn compact" data-dock-tpl="cabin">🧱 木屋框架 (免费)</button>' +
        '    <button class="px-btn compact" data-dock-tpl="villa">🪟 玻璃别墅 (免费)</button>' +
        '    <button class="px-btn compact danger" data-dock-tpl="clear">🧹 清空地块</button>' +
        '  </div>' +
        '</div>' +
        '<div class="catalog-strip">';

      if (uiState.buildSubTab === 'floor') {
        floorKeys.forEach(function (fid) {
          var fl = floors[fid];
          var thumb = getThumb('floor', fid);
          html +=
            '<button class="catalog-card ' + (uiState.selectedFloorId === fid ? 'active' : '') + '" data-floor="' + escapeHtml(fid) + '">' +
            (thumb ? '<img src="' + thumb + '" alt="" />' : '') +
            '  <span class="catalog-name">' + escapeHtml(fl.name) + '</span>' +
            '  <span class="catalog-meta">' + (fl.cost ? '💰' + fl.cost : '免费') + '</span>' +
            '</button>';
        });
      } else {
        wallKeys.forEach(function (wid) {
          var wl = walls[wid];
          var thumb = getThumb('wall', wid);
          html +=
            '<button class="catalog-card ' + (uiState.selectedWallId === wid ? 'active' : '') + '" data-wall="' + escapeHtml(wid) + '">' +
            (thumb ? '<img src="' + thumb + '" alt="" />' : '') +
            '  <span class="catalog-name">' + escapeHtml(wl.name) + '</span>' +
            '  <span class="catalog-meta">' + (wl.cost ? '💰' + wl.cost : '免费') + '</span>' +
            '</button>';
        });
        html +=
          '<button class="catalog-card ' + (uiState.selectedWallId === '__eraser__' ? 'active' : '') + '" data-wall="__eraser__">' +
          '  <img src="' + getEraserIconDataURL() + '" alt="" />' +
          '  <span class="catalog-name">拆除墙体</span>' +
          '  <span class="catalog-meta">返还部分</span>' +
          '</button>';
      }

      html += '</div>';
      dom.dockTray.innerHTML = html;

      dom.dockTray.querySelectorAll('[data-bsub]').forEach(function (btn) {
        btn.onclick = function () {
          uiState.buildSubTab = btn.getAttribute('data-bsub');
          playSfx('click');
          renderDockTray();
        };
      });
      dom.dockTray.querySelectorAll('[data-dock-tpl]').forEach(function (btn) {
        btn.onclick = function () {
          runPlotTemplate(btn.getAttribute('data-dock-tpl'));
        };
      });
      dom.dockTray.querySelectorAll('[data-floor]').forEach(function (btn) {
        btn.onclick = function () {
          uiState.selectedFloorId = btn.getAttribute('data-floor');
          playSfx('click');
          renderDockTray();
        };
      });
      dom.dockTray.querySelectorAll('[data-wall]').forEach(function (btn) {
        btn.onclick = function () {
          uiState.selectedWallId = btn.getAttribute('data-wall');
          playSfx('click');
          renderDockTray();
        };
      });
      return;
    }

    // Furnish Mode
    var cats = (assets && assets.CATEGORIES) || [];
    var catalog = (assets && assets.FURNITURE_CATALOG) || [];
    var activeItems = catalog.filter(function (item) {
      return item.category === uiState.furnishCategory;
    });

    var fHtml = '<div class="tray-toolbar"><div class="tray-tabs">';
    cats.forEach(function (c) {
      var catCount = catalog.filter(function (it) {
        return it.category === c.id;
      }).length;
      fHtml +=
        '<button class="px-btn ' + (uiState.furnishCategory === c.id ? 'active' : '') + '" data-cat="' + escapeHtml(c.id) + '">' +
        escapeHtml(c.name) + ' (' + catCount + ')' +
        '</button>';
    });
    fHtml +=
      '</div>' +
      '<div class="hud-group">' +
      '  <button class="px-btn" id="btn-rotate-item">🔄 旋转 (R)</button>' +
      '  <button class="px-btn danger" id="btn-cancel-furnish">✕ 取消</button>' +
      '</div></div><div class="catalog-strip">';

    var pendingTurrets = (Sim().getState().pendingCraftTurrets || 0);
    activeItems.forEach(function (item) {
      var thumb = getThumb('furniture', item.id);
      var costHtml = item.id === 'guard_turret' && pendingTurrets > 0
        ? '<span style="color:var(--accent-mint);font-weight:800;">免费×' + pendingTurrets + '</span>'
        : '<span>💰' + item.cost + '</span>';
      fHtml +=
        '<button class="catalog-card ' + (uiState.selectedFurnitureId === item.id ? 'active' : '') + '" data-furn="' + escapeHtml(item.id) + '">' +
        (thumb ? '<img src="' + thumb + '" alt="" />' : '') +
        '  <span class="catalog-name">' + escapeHtml(item.name) + '</span>' +
        '  <span class="catalog-meta">' + costHtml + '<span>✨' + item.cozy + '</span></span>' +
        '</button>';
    });
    fHtml += '</div>';
    dom.dockTray.innerHTML = fHtml;

    dom.dockTray.querySelectorAll('[data-cat]').forEach(function (btn) {
      btn.onclick = function () {
        uiState.furnishCategory = btn.getAttribute('data-cat');
        var first = catalog.find(function (it) {
          return it.category === uiState.furnishCategory;
        });
        if (first && !uiState.moveUid) uiState.selectedFurnitureId = first.id;
        playSfx('click');
        renderDockTray();
      };
    });
    dom.dockTray.querySelectorAll('[data-furn]').forEach(function (btn) {
      btn.onclick = function () {
        uiState.moveUid = null;
        uiState.selectedFurnitureId = btn.getAttribute('data-furn');
        uiState.rot = 0;
        playSfx('click');
        renderDockTray();
        updateStageHint();
      };
    });
    dom.dockTray.querySelector('#btn-rotate-item').onclick = function () {
      uiState.rot = (uiState.rot + 1) % 4;
      playSfx('click');
    };
    dom.dockTray.querySelector('#btn-cancel-furnish').onclick = function () {
      uiState.moveUid = null;
      setMode('live');
    };
  }

  function renderWishesPopover(force) {
    if (!uiState.wishesOpen) {
      dom.wishesPopover.classList.add('hidden');
      return;
    }
    dom.wishesPopover.classList.remove('hidden');

    var state = Sim().getState();
    var wishes = state.wishes || [];
    var sig = wishes.map(function (w) {
      return [w.id, w.progress, w.target, w.completed ? 1 : 0, w.claimed ? 1 : 0].join(':');
    }).join('|');
    if (!force && sig === uiState.lastWishSig) return;
    uiState.lastWishSig = sig;

    var html =
      '<div class="popover-header"><span>🎯 每日小屋心愿</span><button class="floating-menu-close" id="wish-close">×</button></div>' +
      '<div class="popover-body">';

    wishes.forEach(function (w) {
      var btnHtml;
      if (w.claimed) {
        btnHtml = '<span class="tag-badge">已领取</span>';
      } else if (w.completed) {
        btnHtml = '<button class="px-btn active" data-claim="' + escapeHtml(w.id) + '">领 💰' + (w.reward || 0) + '</button>';
      } else {
        var prog = typeof w.progress === 'number' && typeof w.target === 'number' ? w.progress + '/' + w.target : '进行中';
        btnHtml = '<span class="tag-badge">' + escapeHtml(prog) + '</span>';
      }
      html +=
        '<div class="wish-row ' + (w.claimed ? 'claimed' : '') + '">' +
        '  <div class="wish-info">' +
        '    <div class="wish-title">' + escapeHtml(w.title) + '</div>' +
        '    <div class="wish-desc">' + escapeHtml(w.desc || '') + ' · 奖励 💰' + (w.reward || 0) + '</div>' +
        '  </div>' +
        '  <div>' + btnHtml + '</div>' +
        '</div>';
    });

    html += '</div>';
    dom.wishesPopover.innerHTML = html;

    dom.wishesPopover.querySelector('#wish-close').onclick = function () {
      uiState.wishesOpen = false;
      renderWishesPopover(true);
    };
    dom.wishesPopover.querySelectorAll('[data-claim]').forEach(function (btn) {
      btn.onclick = function () {
        var wid = btn.getAttribute('data-claim');
        Sim().claimWish(wid);
        playSfx('wish');
        refreshAllUI(true);
      };
    });
  }

  function renderRaidPopover(force) {
    if (!dom.raidPopover) return;
    if (!uiState.raidPopoverOpen) {
      dom.raidPopover.classList.add('hidden');
      return;
    }
    dom.raidPopover.classList.remove('hidden');

    var state = Sim().getState();
    var raid = state.raid || {};
    var chars = getChars(state);
    var raiders = (raid.raiders || []).filter(function (r) {
      return r && (r.hp == null || r.hp > 0);
    });
    var daysUntil =
      typeof raid.daysUntilRaid === 'number'
        ? raid.daysUntilRaid
        : Math.max(0, (raid.nextRaidDay || 10) - (state.day || 1));

    var sig = [
      raid.active ? 1 : 0,
      raid.wave || 0,
      raid.nextRaidDay || 10,
      daysUntil,
      raid.areaId || '',
      raid.wavesDefeated || 0,
      raiders.map(function (r) { return r.id + ':' + Math.round(r.hp || 0); }).join(','),
      chars.map(function (c) {
        var ceq = c.equipment || {};
        return [c.id, Math.round(c.hp || 0), Math.round(c.maxHp || 100), Math.round(c.atk || 10), Math.round(c.def || 2), c.combatLv || 1, Math.ceil(c.koTimer || 0), ceq.weapon || '', ceq.armor || ''].join(':');
      }).join(','),
    ].join('|');

    if (!force && sig === uiState.lastRaidSig) return;
    uiState.lastRaidSig = sig;

    var raidAreaMeta = getAreaMeta(raid.areaId || state.currentAreaId || 'homestead', state);
    var hasBoss = raiders.some(function (r) { return !!r.isBoss; });

    var html =
      '<div class="popover-header"><span>🛡️ 村庄防卫与袭击情报</span><button class="floating-menu-close" id="raid-close">×</button></div>' +
      '<div class="popover-body">' +
      '  <div class="raid-summary-card">' +
      '    <div class="raid-status-banner ' + (raid.active ? 'active' : '') + '">' +
      (raid.active
        ? '<span>🚨 第 ' + (raid.wave || 1) + ' 波袭击进行中！</span><span>剩 ' + raiders.length + ' 人' + (hasBoss ? ' (含首领)' : '') + '</span>'
        : '<span>⚔️ 下波袭击：第 ' + (raid.nextRaidDay || 10) + ' 天 18:00</span><span>距今 ' + daysUntil + ' 天</span>') +
      '    </div>' +
      '    <div style="font-size:11px;color:var(--text-muted);">' +
      (raid.active
        ? '袭击地点：' + escapeHtml((raidAreaMeta.icon || '') + ' ' + raidAreaMeta.name) + ' · 点击掠夺者可指挥居民优先集火！'
        : '已击退波次：' + (raid.wavesDefeated || 0) + ' · 预计第 ' + ((raid.wave || 0) + 1) + ' 波来袭 ' + Math.min(7, 2 + ((raid.wave || 0) + 1)) + ' 名掠夺者。') +
      '    </div>' +
      '    <div style="display:flex;gap:6px;">' +
      '      <button class="px-btn ' + (raid.active ? '' : 'danger') + '" style="flex:1;" id="btn-trigger-raid" ' + (raid.active ? 'disabled' : '') + '>' +
      (raid.active ? '🚨 袭击正在进行中...' : '⚡ 立即试炼袭击') +
      '</button>' +
      '      <button class="px-btn forge-btn" id="btn-raid-open-craft">⚒️ 锻造装备</button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="section-label"><span>居民战力总览</span><span>' + chars.length + '人</span></div>' +
      '  <div class="raid-defender-list">';

    chars.forEach(function (c) {
      var areaMeta = getAreaMeta(c.areaId || state.currentAreaId, state);
      var eq = c.equipment || {};
      var wp = getEquippedMeta(state, eq.weapon);
      var hp = Math.max(0, Math.round(c.hp != null ? c.hp : 100));
      var maxHp = Math.max(1, Math.round(c.maxHp != null ? c.maxHp : 100));
      html +=
        '<div class="raid-defender-row">' +
        '  <div>' +
        '    <div class="raid-defender-name">' + escapeHtml((areaMeta.icon || '') + ' ' + c.name) + ' <span style="color:var(--accent-gold);">Lv.' + (c.combatLv || 1) + '</span></div>' +
        '    <div class="raid-defender-meta">⚔️' + Math.round(c.atk || 10) + ' · 🛡️' + Math.round(c.def || 2) + ' · ' + escapeHtml(wp ? wp.name : '徒手') + '</div>' +
        '  </div>' +
        '  <div>' +
        (c.koTimer > 0
          ? '<span class="combat-ko-pill">眩晕 ' + Math.ceil(c.koTimer) + 's</span>'
          : '<span class="tag-badge ' + (hp < maxHp * 0.4 ? 'mood-low' : 'mood-good') + '">❤️ ' + hp + '/' + maxHp + '</span>') +
        '  </div>' +
        '</div>';
    });

    html += '</div></div>';
    dom.raidPopover.innerHTML = html;

    dom.raidPopover.querySelector('#raid-close').onclick = function () {
      uiState.raidPopoverOpen = false;
      renderRaidPopover(true);
    };
    var trigBtn = dom.raidPopover.querySelector('#btn-trigger-raid');
    if (trigBtn) {
      trigBtn.onclick = function () {
        if (typeof Sim().triggerRaidNow === 'function') {
          Sim().triggerRaidNow();
          uiState.raidPopoverOpen = false;
          renderRaidPopover(true);
          refreshAllUI(true);
        }
      };
    }
    var craftBtn = dom.raidPopover.querySelector('#btn-raid-open-craft');
    if (craftBtn) {
      craftBtn.onclick = function () {
        uiState.raidPopoverOpen = false;
        renderRaidPopover(true);
        openCraftingModal(Sim().getState().selectedCharId, 'weapon');
      };
    }
  }

  function renderPolicePopover(force) {
    if (!dom.policePopover) return;
    if (!uiState.policePopoverOpen) {
      dom.policePopover.classList.add('hidden');
      return;
    }
    dom.policePopover.classList.remove('hidden');

    var state = Sim().getState();
    var tp = state.taxPolice || {};
    var officers = (tp.officers || []).filter(function (o) {
      return o && (o.hp == null || o.hp > 0);
    });
    var sec = Math.max(0, Math.ceil(tp.countdownSec != null ? tp.countdownSec : 180));
    var money = Math.floor(state.money || 0);
    var taxDue = Math.floor(tp.taxDue || 120);

    var sig = [
      tp.active ? 1 : 0,
      sec,
      taxDue,
      tp.wantedLevel || 0,
      tp.visitsCount || 0,
      officers.length,
      money,
    ].join('|');

    if (!force && sig === uiState.lastPoliceSig) return;
    uiState.lastPoliceSig = sig;

    var tpArea = getAreaMeta(tp.areaId || state.currentAreaId || 'homestead', state);
    var html =
      '<div class="popover-header"><span>🚔 税务稽查与治安通缉</span><button class="floating-menu-close" id="police-close">×</button></div>' +
      '<div class="popover-body">' +
      '  <div class="raid-summary-card">' +
      '    <div class="raid-status-banner ' + (tp.active ? 'active' : '') + '">' +
      (tp.active
        ? '<span>🚨 查税警员正在执法！</span><span>' + officers.length + ' 名警员</span>'
        : '<span>⏱️ 下次上门查税：' + formatCountdown(sec) + '</span><span>通缉 Lv.' + (tp.wantedLevel || 0) + '</span>') +
      '    </div>' +
      '    <div style="font-size:11px;color:var(--text-muted);">' +
      (tp.active
        ? '稽查地点：' + escapeHtml((tpArea.icon || '') + ' ' + tpArea.name) + ' · 待补税款 💰' + taxDue + ' · 点击警员可抵抗或打开应对弹窗！'
        : '每 3 分钟稽查一次偷税收入。当前预估税额 💰' + taxDue + ' · 累计查税次数 ' + (tp.visitsCount || 0) + '。') +
      '    </div>' +
      '    <div style="display:flex;gap:6px;flex-wrap:wrap;">' +
      (tp.active
        ? '<button class="px-btn active" style="flex:1;" id="btn-pol-pay" ' + (money < taxDue ? 'disabled' : '') + '>💰 立即缴税 (💰' + taxDue + ')</button>' +
          '<button class="px-btn sky active" style="flex:1;" id="btn-pol-modal">📋 处理查税警报</button>'
        : '<button class="px-btn active" style="flex:1;" id="btn-pol-pay-early" ' + (money < taxDue ? 'disabled' : '') + '>💰 立即缴税 (💰' + taxDue + ')</button>' +
          '<button class="px-btn danger" style="flex:1;" id="btn-pol-trigger">⚡ 立即触发查税</button>') +
      '    </div>' +
      '  </div>' +
      '</div>';

    dom.policePopover.innerHTML = html;

    dom.policePopover.querySelector('#police-close').onclick = function () {
      uiState.policePopoverOpen = false;
      renderPolicePopover(true);
    };
    var payBtn = dom.policePopover.querySelector('#btn-pol-pay');
    if (payBtn) {
      payBtn.onclick = function () {
        if (typeof Sim().payTaxes === 'function') {
          Sim().payTaxes();
          uiState.policePopoverOpen = false;
          uiState.taxAlertModalOpen = false;
          renderPolicePopover(true);
          renderModal();
          refreshAllUI(true);
        }
      };
    }
    var payEarlyBtn = dom.policePopover.querySelector('#btn-pol-pay-early');
    if (payEarlyBtn) {
      payEarlyBtn.onclick = function () {
        if (typeof Sim().payTaxes === 'function') {
          Sim().payTaxes();
          uiState.policePopoverOpen = false;
          renderPolicePopover(true);
          refreshAllUI(true);
        }
      };
    }
    var modalBtn = dom.policePopover.querySelector('#btn-pol-modal');
    if (modalBtn) {
      modalBtn.onclick = function () {
        uiState.policePopoverOpen = false;
        uiState.taxAlertModalOpen = true;
        renderPolicePopover(true);
        renderModal();
      };
    }
    var trigBtn = dom.policePopover.querySelector('#btn-pol-trigger');
    if (trigBtn) {
      trigBtn.onclick = function () {
        if (typeof Sim().triggerTaxPoliceNow === 'function') {
          Sim().triggerTaxPoliceNow();
          uiState.policePopoverOpen = false;
          uiState.taxAlertModalOpen = true;
          renderPolicePopover(true);
          renderModal();
          refreshAllUI(true);
        }
      };
    }
  }

  function openCraftingModal(charId, tab) {
    var state = Sim().getState();
    var chars = getChars(state);
    var targetId = charId || state.selectedCharId || (chars[0] && chars[0].id) || null;
    uiState.craftTargetCharId = targetId;
    uiState.craftTab = tab || uiState.craftTab || 'weapon';
    uiState.craftModalOpen = true;
    uiState.raidPopoverOpen = false;
    uiState.wishesOpen = false;
    renderRaidPopover(true);
    renderWishesPopover(true);
    playSfx('click');
    renderModal();
  }

  function openCreateModal() {
    var opts = (Assets() && Assets().APPEARANCE_OPTIONS) || {};
    var names = ['米粒', '林风', '苏苏', '乐乐', '阿木', '星野', '桃子', '知夏'];
    var pick = names[Math.floor(Math.random() * names.length)];
    uiState.createCharacterModalMode = 'create';
    uiState.editingCharId = null;
    uiState.previewDir = 'down';
    uiState.previewWalkFrame = 0;
    uiState.previewWalking = false;
    uiState.previewWalkAcc = 0;
    uiState.createForm = {
      name: pick,
      trait: (opts.traits && opts.traits[0] && opts.traits[0].id) || 'cozy',
      appearance: normalizeAppearance({}),
    };
    uiState.createModalOpen = true;
    playSfx('click');
    renderModal();
  }

  function openEditCharacterModal(charId) {
    var state = Sim().getState();
    var chars = getChars(state);
    var ch = chars.find(function (c) {
      return c.id === charId;
    }) || chars.find(function (c) {
      return c.id === state.selectedCharId;
    });
    if (!ch) return;

    uiState.createCharacterModalMode = 'edit';
    uiState.editingCharId = ch.id;
    uiState.previewDir = 'down';
    uiState.previewWalkFrame = 0;
    uiState.previewWalking = false;
    uiState.previewWalkAcc = 0;
    uiState.createForm = {
      name: ch.name || '居民',
      trait: ch.trait || 'cozy',
      appearance: normalizeAppearance(ch.appearance),
    };
    uiState.createModalOpen = true;
    playSfx('click');
    renderModal();
  }

  function updateCreatorPreviewImg() {
    if (!uiState.createModalOpen || !uiState.createForm) return;
    var img = document.getElementById('cr-preview');
    if (!img || !Assets() || typeof Assets().getCharacterPortraitDataURL !== 'function') return;
    img.src = Assets().getCharacterPortraitDataURL(
      uiState.createForm.appearance,
      uiState.previewDir,
      uiState.previewWalkFrame
    ) || '';
  }

  function renderModal() {
    if (!uiState.createModalOpen && !uiState.helpOpen && !uiState.resetConfirmOpen && !uiState.craftModalOpen && !uiState.taxAlertModalOpen) {
      dom.modalBackdrop.classList.add('hidden');
      dom.modalBackdrop.innerHTML = '';
      return;
    }

    var prevFieldsCol = dom.modalBackdrop.querySelector('.fields-col');
    var prevScrollTop = prevFieldsCol ? prevFieldsCol.scrollTop : 0;

    dom.modalBackdrop.classList.remove('hidden');

    if (uiState.taxAlertModalOpen) {
      var tpState = Sim().getState();
      var tp = tpState.taxPolice || {};
      var taxDue = Math.floor(tp.taxDue || 120);
      var moneyNow = Math.floor(tpState.money || 0);
      var wantedLv = tp.wantedLevel || 0;
      var tpArea = getAreaMeta(tp.areaId || tpState.currentAreaId || 'homestead', tpState);

      dom.modalBackdrop.innerHTML =
        '<div class="modal-box" style="width:430px;">' +
        '  <div class="modal-header" style="background:#3d2230;color:#ffe6ea;"><span>🚔 税务稽查警报 · 查税上门！</span><button class="floating-menu-close" id="m-close">×</button></div>' +
        '  <div class="modal-body">' +
        '    <div class="tax-alert-box">' +
        '      <div style="display:flex;justify-content:space-between;align-items:center;">' +
        '        <span>稽查区域：' + escapeHtml((tpArea.icon || '') + ' ' + tpArea.name) + '</span>' +
        '        <span class="tag-badge mood-low">通缉 Lv.' + wantedLv + '</span>' +
        '      </div>' +
        '      <div>应补缴税款：<span class="tax-alert-amount">💰 ' + taxDue + '</span> <span style="color:var(--text-muted);">(当前持有 💰 ' + moneyNow + ')</span></div>' +
        '      <div style="font-size:11px;color:var(--text-muted);">税务警员已在地图边缘就位，请选择应对方式：</div>' +
        '    </div>' +
        '    <div class="tax-actions-col">' +
        '      <button class="px-btn active" id="tax-pay" ' + (moneyNow < taxDue ? 'disabled' : '') + '><span>💰 补缴税款 (💰' + taxDue + ')</span><span>和解撤离</span></button>' +
        '      <button class="px-btn sky active" id="tax-bluff"><span>📄 伪造账本巧辩</span><span>概率免税 / 失败加倍</span></button>' +
        '      <button class="px-btn danger" id="tax-evade"><span>🏃 拒缴逃税 / 武装抵抗</span><span>点击警员交火</span></button>' +
        '    </div>' +
        '  </div>' +
        '</div>';

      dom.modalBackdrop.querySelector('#m-close').onclick = function () {
        uiState.taxAlertModalOpen = false;
        renderModal();
      };
      dom.modalBackdrop.querySelector('#tax-pay').onclick = function () {
        if (typeof Sim().payTaxes === 'function') Sim().payTaxes();
        uiState.taxAlertModalOpen = false;
        renderModal();
        refreshAllUI(true);
      };
      dom.modalBackdrop.querySelector('#tax-bluff').onclick = function () {
        if (typeof Sim().bluffTaxPolice === 'function') Sim().bluffTaxPolice();
        uiState.taxAlertModalOpen = false;
        renderModal();
        refreshAllUI(true);
      };
      dom.modalBackdrop.querySelector('#tax-evade').onclick = function () {
        if (typeof Sim().evadeTaxPolice === 'function') Sim().evadeTaxPolice();
        uiState.taxAlertModalOpen = false;
        renderModal();
        refreshAllUI(true);
      };
      return;
    }

    if (uiState.craftModalOpen) {
      var craftState = Sim().getState();
      var craftChars = getChars(craftState);
      var targetChar =
        craftChars.find(function (c) { return c.id === uiState.craftTargetCharId; }) ||
        craftChars.find(function (c) { return c.id === craftState.selectedCharId; }) ||
        craftChars[0];
      if (targetChar) uiState.craftTargetCharId = targetChar.id;

      var cRes = craftState.resources || {};
      var woodCnt = Math.floor(cRes.wood || 0);
      var stoneCnt = Math.floor(cRes.stone || 0);
      var oreCnt = Math.floor(cRes.ore || 0);
      var meatCnt = Math.floor(cRes.meat || 0);
      var berryCnt = Math.floor(cRes.berries || 0);
      var mushCnt = Math.floor(cRes.mushrooms || 0);
      var pendingT = Math.floor(craftState.pendingCraftTurrets || 0);
      var recipes = (Assets() && Assets().CRAFT_RECIPES) || [];
      var armory = craftState.armory || [];

      var CRAFT_TABS = [
        { id: 'weapon', label: '⚔️ 武器与枪械' },
        { id: 'armor', label: '🛡️ 防具' },
        { id: 'consumable', label: '🧪 药剂与箭塔' },
        { id: 'armory', label: '🎒 装备库 (' + armory.length + ')' },
      ];

      var resCostLabels = { wood: '🪵', stone: '🪨', ore: '💎', meat: '🍖', berries: '🫐', mushrooms: '🍄' };

      function getRecipeIcon(rid) {
        if (Assets() && typeof Assets().getRecipeIconDataURL === 'function') {
          return Assets().getRecipeIconDataURL(rid) || '';
        }
        return '';
      }

      var cHtml =
        '<div class="modal-box craft-modal">' +
        '  <div class="modal-header"><span>⚒️ 锻造工坊与装备库</span><button class="floating-menu-close" id="m-close">×</button></div>' +
        '  <div class="modal-body">' +
        '    <div class="craft-top-bar">' +
        '      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
        '        <span class="res-chips">' +
        '          <span class="res-chip wood">🪵 ' + woodCnt + '</span>' +
        '          <span class="res-chip stone">🪨 ' + stoneCnt + '</span>' +
        '          <span class="res-chip ore">💎 ' + oreCnt + '</span>' +
        '          <span class="res-chip meat">🍖 ' + meatCnt + '</span>' +
        '          <span class="res-chip berries">🫐 ' + berryCnt + '</span>' +
        '          <span class="res-chip mushrooms">🍄 ' + mushCnt + '</span>' +
        '        </span>' +
        (pendingT > 0 ? '<span class="pending-turret-hint">🗼 待免费放置箭塔 ×' + pendingT + '</span>' : '') +
        '      </div>' +
        '      <div class="craft-target-wrap">' +
        '        <span>装备/使用目标：</span>' +
        '        <select class="px-select" id="craft-target-char">' +
        craftChars
          .map(function (c) {
            return (
              '<option value="' + escapeHtml(c.id) + '" ' + (targetChar && c.id === targetChar.id ? 'selected' : '') + '>' +
              escapeHtml(c.name + ' (Lv.' + (c.combatLv || 1) + ' · ⚔️' + Math.round(c.atk || 10) + ' · 🛡️' + Math.round(c.def || 2) + ')') +
              '</option>'
            );
          })
          .join('') +
        '        </select>' +
        '      </div>' +
        '    </div>' +
        '    <div class="craft-tabs">';

      CRAFT_TABS.forEach(function (t) {
        cHtml +=
          '<button class="px-btn ' + (uiState.craftTab === t.id ? 'active' : '') + '" data-craft-tab="' + t.id + '">' +
          escapeHtml(t.label) +
          '</button>';
      });
      cHtml += '</div><div class="recipe-grid">';

      if (uiState.craftTab === 'armory') {
        if (!armory.length) {
          cHtml += '<div class="armory-empty">🎒 装备库暂无装备，请先在「⚔️ 武器」或「🛡️ 防具」分页打造！</div>';
        } else {
          armory.forEach(function (entry) {
            var rMeta = getRecipeMeta(entry.recipeId) || { id: entry.recipeId, name: entry.recipeId, desc: '' };
            var holder = entry.equippedBy ? craftChars.find(function (c) { return c.id === entry.equippedBy; }) : null;
            var isTargetEquipped = targetChar && entry.equippedBy === targetChar.id;
            var iconUrl = getRecipeIcon(entry.recipeId);
            var typeBadge = '';
            if (rMeta.slot === 'weapon') {
              typeBadge = rMeta.weaponType === 'gun'
                ? '<span class="weapon-type-badge gun">🔫 远程</span>'
                : '<span class="weapon-type-badge melee">⚔️ 近战</span>';
            }
            cHtml +=
              '<div class="recipe-card">' +
              '  <div class="recipe-icon-box">' + (iconUrl ? '<img src="' + iconUrl + '" alt="" />' : '') + '</div>' +
              '  <div class="recipe-info">' +
              '    <div class="recipe-name">' + escapeHtml(rMeta.name) + typeBadge + '</div>' +
              '    <div class="recipe-desc">' + escapeHtml(rMeta.desc || '') + '</div>' +
              '    <div class="cost-chips">' +
              '      <span class="cost-chip ' + (holder ? 'ok' : '') + '">' +
              (holder ? '已装备: ' + escapeHtml(holder.name) : '闲置中') +
              '      </span>' +
              '    </div>' +
              '  </div>' +
              '  <div class="recipe-action">' +
              (isTargetEquipped
                ? '<button class="px-btn danger" data-unequip-slot="' + escapeHtml(entry.slot) + '">卸下</button>'
                : '<button class="px-btn active" data-equip-uid="' + escapeHtml(entry.uid) + '">装备</button>') +
              '  </div>' +
              '</div>';
          });
        }
      } else {
        var filtered = recipes.filter(function (r) {
          if (uiState.craftTab === 'consumable') {
            return r.slot === 'consumable' || r.slot === 'turret';
          }
          return r.slot === uiState.craftTab;
        });

        filtered.forEach(function (r) {
          var cost = r.cost || {};
          var canAfford = true;
          var costHtml = Object.keys(cost)
            .map(function (k) {
              var need = cost[k] || 0;
              var have = Math.floor(cRes[k] || 0);
              var ok = have >= need;
              if (!ok) canAfford = false;
              return '<span class="cost-chip ' + (ok ? 'ok' : 'lack') + '">' + (resCostLabels[k] || k) + ' ' + have + '/' + need + '</span>';
            })
            .join('');
          var btnLabel = r.slot === 'turret' ? '打造并放置' : r.slot === 'consumable' ? '使用' : '打造并装备';
          var iconUrl = getRecipeIcon(r.id);
          var wBadge = '';
          if (r.slot === 'weapon') {
            wBadge = r.weaponType === 'gun'
              ? '<span class="weapon-type-badge gun">🔫 远程</span>'
              : '<span class="weapon-type-badge melee">⚔️ 近战</span>';
          }

          cHtml +=
            '<div class="recipe-card">' +
            '  <div class="recipe-icon-box">' + (iconUrl ? '<img src="' + iconUrl + '" alt="" />' : '') + '</div>' +
            '  <div class="recipe-info">' +
            '    <div class="recipe-name">' + escapeHtml(r.name) + wBadge + '</div>' +
            '    <div class="recipe-desc">' + escapeHtml(r.desc || '') + '</div>' +
            '    <div class="cost-chips">' + costHtml + '</div>' +
            '  </div>' +
            '  <div class="recipe-action">' +
            '    <button class="px-btn ' + (canAfford ? 'active' : '') + '" data-craft-id="' + escapeHtml(r.id) + '" ' + (!canAfford ? 'disabled' : '') + '>' + btnLabel + '</button>' +
            '  </div>' +
            '</div>';
        });
      }

      cHtml +=
        '    </div>' +
        '  </div>' +
        '  <div class="modal-footer">' +
        '    <button class="px-btn" id="m-close-foot">关闭</button>' +
        '  </div>' +
        '</div>';

      dom.modalBackdrop.innerHTML = cHtml;

      dom.modalBackdrop.querySelector('#m-close').onclick =
        dom.modalBackdrop.querySelector('#m-close-foot').onclick = function () {
          uiState.craftModalOpen = false;
          renderModal();
        };

      var targetSelect = dom.modalBackdrop.querySelector('#craft-target-char');
      if (targetSelect) {
        targetSelect.onchange = function (e) {
          uiState.craftTargetCharId = e.target.value;
          playSfx('click');
          renderModal();
        };
      }

      dom.modalBackdrop.querySelectorAll('[data-craft-tab]').forEach(function (btn) {
        btn.onclick = function () {
          uiState.craftTab = btn.getAttribute('data-craft-tab');
          playSfx('click');
          renderModal();
        };
      });

      dom.modalBackdrop.querySelectorAll('[data-craft-id]').forEach(function (btn) {
        btn.onclick = function () {
          var rid = btn.getAttribute('data-craft-id');
          if (typeof Sim().craftItem !== 'function') return;
          var res = Sim().craftItem(rid, uiState.craftTargetCharId);
          if (!res) {
            playSfx('error');
            return;
          }
          if (rid === 'craft_turret') {
            uiState.craftModalOpen = false;
            renderModal();
            uiState.mode = 'furnish';
            uiState.furnishCategory = 'garden';
            uiState.selectedFurnitureId = 'guard_turret';
            uiState.moveUid = null;
            uiState.rot = 0;
            renderModeBar();
            renderDockTray();
            renderAreaRibbon(true);
            updateStageHint();
            refreshAllUI(true);
          } else {
            refreshAllUI(true);
            renderModal();
          }
        };
      });

      dom.modalBackdrop.querySelectorAll('[data-equip-uid]').forEach(function (btn) {
        btn.onclick = function () {
          var uid = btn.getAttribute('data-equip-uid');
          if (typeof Sim().equipItem === 'function' && uiState.craftTargetCharId) {
            Sim().equipItem(uiState.craftTargetCharId, uid);
            playSfx('click');
            refreshAllUI(true);
            renderModal();
          }
        };
      });

      dom.modalBackdrop.querySelectorAll('[data-unequip-slot]').forEach(function (btn) {
        btn.onclick = function () {
          var slot = btn.getAttribute('data-unequip-slot');
          if (typeof Sim().unequipSlot === 'function' && uiState.craftTargetCharId) {
            Sim().unequipSlot(uiState.craftTargetCharId, slot);
            playSfx('click');
            refreshAllUI(true);
            renderModal();
          }
        };
      });

      return;
    }

    if (uiState.resetConfirmOpen) {
      dom.modalBackdrop.innerHTML =
        '<div class="modal-box" style="width:360px;">' +
        '  <div class="modal-header"><span>↺ 重置小屋存档</span><button class="floating-menu-close" id="m-close">×</button></div>' +
        '  <div class="modal-body"><p>确定要清空当前进度，恢复 4 个初始区域与两位初始居民吗？</p></div>' +
        '  <div class="modal-footer">' +
        '    <button class="px-btn" id="m-cancel">取消</button>' +
        '    <button class="px-btn danger" id="m-confirm-reset">确认重置</button>' +
        '  </div>' +
        '</div>';
      dom.modalBackdrop.querySelector('#m-close').onclick =
        dom.modalBackdrop.querySelector('#m-cancel').onclick = function () {
          uiState.resetConfirmOpen = false;
          renderModal();
        };
      dom.modalBackdrop.querySelector('#m-confirm-reset').onclick = function () {
        uiState.resetConfirmOpen = false;
        Sim().resetGame();
        autoFitCamera();
        playSfx('click');
        addToast('已重置为初始像素小镇');
        renderModal();
        renderDockTray();
        refreshAllUI(true);
      };
      return;
    }

    if (uiState.helpOpen) {
      dom.modalBackdrop.innerHTML =
        '<div class="modal-box">' +
        '  <div class="modal-header"><span>❓ 像素小屋 V5 生存与扩建指南</span><button class="floating-menu-close" id="m-close">×</button></div>' +
        '  <div class="modal-body">' +
        '    <div class="help-list">' +
        '      <div class="help-item"><strong>🏠 主菜单与开局定制：</strong>点击左上角 <strong>🏠</strong> 可随时返回主菜单，支持自定义主角外观、选择双人/单人开局及 6 大起始地图。</div>' +
        '      <div class="help-item"><strong>🗺️ 6 大 36×24 广阔区域：</strong>🏡 暖阳小屋、🌱 晨风空地、🌊 湖畔空地、🌸 樱花广场、🌲 迷雾密林、🏜️ 落日峡谷，支持缩放(1x~4x)与自主盖房。</div>' +
        '      <div class="help-item"><strong>🍽️ 有限食物与采集狩猎：</strong>所有食物均须通过野外狩猎（🍖鲜肉）或采集浆果灌木/蘑菇/仙人掌（🫐/🍄）获得，冰箱/灶台进食会消耗对应食物。</div>' +
        '      <div class="help-item"><strong>💧 口渴与生死存亡：</strong>饥饿或口渴归零会持续扣血甚至留下墓碑（可花 💰150 复活）；点击水井或水边即可免费喝水。</div>' +
        '      <div class="help-item"><strong>🚔 3分钟税务稽查 & 🚨 10日掠夺者：</strong>每 3 分钟会有税务警员上门查税，可选择补缴、伪造账本巧辩或武装抵抗；点击敌人可指派居民集火！</div>' +
        '      <div class="help-item"><strong>⚒️ 17 种锻造配方与 49 种家具：</strong>打造近战武器、远程枪械、防具、食物补给与守卫箭塔，放置家具按 <strong>R</strong> 键旋转。</div>' +
        '    </div>' +
        '  </div>' +
        '  <div class="modal-footer help-modal-footer"><span class="help-credit">Made by CAE</span><button class="px-btn active" id="m-ok">知道了</button></div>' +
        '</div>';
      dom.modalBackdrop.querySelector('#m-close').onclick =
        dom.modalBackdrop.querySelector('#m-ok').onclick = function () {
          uiState.helpOpen = false;
          renderModal();
        };
      return;
    }

    // Character Creator & Dress-Up Studio Modal ('create' | 'edit')
    var opts = (Assets() && Assets().APPEARANCE_OPTIONS) || {};
    var form = uiState.createForm;
    var app = form.appearance;
    var isEdit = uiState.createCharacterModalMode === 'edit';
    var state = Sim().getState();
    var curArea = getAreaMeta(state.currentAreaId || 'homestead', state);

    var previewUrl = '';
    if (Assets() && typeof Assets().getCharacterPortraitDataURL === 'function') {
      previewUrl = Assets().getCharacterPortraitDataURL(app, uiState.previewDir, uiState.previewWalkFrame) || '';
    }

    function swatchRow(key, list) {
      return buildSwatchRowHtml(app, key, list);
    }

    function pillRow(key, list) {
      return buildPillRowHtml(app, key, list);
    }

    var modalTitle = isEdit
      ? '👗 换装定制工坊 · ' + (form.name || '居民')
      : '✨ 创建新角色 (免费 · 入住 ' + (curArea.icon || '') + ' ' + curArea.name + ')';
    var submitText = isEdit ? '💾 保存换装' : '✨ 创建并入住 (免费)';

    dom.modalBackdrop.innerHTML =
      '<div class="modal-box creator-modal">' +
      '  <div class="modal-header"><span>' + escapeHtml(modalTitle) + '</span><button class="floating-menu-close" id="m-close">×</button></div>' +
      '  <div class="modal-body">' +
      '    <div class="form-grid">' +
      '      <div class="preview-col">' +
      '        <div class="preview-frame">' +
      (previewUrl ? '<img id="cr-preview" src="' + previewUrl + '" alt="" />' : '') +
      '          <span class="preview-dir-tag">' + escapeHtml(PREVIEW_DIR_NAMES[uiState.previewDir] || '正面') + '</span>' +
      '        </div>' +
      '        <div class="preview-btn-row">' +
      '          <button type="button" class="px-btn" id="cr-rot-left">◀ 左转</button>' +
      '          <button type="button" class="px-btn" id="cr-rot-right">▶ 右转</button>' +
      '        </div>' +
      '        <button type="button" class="px-btn preview-col-fullbtn ' + (uiState.previewWalking ? 'mint active' : '') + '" id="cr-walk-toggle">🚶 行走预览</button>' +
      '        <button type="button" class="px-btn preview-col-fullbtn" id="cr-random">🎲 随机穿搭</button>' +
      '      </div>' +
      '      <div class="fields-col">' +
      '        <div class="field-row-2col">' +
      '          <div class="field-row"><label>居民昵称</label><input class="px-input" id="cr-name" maxlength="10" value="' + escapeHtml(form.name) + '" /></div>' +
      '          <div class="field-row"><label>性格特质</label><select class="px-select" id="cr-trait">' +
      (opts.traits || [])
        .map(function (t) {
          return '<option value="' + escapeHtml(t.id) + '" ' + (form.trait === t.id ? 'selected' : '') + '>' + escapeHtml(t.name + ' · ' + t.desc) + '</option>';
        })
        .join('') +
      '          </select></div>' +
      '        </div>' +
      '        <div class="field-row"><label>肤色</label><div class="swatch-row">' + swatchRow('skin', opts.skins) + '</div></div>' +
      '        <div class="field-row"><label>发型</label><div class="option-pills">' + pillRow('hairStyle', opts.hairStyles) + '</div></div>' +
      '        <div class="field-row"><label>发色</label><div class="swatch-row">' + swatchRow('hairColor', opts.hairColors) + '</div></div>' +
      '        <div class="field-row"><label>服装版型</label><div class="option-pills">' + pillRow('outfitStyle', opts.outfitStyles) + '</div></div>' +
      '        <div class="field-row"><label>上衣 / 主色调</label><div class="swatch-row">' + swatchRow('shirtColor', opts.shirtColors) + '</div></div>' +
      '        <div class="field-row"><label>下装颜色</label><div class="swatch-row">' + swatchRow('pantsColor', opts.pantsColors) + '</div></div>' +
      '        <div class="field-row"><label>头饰帽子</label><div class="option-pills">' + pillRow('hat', opts.hats) + '</div></div>' +
      '        <div class="field-row"><label>面部 / 颈部配饰</label><div class="option-pills">' + pillRow('accessory', opts.accessories) + '</div></div>' +
      '        <div class="field-row"><label>鞋履颜色</label><div class="swatch-row">' + swatchRow('shoesColor', opts.shoesColors) + '</div></div>' +
      '      </div>' +
      '    </div>' +
      '  </div>' +
      '  <div class="modal-footer">' +
      '    <button class="px-btn" id="m-cancel">取消</button>' +
      '    <button class="px-btn active" id="cr-submit">' + escapeHtml(submitText) + '</button>' +
      '  </div>' +
      '</div>';

    var newFieldsCol = dom.modalBackdrop.querySelector('.fields-col');
    if (newFieldsCol && prevScrollTop > 0) {
      newFieldsCol.scrollTop = prevScrollTop;
    }

    dom.modalBackdrop.querySelector('#m-close').onclick =
      dom.modalBackdrop.querySelector('#m-cancel').onclick = function () {
        uiState.createModalOpen = false;
        uiState.previewWalking = false;
        renderModal();
      };

    dom.modalBackdrop.querySelector('#cr-name').oninput = function (e) {
      form.name = e.target.value;
    };
    dom.modalBackdrop.querySelector('#cr-trait').onchange = function (e) {
      form.trait = e.target.value;
    };
    dom.modalBackdrop.querySelectorAll('[data-app-swatch]').forEach(function (btn) {
      btn.onclick = function () {
        app[btn.getAttribute('data-app-swatch')] = btn.getAttribute('data-val');
        playSfx('click');
        renderModal();
      };
    });
    dom.modalBackdrop.querySelectorAll('[data-app-opt]').forEach(function (btn) {
      btn.onclick = function () {
        app[btn.getAttribute('data-app-opt')] = btn.getAttribute('data-val');
        playSfx('click');
        renderModal();
      };
    });
    dom.modalBackdrop.querySelector('#cr-rot-left').onclick = function () {
      var idx = PREVIEW_DIRS.indexOf(uiState.previewDir);
      uiState.previewDir = PREVIEW_DIRS[(idx + 1) % PREVIEW_DIRS.length];
      playSfx('click');
      renderModal();
    };
    dom.modalBackdrop.querySelector('#cr-rot-right').onclick = function () {
      var idx = PREVIEW_DIRS.indexOf(uiState.previewDir);
      uiState.previewDir = PREVIEW_DIRS[(idx + PREVIEW_DIRS.length - 1) % PREVIEW_DIRS.length];
      playSfx('click');
      renderModal();
    };
    dom.modalBackdrop.querySelector('#cr-walk-toggle').onclick = function () {
      uiState.previewWalking = !uiState.previewWalking;
      if (!uiState.previewWalking) uiState.previewWalkFrame = 0;
      playSfx('click');
      renderModal();
    };
    dom.modalBackdrop.querySelector('#cr-random').onclick = function () {
      randomizeAppearanceObject(app, opts, !isEdit);
      playSfx('click');
      renderModal();
    };
    dom.modalBackdrop.querySelector('#cr-submit').onclick = function () {
      var trimmed = (form.name || '').trim() || (isEdit ? '居民' : '新邻居');
      var payloadApp = Object.assign({}, app);
      var res;
      if (isEdit && typeof Sim().updateCharacter === 'function') {
        res = Sim().updateCharacter(uiState.editingCharId, {
          name: trimmed,
          trait: form.trait,
          appearance: payloadApp,
        });
      } else {
        res = Sim().createResident({
          name: trimmed,
          trait: form.trait,
          areaId: Sim().getState().currentAreaId,
          appearance: payloadApp,
        });
      }
      if (!res) return;
      uiState.createModalOpen = false;
      uiState.previewWalking = false;
      playSfx('wish');
      renderModal();
      refreshAllUI(true);
    };
  }

  function buildSwatchRowHtml(app, key, list) {
    return (list || [])
      .map(function (col) {
        return (
          '<button type="button" class="swatch-btn ' +
          (app[key] === col ? 'active' : '') +
          '" data-app-swatch="' + key + '" data-val="' + escapeHtml(col) + '" style="background:' + escapeHtml(col) + ';"></button>'
        );
      })
      .join('');
  }

  function buildPillRowHtml(app, key, list) {
    return (list || [])
      .map(function (entry) {
        var id = typeof entry === 'string' ? entry : entry.id;
        var label = typeof entry === 'string' ? entry : entry.name;
        return (
          '<button type="button" class="option-pill ' +
          (app[key] === id ? 'active' : '') +
          '" data-app-opt="' + key + '" data-val="' + escapeHtml(id) + '">' +
          escapeHtml(label) +
          '</button>'
        );
      })
      .join('');
  }

  function randomizeAppearanceObject(app, opts, includeSkin) {
    function pickVal(arr, fb) {
      if (!arr || !arr.length) return fb;
      var item = arr[Math.floor(Math.random() * arr.length)];
      return typeof item === 'string' ? item : item.id;
    }
    if (includeSkin) {
      app.skin = pickVal(opts.skins, app.skin);
    }
    app.hairStyle = pickVal(opts.hairStyles, app.hairStyle);
    app.hairColor = pickVal(opts.hairColors, app.hairColor);
    app.outfitStyle = pickVal(opts.outfitStyles, app.outfitStyle);
    app.shirtColor = pickVal(opts.shirtColors, app.shirtColor);
    app.pantsColor = pickVal(opts.pantsColors, app.pantsColor);
    app.hat = pickVal(opts.hats, app.hat);
    app.accessory = pickVal(opts.accessories, app.accessory);
    app.shoesColor = pickVal(opts.shoesColors, app.shoesColor);
  }

  function initSetupForm() {
    var opts = (Assets() && Assets().APPEARANCE_OPTIONS) || {};
    uiState.menuPreviewDir = 'down';
    uiState.menuPreviewWalkFrame = 0;
    uiState.menuPreviewWalking = false;
    uiState.menuPreviewWalkAcc = 0;
    uiState.setupForm = {
      name: '小筑',
      trait: (opts.traits && opts.traits[0] && opts.traits[0].id) || 'cozy',
      appearance: normalizeAppearance({}),
      includeCompanion: true,
      startAreaId: 'homestead',
    };
  }

  function openMainMenu(view) {
    var sim = Sim();
    var state = sim && typeof sim.getState === 'function' ? sim.getState() : null;
    if (state && typeof state.speed === 'number' && state.speed > 0) {
      uiState.speedBeforeMenu = state.speed;
    } else if (!uiState.speedBeforeMenu || uiState.speedBeforeMenu <= 0) {
      uiState.speedBeforeMenu = 1;
    }
    if (sim && typeof sim.setSpeed === 'function') {
      sim.setSpeed(0);
    }
    closeFloatingMenu();
    uiState.wishesOpen = false;
    uiState.raidPopoverOpen = false;
    uiState.policePopoverOpen = false;
    renderWishesPopover(true);
    renderRaidPopover(true);
    renderPolicePopover(true);

    uiState.mainMenuOpen = true;
    uiState.mainMenuView = view === 'setup' ? 'setup' : 'title';
    if (uiState.mainMenuView === 'setup' && !uiState.setupForm) {
      initSetupForm();
    }
    playSfx('click');
    renderMainMenu();
    refreshAllUI(true);
  }

  function closeMainMenuAndResume() {
    uiState.mainMenuOpen = false;
    uiState.menuPreviewWalking = false;
    uiState.hasEnteredGame = true;
    var spd = uiState.speedBeforeMenu > 0 ? uiState.speedBeforeMenu : 1;
    if (Sim() && typeof Sim().setSpeed === 'function') {
      Sim().setSpeed(spd);
    }
    playSfx('click');
    renderMainMenu();
    autoFitCamera();
    refreshAllUI(true);
  }

  function updateSetupPreviewImg() {
    if (!uiState.mainMenuOpen || uiState.mainMenuView !== 'setup' || !uiState.setupForm) return;
    var img = document.getElementById('setup-preview');
    if (!img || !Assets() || typeof Assets().getCharacterPortraitDataURL !== 'function') return;
    img.src =
      Assets().getCharacterPortraitDataURL(
        uiState.setupForm.appearance,
        uiState.menuPreviewDir,
        uiState.menuPreviewWalkFrame
      ) || '';
  }

  function renderMainMenu() {
    if (!dom.mainMenuOverlay) return;
    if (!uiState.mainMenuOpen) {
      dom.mainMenuOverlay.classList.add('hidden');
      dom.mainMenuOverlay.innerHTML = '';
      return;
    }

    var prevScroll = 0;
    var prevFields = dom.mainMenuOverlay.querySelector('.setup-fields-col');
    if (prevFields) prevScroll = prevFields.scrollTop;

    dom.mainMenuOverlay.classList.remove('hidden');

    var sim = Sim();
    var muted = AudioSys() && AudioSys().muted;

    if (uiState.mainMenuView === 'title') {
      var hasSave = !!(sim && typeof sim.hasSavedGame === 'function' && sim.hasSavedGame());
      var savePrev = hasSave && typeof sim.getSavePreview === 'function' ? sim.getSavePreview() : null;
      var saveSummary = savePrev
        ? '第 ' +
          (savePrev.day || 1) +
          ' 天 · ' +
          (savePrev.residentCount || 1) +
          ' 位居民 · ' +
          (savePrev.areaName || '暖阳小屋')
        : '继续已保存的城镇进度';

      dom.mainMenuOverlay.innerHTML =
        '<div class="title-card">' +
        '  <div class="title-banner">' +
        '    <div class="title-emblem">🏡✨</div>' +
        '    <div class="title-heading">像素小屋 · PIXEL HOMESTEAD</div>' +
        '    <div class="title-subtitle">像素建造 · 生存采集 · 社区生活</div>' +
        '    <div class="cae-credit-badge">Made by CAE</div>' +
        '  </div>' +
        '  <div class="title-actions">' +
        (uiState.hasEnteredGame
          ? '<button class="menu-action-btn resume" id="mm-resume-cur">▶ 继续当前游戏</button>'
          : '') +
        (!uiState.hasEnteredGame && hasSave
          ? '<button class="menu-action-btn save-btn" id="mm-continue-save">' +
            '  <span>📂 继续上次存档</span>' +
            '  <span class="save-preview-meta">' + escapeHtml(saveSummary) + '</span>' +
            '</button>'
          : '') +
        '    <button class="menu-action-btn primary" id="mm-new-game">✨ 开始新游戏</button>' +
        '  </div>' +
        '  <div class="title-footer">' +
        '    <div class="title-footer-btns">' +
        '      <button class="px-btn" id="mm-mute" title="音效开关">' + (muted ? '🔇 静音' : '🔊 音效') + '</button>' +
        '      <button class="px-btn" id="mm-help" title="操作与生存指南">❓ 指南</button>' +
        '    </div>' +
        '    <span class="footer-credit-tag">Made by CAE</span>' +
        '  </div>' +
        '</div>';

      var resumeBtn = dom.mainMenuOverlay.querySelector('#mm-resume-cur');
      if (resumeBtn) {
        resumeBtn.onclick = closeMainMenuAndResume;
      }
      var contBtn = dom.mainMenuOverlay.querySelector('#mm-continue-save');
      if (contBtn) {
        contBtn.onclick = closeMainMenuAndResume;
      }
      dom.mainMenuOverlay.querySelector('#mm-new-game').onclick = function () {
        if (!uiState.setupForm) initSetupForm();
        uiState.mainMenuView = 'setup';
        playSfx('click');
        renderMainMenu();
      };
      dom.mainMenuOverlay.querySelector('#mm-mute').onclick = function () {
        if (AudioSys()) AudioSys().toggleMute();
        renderMainMenu();
        refreshAllUI(true);
      };
      dom.mainMenuOverlay.querySelector('#mm-help').onclick = function () {
        uiState.helpOpen = true;
        playSfx('click');
        renderModal();
      };
      return;
    }

    // New Game Setup View
    if (!uiState.setupForm) initSetupForm();
    var opts = (Assets() && Assets().APPEARANCE_OPTIONS) || {};
    var form = uiState.setupForm;
    var app = form.appearance;
    var previewUrl = '';
    if (Assets() && typeof Assets().getCharacterPortraitDataURL === 'function') {
      previewUrl =
        Assets().getCharacterPortraitDataURL(app, uiState.menuPreviewDir, uiState.menuPreviewWalkFrame) || '';
    }
    var selectedMap =
      START_MAPS.find(function (m) {
        return m.id === form.startAreaId;
      }) || START_MAPS[0];

    var setupHtml =
      '<div class="setup-panel">' +
      '  <div class="setup-header">' +
      '    <span class="setup-header-title">✨ 开始新游戏 · 角色定制与起始地图</span>' +
      '    <span class="cae-credit-badge" style="margin-top:0;">Made by CAE</span>' +
      '  </div>' +
      '  <div class="setup-body">' +
      '    <div class="setup-col">' +
      '      <div class="setup-col-title"><span>🎨 自定义主角</span><span style="color:var(--text-muted);font-weight:600;">128×128 实时预览</span></div>' +
      '      <div class="setup-char-grid">' +
      '        <div class="setup-preview-col">' +
      '          <div class="preview-frame">' +
      (previewUrl ? '<img id="setup-preview" src="' + previewUrl + '" alt="" />' : '') +
      '            <span class="preview-dir-tag">' + escapeHtml(PREVIEW_DIR_NAMES[uiState.menuPreviewDir] || '正面') + '</span>' +
      '          </div>' +
      '          <div class="preview-btn-row">' +
      '            <button type="button" class="px-btn" id="setup-rot-left">◀ 左转</button>' +
      '            <button type="button" class="px-btn" id="setup-rot-right">▶ 右转</button>' +
      '          </div>' +
      '          <button type="button" class="px-btn preview-col-fullbtn ' + (uiState.menuPreviewWalking ? 'mint active' : '') + '" id="setup-walk-toggle">🚶 行走</button>' +
      '          <button type="button" class="px-btn preview-col-fullbtn" id="setup-random">🎲 随机</button>' +
      '          <label class="companion-toggle-box ' + (form.includeCompanion ? 'checked' : '') + '">' +
      '            <span class="companion-toggle-row">' +
      '              <input type="checkbox" id="setup-companion" ' + (form.includeCompanion ? 'checked' : '') + ' />' +
      '              <span>👥 带上初始伙伴</span>' +
      '            </span>' +
      '            <span class="companion-toggle-sub">' + (form.includeCompanion ? '双人开局（附带 1 位伙伴）' : '单人独行（仅主角开局）') + '</span>' +
      '          </label>' +
      '        </div>' +
      '        <div class="setup-fields-col">' +
      '          <div class="field-row-2col">' +
      '            <div class="field-row"><label>主角昵称</label><input class="px-input" id="setup-name" maxlength="10" value="' + escapeHtml(form.name) + '" /></div>' +
      '            <div class="field-row"><label>性格特质</label><select class="px-select" id="setup-trait">' +
      (opts.traits || [])
        .map(function (t) {
          return '<option value="' + escapeHtml(t.id) + '" ' + (form.trait === t.id ? 'selected' : '') + '>' + escapeHtml(t.name + ' · ' + t.desc) + '</option>';
        })
        .join('') +
      '            </select></div>' +
      '          </div>' +
      '          <div class="setup-row-2col">' +
      '            <div class="field-row"><label>肤色</label><div class="swatch-row">' + buildSwatchRowHtml(app, 'skin', opts.skins) + '</div></div>' +
      '            <div class="field-row"><label>鞋履颜色</label><div class="swatch-row">' + buildSwatchRowHtml(app, 'shoesColor', opts.shoesColors) + '</div></div>' +
      '          </div>' +
      '          <div class="field-row"><label>发型</label><div class="option-pills">' + buildPillRowHtml(app, 'hairStyle', opts.hairStyles) + '</div></div>' +
      '          <div class="setup-row-2col">' +
      '            <div class="field-row"><label>发色</label><div class="swatch-row">' + buildSwatchRowHtml(app, 'hairColor', opts.hairColors) + '</div></div>' +
      '            <div class="field-row"><label>下装颜色</label><div class="swatch-row">' + buildSwatchRowHtml(app, 'pantsColor', opts.pantsColors) + '</div></div>' +
      '          </div>' +
      '          <div class="field-row"><label>服装版型</label><div class="option-pills">' + buildPillRowHtml(app, 'outfitStyle', opts.outfitStyles) + '</div></div>' +
      '          <div class="field-row"><label>上衣 / 主色调</label><div class="swatch-row">' + buildSwatchRowHtml(app, 'shirtColor', opts.shirtColors) + '</div></div>' +
      '          <div class="field-row"><label>头饰帽子</label><div class="option-pills">' + buildPillRowHtml(app, 'hat', opts.hats) + '</div></div>' +
      '          <div class="field-row"><label>面部 / 颈部配饰</label><div class="option-pills">' + buildPillRowHtml(app, 'accessory', opts.accessories) + '</div></div>' +
      '        </div>' +
      '      </div>' +
      '    </div>' +
      '    <div class="setup-col">' +
      '      <div class="setup-col-title"><span>🗺️ 选择起始地图</span><span style="color:var(--text-muted);font-weight:600;">6 大 36×24 区域</span></div>' +
      '      <div class="map-grid">' +
      START_MAPS.map(function (mp) {
        var active = form.startAreaId === mp.id;
        return (
          '<button type="button" class="map-card ' + (active ? 'active' : '') + '" data-start-map="' + escapeHtml(mp.id) + '">' +
          '  <div class="map-card-top">' +
          '    <span class="map-card-title"><span>' + mp.icon + '</span><span>' + escapeHtml(mp.name) + '</span></span>' +
          '    <span class="map-card-tag">' + escapeHtml(mp.tag) + '</span>' +
          '  </div>' +
          '  <div class="map-card-desc">' + escapeHtml(mp.desc) + '</div>' +
          '</button>'
        );
      }).join('') +
      '      </div>' +
      '      <div class="setup-summary-strip">' +
      '        <span>主角：<strong>' + escapeHtml((form.name || '').trim() || '小筑') + '</strong> · ' + (form.includeCompanion ? '👥 双人开局' : '🧍 单人开局') + '</span>' +
      '        <span>起点：<strong>' + escapeHtml(selectedMap.icon + ' ' + selectedMap.name) + '</strong></span>' +
      '      </div>' +
      '    </div>' +
      '  </div>' +
      '  <div class="setup-footer">' +
      '    <button type="button" class="px-btn" id="setup-back">← 返回主菜单</button>' +
      '    <span class="footer-credit-tag">Made by CAE</span>' +
      '    <button type="button" class="px-btn setup-start-btn" id="setup-start">🚀 开始冒险 (进入世界)</button>' +
      '  </div>' +
      '</div>';

    dom.mainMenuOverlay.innerHTML = setupHtml;

    var newFields = dom.mainMenuOverlay.querySelector('.setup-fields-col');
    if (newFields && prevScroll > 0) newFields.scrollTop = prevScroll;

    dom.mainMenuOverlay.querySelector('#setup-name').oninput = function (e) {
      form.name = e.target.value;
      var strip = dom.mainMenuOverlay.querySelector('.setup-summary-strip strong');
      if (strip) strip.textContent = (form.name || '').trim() || '小筑';
    };
    dom.mainMenuOverlay.querySelector('#setup-trait').onchange = function (e) {
      form.trait = e.target.value;
      playSfx('click');
    };
    dom.mainMenuOverlay.querySelector('#setup-companion').onchange = function (e) {
      form.includeCompanion = !!e.target.checked;
      playSfx('click');
      renderMainMenu();
    };
    dom.mainMenuOverlay.querySelectorAll('[data-app-swatch]').forEach(function (btn) {
      btn.onclick = function () {
        app[btn.getAttribute('data-app-swatch')] = btn.getAttribute('data-val');
        playSfx('click');
        renderMainMenu();
      };
    });
    dom.mainMenuOverlay.querySelectorAll('[data-app-opt]').forEach(function (btn) {
      btn.onclick = function () {
        app[btn.getAttribute('data-app-opt')] = btn.getAttribute('data-val');
        playSfx('click');
        renderMainMenu();
      };
    });
    dom.mainMenuOverlay.querySelector('#setup-rot-left').onclick = function () {
      var idx = PREVIEW_DIRS.indexOf(uiState.menuPreviewDir);
      uiState.menuPreviewDir = PREVIEW_DIRS[(idx + 1) % PREVIEW_DIRS.length];
      playSfx('click');
      renderMainMenu();
    };
    dom.mainMenuOverlay.querySelector('#setup-rot-right').onclick = function () {
      var idx = PREVIEW_DIRS.indexOf(uiState.menuPreviewDir);
      uiState.menuPreviewDir = PREVIEW_DIRS[(idx + PREVIEW_DIRS.length - 1) % PREVIEW_DIRS.length];
      playSfx('click');
      renderMainMenu();
    };
    dom.mainMenuOverlay.querySelector('#setup-walk-toggle').onclick = function () {
      uiState.menuPreviewWalking = !uiState.menuPreviewWalking;
      if (!uiState.menuPreviewWalking) uiState.menuPreviewWalkFrame = 0;
      playSfx('click');
      renderMainMenu();
    };
    dom.mainMenuOverlay.querySelector('#setup-random').onclick = function () {
      randomizeAppearanceObject(app, opts, true);
      playSfx('click');
      renderMainMenu();
    };
    dom.mainMenuOverlay.querySelectorAll('[data-start-map]').forEach(function (btn) {
      btn.onclick = function () {
        form.startAreaId = btn.getAttribute('data-start-map');
        playSfx('click');
        renderMainMenu();
      };
    });
    dom.mainMenuOverlay.querySelector('#setup-back').onclick = function () {
      uiState.mainMenuView = 'title';
      uiState.menuPreviewWalking = false;
      playSfx('click');
      renderMainMenu();
    };
    dom.mainMenuOverlay.querySelector('#setup-start').onclick = function () {
      var trimmed = (form.name || '').trim() || '小筑';
      var payload = {
        playerChar: {
          name: trimmed,
          trait: form.trait,
          appearance: Object.assign({}, app),
        },
        includeCompanion: !!form.includeCompanion,
        startAreaId: form.startAreaId || 'homestead',
      };
      if (sim && typeof sim.startNewGame === 'function') {
        sim.startNewGame(payload);
      } else if (sim && typeof sim.resetGame === 'function') {
        sim.resetGame();
      }
      uiState.mainMenuOpen = false;
      uiState.menuPreviewWalking = false;
      uiState.hasEnteredGame = true;
      uiState.speedBeforeMenu = 1;
      uiState.mode = 'live';
      uiState.moveUid = null;
      uiState.walkRing = null;
      uiState.particles = [];
      closeFloatingMenu();
      renderMainMenu();
      renderModeBar();
      renderDockTray();
      updateStageHint();
      autoFitCamera();
      refreshAllUI(true);
      playSfx('victory');
      addToast('欢迎来到 ' + selectedMap.icon + ' ' + selectedMap.name + '，' + trimmed + '！');
    };
  }

  function renderToasts() {
    if (!dom.toastStack) return;
    dom.toastStack.innerHTML = uiState.toasts
      .map(function (t) {
        return '<div class="toast-msg">' + escapeHtml(t.text) + '</div>';
      })
      .join('');
  }

  function refreshAllUI(force) {
    renderTopHud(force);
    renderAreaRibbon(force);
    renderLeftInspector(force);
    if (uiState.wishesOpen) renderWishesPopover(force);
    if (uiState.raidPopoverOpen) renderRaidPopover(force);
    if (uiState.policePopoverOpen) renderPolicePopover(force);
  }

  /* ==================== RENDERING PIPELINE ==================== */

  function punchSteppedLight(ctx, cx, cy, radius) {
    var r = Math.max(8, Math.round(radius));
    var rings = [
      { ratio: 1.0, alpha: 0.35 },
      { ratio: 0.72, alpha: 0.65 },
      { ratio: 0.44, alpha: 0.95 },
    ];
    rings.forEach(function (ring) {
      var rr = Math.max(2, Math.round(r * ring.ratio));
      ctx.fillStyle = 'rgba(0,0,0,' + ring.alpha + ')';
      for (var dy = -rr; dy <= rr; dy++) {
        var dxMax = Math.floor(Math.sqrt(rr * rr - dy * dy));
        ctx.fillRect(Math.round(cx) - dxMax, Math.round(cy) + dy, dxMax * 2 + 1, 1);
      }
    });
  }

  function renderWorld(dt) {
    var assets = Assets();
    var sim = Sim();
    if (!assets || !sim) return;

    var state = sim.getState();
    var curAreaId = state.currentAreaId || 'homestead';
    var ambient = getAmbientInfo();
    var isNight = ambient.isNight;
    var animFrame = Math.floor(animTick * 60);
    var wallsMap = assets.WALLS || {};
    var furnMap = assets.FURNITURE_MAP || {};
    var items = getItems(state);
    var chars = getChars(state).filter(function (c) {
      return !c.areaId || c.areaId === curAreaId;
    });

    // 1. Floors
    wctxClear(worldCtx);
    for (var gy = 0; gy < GRID_H; gy++) {
      for (var gx = 0; gx < GRID_W; gx++) {
        var fid = getFloorAt(state, gx, gy);
        assets.drawFloor(worldCtx, fid, gx, gy, animFrame);
      }
    }

    // 2. Rugs + buildPlan blueprint markers + hover/build/placement ghost + walk target ring
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var sp = furnMap[it.typeId];
      if (sp && sp.isRug) {
        assets.drawFurniture(worldCtx, it, animFrame, isNight);
      }
    }

    var activeBuildPlan = getAreaBuildPlan(state, curAreaId);
    if (activeBuildPlan && activeBuildPlan.active && Array.isArray(activeBuildPlan.steps)) {
      worldCtx.save();
      worldCtx.setLineDash([2, 2]);
      for (var bpi = 0; bpi < activeBuildPlan.steps.length; bpi++) {
        var step = activeBuildPlan.steps[bpi];
        if (!step || step.done || step.gx == null || step.gy == null) continue;
        var stW = (step.w || 1) * TILE;
        var stH = (step.h || 1) * TILE;
        worldCtx.fillStyle = step.kind === 'furniture'
          ? 'rgba(107, 212, 144, 0.16)'
          : step.kind === 'wall'
          ? 'rgba(242, 193, 78, 0.18)'
          : 'rgba(107, 181, 255, 0.14)';
        worldCtx.fillRect(step.gx * TILE + 1, step.gy * TILE + 1, stW - 2, stH - 2);
        worldCtx.strokeStyle = step.kind === 'furniture'
          ? 'rgba(107, 212, 144, 0.72)'
          : step.kind === 'wall'
          ? 'rgba(242, 193, 78, 0.75)'
          : 'rgba(107, 181, 255, 0.6)';
        worldCtx.lineWidth = 1;
        worldCtx.strokeRect(step.gx * TILE + 0.5, step.gy * TILE + 0.5, stW - 1, stH - 1);
      }
      worldCtx.restore();
    }

    if (uiState.hoverTile) {
      var hx = uiState.hoverTile.gx;
      var hy = uiState.hoverTile.gy;

      if (uiState.mode === 'furnish' && uiState.selectedFurnitureId) {
        var fSpec = furnMap[uiState.selectedFurnitureId];
        var fp = getEffectiveFootprint(fSpec, uiState.rot);
        var canObj = sim.canPlaceFurniture(uiState.selectedFurnitureId, hx, hy, uiState.rot, uiState.moveUid);
        var ok = canObj === true || (canObj && canObj.ok !== false);

        worldCtx.save();
        worldCtx.globalAlpha = 0.65;
        assets.drawFurniture(
          worldCtx,
          {
            typeId: uiState.selectedFurnitureId,
            x: hx,
            y: hy,
            w: fp.w,
            h: fp.h,
            rot: uiState.rot,
          },
          animFrame,
          isNight
        );
        worldCtx.restore();

        worldCtx.fillStyle = ok ? 'rgba(92, 230, 138, 0.34)' : 'rgba(239, 100, 100, 0.38)';
        worldCtx.fillRect(hx * TILE, hy * TILE, fp.w * TILE, fp.h * TILE);
        worldCtx.strokeStyle = ok ? '#5ce68a' : '#ff6b6b';
        worldCtx.lineWidth = 1;
        worldCtx.strokeRect(hx * TILE + 0.5, hy * TILE + 0.5, fp.w * TILE - 1, fp.h * TILE - 1);
      } else if (uiState.mode === 'build') {
        worldCtx.fillStyle = 'rgba(242, 193, 78, 0.25)';
        worldCtx.fillRect(hx * TILE, hy * TILE, TILE, TILE);
        worldCtx.strokeStyle = '#f2c14e';
        worldCtx.lineWidth = 1;
        worldCtx.strokeRect(hx * TILE + 0.5, hy * TILE + 0.5, TILE - 1, TILE - 1);
      } else {
        worldCtx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        worldCtx.lineWidth = 1;
        worldCtx.strokeRect(hx * TILE + 0.5, hy * TILE + 0.5, TILE - 1, TILE - 1);
      }
    }

    if (uiState.walkRing && uiState.walkRing.ttl > 0) {
      var wr = uiState.walkRing;
      var pulse = Math.floor((wr.ttl * 10) % 2);
      worldCtx.strokeStyle = '#6bd490';
      worldCtx.lineWidth = 1;
      worldCtx.strokeRect(wr.gx * TILE + 2 + pulse, wr.gy * TILE + 2 + pulse, TILE - 4 - pulse * 2, TILE - 4 - pulse * 2);
    }

    // 3. Y-sorted walls, non-rug furniture, and characters (filtered to currentAreaId)
    var drawables = [];
    var lightSources = [];

    for (var wy = 0; wy < GRID_H; wy++) {
      for (var wx = 0; wx < GRID_W; wx++) {
        var wid = getWallAt(state, wx, wy);
        if (wid) {
          drawables.push({
            ySort: (wy + 1) * TILE,
            order: 0,
            kind: 'wall',
            wid: wid,
            gx: wx,
            gy: wy,
          });
          var wSpec = wallsMap[wid];
          if (wSpec && wSpec.isLightSource) {
            lightSources.push({
              cx: wx * TILE + 8,
              cy: wy * TILE + 6,
              r: wid === 'wall_glass' ? 52 : 44,
              color: wid === 'wall_glass' ? 'rgba(255, 224, 150, 0.85)' : null,
            });
          }
        }
      }
    }

    var itemByUid = Object.create(null);
    for (var fi = 0; fi < items.length; fi++) {
      var item = items[fi];
      itemByUid[item.uid] = item;
      var spec = furnMap[item.typeId];
      if (!spec || !spec.isRug) {
        var fpItem = getEffectiveFootprint(spec, item.rot);
        var ih = item.h || fpItem.h || 1;
        var iw = item.w || fpItem.w || 1;
        drawables.push({
          ySort: (item.y + ih) * TILE,
          order: 1,
          kind: 'furniture',
          item: item,
        });
        if (spec && spec.lightRadius) {
          lightSources.push({
            cx: (item.x + iw / 2) * TILE,
            cy: (item.y + ih / 2) * TILE,
            r: spec.lightRadius,
            color: spec.lightColor || null,
          });
        }
      }
    }

    for (var ci = 0; ci < chars.length; ci++) {
      var ch = chars[ci];
      if (ch.dead) continue;
      var charYSort = (ch.py || 0) + 8;
      if ((ch.pose === 'sleep' || ch.pose === 'bath') && ch.currentAction && ch.currentAction.itemUid) {
        var usedItem = itemByUid[ch.currentAction.itemUid];
        if (usedItem) {
          var uSpec = furnMap[usedItem.typeId];
          var uh = usedItem.h || (uSpec && uSpec.h) || 1;
          charYSort = (usedItem.y + uh) * TILE;
        }
      }
      drawables.push({
        ySort: charYSort,
        order: 2,
        kind: 'char',
        ch: ch,
      });
    }

    var areaGraves = getAreaGraves(state, curAreaId);
    for (var gri = 0; gri < areaGraves.length; gri++) {
      var gr = areaGraves[gri];
      if (!gr) continue;
      drawables.push({
        ySort: (gr.gy + 1) * TILE,
        order: 0,
        kind: 'grave',
        grave: gr,
      });
    }

    var areaWildlife = getAreaWildlife(state, curAreaId);
    for (var wli = 0; wli < areaWildlife.length; wli++) {
      var anim = areaWildlife[wli];
      if (!anim || (anim.hp != null && anim.hp <= 0)) continue;
      drawables.push({
        ySort: (anim.py || 0) + 8,
        order: 2,
        kind: 'wildlife',
        animal: anim,
      });
    }

    var raid = state.raid || {};
    var raidInArea = !!(raid.active && raid.areaId === curAreaId);
    var tp = state.taxPolice || {};
    var policeInArea = !!(tp.active && tp.areaId === curAreaId);
    if (dom.stageWrap) {
      dom.stageWrap.classList.toggle('raid-active', raidInArea);
      dom.stageWrap.classList.toggle('police-active', policeInArea);
    }
    var raiders = raidInArea && Array.isArray(raid.raiders) ? raid.raiders : [];
    for (var rdi = 0; rdi < raiders.length; rdi++) {
      var raider = raiders[rdi];
      if (!raider || (raider.hp != null && raider.hp <= 0)) continue;
      drawables.push({
        ySort: (raider.py || 0) + 8,
        order: 2,
        kind: 'raider',
        raider: raider,
      });
    }
    var officers = policeInArea && Array.isArray(tp.officers) ? tp.officers : [];
    for (var poi = 0; poi < officers.length; poi++) {
      var officer = officers[poi];
      if (!officer || (officer.hp != null && officer.hp <= 0)) continue;
      drawables.push({
        ySort: (officer.py || 0) + 8,
        order: 2,
        kind: 'police',
        officer: officer,
      });
    }

    drawables.sort(function (a, b) {
      if (a.ySort !== b.ySort) return a.ySort - b.ySort;
      return a.order - b.order;
    });

    for (var di = 0; di < drawables.length; di++) {
      var d = drawables[di];
      if (d.kind === 'wall') {
        assets.drawWall(worldCtx, d.wid, d.gx, d.gy, isNight);
      } else if (d.kind === 'furniture') {
        assets.drawFurniture(worldCtx, d.item, animFrame, isNight);
      } else if (d.kind === 'grave') {
        if (typeof assets.drawGrave === 'function') {
          assets.drawGrave(worldCtx, d.grave);
        }
      } else if (d.kind === 'wildlife') {
        if (typeof assets.drawWildlife === 'function') {
          assets.drawWildlife(worldCtx, d.animal, animFrame);
        }
      } else if (d.kind === 'raider') {
        if (typeof assets.drawRaider === 'function') {
          assets.drawRaider(worldCtx, d.raider, animFrame);
        }
      } else if (d.kind === 'police') {
        if (typeof assets.drawPolice === 'function') {
          assets.drawPolice(worldCtx, d.officer, animFrame);
        }
      } else {
        var renderCh = d.ch;
        if (renderCh && renderCh.equipment && (renderCh.equipment.weapon || renderCh.equipment.armor)) {
          renderCh = Object.assign({}, renderCh, {
            equipment: {
              weapon: resolveEquippedRecipeId(state, renderCh.equipment.weapon),
              armor: resolveEquippedRecipeId(state, renderCh.equipment.armor),
            },
          });
        }
        assets.drawCharacter(worldCtx, renderCh, animFrame);
      }
    }

    // Projectiles (arrows/bullets/lasers from raid & sparring) after Y-sorted pass
    if (typeof assets.drawProjectile === 'function') {
      var seenProj = [];
      var drawnProjIds = Object.create(null);
      var raidProjs = (raid && raid.areaId === curAreaId && Array.isArray(raid.projectiles)) ? raid.projectiles : [];
      var tpProjs = (tp && tp.areaId === curAreaId && Array.isArray(tp.projectiles)) ? tp.projectiles : [];
      var worldProjs = Array.isArray(state.projectiles) ? state.projectiles : [];
      var allProjs = raidProjs.concat(tpProjs, worldProjs);
      for (var pji = 0; pji < allProjs.length; pji++) {
        var proj = allProjs[pji];
        if (!proj) continue;
        if (proj.areaId && proj.areaId !== curAreaId) continue;
        if (proj.id != null) {
          if (drawnProjIds[proj.id]) continue;
          drawnProjIds[proj.id] = true;
        } else if (seenProj.indexOf(proj) >= 0) {
          continue;
        } else {
          seenProj.push(proj);
        }
        assets.drawProjectile(worldCtx, proj);
      }
    }

    // Crisp red target ring when clicking a raider or police officer to focus fire
    if (uiState.attackTargetRing && uiState.attackTargetRing.ttl > 0) {
      var atr = uiState.attackTargetRing;
      var targetUnit = atr.raiderId
        ? raiders.find(function (r) { return r.id === atr.raiderId; })
        : atr.officerId
        ? officers.find(function (o) { return o.id === atr.officerId; })
        : null;
      var rCx = targetUnit ? Math.round(targetUnit.px || atr.gx * TILE + 8) : atr.gx * TILE + 8;
      var rCy = targetUnit ? Math.round(targetUnit.py || atr.gy * TILE + 8) : atr.gy * TILE + 8;
      var rPulse = Math.floor((atr.ttl * 10) % 2);
      worldCtx.strokeStyle = '#ff4747';
      worldCtx.lineWidth = 1;
      worldCtx.strokeRect(rCx - 7 - rPulse, rCy - 7 - rPulse, 14 + rPulse * 2, 14 + rPulse * 2);
    }

    // Move-mode highlight over hovered item
    if (uiState.mode === 'move' && uiState.hoverTile) {
      var hItem = sim.getItemAt(uiState.hoverTile.gx, uiState.hoverTile.gy);
      if (hItem) {
        var hSpec = furnMap[hItem.typeId];
        var hw = hItem.w || (hSpec && hSpec.w) || 1;
        var hh = hItem.h || (hSpec && hSpec.h) || 1;
        worldCtx.strokeStyle = '#f2c14e';
        worldCtx.lineWidth = 1;
        worldCtx.strokeRect(hItem.x * TILE + 0.5, hItem.y * TILE + 0.5, hw * TILE - 1, hh * TILE - 1);
      }
    }

    // 4. Weather + bubbles + plumbob
    if (state.weather === 'rain') {
      worldCtx.fillStyle = 'rgba(155, 205, 255, 0.72)';
      for (var ri = 0; ri < uiState.rainDrops.length; ri++) {
        var rd = uiState.rainDrops[ri];
        rd.x -= rd.speed * 0.25 * dt;
        rd.y += rd.speed * dt;
        if (rd.y > WORLD_H) {
          rd.y = -4;
          rd.x = Math.random() * (WORLD_W + 40);
        }
        if (rd.x < -4) rd.x += WORLD_W + 40;
        var rx = Math.round(rd.x);
        var ry = Math.round(rd.y);
        worldCtx.fillRect(rx, ry, 1, 2);
        worldCtx.fillRect(rx - 1, ry + 2, 1, 2);
      }
    } else if (state.weather === 'fireflies') {
      for (var ffi = 0; ffi < uiState.fireflies.length; ffi++) {
        var ff = uiState.fireflies[ffi];
        ff.x += ff.vx * dt;
        ff.y += ff.vy * dt;
        if (ff.x < 0) ff.x += WORLD_W;
        if (ff.x > WORLD_W) ff.x -= WORLD_W;
        if (ff.y < 0) ff.y += WORLD_H;
        if (ff.y > WORLD_H) ff.y -= WORLD_H;
        var glow = 0.45 + 0.55 * Math.sin(animTick * 4 + ff.phase);
        if (glow > 0.25) {
          worldCtx.fillStyle = 'rgba(215, 255, 115, ' + glow.toFixed(2) + ')';
          worldCtx.fillRect(Math.round(ff.x), Math.round(ff.y), 2, 2);
        }
      }
    }

    for (var bi = 0; bi < chars.length; bi++) {
      var bc = chars[bi];
      if (bc.bubble && typeof assets.drawBubble === 'function') {
        var iconId = typeof bc.bubble === 'string' ? bc.bubble : bc.bubble.icon || bc.bubble.iconId;
        if (iconId) {
          assets.drawBubble(worldCtx, Math.round(bc.px), Math.round(bc.py - 23), iconId);
        }
      }
      if (bc.id === state.selectedCharId && typeof assets.drawPlumbob === 'function') {
        assets.drawPlumbob(worldCtx, Math.round(bc.px), Math.round(bc.py - (bc.bubble ? 40 : 28)), animTick * 60);
      }
    }

    // 5. Offscreen 384x256 Day/Night ambient lighting layer
    if (ambient.alpha > 0.02) {
      lightCtx.globalCompositeOperation = 'source-over';
      lightCtx.clearRect(0, 0, WORLD_W, WORLD_H);
      lightCtx.globalAlpha = ambient.alpha;
      lightCtx.fillStyle = ambient.color || '#0d1533';
      lightCtx.fillRect(0, 0, WORLD_W, WORLD_H);
      lightCtx.globalAlpha = 1;

      lightCtx.globalCompositeOperation = 'destination-out';
      for (var li = 0; li < lightSources.length; li++) {
        var ls = lightSources[li];
        punchSteppedLight(lightCtx, ls.cx, ls.cy, ls.r);
      }
      lightCtx.globalCompositeOperation = 'source-over';
      worldCtx.drawImage(lightCanvas, 0, 0);

      // Subtle warm/colored pixel glow around lamps, windows, street_lamp, arcade, cake_display, streaming_desk at night
      if (isNight) {
        worldCtx.save();
        for (var gi = 0; gi < lightSources.length; gi++) {
          var gl = lightSources[gi];
          if (gl.color) {
            worldCtx.globalAlpha = 0.11;
            worldCtx.fillStyle = gl.color;
          } else {
            worldCtx.globalAlpha = 1;
            worldCtx.fillStyle = 'rgba(255, 195, 100, 0.09)';
          }
          var gr = Math.round(gl.r * 0.48);
          for (var dy = -gr; dy <= gr; dy += 2) {
            var dx = Math.floor(Math.sqrt(gr * gr - dy * dy));
            worldCtx.fillRect(Math.round(gl.cx) - dx, Math.round(gl.cy) + dy, dx * 2, 2);
          }
        }
        worldCtx.restore();
      }
    }

    // Blit worldCanvas -> display canvas
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    var dctx = dom.canvas.getContext('2d');
    dctx.setTransform(1, 0, 0, 1, 0, 0);
    dctx.imageSmoothingEnabled = false;
    dctx.fillStyle = '#10141d';
    dctx.fillRect(0, 0, dom.canvas.width, dom.canvas.height);

    dctx.save();
    dctx.scale(dpr, dpr);
    dctx.imageSmoothingEnabled = false;
    var drawX = Math.round(uiState.cam.panX);
    var drawY = Math.round(uiState.cam.panY);
    var drawW = Math.round(WORLD_W * uiState.cam.zoom);
    var drawH = Math.round(WORLD_H * uiState.cam.zoom);

    dctx.drawImage(worldCanvas, drawX, drawY, drawW, drawH);
    dctx.strokeStyle = '#090b10';
    dctx.lineWidth = 2;
    dctx.strokeRect(drawX - 1, drawY - 1, drawW + 2, drawH + 2);

    // Floating particles rendered crisply in screen space
    for (var pi = uiState.particles.length - 1; pi >= 0; pi--) {
      var p = uiState.particles[pi];
      p.wx += p.vx * dt;
      p.wy += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        uiState.particles.splice(pi, 1);
        continue;
      }
      var sx = Math.round(uiState.cam.panX + p.wx * uiState.cam.zoom);
      var sy = Math.round(uiState.cam.panY + p.wy * uiState.cam.zoom);
      dctx.globalAlpha = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.45)));
      dctx.font = 'bold 13px system-ui, "PingFang SC", "Microsoft YaHei", monospace';
      dctx.textAlign = 'center';
      dctx.fillStyle = '#0b0e14';
      dctx.fillText(p.text, sx + 1, sy + 1);
      dctx.fillStyle = p.color;
      dctx.fillText(p.text, sx, sy);
    }
    dctx.restore();
  }

  function wctxClear(ctx) {
    ctx.clearRect(0, 0, WORLD_W, WORLD_H);
  }

  function updateCameraPan(dt) {
    var speed = 240 * dt;
    var moved = false;
    if (uiState.keysDown['KeyW'] || uiState.keysDown['ArrowUp']) {
      uiState.cam.panY += speed;
      moved = true;
    }
    if (uiState.keysDown['KeyS'] || uiState.keysDown['ArrowDown']) {
      uiState.cam.panY -= speed;
      moved = true;
    }
    if (uiState.keysDown['KeyA'] || uiState.keysDown['ArrowLeft']) {
      uiState.cam.panX += speed;
      moved = true;
    }
    if (uiState.keysDown['KeyD'] || uiState.keysDown['ArrowRight']) {
      uiState.cam.panX -= speed;
      moved = true;
    }
    if (moved) clampPan();
  }

  function mainLoop(ts) {
    if (!lastFrameTs) lastFrameTs = ts;
    var dt = Math.min(0.1, Math.max(0.001, (ts - lastFrameTs) / 1000));
    lastFrameTs = ts;
    animTick += dt;

    updateCameraPan(dt);
    if (uiState.walkRing) {
      uiState.walkRing.ttl -= dt;
      if (uiState.walkRing.ttl <= 0) uiState.walkRing = null;
    }
    if (uiState.attackTargetRing) {
      uiState.attackTargetRing.ttl -= dt;
      if (uiState.attackTargetRing.ttl <= 0) uiState.attackTargetRing = null;
    }
    if (uiState.toasts.length) {
      var changed = false;
      for (var i = uiState.toasts.length - 1; i >= 0; i--) {
        uiState.toasts[i].ttl -= dt;
        if (uiState.toasts[i].ttl <= 0) {
          uiState.toasts.splice(i, 1);
          changed = true;
        }
      }
      if (changed) renderToasts();
    }

    if (uiState.createModalOpen && uiState.previewWalking && uiState.createForm) {
      uiState.previewWalkAcc += dt;
      if (uiState.previewWalkAcc >= 0.18) {
        uiState.previewWalkAcc = 0;
        uiState.previewWalkFrame = (uiState.previewWalkFrame + 1) % 4;
        updateCreatorPreviewImg();
      }
    }

    if (uiState.mainMenuOpen && uiState.mainMenuView === 'setup' && uiState.menuPreviewWalking && uiState.setupForm) {
      uiState.menuPreviewWalkAcc += dt;
      if (uiState.menuPreviewWalkAcc >= 0.18) {
        uiState.menuPreviewWalkAcc = 0;
        uiState.menuPreviewWalkFrame = (uiState.menuPreviewWalkFrame + 1) % 4;
        updateSetupPreviewImg();
      }
    }

    if (!uiState.mainMenuOpen && Sim() && typeof Sim().tick === 'function') {
      Sim().tick(dt);
    }

    resizeDisplayCanvas();
    renderWorld(dt);
    refreshAllUI(false);

    global.requestAnimationFrame(mainLoop);
  }

  /* ==================== EVENTS & INPUT BINDING ==================== */

  function bindEvents() {
    var canvas = dom.canvas;

    canvas.addEventListener('contextmenu', function (e) {
      e.preventDefault();
    });

    canvas.addEventListener('mousedown', function (e) {
      if (AudioSys()) AudioSys().unlock();

      if (e.button === 1 || e.button === 2) {
        uiState.panDrag = {
          button: e.button,
          startX: e.clientX,
          startY: e.clientY,
          origPanX: uiState.cam.panX,
          origPanY: uiState.cam.panY,
          moved: false,
        };
        return;
      }

      if (e.button === 0) {
        var tile = screenToTile(e.clientX, e.clientY);
        uiState.hoverTile = tile;
        handleTileLeftClick(tile, e);
      }
    });

    global.addEventListener('mousemove', function (e) {
      if (uiState.panDrag) {
        var dx = e.clientX - uiState.panDrag.startX;
        var dy = e.clientY - uiState.panDrag.startY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) uiState.panDrag.moved = true;
        if (uiState.panDrag.moved) {
          uiState.cam.panX = Math.round(uiState.panDrag.origPanX + dx);
          uiState.cam.panY = Math.round(uiState.panDrag.origPanY + dy);
          clampPan();
        }
        return;
      }

      if (e.target === canvas) {
        var tile = screenToTile(e.clientX, e.clientY);
        uiState.hoverTile = tile;
        if (uiState.isPainting && uiState.mode === 'build' && tile) {
          var key = tile.gx + ',' + tile.gy;
          if (key !== uiState.lastPaintKey) {
            uiState.lastPaintKey = key;
            applyBuildAt(tile.gx, tile.gy);
          }
        }
      }
    });

    global.addEventListener('mouseup', function () {
      uiState.isPainting = false;
      uiState.lastPaintKey = null;

      if (uiState.panDrag) {
        var wasRightClick = uiState.panDrag.button === 2 && !uiState.panDrag.moved;
        uiState.panDrag = null;
        if (wasRightClick) {
          closeFloatingMenu();
          if (uiState.mode === 'furnish') {
            uiState.moveUid = null;
            setMode('live');
          }
        }
      }
    });

    canvas.addEventListener('mouseleave', function () {
      uiState.hoverTile = null;
    });

    canvas.addEventListener(
      'wheel',
      function (e) {
        e.preventDefault();
        var delta = e.deltaY < 0 ? 0.5 : -0.5;
        setZoom(uiState.cam.zoom + delta, e.clientX, e.clientY);
      },
      { passive: false }
    );

    document.getElementById('btn-zoom-in').onclick = function () {
      setZoom(uiState.cam.zoom + 0.5);
      playSfx('click');
    };
    document.getElementById('btn-zoom-out').onclick = function () {
      setZoom(uiState.cam.zoom - 0.5);
      playSfx('click');
    };
    document.getElementById('btn-recenter').onclick = function () {
      autoFitCamera();
      playSfx('click');
    };

    global.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      uiState.keysDown[e.code] = true;

      if (e.code === 'KeyR' && uiState.mode === 'furnish') {
        uiState.rot = (uiState.rot + 1) % 4;
        playSfx('click');
      } else if (e.code === 'Escape') {
        closeFloatingMenu();
        if (uiState.wishesOpen) {
          uiState.wishesOpen = false;
          renderWishesPopover(true);
        } else if (uiState.raidPopoverOpen) {
          uiState.raidPopoverOpen = false;
          renderRaidPopover(true);
        } else if (uiState.policePopoverOpen) {
          uiState.policePopoverOpen = false;
          renderPolicePopover(true);
        } else if (uiState.createModalOpen || uiState.helpOpen || uiState.resetConfirmOpen || uiState.craftModalOpen || uiState.taxAlertModalOpen) {
          uiState.createModalOpen = false;
          uiState.previewWalking = false;
          uiState.helpOpen = false;
          uiState.resetConfirmOpen = false;
          uiState.craftModalOpen = false;
          uiState.taxAlertModalOpen = false;
          renderModal();
        } else if (uiState.mainMenuOpen) {
          if (uiState.mainMenuView === 'setup') {
            uiState.mainMenuView = 'title';
            uiState.menuPreviewWalking = false;
            renderMainMenu();
          } else if (uiState.hasEnteredGame) {
            closeMainMenuAndResume();
          }
        } else if (uiState.mode === 'furnish') {
          uiState.moveUid = null;
          setMode('live');
        }
      }
    });

    global.addEventListener('keyup', function (e) {
      delete uiState.keysDown[e.code];
    });

    if (typeof ResizeObserver === 'function') {
      var ro = new ResizeObserver(function () {
        resizeDisplayCanvas();
      });
      ro.observe(dom.stageWrap);
    } else {
      global.addEventListener('resize', resizeDisplayCanvas);
    }
  }

  function subscribeSimEvents() {
    var sim = Sim();
    if (!sim || typeof sim.onEvent !== 'function') return;
    sim.onEvent(function (ev) {
      if (!ev) return;
      if (ev.type === 'particle') {
        spawnParticle(
          ev.wx != null ? ev.wx : (ev.gx || 0) * TILE + 8,
          ev.wy != null ? ev.wy : (ev.gy || 0) * TILE,
          ev.text || '',
          ev.color
        );
      } else if (ev.type === 'toast') {
        addToast(ev.text || ev.message);
      } else if (ev.type === 'sfx') {
        playSfx(ev.name || ev.sfx);
      } else if (ev.type === 'wishCompleted') {
        playSfx('wish');
        addToast('心愿达成：' + (ev.title || '') + '！点击右上角领取奖励');
      } else if (ev.type === 'open_dressup') {
        openEditCharacterModal(ev.charId || (Sim().getState() && Sim().getState().selectedCharId));
      } else if (ev.type === 'open_crafting') {
        openCraftingModal(ev.charId || (Sim().getState() && Sim().getState().selectedCharId), 'weapon');
      } else if (ev.type === 'character_died') {
        playSfx('death');
        refreshAllUI(true);
      } else if (ev.type === 'tax_police_arrived') {
        playSfx('siren');
        uiState.taxAlertModalOpen = true;
        renderModal();
        refreshAllUI(true);
      } else if (ev.type === 'tax_police_cleared' || ev.type === 'tax_police_hostile') {
        uiState.taxAlertModalOpen = false;
        renderModal();
        refreshAllUI(true);
      }
    });
  }

  function boot() {
    if (!Assets() || !Sim()) return;
    buildShell();
    Sim().init(true);
    var initState = Sim().getState();
    uiState.speedBeforeMenu = initState && initState.speed > 0 ? initState.speed : 1;
    if (typeof Sim().setSpeed === 'function') {
      Sim().setSpeed(0);
    }
    uiState.mainMenuOpen = true;
    uiState.mainMenuView = 'title';
    uiState.hasEnteredGame = false;
    subscribeSimEvents();
    bindEvents();
    renderModeBar();
    renderDockTray();
    updateStageHint();
    resizeDisplayCanvas();
    autoFitCamera();
    renderMainMenu();
    refreshAllUI(true);
    global.requestAnimationFrame(mainLoop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
