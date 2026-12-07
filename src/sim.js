(function (root) {
  'use strict';

  const STORAGE_KEY = 'pixel_life_sim_save_v5';
  const V4_STORAGE_KEY = 'pixel_life_sim_save_v4';
  const V3_STORAGE_KEY = 'pixel_life_sim_save_v3';
  const V2_STORAGE_KEY = 'pixel_life_sim_save_v2';
  const V1_STORAGE_KEY = 'pixel_life_sim_save_v1';
  const RESIDENT_COST = 0; // Free character creation in V2
  const MAX_RESIDENTS = 8;
  const MAX_QUEUE = 3;
  const WALK_SPEED_PX = 56; // pixels per sim-second (3.5 tiles/s)
  const SIM_MINUTES_PER_REAL_SEC = 3; // at 1x speed: 1 real sec = 3 sim minutes

  const AREA_ORDER = [
    'homestead',
    'meadow_plot',
    'lakeside_plot',
    'town_plaza',
    'pine_forest',
    'desert_canyon'
  ];

  const AREA_NAMES = {
    homestead: '暖阳小屋',
    meadow_plot: '晨风空地',
    lakeside_plot: '湖畔空地',
    town_plaza: '樱花广场',
    pine_forest: '迷雾密林',
    desert_canyon: '落日峡谷'
  };

  function getAssets() {
    return root.PixelAssets || {};
  }

  function getAudio() {
    return root.PixelAudio || null;
  }

  function playSfx(name) {
    try {
      const audio = getAudio();
      if (audio && typeof audio.play === 'function') {
        audio.play(name);
      }
    } catch (_) {
      // Ignore audio errors in restricted environments
    }
  }

  function clamp(val, min, max) {
    return val < min ? min : val > max ? max : val;
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pickRandom(arr) {
    if (!arr || !arr.length) return null;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // Fallback specs in case sim.js is inspected or unit-tested standalone before sprites.js loads
  const DEFAULT_FLOORS = {
    grass: { id: 'grass', name: '草地', cost: 0, walkable: true, color: '#6ea854' },
    stone: { id: 'stone', name: '石板路', cost: 4, walkable: true, color: '#9aa2ab' },
    wood: { id: 'wood', name: '木地板', cost: 6, walkable: true, color: '#c88e55' },
    tile: { id: 'tile', name: '方格砖', cost: 6, walkable: true, color: '#ebe5d8' },
    carpet: { id: 'carpet', name: '织纹地毯', cost: 8, walkable: true, color: '#c26d63' },
    tatami: { id: 'tatami', name: '榻榻米', cost: 10, walkable: true, color: '#cfc17e' },
    water: { id: 'water', name: '池塘水面', cost: 12, walkable: false, color: '#4d9de0' },
    sand: { id: 'sand', name: '沙滩细沙', cost: 4, walkable: true, color: '#e7d39b' },
    marble: { id: 'marble', name: '大理石砖', cost: 10, walkable: true, color: '#dde2e8' },
    deck: { id: 'deck', name: '露台木板', cost: 8, walkable: true, color: '#b97a49' },
    forest_floor: { id: 'forest_floor', name: '森林苔地', cost: 4, walkable: true, color: '#4a7c44' },
    red_rock: { id: 'red_rock', name: '峡谷红土', cost: 4, walkable: true, color: '#c67a52' }
  };

  const DEFAULT_WALLS = {
    wall_cream: { id: 'wall_cream', name: '奶油墙', cost: 8, walkable: false },
    wall_brick: { id: 'wall_brick', name: '红砖墙', cost: 10, walkable: false },
    wall_fence: { id: 'wall_fence', name: '木栅栏', cost: 6, walkable: false },
    wall_window: { id: 'wall_window', name: '暖光窗墙', cost: 14, walkable: false, isLightSource: true },
    wall_door: { id: 'wall_door', name: '木门框', cost: 12, walkable: true },
    wall_wood: { id: 'wall_wood', name: '原木墙', cost: 8, walkable: false },
    wall_pastel: { id: 'wall_pastel', name: '樱粉墙', cost: 10, walkable: false },
    wall_glass: { id: 'wall_glass', name: '落地玻璃窗', cost: 16, walkable: false, isLightSource: true }
  };

  // Fallback dimensions/costs so standalone Node tests work even without sprites.js loaded
  const DEFAULT_FURNITURE_FALLBACK = {
    bed: { id: 'bed', name: '单人木床', w: 1, h: 2, cost: 80, cozy: 4, isRug: false, rotatable: true },
    double_bed: { id: 'double_bed', name: '双人暖床', w: 2, h: 2, cost: 160, cozy: 8, isRug: false, rotatable: true },
    lamp: { id: 'lamp', name: '暖光台灯', w: 1, h: 1, cost: 35, cozy: 3, isRug: false, rotatable: false },
    wardrobe: { id: 'wardrobe', name: '原木衣柜', w: 1, h: 1, cost: 70, cozy: 3, isRug: false, rotatable: true },
    bunk_bed: { id: 'bunk_bed', name: '双层木床', w: 1, h: 2, cost: 130, cozy: 6, isRug: false, rotatable: true },
    vanity: { id: 'vanity', name: '梳妆台', w: 1, h: 1, cost: 85, cozy: 5, isRug: false, rotatable: true },
    nightstand: { id: 'nightstand', name: '床头柜', w: 1, h: 1, cost: 40, cozy: 2, isRug: false, rotatable: true },
    sofa: { id: 'sofa', name: '软绵沙发', w: 2, h: 1, cost: 110, cozy: 5, isRug: false, rotatable: true },
    tv: { id: 'tv', name: '复古电视', w: 1, h: 1, cost: 120, cozy: 4, isRug: false, rotatable: true },
    bookshelf: { id: 'bookshelf', name: '实木书架', w: 1, h: 1, cost: 65, cozy: 4, isRug: false, rotatable: true },
    guitar: { id: 'guitar', name: '民谣吉他', w: 1, h: 1, cost: 75, cozy: 4, isRug: false, rotatable: true },
    fireplace: { id: 'fireplace', name: '石砌壁炉', w: 2, h: 1, cost: 150, cozy: 8, isRug: false, rotatable: false },
    coffee_table: { id: 'coffee_table', name: '矮脚茶几', w: 2, h: 1, cost: 45, cozy: 2, isRug: false, rotatable: true },
    piano: { id: 'piano', name: '立式钢琴', w: 2, h: 1, cost: 180, cozy: 8, isRug: false, rotatable: true },
    arcade: { id: 'arcade', name: '像素街机', w: 1, h: 1, cost: 160, cozy: 5, isRug: false, rotatable: true },
    cat_tree: { id: 'cat_tree', name: '猫咪爬架', w: 1, h: 1, cost: 95, cozy: 6, isRug: false, rotatable: false },
    fridge: { id: 'fridge', name: '薄荷冰箱', w: 1, h: 1, cost: 100, cozy: 2, isRug: false, rotatable: true, actions: [{ id: 'eat_berries', label: '吃储备野果 (-1🫐)', duration: 2.5, icon: 'food', consumeFood: 'berries', needs: { hunger: 42, thirst: 12 }, pose: 'idle' }, { id: 'eat_meat_fridge', label: '享用鲜肉餐 (-1🍖)', duration: 2.8, icon: 'food', consumeFood: 'meat', needs: { hunger: 72, fun: 10 }, pose: 'idle' }] },
    stove: { id: 'stove', name: '暖心灶台', w: 1, h: 1, cost: 110, cozy: 3, isRug: false, rotatable: true, actions: [{ id: 'cook_meat', label: '炭烤鲜肉 (-1🍖)', duration: 3.5, icon: 'food', consumeFood: 'meat', needs: { hunger: 80, fun: 18 }, healHp: 30, skill: 'cooking', pose: 'work' }, { id: 'cook_soup', label: '野菇浓汤 (-1🍄)', duration: 3.5, icon: 'food', consumeFood: 'mushrooms', needs: { hunger: 60, thirst: 35, fun: 12 }, skill: 'cooking', pose: 'work' }] },
    dining_table: { id: 'dining_table', name: '木质餐桌', w: 2, h: 1, cost: 85, cozy: 4, isRug: false, rotatable: true, actions: [{ id: 'dine', label: '餐桌进食 (-1食物)', duration: 3, icon: 'food', consumeFood: 'any', needs: { hunger: 65, social: 12 }, pose: 'sit' }] },
    coffee_maker: { id: 'coffee_maker', name: '手冲咖啡机', w: 1, h: 1, cost: 65, cozy: 3, isRug: false, rotatable: true, actions: [{ id: 'drink_coffee', label: '喝手冲咖啡', duration: 2.5, icon: 'water', needs: { energy: 25, thirst: 55, fun: 10 }, pose: 'idle' }] },
    kitchen_counter: { id: 'kitchen_counter', name: '料理台', w: 1, h: 1, cost: 55, cozy: 3, isRug: false, rotatable: true, actions: [{ id: 'make_salad', label: '制作采集沙拉 (-1果/菇)', duration: 3, icon: 'food', consumeFood: 'any_forage', needs: { hunger: 55, thirst: 15 }, pose: 'work' }] },
    cake_display: { id: 'cake_display', name: '甜品展示柜', w: 2, h: 1, cost: 140, cozy: 7, isRug: false, rotatable: true, actions: [{ id: 'eat_berry_cake', label: '浆果甜点 (-1🫐)', duration: 2.5, icon: 'food', consumeFood: 'berries', needs: { hunger: 50, fun: 22 }, pose: 'idle' }] },
    tea_table: { id: 'tea_table', name: '日式茶桌', w: 2, h: 1, cost: 95, cozy: 6, isRug: false, rotatable: true, actions: [{ id: 'drink_tea', label: '品尝抹茶', duration: 3, icon: 'water', needs: { thirst: 65, fun: 18, social: 15 }, pose: 'sit' }] },
    bathtub: { id: 'bathtub', name: '泡泡浴缸', w: 2, h: 1, cost: 130, cozy: 5, isRug: false, rotatable: true },
    sink: { id: 'sink', name: '陶瓷洗手台', w: 1, h: 1, cost: 55, cozy: 2, isRug: false, rotatable: true, actions: [{ id: 'wash_hands', label: '洗漱解渴', duration: 2, icon: 'water', needs: { hygiene: 28, thirst: 55 }, pose: 'idle' }] },
    shower: { id: 'shower', name: '玻璃淋浴间', w: 1, h: 1, cost: 105, cozy: 4, isRug: false, rotatable: true },
    toilet: { id: 'toilet', name: '陶瓷马桶', w: 1, h: 1, cost: 65, cozy: 2, isRug: false, rotatable: true },
    computer_desk: { id: 'computer_desk', name: '像素工作台', w: 2, h: 1, cost: 150, cozy: 4, isRug: false, rotatable: true },
    easel: { id: 'easel', name: '松木画架', w: 1, h: 1, cost: 90, cozy: 5, isRug: false, rotatable: true },
    streaming_desk: { id: 'streaming_desk', name: '主播工作台', w: 2, h: 1, cost: 190, cozy: 6, isRug: false, rotatable: true },
    craft_bench: {
      id: 'craft_bench',
      name: '手工木工台',
      w: 2,
      h: 1,
      cost: 125,
      cozy: 5,
      isRug: false,
      rotatable: true,
      actions: [
        { id: 'open_crafting', label: '打开锻造工坊', duration: 0.5, icon: 'work', needs: {}, pose: 'work', openCrafting: true }
      ]
    },
    plant: { id: 'plant', name: '龟背竹盆栽', w: 1, h: 1, cost: 25, cozy: 3, isRug: false, rotatable: false },
    tree: {
      id: 'tree',
      name: '庭院大树',
      w: 2,
      h: 2,
      cost: 60,
      cozy: 6,
      isRug: false,
      rotatable: false,
      actions: [
        { id: 'chop_wood', label: '砍伐木材', duration: 3.5, icon: 'work', needs: { energy: -8 }, gather: 'wood', pose: 'work' }
      ]
    },
    flowers: { id: 'flowers', name: '五彩花圃', w: 1, h: 1, cost: 20, cozy: 3, isRug: false, rotatable: false },
    campfire: { id: 'campfire', name: '户外篝火', w: 1, h: 1, cost: 70, cozy: 5, isRug: false, rotatable: false, actions: [{ id: 'warm_fire', label: '围炉取暖', duration: 3, icon: 'heart', needs: { fun: 20, energy: 10 }, pose: 'sit' }, { id: 'cook_meat', label: '营火烤肉 (-1🍖)', duration: 3.5, icon: 'food', consumeFood: 'meat', needs: { hunger: 75, fun: 18 }, healHp: 25, skill: 'cooking', pose: 'work' }, { id: 'roast_berries', label: '烤野果串 (-1🫐)', duration: 2.8, icon: 'food', consumeFood: 'berries', needs: { hunger: 45, fun: 10 }, pose: 'work' }] },
    rug_cozy: { id: 'rug_cozy', name: '编织长地毯', w: 2, h: 1, cost: 40, cozy: 4, isRug: true, rotatable: true },
    rug_round: { id: 'rug_round', name: '圆形森系地毯', w: 2, h: 2, cost: 55, cozy: 5, isRug: true, rotatable: false },
    fountain: { id: 'fountain', name: '喷泉水池', w: 2, h: 2, cost: 160, cozy: 9, isRug: false, rotatable: false, actions: [{ id: 'drink_fountain', label: '掬水饮用', duration: 2.5, icon: 'water', needs: { thirst: 65, fun: 15 }, pose: 'idle' }] },
    park_bench: { id: 'park_bench', name: '公园长椅', w: 2, h: 1, cost: 60, cozy: 4, isRug: false, rotatable: true },
    street_lamp: { id: 'street_lamp', name: '复古路灯', w: 1, h: 1, cost: 55, cozy: 4, isRug: false, rotatable: false },
    sakura_tree: {
      id: 'sakura_tree',
      name: '樱花树',
      w: 2,
      h: 2,
      cost: 95,
      cozy: 8,
      isRug: false,
      rotatable: false,
      actions: [
        { id: 'chop_wood', label: '砍伐木材', duration: 3.5, icon: 'work', needs: { energy: -8 }, gather: 'wood', pose: 'work' }
      ]
    },
    hammock: { id: 'hammock', name: '庭院吊床', w: 2, h: 1, cost: 110, cozy: 7, isRug: false, rotatable: true },
    stone_rock: {
      id: 'stone_rock',
      name: '矿石巨岩',
      w: 1,
      h: 1,
      cost: 30,
      cozy: 1,
      isRug: false,
      rotatable: false,
      actions: [
        { id: 'mine_stone', label: '开采石料', duration: 3.5, icon: 'work', needs: { energy: -8 }, gather: 'stone', pose: 'work' }
      ]
    },
    iron_ore: {
      id: 'iron_ore',
      name: '晶石矿脉',
      w: 1,
      h: 1,
      cost: 50,
      cozy: 2,
      isRug: false,
      rotatable: false,
      actions: [
        { id: 'mine_ore', label: '挖掘矿晶', duration: 4, icon: 'work', needs: { energy: -10 }, gather: 'ore', pose: 'work' }
      ]
    },
    guard_turret: {
      id: 'guard_turret',
      name: '守卫箭塔',
      w: 1,
      h: 1,
      cost: 220,
      cozy: 4,
      isRug: false,
      rotatable: false,
      lightRadius: 32,
      actions: [
        { id: 'inspect_turret', label: '检修箭塔', duration: 2.5, icon: 'work', needs: { fun: 8 }, pose: 'work' }
      ]
    },
    water_well: {
      id: 'water_well',
      name: '古朴水井',
      w: 1,
      h: 1,
      cost: 45,
      cozy: 4,
      isRug: false,
      rotatable: false,
      lightRadius: 0,
      actions: [
        { id: 'drink_water', label: '打井水喝', duration: 2.5, icon: 'water', needs: { thirst: 85, hygiene: 10 }, pose: 'idle' }
      ]
    },
    berry_bush: {
      id: 'berry_bush',
      name: '浆果灌木',
      w: 1,
      h: 1,
      cost: 25,
      cozy: 3,
      isRug: false,
      rotatable: false,
      maxCharges: 3,
      actions: [
        { id: 'forage_berries', label: '采集野果 (+🫐)', duration: 3, icon: 'food', forage: 'berries', needs: { energy: -5 }, pose: 'work' }
      ]
    },
    mushroom_patch: {
      id: 'mushroom_patch',
      name: '野生蘑菇丛',
      w: 1,
      h: 1,
      cost: 25,
      cozy: 3,
      isRug: false,
      rotatable: false,
      maxCharges: 3,
      actions: [
        { id: 'forage_mushrooms', label: '采摘蘑菇 (+🍄)', duration: 3, icon: 'food', forage: 'mushrooms', needs: { energy: -5 }, pose: 'work' }
      ]
    },
    cactus: {
      id: 'cactus',
      name: '沙漠仙人掌',
      w: 1,
      h: 1,
      cost: 25,
      cozy: 3,
      isRug: false,
      rotatable: false,
      maxCharges: 2,
      actions: [
        { id: 'forage_cactus', label: '采仙人掌果 (+🫐+💧)', duration: 3, icon: 'water', forage: 'berries', needs: { thirst: 25, energy: -5 }, pose: 'work' }
      ]
    }
  };

  const DEFAULT_CRAFT_RECIPES = {
    wood_sword: { id: 'wood_sword', name: '木剑与手斧', slot: 'weapon', weaponType: 'melee', cost: { wood: 5 }, atk: 8, gatherBonus: 1, desc: '攻击+8 · 采集+1' },
    stone_axe: { id: 'stone_axe', name: '石刃战斧', slot: 'weapon', weaponType: 'melee', cost: { wood: 6, stone: 6 }, atk: 16, gatherBonus: 2, desc: '攻击+16 · 采集+2' },
    iron_blade: { id: 'iron_blade', name: '精钢长剑', slot: 'weapon', weaponType: 'melee', cost: { wood: 4, stone: 8, ore: 5 }, atk: 28, gatherBonus: 3, desc: '攻击+28 · 采集+3' },
    star_hammer: { id: 'star_hammer', name: '星晶战锤', slot: 'weapon', weaponType: 'melee', cost: { wood: 8, stone: 12, ore: 10 }, atk: 42, gatherBonus: 4, desc: '攻击+42 · 采集+4' },
    pixel_pistol: { id: 'pixel_pistol', name: '像素手枪', slot: 'weapon', weaponType: 'gun', cost: { wood: 3, stone: 5, ore: 2 }, atk: 18, range: 5.5, fireCooldown: 0.9, projKind: 'bullet', desc: '远程射击 · 攻击+18 · 射程5.5格' },
    pixel_shotgun: { id: 'pixel_shotgun', name: '双管霰弹枪', slot: 'weapon', weaponType: 'gun', cost: { wood: 5, stone: 8, ore: 5 }, atk: 26, range: 4.0, fireCooldown: 1.25, pellets: 3, projKind: 'pellet', desc: '3发散射 · 攻击+26 · 射程4格' },
    plasma_rifle: { id: 'plasma_rifle', name: '星能脉冲枪', slot: 'weapon', weaponType: 'gun', cost: { wood: 4, stone: 10, ore: 9 }, atk: 38, range: 7.0, fireCooldown: 0.75, projKind: 'laser', desc: '高速光束 · 攻击+38 · 射程7格' },
    wood_shield: { id: 'wood_shield', name: '木制圆盾', slot: 'armor', cost: { wood: 6 }, def: 5, maxHp: 25, desc: '防御+5 · 生命+25' },
    stone_armor: { id: 'stone_armor', name: '岩甲护胸', slot: 'armor', cost: { wood: 4, stone: 8 }, def: 11, maxHp: 55, desc: '防御+11 · 生命+55' },
    crystal_plate: { id: 'crystal_plate', name: '晶钢重甲', slot: 'armor', cost: { stone: 6, ore: 8 }, def: 20, maxHp: 100, desc: '防御+20 · 生命+100' },
    heal_potion: { id: 'heal_potion', name: '生命合剂', slot: 'consumable', cost: { wood: 3, stone: 2 }, healHp: 65, healEnergy: 25, desc: '回复生命+65 · 精力+25' },
    power_tonic: { id: 'power_tonic', name: '力量特饮', slot: 'consumable', cost: { wood: 4, stone: 4, ore: 2 }, combatLvUp: 1, desc: '永久提升1级战斗力' },
    water_flask: { id: 'water_flask', name: '清泉水壶', slot: 'consumable', cost: { wood: 2, stone: 1 }, healThirst: 90, healEnergy: 10, desc: '解渴+90 · 精力+10' },
    roast_meat: { id: 'roast_meat', name: '香煎烤肉', slot: 'consumable', cost: { meat: 1 }, healHunger: 75, healHp: 25, desc: '饱腹+75 · 生命+25' },
    berry_juice: { id: 'berry_juice', name: '野果特饮', slot: 'consumable', cost: { berries: 2 }, healHunger: 45, healThirst: 70, desc: '饱腹+45 · 解渴+70' },
    mushroom_stew: { id: 'mushroom_stew', name: '猎人炖肉', slot: 'consumable', cost: { meat: 1, mushrooms: 1 }, healHunger: 95, healHp: 40, healThirst: 30, desc: '饱腹+95 · 生命+40 · 解渴+30' },
    craft_turret: { id: 'craft_turret', name: '打造守卫箭塔', slot: 'turret', cost: { wood: 10, stone: 8, ore: 2 }, furnitureId: 'guard_turret', desc: '自动向附近掠夺者发射箭矢' }
  };

  const DEFAULT_APPEARANCE_OPTIONS = {
    skins: ['#fde2cc', '#f7d3b5', '#e8b38c', '#c98c63', '#8d5738'],
    hairStyles: ['短发', '双马尾', '卷发', '丸子头', '长直发', '偏分潮发', '蘑菇头', '高马尾'],
    hairColors: ['#2d232e', '#6b3e26', '#d98a2b', '#e6c24c', '#3b6ea5', '#b8405e', '#7f5af0', '#e2e6ef'],
    outfitStyles: [
      { id: 'tshirt', name: '休闲T恤' },
      { id: 'hoodie', name: '连帽卫衣' },
      { id: 'overalls', name: '背带裤' },
      { id: 'dress', name: '连衣裙' },
      { id: 'blazer', name: '学院西装' },
      { id: 'sweater', name: '暖绒毛衣' }
    ],
    shirtColors: ['#e06c75', '#61afef', '#98c379', '#e5c07b', '#c678dd', '#56b6c2', '#f48fb1', '#ff9f68', '#f0ede6', '#3e4452'],
    pantsColors: ['#3b4252', '#4c566a', '#5c4b3b', '#2f5d62', '#7f5539', '#d8cfc4'],
    shoesColors: ['#2d2a32', '#6e4b3a', '#e5e9f0', '#c94c4c'],
    hats: [
      { id: 'none', name: '无头饰' },
      { id: 'cap', name: '棒球帽' },
      { id: 'beret', name: '贝雷帽' },
      { id: 'straw', name: '田园草帽' },
      { id: 'cat_ears', name: '猫耳发箍' },
      { id: 'crown', name: '迷你皇冠' }
    ],
    accessories: [
      { id: 'none', name: '无配饰' },
      { id: 'glasses', name: '黑框眼镜' },
      { id: 'round_glasses', name: '圆框眼镜' },
      { id: 'scarf', name: '暖绒围巾' },
      { id: 'bowtie', name: '蝴蝶结' }
    ],
    traits: [
      { id: 'foodie', name: '美食家', desc: '烹饪与饱腹加成' },
      { id: 'coder', name: '像素极客', desc: '编程赚钱加成' },
      { id: 'artist', name: '艺术魂', desc: '绘画与心情加成' },
      { id: 'social', name: '社交达人', desc: '聊天与娱乐加成' },
      { id: 'cozy', name: '宅家派', desc: '居家舒适加成' }
    ]
  };

  function getFloorsMap() {
    return getAssets().FLOORS || DEFAULT_FLOORS;
  }

  function getWallsMap() {
    return getAssets().WALLS || DEFAULT_WALLS;
  }

  function getFurnitureMap() {
    const map = getAssets().FURNITURE_MAP;
    if (map && Object.keys(map).length > 0) return map;
    return DEFAULT_FURNITURE_FALLBACK;
  }

  function getCraftRecipesMap() {
    const assets = getAssets();
    if (assets.CRAFT_RECIPE_MAP && Object.keys(assets.CRAFT_RECIPE_MAP).length > 0) {
      return assets.CRAFT_RECIPE_MAP;
    }
    if (Array.isArray(assets.CRAFT_RECIPES) && assets.CRAFT_RECIPES.length > 0) {
      const m = {};
      for (let i = 0; i < assets.CRAFT_RECIPES.length; i++) {
        const r = assets.CRAFT_RECIPES[i];
        if (r && r.id) m[r.id] = r;
      }
      return m;
    }
    return DEFAULT_CRAFT_RECIPES;
  }

  function getAppearanceOptions() {
    return getAssets().APPEARANCE_OPTIONS || DEFAULT_APPEARANCE_OPTIONS;
  }

  function getGridSize() {
    const assets = getAssets();
    return {
      TILE: assets.TILE || 16,
      GRID_W: assets.GRID_W || 36,
      GRID_H: assets.GRID_H || 24
    };
  }

  let state = null;
  const listeners = new Set();
  let autoSaveAccum = 0;

  function emit(event) {
    listeners.forEach((cb) => {
      try {
        cb(event);
      } catch (_) {
        // Protect simulation loop from listener errors
      }
    });
  }

  function emitToast(text, level) {
    emit({ type: 'toast', text, level: level || 'info' });
  }

  function emitParticle(wx, wy, text, color, kind, areaId) {
    if (areaId && state && areaId !== state.currentAreaId) return;
    emit({
      type: 'particle',
      wx,
      wy,
      text,
      color: color || '#ffffff',
      kind: kind || 'text'
    });
  }

  function createEmptyGrid(w, h, fillVal) {
    const grid = [];
    for (let y = 0; y < h; y++) {
      const row = [];
      for (let x = 0; x < w; x++) {
        row.push(fillVal);
      }
      grid.push(row);
    }
    return grid;
  }

  function fillRect(grid, x1, y1, x2, y2, val) {
    const h = grid.length;
    const w = grid[0].length;
    for (let y = Math.max(0, y1); y <= Math.min(h - 1, y2); y++) {
      for (let x = Math.max(0, x1); x <= Math.min(w - 1, x2); x++) {
        grid[y][x] = val;
      }
    }
  }

  function getRotatedDims(spec, rot) {
    if (!spec) return { w: 1, h: 1, rot: 0 };
    const normRot = spec.rotatable ? ((rot || 0) % 4 + 4) % 4 : 0;
    const swap = normRot % 2 === 1;
    return {
      w: swap ? spec.h : spec.w,
      h: swap ? spec.w : spec.h,
      rot: normRot
    };
  }

  function makeItemRecord(uid, typeId, x, y, rot, charges) {
    const spec = getFurnitureMap()[typeId] || DEFAULT_FURNITURE_FALLBACK[typeId];
    const dims = getRotatedDims(spec || { w: 1, h: 1, rotatable: false }, rot);
    const rec = {
      uid,
      typeId,
      id: typeId,
      x,
      y,
      w: dims.w,
      h: dims.h,
      rot: dims.rot,
      inUseBy: null,
      activeActionId: null
    };
    if (spec && typeof spec.maxCharges === 'number') {
      rec.charges = typeof charges === 'number' ? clamp(charges | 0, 0, spec.maxCharges) : spec.maxCharges;
    }
    return rec;
  }

  function normalizeAppearance(app) {
    const opts = getAppearanceOptions();
    const base = app && typeof app === 'object' ? app : {};
    const validHairStyles =
      Array.isArray(opts.hairStyles) && opts.hairStyles.length
        ? opts.hairStyles
        : DEFAULT_APPEARANCE_OPTIONS.hairStyles;
    const validOutfitIds = (opts.outfitStyles || DEFAULT_APPEARANCE_OPTIONS.outfitStyles).map((o) =>
      typeof o === 'string' ? o : o && o.id
    );
    const validHatIds = (opts.hats || DEFAULT_APPEARANCE_OPTIONS.hats).map((h) =>
      typeof h === 'string' ? h : h && h.id
    );
    const validAccIds = (opts.accessories || DEFAULT_APPEARANCE_OPTIONS.accessories).map((a) =>
      typeof a === 'string' ? a : a && a.id
    );
    const rawOutfit =
      base.outfitStyle && typeof base.outfitStyle === 'object' ? base.outfitStyle.id : base.outfitStyle;
    const rawHat = base.hat && typeof base.hat === 'object' ? base.hat.id : base.hat;
    const rawAcc =
      base.accessory && typeof base.accessory === 'object' ? base.accessory.id : base.accessory;

    return {
      skin:
        typeof base.skin === 'string' && base.skin.trim()
          ? base.skin.trim()
          : (opts.skins && opts.skins[0]) || '#f7d3b5',
      hairStyle:
        typeof base.hairStyle === 'string' && validHairStyles.includes(base.hairStyle)
          ? base.hairStyle
          : validHairStyles[0] || '短发',
      hairColor:
        typeof base.hairColor === 'string' && base.hairColor.trim()
          ? base.hairColor.trim()
          : (opts.hairColors && opts.hairColors[0]) || '#2d232e',
      outfitStyle:
        typeof rawOutfit === 'string' && validOutfitIds.includes(rawOutfit) ? rawOutfit : 'tshirt',
      shirtColor:
        typeof base.shirtColor === 'string' && base.shirtColor.trim()
          ? base.shirtColor.trim()
          : (opts.shirtColors && opts.shirtColors[0]) || '#e06c75',
      pantsColor:
        typeof base.pantsColor === 'string' && base.pantsColor.trim()
          ? base.pantsColor.trim()
          : (opts.pantsColors && opts.pantsColors[0]) || '#3b4252',
      shoesColor:
        typeof base.shoesColor === 'string' && base.shoesColor.trim()
          ? base.shoesColor.trim()
          : (opts.shoesColors && opts.shoesColors[0]) || '#2d2a32',
      hat: typeof rawHat === 'string' && validHatIds.includes(rawHat) ? rawHat : 'none',
      accessory: typeof rawAcc === 'string' && validAccIds.includes(rawAcc) ? rawAcc : 'none'
    };
  }

  function buildStarterWishes() {
    return [
      {
        id: 'wish_buy_furniture',
        title: '添置新家具',
        desc: '购买并摆放 1 件新家具',
        reward: 60,
        progress: 0,
        target: 1,
        completed: false,
        claimed: false
      },
      {
        id: 'wish_earn_money',
        title: '赚取第一桶金',
        desc: '通过工作、画画或照料花草赚取金币',
        reward: 50,
        progress: 0,
        target: 1,
        completed: false,
        claimed: false
      },
      {
        id: 'wish_chat',
        title: '邻里闲聊',
        desc: '让两位居民聊聊天',
        reward: 50,
        progress: 0,
        target: 1,
        completed: false,
        claimed: false
      },
      {
        id: 'wish_warm_light',
        title: '布置温暖灯光',
        desc: '拥有 3 处温暖灯火（台灯/壁炉/篝火）',
        reward: 70,
        progress: 0,
        target: 3,
        completed: false,
        claimed: false
      },
      {
        id: 'wish_cozy_120',
        title: '打造温馨小屋',
        desc: '让任意居家地块舒适度达到 120',
        reward: 100,
        progress: 0,
        target: 120,
        completed: false,
        claimed: false
      },
      {
        id: 'wish_cook',
        title: '烹饪一顿大餐',
        desc: '使用灶台为小屋准备热腾腾的料理',
        reward: 65,
        progress: 0,
        target: 1,
        completed: false,
        claimed: false
      },
      {
        id: 'wish_paint',
        title: '画像素画',
        desc: '在画架前完成 1 幅像素画作',
        reward: 65,
        progress: 0,
        target: 1,
        completed: false,
        claimed: false
      },
      {
        id: 'wish_resident_3',
        title: '邀请第3位居民',
        desc: '创建第 3 位新居民加入小镇（免费创建）',
        reward: 120,
        progress: 2,
        target: 3,
        completed: false,
        claimed: false
      },
      {
        id: 'wish_build_plot',
        title: '开垦新地块',
        desc: '在空地地块使用快速建造模板或添置家具/墙体',
        reward: 90,
        progress: 0,
        target: 1,
        completed: false,
        claimed: false
      },
      {
        id: 'wish_dress_up',
        title: '焕新穿搭师',
        desc: '使用换装定制为任意居民更换造型',
        reward: 65,
        progress: 0,
        target: 1,
        completed: false,
        claimed: false
      },
      {
        id: 'wish_chop_wood',
        title: '砍伐木材',
        desc: '使用庭院大树或樱花树砍伐木材',
        reward: 50,
        progress: 0,
        target: 1,
        completed: false,
        claimed: false
      },
      {
        id: 'wish_mine_stone',
        title: '开采石料',
        desc: '开采矿石巨岩或晶石矿脉收集材料',
        reward: 55,
        progress: 0,
        target: 1,
        completed: false,
        claimed: false
      },
      {
        id: 'wish_craft_gear',
        title: '锻造装备',
        desc: '在锻造工坊打造 1 件武器、防具或箭塔',
        reward: 80,
        progress: 0,
        target: 1,
        completed: false,
        claimed: false
      },
      {
        id: 'wish_defeat_raid',
        title: '击退一次掠夺者袭击',
        desc: '在暗影掠夺者来袭时守卫小镇并取得胜利',
        reward: 120,
        progress: 0,
        target: 1,
        completed: false,
        claimed: false
      }
    ];
  }

  function buildHomesteadArea(uidCounterRef) {
    const { GRID_W, GRID_H } = getGridSize();
    const floors = createEmptyGrid(GRID_W, GRID_H, 'grass');
    const walls = createEmptyGrid(GRID_W, GRID_H, null);

    // Outdoor stone path & spacious east pond
    fillRect(floors, 17, 15, 17, 23, 'stone');
    fillRect(floors, 15, 15, 19, 15, 'stone');
    fillRect(floors, 30, 10, 33, 13, 'water');

    // Interior floor base ('wood' for bedroom, living/studio hall, doorways & interior walls)
    fillRect(floors, 8, 5, 27, 13, 'wood');
    // Kitchen & Bath tile floors
    fillRect(floors, 16, 5, 21, 9, 'tile');
    fillRect(floors, 23, 5, 27, 9, 'tile');
    // Front doorway threshold
    floors[14][17] = 'wood';

    // Exterior walls (x=7..28, y=4..14)
    for (let x = 7; x <= 28; x++) {
      walls[4][x] = 'wall_cream';
      walls[14][x] = 'wall_cream';
    }
    for (let y = 5; y <= 13; y++) {
      walls[y][7] = 'wall_cream';
      walls[y][28] = 'wall_cream';
    }
    // Windows & front door
    walls[4][10] = 'wall_window';
    walls[4][14] = 'wall_window';
    walls[4][21] = 'wall_window';
    walls[4][25] = 'wall_window';
    walls[14][10] = 'wall_window';
    walls[14][25] = 'wall_window';
    walls[14][17] = 'wall_door';

    // Bedroom interior walls (x=8..14, y=5..9)
    for (let y = 5; y <= 9; y++) walls[y][15] = 'wall_cream';
    walls[7][15] = 'wall_door';
    for (let x = 8; x <= 15; x++) walls[10][x] = 'wall_cream';
    walls[10][11] = 'wall_door';

    // Bath interior walls (x=23..27, y=5..9)
    for (let y = 5; y <= 10; y++) walls[y][22] = 'wall_cream';
    for (let x = 23; x <= 27; x++) walls[10][x] = 'wall_cream';
    walls[10][24] = 'wall_door';

    // Yard fences (leave y=15 open so side yards and perimeter nodes are 4-way reachable)
    for (let y = 16; y <= 19; y++) {
      walls[y][5] = 'wall_fence';
      walls[y][30] = 'wall_fence';
    }

    const addItem = (typeId, x, y, rot) =>
      makeItemRecord('item_' + uidCounterRef.val++, typeId, x, y, rot || 0);

    const furniture = [
      // Bedroom (x=8..14, y=5..9)
      addItem('double_bed', 8, 5),
      addItem('lamp', 10, 5),
      addItem('wardrobe', 12, 5),
      addItem('nightstand', 14, 5),
      addItem('rug_cozy', 9, 7),

      // Kitchen (x=16..21, y=5..9)
      addItem('fridge', 16, 5),
      addItem('stove', 17, 5),
      addItem('coffee_maker', 18, 5),
      addItem('kitchen_counter', 19, 5),
      addItem('dining_table', 17, 7),

      // Bath (x=23..27, y=5..9)
      addItem('bathtub', 23, 5),
      addItem('sink', 25, 5),
      addItem('toilet', 27, 5),

      // Living & Studio Hall (x=8..27, y=11..13)
      addItem('tv', 9, 11),
      addItem('rug_cozy', 9, 12),
      addItem('sofa', 9, 13),
      addItem('bookshelf', 13, 11),
      addItem('computer_desk', 19, 11),
      addItem('guitar', 26, 11),
      addItem('easel', 25, 12),
      addItem('plant', 16, 13),
      addItem('plant', 27, 13),

      // Yard items & foraging nodes
      addItem('tree', 1, 1),
      addItem('tree', 32, 1),
      addItem('tree', 1, 19),
      addItem('tree', 32, 19),
      addItem('flowers', 13, 15),
      addItem('flowers', 14, 15),
      addItem('flowers', 20, 15),
      addItem('flowers', 21, 15),
      addItem('campfire', 24, 17),
      addItem('craft_bench', 9, 17),
      addItem('water_well', 27, 17),
      addItem('stone_rock', 2, 7),
      addItem('stone_rock', 2, 12),
      addItem('stone_rock', 33, 6),
      addItem('iron_ore', 33, 16),
      addItem('berry_bush', 4, 10),
      addItem('berry_bush', 11, 20),
      addItem('berry_bush', 25, 21),
      addItem('mushroom_patch', 3, 15),
      addItem('mushroom_patch', 31, 4)
    ];

    return {
      id: 'homestead',
      name: '暖阳小屋',
      icon: '🏡',
      kind: 'home',
      desc: '宽敞温暖的初始家园与庭院',
      floors,
      walls,
      furniture,
      graves: [],
      wildlife: [],
      buildPlan: null,
      cozyScore: 0
    };
  }

  function buildMeadowPlotArea(uidCounterRef) {
    const { GRID_W, GRID_H } = getGridSize();
    const floors = createEmptyGrid(GRID_W, GRID_H, 'grass');
    const walls = createEmptyGrid(GRID_W, GRID_H, null);

    // Stone entrance path (17..18, 19..23)
    fillRect(floors, 17, 19, 18, 23, 'stone');

    // Decorative wall_fence segments outside buildable zone (5..30, 4..18)
    for (let y = 19; y <= 21; y++) {
      walls[y][4] = 'wall_fence';
      walls[y][31] = 'wall_fence';
    }

    const addItem = (typeId, x, y, rot) =>
      makeItemRecord('item_' + uidCounterRef.val++, typeId, x, y, rot || 0);

    const furniture = [
      addItem('tree', 1, 1),
      addItem('tree', 32, 1),
      addItem('tree', 1, 19),
      addItem('tree', 32, 19),
      addItem('flowers', 12, 19),
      addItem('flowers', 13, 19),
      addItem('flowers', 21, 19),
      addItem('flowers', 22, 19),
      addItem('street_lamp', 16, 19),
      addItem('water_well', 14, 19),
      addItem('stone_rock', 2, 8),
      addItem('stone_rock', 2, 14),
      addItem('stone_rock', 33, 8),
      addItem('iron_ore', 33, 14),
      addItem('berry_bush', 3, 11),
      addItem('berry_bush', 32, 11),
      addItem('mushroom_patch', 2, 5),
      addItem('mushroom_patch', 33, 5)
    ];

    return {
      id: 'meadow_plot',
      name: '晨风空地',
      icon: '🌱',
      kind: 'empty_plot',
      desc: '超宽敞向阳空地，可从零自建大宅',
      floors,
      walls,
      furniture,
      graves: [],
      wildlife: [],
      buildPlan: null,
      cozyScore: 0
    };
  }

  function buildLakesidePlotArea(uidCounterRef) {
    const { GRID_W, GRID_H } = getGridSize();
    const floors = createEmptyGrid(GRID_W, GRID_H, 'grass');
    const walls = createEmptyGrid(GRID_W, GRID_H, null);

    // East lake (water) at x=26..35, y=0..23
    fillRect(floors, 26, 0, 35, 23, 'water');
    // Sandy beach at x=24..25, y=2..21
    fillRect(floors, 24, 2, 25, 21, 'sand');
    // Wooden pier (deck) at x=24..29, y=11..13
    fillRect(floors, 24, 11, 29, 13, 'deck');
    // Stone path (11..12, 20..23)
    fillRect(floors, 11, 20, 12, 23, 'stone');

    const addItem = (typeId, x, y, rot) =>
      makeItemRecord('item_' + uidCounterRef.val++, typeId, x, y, rot || 0);

    const furniture = [
      addItem('sakura_tree', 0, 1),
      addItem('sakura_tree', 0, 19),
      addItem('hammock', 20, 20),
      addItem('street_lamp', 23, 10),
      addItem('stone_rock', 1, 8),
      addItem('stone_rock', 1, 14),
      addItem('iron_ore', 1, 11),
      addItem('berry_bush', 2, 5),
      addItem('berry_bush', 22, 21),
      addItem('mushroom_patch', 2, 17)
    ];

    return {
      id: 'lakeside_plot',
      name: '湖畔空地',
      icon: '🌊',
      kind: 'empty_plot',
      desc: '自带沙滩与辽阔湖泊的景观建造地块',
      floors,
      walls,
      furniture,
      graves: [],
      wildlife: [],
      buildPlan: null,
      cozyScore: 0
    };
  }

  function buildTownPlazaArea(uidCounterRef) {
    const { GRID_W, GRID_H } = getGridSize();
    const floors = createEmptyGrid(GRID_W, GRID_H, 'stone');
    const walls = createEmptyGrid(GRID_W, GRID_H, null);

    // Grand marble center plaza (x=11..24, y=6..16) with softly rounded corners
    fillRect(floors, 11, 6, 24, 16, 'marble');
    floors[6][11] = 'stone';
    floors[6][24] = 'stone';
    floors[16][11] = 'stone';
    floors[16][24] = 'stone';

    const addItem = (typeId, x, y, rot) =>
      makeItemRecord('item_' + uidCounterRef.val++, typeId, x, y, rot || 0);

    const furniture = [
      addItem('fountain', 17, 10),
      addItem('sakura_tree', 2, 2),
      addItem('sakura_tree', 32, 2),
      addItem('sakura_tree', 2, 19),
      addItem('sakura_tree', 32, 19),
      addItem('cake_display', 7, 5),
      addItem('coffee_maker', 9, 5),
      addItem('kitchen_counter', 10, 5),
      addItem('tea_table', 7, 8),
      addItem('dining_table', 25, 6),
      addItem('park_bench', 14, 14),
      addItem('park_bench', 20, 14),
      addItem('piano', 26, 14),
      addItem('arcade', 29, 6),
      addItem('cat_tree', 6, 15),
      addItem('water_well', 30, 11),
      addItem('street_lamp', 12, 4),
      addItem('street_lamp', 23, 4),
      addItem('street_lamp', 12, 18),
      addItem('street_lamp', 23, 18)
    ];

    return {
      id: 'town_plaza',
      name: '樱花广场',
      icon: '🌸',
      kind: 'public',
      desc: '热闹社区花园、甜品屋与休闲广场',
      floors,
      walls,
      furniture,
      graves: [],
      wildlife: [],
      buildPlan: null,
      cozyScore: 0
    };
  }

  function buildPineForestArea(uidCounterRef) {
    const { GRID_W, GRID_H } = getGridSize();
    const floors = createEmptyGrid(GRID_W, GRID_H, 'forest_floor');
    const walls = createEmptyGrid(GRID_W, GRID_H, null);

    // Winding creek with wooden bridge so both sides are walkable
    fillRect(floors, 15, 0, 17, 7, 'water');
    fillRect(floors, 17, 7, 22, 9, 'water');
    fillRect(floors, 20, 9, 22, 16, 'water');
    fillRect(floors, 16, 16, 22, 18, 'water');
    fillRect(floors, 16, 18, 18, 23, 'water');
    fillRect(floors, 20, 11, 22, 12, 'deck');

    const addItem = (typeId, x, y, rot) =>
      makeItemRecord('item_' + uidCounterRef.val++, typeId, x, y, rot || 0);

    const furniture = [
      addItem('tree', 1, 1),
      addItem('tree', 5, 2),
      addItem('tree', 11, 1),
      addItem('tree', 27, 1),
      addItem('tree', 32, 2),
      addItem('tree', 1, 19),
      addItem('tree', 8, 19),
      addItem('tree', 28, 19),
      addItem('tree', 33, 18),
      addItem('campfire', 12, 11),
      addItem('stone_rock', 9, 7),
      addItem('stone_rock', 26, 7),
      addItem('stone_rock', 10, 16),
      addItem('stone_rock', 29, 14),
      addItem('berry_bush', 4, 7),
      addItem('berry_bush', 7, 13),
      addItem('berry_bush', 13, 6),
      addItem('berry_bush', 24, 5),
      addItem('berry_bush', 26, 12),
      addItem('berry_bush', 31, 9),
      addItem('mushroom_patch', 3, 11),
      addItem('mushroom_patch', 6, 16),
      addItem('mushroom_patch', 12, 18),
      addItem('mushroom_patch', 24, 15),
      addItem('mushroom_patch', 27, 17),
      addItem('mushroom_patch', 31, 14)
    ];

    return {
      id: 'pine_forest',
      name: '迷雾密林',
      icon: '🌲',
      kind: 'wilderness',
      desc: '野果、蘑菇与野生动物富集的狩猎森林',
      floors,
      walls,
      furniture,
      graves: [],
      wildlife: [],
      buildPlan: null,
      cozyScore: 0
    };
  }

  function buildDesertCanyonArea(uidCounterRef) {
    const { GRID_W, GRID_H } = getGridSize();
    const floors = createEmptyGrid(GRID_W, GRID_H, 'sand');
    const walls = createEmptyGrid(GRID_W, GRID_H, null);

    // Canyon red rock ridges & oasis pond
    fillRect(floors, 0, 0, 35, 4, 'red_rock');
    fillRect(floors, 0, 19, 35, 23, 'red_rock');
    fillRect(floors, 25, 6, 33, 14, 'red_rock');
    fillRect(floors, 15, 9, 20, 14, 'grass');
    fillRect(floors, 16, 10, 19, 13, 'water');

    const addItem = (typeId, x, y, rot) =>
      makeItemRecord('item_' + uidCounterRef.val++, typeId, x, y, rot || 0);

    const furniture = [
      addItem('tree', 13, 9),
      addItem('tree', 21, 10),
      addItem('campfire', 17, 16),
      addItem('stone_rock', 3, 3),
      addItem('stone_rock', 8, 2),
      addItem('stone_rock', 28, 3),
      addItem('stone_rock', 5, 20),
      addItem('stone_rock', 30, 20),
      addItem('iron_ore', 12, 2),
      addItem('iron_ore', 32, 3),
      addItem('iron_ore', 29, 9),
      addItem('iron_ore', 28, 17),
      addItem('cactus', 4, 8),
      addItem('cactus', 8, 14),
      addItem('cactus', 23, 6),
      addItem('cactus', 25, 16),
      addItem('cactus', 12, 20)
    ];

    return {
      id: 'desert_canyon',
      name: '落日峡谷',
      icon: '🏜️',
      kind: 'wilderness',
      desc: '矿脉、仙人掌与荒野绿洲并存的红岩峡谷',
      floors,
      walls,
      furniture,
      graves: [],
      wildlife: [],
      buildPlan: null,
      cozyScore: 0
    };
  }

  function buildAllAreas(uidCounterRef) {
    return {
      homestead: buildHomesteadArea(uidCounterRef),
      meadow_plot: buildMeadowPlotArea(uidCounterRef),
      lakeside_plot: buildLakesidePlotArea(uidCounterRef),
      town_plaza: buildTownPlazaArea(uidCounterRef),
      pine_forest: buildPineForestArea(uidCounterRef),
      desert_canyon: buildDesertCanyonArea(uidCounterRef)
    };
  }

  function makeCombatDefaults() {
    return {
      hp: 100,
      maxHp: 100,
      baseMaxHp: 100,
      baseAtk: 10,
      baseDef: 2,
      atk: 10,
      def: 2,
      combatLv: 1,
      combatXp: 0,
      equipment: { weapon: null, armor: null },
      koTimer: 0,
      attackCooldown: 0,
      attackFlash: 0,
      hitFlash: 0,
      inCombat: false,
      dead: false,
      deathCause: null,
      _starveWarnTimer: 0
    };
  }

  function findArmoryItem(uid) {
    if (!state || !Array.isArray(state.armory) || !uid) return null;
    for (let i = 0; i < state.armory.length; i++) {
      if (state.armory[i].uid === uid) return state.armory[i];
    }
    return null;
  }

  function recalcCombatStats(ch, armoryList) {
    if (!ch) return ch;
    const armory = Array.isArray(armoryList) ? armoryList : (state && state.armory) || [];
    const recipes = getCraftRecipesMap();

    if (!ch.equipment || typeof ch.equipment !== 'object') {
      ch.equipment = { weapon: null, armor: null };
    }
    ch.combatLv = Math.max(1, ch.combatLv | 0);
    ch.combatXp = Math.max(0, ch.combatXp | 0);

    if (typeof ch.baseAtk !== 'number') {
      ch.baseAtk = 10 + (ch.combatLv - 1) * 3;
    }
    if (typeof ch.baseDef !== 'number') {
      ch.baseDef = 2 + (ch.combatLv - 1) * 1;
    }
    if (typeof ch.baseMaxHp !== 'number') {
      ch.baseMaxHp = 100 + (ch.combatLv - 1) * 12;
    }

    const findRec = (uid) => {
      if (!uid) return null;
      for (let i = 0; i < armory.length; i++) {
        if (armory[i].uid === uid) {
          return recipes[armory[i].recipeId] || null;
        }
      }
      return null;
    };

    const wRec = findRec(ch.equipment.weapon);
    const aRec = findRec(ch.equipment.armor);
    if (ch.equipment.weapon && !wRec) ch.equipment.weapon = null;
    if (ch.equipment.armor && !aRec) ch.equipment.armor = null;

    const prevMax = typeof ch.maxHp === 'number' ? ch.maxHp : ch.baseMaxHp;
    const wasFull = typeof ch.hp !== 'number' || ch.hp >= prevMax;

    ch.atk = ch.baseAtk + (wRec && wRec.atk ? wRec.atk : 0) + (aRec && aRec.atk ? aRec.atk : 0);
    ch.def = ch.baseDef + (wRec && wRec.def ? wRec.def : 0) + (aRec && aRec.def ? aRec.def : 0);
    ch.maxHp = ch.baseMaxHp + (wRec && wRec.maxHp ? wRec.maxHp : 0) + (aRec && aRec.maxHp ? aRec.maxHp : 0);

    if (wasFull && ch.koTimer <= 0) {
      ch.hp = ch.maxHp;
    } else {
      ch.hp = clamp(typeof ch.hp === 'number' ? ch.hp : ch.maxHp, 0, ch.maxHp);
    }
    return ch;
  }

  function getEquippedGatherBonus(ch) {
    if (!ch || !ch.equipment || !ch.equipment.weapon) return 0;
    const item = findArmoryItem(ch.equipment.weapon);
    if (!item) return 0;
    const rec = getCraftRecipesMap()[item.recipeId];
    return rec && typeof rec.gatherBonus === 'number' ? rec.gatherBonus : 0;
  }

  function grantCombatLevelUp(ch, levels) {
    const lv = Math.max(1, levels | 0);
    ch.combatLv = (ch.combatLv || 1) + lv;
    ch.baseAtk = (typeof ch.baseAtk === 'number' ? ch.baseAtk : 10) + 3 * lv;
    ch.baseDef = (typeof ch.baseDef === 'number' ? ch.baseDef : 2) + 1 * lv;
    ch.baseMaxHp = (typeof ch.baseMaxHp === 'number' ? ch.baseMaxHp : 100) + 12 * lv;
    recalcCombatStats(ch);
    ch.hp = ch.maxHp;
    ch.koTimer = 0;
  }

  function grantCombatXp(ch, xp) {
    if (!ch || xp <= 0) return;
    ch.combatXp = (ch.combatXp || 0) + xp;
    let leveled = 0;
    while (ch.combatXp >= 100) {
      ch.combatXp -= 100;
      leveled += 1;
    }
    if (leveled > 0) {
      grantCombatLevelUp(ch, leveled);
      playSfx('wish');
      emitParticle(ch.px, ch.py - 22, `⬆️ Lv.${ch.combatLv}!`, '#fde047', 'sparkle', ch.areaId);
      emitToast(`⚔️ ${ch.name} 战斗等级提升至 Lv.${ch.combatLv}！`, 'success');
    }
  }

  function buildStarterState() {
    const { TILE } = getGridSize();
    const uidRef = { val: 1 };
    const areas = buildAllAreas(uidRef);

    const characters = [
      Object.assign(
        {
          id: 'char_1',
          name: '小满',
          trait: 'foodie',
          areaId: 'homestead',
          appearance: normalizeAppearance({
            skin: '#f7d3b5',
            hairStyle: '丸子头',
            hairColor: '#6b3e26',
            outfitStyle: 'dress',
            shirtColor: '#e06c75',
            pantsColor: '#5c4b3b',
            shoesColor: '#6e4b3a',
            hat: 'none',
            accessory: 'none'
          }),
          gx: 18,
          gy: 8,
          px: 18 * TILE + TILE / 2,
          py: 8 * TILE + TILE / 2,
          dir: 'down',
          pose: 'idle',
          walkPhase: 0,
          blinkTimer: 1.8,
          needs: {
            hunger: 78,
            thirst: 85,
            energy: 86,
            fun: 80,
            hygiene: 88,
            social: 76
          },
          mood: 84,
          skills: {
            cooking: 1,
            coding: 0,
            creativity: 0
          },
          currentAction: null,
          queue: [],
          bubble: null,
          _autoCooldown: 2.0
        },
        makeCombatDefaults()
      ),
      Object.assign(
        {
          id: 'char_2',
          name: '阿哲',
          trait: 'coder',
          areaId: 'homestead',
          appearance: normalizeAppearance({
            skin: '#f0bfa0',
            hairStyle: '短发',
            hairColor: '#2d232e',
            outfitStyle: 'hoodie',
            shirtColor: '#61afef',
            pantsColor: '#3b4252',
            shoesColor: '#2d2a32',
            hat: 'none',
            accessory: 'glasses'
          }),
          gx: 18,
          gy: 12,
          px: 18 * TILE + TILE / 2,
          py: 12 * TILE + TILE / 2,
          dir: 'down',
          pose: 'idle',
          walkPhase: 0,
          blinkTimer: 2.7,
          needs: {
            hunger: 82,
            thirst: 85,
            energy: 84,
            fun: 75,
            hygiene: 86,
            social: 74
          },
          mood: 82,
          skills: {
            cooking: 0,
            coding: 1,
            creativity: 0
          },
          currentAction: null,
          queue: [],
          bubble: null,
          _autoCooldown: 3.0
        },
        makeCombatDefaults()
      )
    ];

    const home = areas.homestead;
    return {
      version: 5,
      money: 1200,
      resources: { wood: 10, stone: 10, ore: 4, meat: 2, berries: 3, mushrooms: 2 },
      armory: [],
      pendingCraftTurrets: 0,
      projectiles: [],
      raid: {
        active: false,
        wave: 0,
        nextRaidDay: 10,
        daysUntilRaid: 9,
        warningShownForDay: 0,
        areaId: 'homestead',
        raiders: [],
        projectiles: [],
        wavesDefeated: 0,
        idleTimer: 0
      },
      taxPolice: {
        active: false,
        countdownSec: 180,
        intervalSec: 180,
        taxDue: 120,
        wantedLevel: 0,
        visitsCount: 0,
        areaId: 'homestead',
        officers: [],
        alertOpen: false
      },
      day: 1,
      timeMinutes: 540, // 09:00
      speed: 1,
      weather: 'sunny',
      autonomy: true,
      selectedCharId: 'char_1',
      currentAreaId: 'homestead',
      areas,
      floors: home.floors,
      walls: home.walls,
      furniture: home.furniture,
      characters,
      wishes: buildStarterWishes(),
      stats: {
        furnitureBought: 0,
        moneyEarned: 0,
        chatsCompleted: 0,
        mealsCooked: 0,
        paintingsDone: 0,
        plotsBuilt: 0,
        dressUps: 0,
        plazaVisits: 0,
        woodGathered: 0,
        stoneGathered: 0,
        oreGathered: 0,
        itemsCrafted: 0,
        raidersDefeated: 0,
        wavesDefeated: 0,
        animalsHunted: 0,
        foodForaged: 0
      },
      nextUid: uidRef.val,
      nextCharId: 3,
      cozyScore: 0
    };
  }

  function getArea(areaId) {
    if (!state || !state.areas) return null;
    const id = areaId || state.currentAreaId || 'homestead';
    return state.areas[id] || state.areas[state.currentAreaId] || state.areas.homestead || null;
  }

  function syncCurrentArea() {
    if (!state || !state.areas) return;
    const area = state.areas[state.currentAreaId] || state.areas.homestead;
    if (!area) return;
    state.currentAreaId = area.id;
    state.floors = area.floors;
    state.walls = area.walls;
    state.furniture = area.furniture;
    state.cozyScore = area.cozyScore || 0;
  }

  function computeAreaCozyScore(area) {
    if (!area) return 0;
    const fmap = getFurnitureMap();
    let total = 0;
    for (let i = 0; i < area.furniture.length; i++) {
      const item = area.furniture[i];
      const spec = fmap[item.typeId] || DEFAULT_FURNITURE_FALLBACK[item.typeId];
      if (spec && typeof spec.cozy === 'number') {
        total += spec.cozy;
      }
    }
    area.cozyScore = total;
    return total;
  }

  function computeCozyScore(areaId) {
    if (!state || !state.areas) return 0;
    if (areaId) {
      const target = state.areas[areaId];
      const score = computeAreaCozyScore(target);
      if (areaId === state.currentAreaId) {
        state.cozyScore = score;
      }
      return score;
    }
    const keys = Object.keys(state.areas);
    for (let i = 0; i < keys.length; i++) {
      computeAreaCozyScore(state.areas[keys[i]]);
    }
    const current = getArea(state.currentAreaId);
    state.cozyScore = current ? current.cozyScore : 0;
    return state.cozyScore;
  }

  function getTotalCozyScore() {
    if (!state || !state.areas) return 0;
    let sum = 0;
    const keys = Object.keys(state.areas);
    for (let i = 0; i < keys.length; i++) {
      sum += state.areas[keys[i]].cozyScore || 0;
    }
    return sum;
  }

  function updateAllMoods() {
    if (!state) return;
    for (let i = 0; i < state.characters.length; i++) {
      const ch = state.characters[i];
      const area = getArea(ch.areaId);
      const areaCozy = area ? area.cozyScore || 0 : state.cozyScore || 0;
      const cozyBonus = Math.min(18, Math.floor(areaCozy / 10));
      const n = ch.needs;
      const thirstVal = typeof n.thirst === 'number' ? n.thirst : 85;
      const avg = (n.hunger + thirstVal + n.energy + n.fun + n.hygiene + n.social) / 6;
      const traitBonus = ch.trait === 'cozy' ? 5 : ch.trait === 'artist' ? 3 : 0;
      ch.mood = ch.dead ? 0 : Math.round(clamp(avg + cozyBonus + traitBonus, 0, 100));
    }
  }

  function refreshWishes(announceNew) {
    if (!state) return;
    const warmLightIds = { lamp: true, fireplace: true, campfire: true };
    let warmLights = 0;
    const areaKeys = Object.keys(state.areas || {});
    for (let a = 0; a < areaKeys.length; a++) {
      const area = state.areas[areaKeys[a]];
      if (!area || !Array.isArray(area.furniture)) continue;
      for (let i = 0; i < area.furniture.length; i++) {
        if (warmLightIds[area.furniture[i].typeId]) warmLights++;
      }
    }

    const homeScore = state.areas.homestead ? state.areas.homestead.cozyScore : state.cozyScore;
    const meadowScore = state.areas.meadow_plot ? state.areas.meadow_plot.cozyScore : 0;
    const lakeScore = state.areas.lakeside_plot ? state.areas.lakeside_plot.cozyScore : 0;
    const bestHomeCozy = Math.max(homeScore, meadowScore, lakeScore);

    const progressMap = {
      wish_buy_furniture: state.stats.furnitureBought || 0,
      wish_earn_money: state.stats.moneyEarned > 0 ? 1 : 0,
      wish_chat: state.stats.chatsCompleted || 0,
      wish_warm_light: warmLights,
      wish_cozy_120: bestHomeCozy,
      wish_cook: state.stats.mealsCooked || 0,
      wish_paint: state.stats.paintingsDone || 0,
      wish_resident_3: state.characters.length,
      wish_build_plot: state.stats.plotsBuilt || 0,
      wish_dress_up: state.stats.dressUps || 0,
      wish_chop_wood: (state.stats.woodGathered || 0) > 0 ? 1 : 0,
      wish_mine_stone:
        (state.stats.stoneGathered || 0) + (state.stats.oreGathered || 0) > 0 ? 1 : 0,
      wish_craft_gear: state.stats.itemsCrafted || 0,
      wish_defeat_raid: state.stats.wavesDefeated || 0
    };

    for (let i = 0; i < state.wishes.length; i++) {
      const w = state.wishes[i];
      const val = progressMap[w.id] != null ? progressMap[w.id] : w.progress;
      w.progress = Math.min(w.target, val);
      const wasDone = w.completed;
      if (w.progress >= w.target) {
        w.completed = true;
      }
      if (announceNew && !wasDone && w.completed) {
        emitToast(`心愿达成「${w.title}」！可点击领取 +💰${w.reward}`, 'success');
        playSfx('wish');
      }
    }
  }

  function formatTime(timeMinutes) {
    const mins = Math.floor(timeMinutes) % 1440;
    const hh = String(Math.floor(mins / 60)).padStart(2, '0');
    const mm = String(mins % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function getAmbientLight() {
    if (!state) {
      return { phase: 'morning', isNight: false, color: '#000000', alpha: 0, darkness: 0 };
    }
    const m = ((state.timeMinutes % 1440) + 1440) % 1440;
    let phase = 'noon';
    let color = '#000000';
    let alpha = 0;

    if (m >= 330 && m < 450) {
      // Dawn 05:30 - 07:30
      const t = (m - 330) / 120;
      phase = 'morning';
      color = '#2b2248';
      alpha = 0.45 * (1 - t);
    } else if (m >= 450 && m < 660) {
      phase = 'morning';
      alpha = 0;
    } else if (m >= 660 && m < 990) {
      phase = 'noon';
      alpha = 0;
    } else if (m >= 990 && m < 1140) {
      // Sunset 16:30 - 19:00
      const t = (m - 990) / 150;
      phase = 'sunset';
      color = t < 0.55 ? '#ff7e47' : '#2a1f4a';
      alpha = t < 0.55 ? 0.24 * (t / 0.55) : 0.24 + 0.34 * ((t - 0.55) / 0.45);
    } else {
      // Night 19:00 - 05:30
      phase = 'night';
      color = '#0d1533';
      alpha = 0.62;
    }

    if (state.weather === 'rain' && alpha < 0.18) {
      color = '#182842';
      alpha = 0.18;
    }

    const isNight = m >= 1140 || m < 340;
    return {
      phase,
      isNight,
      color,
      alpha: Number(alpha.toFixed(3)),
      darkness: Number(alpha.toFixed(3))
    };
  }

  function isWalkable(gx, gy, areaId) {
    const area = getArea(areaId);
    if (!area) return false;
    const { GRID_W, GRID_H } = getGridSize();
    if (gx < 0 || gy < 0 || gx >= GRID_W || gy >= GRID_H) return false;

    const floorsMap = getFloorsMap();
    const floorId = area.floors[gy] && area.floors[gy][gx];
    const floorSpec = floorsMap[floorId];
    if (!floorSpec || !floorSpec.walkable) return false;

    const wallId = area.walls[gy] && area.walls[gy][gx];
    if (wallId) {
      const wallSpec = getWallsMap()[wallId];
      if (!wallSpec || !wallSpec.walkable) return false;
    }

    const fmap = getFurnitureMap();
    for (let i = 0; i < area.furniture.length; i++) {
      const item = area.furniture[i];
      const spec = fmap[item.typeId];
      if (spec && spec.isRug) continue;
      if (gx >= item.x && gx < item.x + item.w && gy >= item.y && gy < item.y + item.h) {
        return false;
      }
    }

    return true;
  }

  function findPath(sx, sy, tx, ty, areaId) {
    const { GRID_W, GRID_H } = getGridSize();
    if (sx === tx && sy === ty) return [];
    if (!isWalkable(tx, ty, areaId)) return null;

    const total = GRID_W * GRID_H;
    const gScore = new Int32Array(total);
    const parent = new Int32Array(total);
    const closed = new Uint8Array(total);
    const inOpen = new Uint8Array(total);
    gScore.fill(1e9);
    parent.fill(-1);

    const startIdx = sy * GRID_W + sx;
    const targetIdx = ty * GRID_W + tx;
    gScore[startIdx] = 0;

    const open = [startIdx];
    inOpen[startIdx] = 1;

    const dirs = [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0]
    ];

    while (open.length > 0) {
      let bestPos = 0;
      let bestF = Infinity;
      for (let i = 0; i < open.length; i++) {
        const idx = open[i];
        const x = idx % GRID_W;
        const y = (idx - x) / GRID_W;
        const f = gScore[idx] + Math.abs(x - tx) + Math.abs(y - ty);
        if (f < bestF) {
          bestF = f;
          bestPos = i;
        }
      }

      const curr = open.splice(bestPos, 1)[0];
      inOpen[curr] = 0;
      if (curr === targetIdx) {
        const path = [];
        let p = curr;
        while (p !== -1 && p !== startIdx) {
          const px = p % GRID_W;
          const py = (p - px) / GRID_W;
          path.push({ gx: px, gy: py });
          p = parent[p];
        }
        path.reverse();
        return path;
      }

      closed[curr] = 1;
      const cx = curr % GRID_W;
      const cy = (curr - cx) / GRID_W;

      for (let d = 0; d < 4; d++) {
        const nx = cx + dirs[d][0];
        const ny = cy + dirs[d][1];
        if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
        const nIdx = ny * GRID_W + nx;
        if (closed[nIdx]) continue;
        if (!isWalkable(nx, ny, areaId)) continue;

        const tentativeG = gScore[curr] + 1;
        if (tentativeG < gScore[nIdx]) {
          parent[nIdx] = curr;
          gScore[nIdx] = tentativeG;
          if (!inOpen[nIdx]) {
            open.push(nIdx);
            inOpen[nIdx] = 1;
          }
        }
      }
    }

    return null;
  }

  function getInteractTile(item, fromGx, fromGy, areaId) {
    const area = getArea(areaId);
    if (!item || !area) return null;
    const fmap = getFurnitureMap();
    const spec = fmap[item.typeId];
    const candidates = [];
    const seen = new Set();

    const addCandidate = (gx, gy) => {
      const key = gx + ',' + gy;
      if (seen.has(key)) return;
      seen.add(key);
      if (isWalkable(gx, gy, area.id)) {
        candidates.push({ gx, gy });
      }
    };

    if (spec && spec.isRug) {
      for (let y = item.y; y < item.y + item.h; y++) {
        for (let x = item.x; x < item.x + item.w; x++) {
          addCandidate(x, y);
        }
      }
    } else {
      const rot = ((item.rot || 0) % 4 + 4) % 4;
      // Preferred front edge based on rotation
      if (rot === 0) {
        for (let x = item.x; x < item.x + item.w; x++) addCandidate(x, item.y + item.h);
      } else if (rot === 1) {
        for (let y = item.y; y < item.y + item.h; y++) addCandidate(item.x - 1, y);
      } else if (rot === 2) {
        for (let x = item.x; x < item.x + item.w; x++) addCandidate(x, item.y - 1);
      } else {
        for (let y = item.y; y < item.y + item.h; y++) addCandidate(item.x + item.w, y);
      }

      // Fallback orthogonal neighbors around footprint
      for (let x = item.x; x < item.x + item.w; x++) {
        addCandidate(x, item.y + item.h);
        addCandidate(x, item.y - 1);
      }
      for (let y = item.y; y < item.y + item.h; y++) {
        addCandidate(item.x - 1, y);
        addCandidate(item.x + item.w, y);
      }
    }

    if (candidates.length === 0) return null;

    if (typeof fromGx === 'number' && typeof fromGy === 'number') {
      for (let i = 0; i < candidates.length; i++) {
        const c = candidates[i];
        const path = findPath(fromGx, fromGy, c.gx, c.gy, area.id);
        if (path !== null) {
          return { gx: c.gx, gy: c.gy, path };
        }
      }
      return null;
    }

    return { gx: candidates[0].gx, gy: candidates[0].gy, path: null };
  }

  function findChar(charId) {
    if (!state) return null;
    for (let i = 0; i < state.characters.length; i++) {
      if (state.characters[i].id === charId) return state.characters[i];
    }
    return null;
  }

  function findItem(itemUid, areaId) {
    if (!state) return null;
    if (areaId) {
      const area = state.areas[areaId];
      if (!area) return null;
      for (let i = 0; i < area.furniture.length; i++) {
        if (area.furniture[i].uid === itemUid) return area.furniture[i];
      }
      return null;
    }
    const cur = getArea(state.currentAreaId);
    if (cur) {
      for (let i = 0; i < cur.furniture.length; i++) {
        if (cur.furniture[i].uid === itemUid) return cur.furniture[i];
      }
    }
    const keys = Object.keys(state.areas || {});
    for (let k = 0; k < keys.length; k++) {
      const area = state.areas[keys[k]];
      for (let i = 0; i < area.furniture.length; i++) {
        if (area.furniture[i].uid === itemUid) return area.furniture[i];
      }
    }
    return null;
  }

  function setBubble(ch, icon, duration) {
    if (!ch) return;
    ch.bubble = {
      icon: icon || 'question',
      timer: duration || 2.0,
      maxTimer: duration || 2.0
    };
  }

  function releaseCurrentAction(ch) {
    if (!ch) return;
    const act = ch.currentAction;
    if (act && act.itemUid) {
      const item = findItem(act.itemUid, ch.areaId);
      if (item && item.inUseBy === ch.id) {
        item.inUseBy = null;
        item.activeActionId = null;
      }
    }
    if (act && (act.type === 'attackRaider' || act.type === 'spar' || act.type === 'hunt')) {
      ch.inCombat = false;
    }
    if (ch._returnPos) {
      const { TILE } = getGridSize();
      ch.gx = ch._returnPos.gx;
      ch.gy = ch._returnPos.gy;
      ch.px = ch._returnPos.gx * TILE + TILE / 2;
      ch.py = ch._returnPos.gy * TILE + TILE / 2;
      ch._returnPos = null;
    }
    ch.pose = 'idle';
    ch.currentAction = null;
  }

  function faceToward(ch, targetWx, targetWy) {
    const dx = targetWx - ch.px;
    const dy = targetWy - ch.py;
    if (Math.abs(dx) > Math.abs(dy)) {
      ch.dir = dx >= 0 ? 'right' : 'left';
    } else if (Math.abs(dy) > 0.1) {
      ch.dir = dy >= 0 ? 'down' : 'up';
    }
  }

  function getTotalFood() {
    if (!state || !state.resources) return 0;
    const r = state.resources;
    return (r.meat || 0) + (r.berries || 0) + (r.mushrooms || 0);
  }

  function getActionConsumeFood(actionDef) {
    if (!actionDef) return null;
    if (actionDef.consumeFood) return actionDef.consumeFood;
    if (actionDef.consumeMeat) return 'meat';
    return null;
  }

  function hasFoodFor(consumeType) {
    if (!state || !state.resources) return false;
    const r = state.resources;
    if (consumeType === 'meat') return (r.meat || 0) >= 1;
    if (consumeType === 'berries') return (r.berries || 0) >= 1;
    if (consumeType === 'mushrooms') return (r.mushrooms || 0) >= 1;
    if (consumeType === 'any_forage') return (r.berries || 0) + (r.mushrooms || 0) >= 1;
    if (consumeType === 'any') return getTotalFood() >= 1;
    return true;
  }

  function deductFoodFor(consumeType) {
    if (!state || !state.resources) return false;
    const r = state.resources;
    if (consumeType === 'meat') {
      if ((r.meat || 0) < 1) return false;
      r.meat -= 1;
      return true;
    }
    if (consumeType === 'berries') {
      if ((r.berries || 0) < 1) return false;
      r.berries -= 1;
      return true;
    }
    if (consumeType === 'mushrooms') {
      if ((r.mushrooms || 0) < 1) return false;
      r.mushrooms -= 1;
      return true;
    }
    if (consumeType === 'any_forage') {
      if ((r.berries || 0) >= (r.mushrooms || 0) && (r.berries || 0) >= 1) {
        r.berries -= 1;
        return true;
      }
      if ((r.mushrooms || 0) >= 1) {
        r.mushrooms -= 1;
        return true;
      }
      return false;
    }
    if (consumeType === 'any') {
      if ((r.berries || 0) >= 1) {
        r.berries -= 1;
        return true;
      }
      if ((r.mushrooms || 0) >= 1) {
        r.mushrooms -= 1;
        return true;
      }
      if ((r.meat || 0) >= 1) {
        r.meat -= 1;
        return true;
      }
      return false;
    }
    return true;
  }

  function regrowAllForageNodes() {
    if (!state || !state.areas) return;
    const fmap = getFurnitureMap();
    for (let a = 0; a < AREA_ORDER.length; a++) {
      const area = state.areas[AREA_ORDER[a]];
      if (!area || !Array.isArray(area.furniture)) continue;
      for (let i = 0; i < area.furniture.length; i++) {
        const it = area.furniture[i];
        const spec = fmap[it.typeId] || DEFAULT_FURNITURE_FALLBACK[it.typeId];
        if (spec && typeof spec.maxCharges === 'number') {
          it.charges = spec.maxCharges;
        }
      }
    }
  }

  function startNextAction(ch) {
    if (!ch || ch.dead || ch.currentAction || ch.queue.length === 0) return;
    const next = ch.queue.shift();
    beginAction(ch, next);
  }

  function beginAction(ch, act) {
    if (!ch || ch.dead) return;
    if (act.type === 'walk') {
      const path = findPath(ch.gx, ch.gy, act.gx, act.gy, ch.areaId);
      if (path === null) {
        setBubble(ch, 'question', 2.2);
        if (!act.fromAutonomy && ch.areaId === state.currentAreaId) {
          playSfx('error');
          emitToast(`${ch.name} 走不到那里哦`, 'warn');
        }
        startNextAction(ch);
        return;
      }
      act.phase = 'walking';
      act.path = path;
      act.stepIndex = 0;
      act.progress = 0;
      ch.currentAction = act;
      return;
    }

    if (act.type === 'useFurniture') {
      const item = findItem(act.itemUid, ch.areaId);
      const spec = item ? getFurnitureMap()[item.typeId] : null;
      if (!item || !spec) {
        startNextAction(ch);
        return;
      }
      const actionDef =
        (spec.actions || []).find((a) => a.id === act.actionId) ||
        (spec.actions && spec.actions[0]);
      if (!actionDef) {
        startNextAction(ch);
        return;
      }
      const consumeType = getActionConsumeFood(actionDef);
      if (consumeType && !hasFoodFor(consumeType)) {
        setBubble(ch, 'food', 2.0);
        if (!act.fromAutonomy && ch.areaId === state.currentAreaId) {
          playSfx('error');
          emitToast('⚠️ 食物不足！必须通过狩猎动物或采集浆果/蘑菇获取食物！', 'warn');
        }
        startNextAction(ch);
        return;
      }
      if (actionDef.forage && typeof item.charges === 'number' && item.charges <= 0) {
        setBubble(ch, 'question', 1.8);
        if (!act.fromAutonomy && ch.areaId === state.currentAreaId) {
          playSfx('error');
          emitToast(`「${spec.name}」已经采空啦，明天清晨会重新长出！`, 'warn');
        }
        startNextAction(ch);
        return;
      }
      const interact = getInteractTile(item, ch.gx, ch.gy, ch.areaId);
      if (!interact) {
        setBubble(ch, 'question', 2.2);
        if (!act.fromAutonomy && ch.areaId === state.currentAreaId) {
          playSfx('error');
          emitToast(`${ch.name} 够不到「${spec.name}」`, 'warn');
        }
        startNextAction(ch);
        return;
      }
      act.actionId = actionDef.id;
      act.label = actionDef.label;
      act.icon = actionDef.icon || 'work';
      act.duration = Math.max(0.4, actionDef.duration || 4);
      act.elapsed = 0;
      act.progress = 0;
      act.particleTimer = 0.2;
      act.phase = 'walking';
      act.targetGx = interact.gx;
      act.targetGy = interact.gy;
      act.path = interact.path || [];
      act.stepIndex = 0;
      act._dressUpEmitted = false;
      act._craftingEmitted = false;
      ch.currentAction = act;
      return;
    }

    if (act.type === 'chat') {
      const other = findChar(act.targetCharId);
      if (!other || other.id === ch.id || other.areaId !== ch.areaId) {
        if (!act.fromAutonomy && other && other.areaId !== ch.areaId) {
          playSfx('error');
          emitToast(`${ch.name} 与 ${other.name} 不在同一区域`, 'warn');
        }
        startNextAction(ch);
        return;
      }
      const dist = Math.abs(ch.gx - other.gx) + Math.abs(ch.gy - other.gy);
      if (dist <= 1) {
        act.phase = 'chatting';
        act.path = [];
        act.elapsed = 0;
        act.duration = 4.0;
        act.progress = 0;
        act.particleTimer = 0.3;
        ch.currentAction = act;
        faceToward(ch, other.px, other.py);
        setBubble(ch, 'chat', 2.2);
        if (ch.areaId === state.currentAreaId) playSfx('chat');
        if (!other.currentAction) {
          faceToward(other, ch.px, ch.py);
          setBubble(other, 'chat', 2.2);
        }
        return;
      }

      // Find walkable neighbor near target resident in same area
      const offsets = [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0]
      ];
      let bestPath = null;
      let meetTile = null;
      for (let i = 0; i < offsets.length; i++) {
        const tx = other.gx + offsets[i][0];
        const ty = other.gy + offsets[i][1];
        const p = findPath(ch.gx, ch.gy, tx, ty, ch.areaId);
        if (p !== null && (bestPath === null || p.length < bestPath.length)) {
          bestPath = p;
          meetTile = { gx: tx, gy: ty };
        }
      }

      if (!meetTile) {
        setBubble(ch, 'question', 2.0);
        if (!act.fromAutonomy && ch.areaId === state.currentAreaId) {
          playSfx('error');
          emitToast(`${ch.name} 暂时走不到 ${other.name} 身边`, 'warn');
        }
        startNextAction(ch);
        return;
      }

      act.phase = 'walking';
      act.targetGx = meetTile.gx;
      act.targetGy = meetTile.gy;
      act.path = bestPath;
      act.stepIndex = 0;
      act.elapsed = 0;
      act.duration = 4.0;
      act.progress = 0;
      act.particleTimer = 0.3;
      ch.currentAction = act;
      return;
    }

    if (act.type === 'drinkWater') {
      const area = getArea(ch.areaId);
      const { GRID_W, GRID_H } = getGridSize();
      const gx = act.waterGx | 0;
      const gy = act.waterGy | 0;
      if (!area || gx < 0 || gy < 0 || gx >= GRID_W || gy >= GRID_H || area.floors[gy][gx] !== 'water') {
        startNextAction(ch);
        return;
      }
      const offsets = [[0, 1], [0, -1], [1, 0], [-1, 0]];
      let bestPath = null;
      let standTile = null;
      for (let i = 0; i < offsets.length; i++) {
        const nx = gx + offsets[i][0];
        const ny = gy + offsets[i][1];
        if (!isWalkable(nx, ny, ch.areaId)) continue;
        const p = findPath(ch.gx, ch.gy, nx, ny, ch.areaId);
        if (p !== null && (bestPath === null || p.length < bestPath.length)) {
          bestPath = p;
          standTile = { gx: nx, gy: ny };
        }
      }
      if (!standTile) {
        setBubble(ch, 'question', 2.0);
        if (!act.fromAutonomy && ch.areaId === state.currentAreaId) {
          playSfx('error');
          emitToast(`${ch.name} 走不到水边哦`, 'warn');
        }
        startNextAction(ch);
        return;
      }
      act.phase = 'walking';
      act.targetGx = standTile.gx;
      act.targetGy = standTile.gy;
      act.path = bestPath;
      act.stepIndex = 0;
      act.elapsed = 0;
      act.duration = 2.0;
      act.progress = 0;
      act.particleTimer = 0.25;
      ch.currentAction = act;
      return;
    }

    if (act.type === 'hunt') {
      act.phase = 'hunting';
      act.progress = 0;
      ch.inCombat = true;
      ch.currentAction = act;
      return;
    }

    if (act.type === 'buildHouse') {
      act.phase = 'stepping';
      act.stepWorkTimer = 0;
      act.path = [];
      act.stepIndex = 0;
      act.progress = 0;
      ch.currentAction = act;
      return;
    }
  }

  function enqueueOrRun(ch, act, enqueue) {
    if (!ch || ch.dead) return false;
    if (!enqueue) {
      ch.queue = [];
      releaseCurrentAction(ch);
      beginAction(ch, act);
      return true;
    }
    if (!ch.currentAction) {
      beginAction(ch, act);
      return true;
    }
    if (ch.queue.length >= MAX_QUEUE) {
      playSfx('error');
      emitToast(`${ch.name} 的动作队列已满（最多 ${MAX_QUEUE} 项）`, 'warn');
      return false;
    }
    ch.queue.push(act);
    return true;
  }

  function stepWalkAlongPath(ch, act, dt) {
    const { TILE, GRID_W, GRID_H } = getGridSize();
    if (!act.path || act.stepIndex >= act.path.length) {
      return true;
    }
    let remainingMove = WALK_SPEED_PX * dt;
    ch.pose = 'walk';
    ch.walkPhase += dt * 10;

    while (remainingMove > 0 && act.stepIndex < act.path.length) {
      const node = act.path[act.stepIndex];
      const tx = node.gx * TILE + TILE / 2;
      const ty = node.gy * TILE + TILE / 2;
      const dx = tx - ch.px;
      const dy = ty - ch.py;
      const dist = Math.hypot(dx, dy);

      if (dist <= 0.001) {
        ch.gx = node.gx;
        ch.gy = node.gy;
        act.stepIndex++;
        continue;
      }

      faceToward(ch, tx, ty);
      if (remainingMove >= dist) {
        ch.px = tx;
        ch.py = ty;
        ch.gx = node.gx;
        ch.gy = node.gy;
        remainingMove -= dist;
        act.stepIndex++;
      } else {
        ch.px += (dx / dist) * remainingMove;
        ch.py += (dy / dist) * remainingMove;
        ch.gx = clamp(Math.floor(ch.px / TILE), 0, GRID_W - 1);
        ch.gy = clamp(Math.floor(ch.py / TILE), 0, GRID_H - 1);
        remainingMove = 0;
      }
    }

    return act.stepIndex >= act.path.length;
  }

  function getTraitNeedMultiplier(trait, needKey) {
    if (trait === 'foodie' && needKey === 'hunger') return 1.3;
    if (trait === 'social' && (needKey === 'social' || needKey === 'fun')) return 1.3;
    if (trait === 'artist' && needKey === 'fun') return 1.2;
    if (trait === 'cozy' && needKey === 'energy') return 1.2;
    return 1.0;
  }

  function applyItemCompletionRewards(ch, item, actionDef) {
    const { TILE } = getGridSize();
    const wx = item.x * TILE + (item.w * TILE) / 2;
    const wy = item.y * TILE;

    if (actionDef.id === 'change_outfit') {
      randomizeOutfit(ch.id);
      emitParticle(ch.px, ch.py - 18, '✨ 换新装', '#f6d365', 'sparkle', ch.areaId);
    }

    if (actionDef.skill) {
      if (!ch.skills) ch.skills = { cooking: 0, coding: 0, creativity: 0 };
      const prev = ch.skills[actionDef.skill] || 0;
      ch.skills[actionDef.skill] = Math.min(10, prev + 1);
      const skillNames = { cooking: '烹饪', coding: '编程', creativity: '绘画' };
      emitParticle(
        ch.px,
        ch.py - 20,
        `${skillNames[actionDef.skill] || actionDef.skill} +1`,
        '#98c379',
        'skill',
        ch.areaId
      );
    }

    if (actionDef.money && actionDef.money > 0) {
      let earned = actionDef.money;
      if (ch.trait === 'coder' && actionDef.skill === 'coding') {
        earned = Math.round(earned * 1.3);
      } else if (ch.trait === 'artist' && actionDef.skill === 'creativity') {
        earned = Math.round(earned * 1.3);
      } else if (ch.trait === 'foodie' && actionDef.skill === 'cooking') {
        earned = Math.round(earned * 1.2);
      }
      const skillLv = actionDef.skill ? ch.skills[actionDef.skill] || 0 : 0;
      earned += skillLv * 4;

      state.money += earned;
      state.stats.moneyEarned += earned;
      if (ch.areaId === state.currentAreaId) playSfx('coin');
      emitParticle(wx, wy - 6, `+💰${earned}`, '#ffd166', 'coin', ch.areaId);
    }

    if (actionDef.healHp && actionDef.healHp > 0) {
      ch.hp = clamp((ch.hp || 0) + actionDef.healHp, 0, ch.maxHp);
      emitParticle(ch.px, ch.py - 18, `+${actionDef.healHp}❤️`, '#4ade80', 'heart', ch.areaId);
    }

    if (item.typeId === 'stove' || actionDef.skill === 'cooking') {
      state.stats.mealsCooked += 1;
    }
    if (item.typeId === 'easel') {
      state.stats.paintingsDone += 1;
    }

    const gatherType =
      actionDef.gather ||
      (actionDef.id === 'chop_wood'
        ? 'wood'
        : actionDef.id === 'mine_stone'
          ? 'stone'
          : actionDef.id === 'mine_ore'
            ? 'ore'
            : null);

    if (gatherType && state.resources) {
      const bonus = getEquippedGatherBonus(ch);
      if (gatherType === 'wood') {
        const gain = randInt(4, 6) + bonus;
        state.resources.wood = (state.resources.wood || 0) + gain;
        state.stats.woodGathered = (state.stats.woodGathered || 0) + gain;
        if (ch.areaId === state.currentAreaId) playSfx('chop');
        emitParticle(wx, wy - 8, `+${gain}🪵`, '#d9a066', 'resource', ch.areaId);
      } else if (gatherType === 'stone') {
        const stoneGain = randInt(3, 5) + bonus;
        const oreGain = Math.random() < 0.35 ? 1 : 0;
        state.resources.stone = (state.resources.stone || 0) + stoneGain;
        state.stats.stoneGathered = (state.stats.stoneGathered || 0) + stoneGain;
        if (oreGain > 0) {
          state.resources.ore = (state.resources.ore || 0) + oreGain;
          state.stats.oreGathered = (state.stats.oreGathered || 0) + oreGain;
        }
        if (ch.areaId === state.currentAreaId) playSfx('mine');
        emitParticle(wx, wy - 8, `+${stoneGain}🪨`, '#cbd5e1', 'resource', ch.areaId);
        if (oreGain > 0) {
          emitParticle(wx + 6, wy - 18, `+${oreGain}💎`, '#38bdf8', 'resource', ch.areaId);
        }
      } else if (gatherType === 'ore') {
        const stoneGain = randInt(2, 3);
        const oreGain = randInt(2, 3) + bonus;
        state.resources.stone = (state.resources.stone || 0) + stoneGain;
        state.resources.ore = (state.resources.ore || 0) + oreGain;
        state.stats.stoneGathered = (state.stats.stoneGathered || 0) + stoneGain;
        state.stats.oreGathered = (state.stats.oreGathered || 0) + oreGain;
        if (ch.areaId === state.currentAreaId) playSfx('mine');
        emitParticle(wx - 4, wy - 8, `+${stoneGain}🪨`, '#cbd5e1', 'resource', ch.areaId);
        emitParticle(wx + 4, wy - 18, `+${oreGain}💎`, '#38bdf8', 'resource', ch.areaId);
      }
    }

    if (actionDef.forage && state.resources) {
      const fKind = actionDef.forage === 'mushrooms' ? 'mushrooms' : 'berries';
      const spec = getFurnitureMap()[item.typeId] || DEFAULT_FURNITURE_FALLBACK[item.typeId];
      const maxCh = spec && typeof spec.maxCharges === 'number' ? spec.maxCharges : 3;
      const prevCh = typeof item.charges === 'number' ? item.charges : maxCh;
      if (prevCh > 0) {
        item.charges = Math.max(0, prevCh - 1);
        const gain = randInt(2, 3);
        state.resources[fKind] = (state.resources[fKind] || 0) + gain;
        state.stats.foodForaged = (state.stats.foodForaged || 0) + gain;
        if (ch.areaId === state.currentAreaId) playSfx('forage');
        emitParticle(
          wx,
          wy - 8,
          fKind === 'mushrooms' ? `+${gain}🍄` : `+${gain}🫐`,
          fKind === 'mushrooms' ? '#f59e0b' : '#818cf8',
          'resource',
          ch.areaId
        );
      }
    }

    refreshWishes(true);
  }

  function tickCharacterAction(ch, dt) {
    const { TILE } = getGridSize();
    const act = ch.currentAction;
    if (!act) return;

    if (act.type === 'walk') {
      const arrived = stepWalkAlongPath(ch, act, dt);
      if (arrived) {
        ch.pose = 'idle';
        ch.currentAction = null;
        startNextAction(ch);
      }
      return;
    }

    if (act.type === 'useFurniture') {
      const item = findItem(act.itemUid, ch.areaId);
      const spec = item ? getFurnitureMap()[item.typeId] : null;
      if (!item || !spec) {
        releaseCurrentAction(ch);
        startNextAction(ch);
        return;
      }
      const actionDef =
        (spec.actions || []).find((a) => a.id === act.actionId) ||
        (spec.actions && spec.actions[0]);
      if (!actionDef) {
        releaseCurrentAction(ch);
        startNextAction(ch);
        return;
      }

      if (act.phase === 'walking') {
        const arrived = stepWalkAlongPath(ch, act, dt);
        if (arrived) {
          if (item.inUseBy && item.inUseBy !== ch.id) {
            setBubble(ch, 'question', 1.8);
            if (!act.fromAutonomy && ch.areaId === state.currentAreaId) {
              emitToast(`${spec.name} 正在被使用中`, 'warn');
            }
            ch.pose = 'idle';
            ch.currentAction = null;
            startNextAction(ch);
            return;
          }
          const consumeType = getActionConsumeFood(actionDef);
          if (consumeType) {
            if (!deductFoodFor(consumeType)) {
              setBubble(ch, 'food', 1.8);
              if (!act.fromAutonomy && ch.areaId === state.currentAreaId) {
                playSfx('error');
                emitToast('⚠️ 食物不足！必须通过狩猎动物或采集浆果/蘑菇获取食物！', 'warn');
              }
              ch.pose = 'idle';
              ch.currentAction = null;
              startNextAction(ch);
              return;
            }
          }
          if (actionDef.forage && typeof item.charges === 'number' && item.charges <= 0) {
            setBubble(ch, 'question', 1.8);
            ch.pose = 'idle';
            ch.currentAction = null;
            startNextAction(ch);
            return;
          }

          act.phase = 'using';
          item.inUseBy = ch.id;
          item.activeActionId = actionDef.id;
          ch.pose = actionDef.pose || 'idle';
          faceToward(
            ch,
            (item.x + item.w / 2) * TILE,
            (item.y + item.h / 2) * TILE
          );

          if (ch.pose === 'sleep' || ch.pose === 'bath') {
            ch._returnPos = { gx: ch.gx, gy: ch.gy };
            ch.px = (item.x + item.w / 2) * TILE;
            ch.py = (item.y + item.h / 2) * TILE - 2;
            ch.dir = 'down';
          }

          // Start SFX
          if (ch.areaId === state.currentAreaId) {
            if (actionDef.id === 'chop_wood' || actionDef.gather === 'wood') playSfx('chop');
            else if (
              actionDef.id === 'mine_stone' ||
              actionDef.id === 'mine_ore' ||
              actionDef.gather === 'stone' ||
              actionDef.gather === 'ore'
            ) {
              playSfx('mine');
            } else if (actionDef.forage) {
              playSfx('forage');
            } else if (actionDef.id === 'drink_water' || actionDef.icon === 'water') {
              playSfx('drink');
            } else if (ch.pose === 'sleep') playSfx('sleep');
            else if (ch.pose === 'bath') playSfx('bath');
            else if (item.typeId === 'piano') playSfx('piano');
            else if (item.typeId === 'cat_tree') playSfx('meow');
            else if (item.typeId === 'guitar') playSfx('music');
            else if (
              item.typeId === 'stove' ||
              item.typeId === 'fridge' ||
              item.typeId === 'coffee_maker' ||
              item.typeId === 'kitchen_counter' ||
              item.typeId === 'cake_display' ||
              item.typeId === 'tea_table'
            ) {
              playSfx('cook');
            } else {
              playSfx('click');
            }
          }

          if (actionDef.openDressUp && !act._dressUpEmitted && !act.fromAutonomy) {
            act._dressUpEmitted = true;
            emit({ type: 'open_dressup', charId: ch.id });
          }
          if (actionDef.openCrafting && !act._craftingEmitted && !act.fromAutonomy) {
            act._craftingEmitted = true;
            emit({ type: 'open_crafting', charId: ch.id });
          }
        }
        return;
      }

      if (act.phase === 'using') {
        act.elapsed += dt;
        act.progress = clamp(act.elapsed / act.duration, 0, 1);

        // Smooth need restoration over action duration
        if (actionDef.needs) {
          const keys = Object.keys(actionDef.needs);
          for (let i = 0; i < keys.length; i++) {
            const k = keys[i];
            const amount = actionDef.needs[k];
            if (typeof amount === 'number' && k in ch.needs) {
              const mult = amount > 0 ? getTraitNeedMultiplier(ch.trait, k) : 1;
              ch.needs[k] = clamp(
                ch.needs[k] + (amount * mult * dt) / act.duration,
                0,
                100
              );
            }
          }
        }

        // Periodic cozy particles & bubble
        act.particleTimer -= dt;
        if (act.particleTimer <= 0) {
          act.particleTimer = 1.25;
          if (ch.pose === 'sleep') {
            setBubble(ch, 'sleep', 1.3);
            emitParticle(ch.px + 4, ch.py - 16, 'Zzz', '#a5b4fc', 'sleep', ch.areaId);
          } else if (ch.pose === 'bath') {
            setBubble(ch, 'bath', 1.3);
            emitParticle(ch.px, ch.py - 14, '🫧', '#93c5fd', 'bath', ch.areaId);
          } else if (item.typeId === 'guitar' || item.typeId === 'piano') {
            setBubble(ch, 'music', 1.3);
            emitParticle(ch.px + 2, ch.py - 16, '🎵', '#fde047', 'music', ch.areaId);
          } else if (item.typeId === 'cat_tree') {
            setBubble(ch, 'heart', 1.3);
            emitParticle(ch.px, ch.py - 15, '🐱', '#fda4af', 'heart', ch.areaId);
          } else if (item.typeId === 'sakura_tree' || item.typeId === 'fountain') {
            setBubble(ch, 'heart', 1.3);
            emitParticle(ch.px, ch.py - 15, '🌸', '#f9a8d4', 'heart', ch.areaId);
          } else if (actionDef.icon === 'water' || actionDef.id === 'drink_water') {
            setBubble(ch, 'water', 1.3);
            emitParticle(ch.px, ch.py - 15, '💧', '#38bdf8', 'water', ch.areaId);
          } else if (
            item.typeId === 'stove' ||
            item.typeId === 'coffee_maker' ||
            item.typeId === 'kitchen_counter' ||
            item.typeId === 'cake_display' ||
            item.typeId === 'tea_table'
          ) {
            setBubble(ch, 'food', 1.3);
            emitParticle(ch.px, ch.py - 15, '♨️', '#fca5a5', 'cook', ch.areaId);
          } else if (actionDef.gather === 'wood' || actionDef.id === 'chop_wood') {
            setBubble(ch, 'work', 1.3);
            emitParticle(ch.px, ch.py - 15, '🪵', '#d9a066', 'resource', ch.areaId);
          } else if (
            actionDef.gather === 'stone' ||
            actionDef.gather === 'ore' ||
            actionDef.id === 'mine_stone' ||
            actionDef.id === 'mine_ore'
          ) {
            setBubble(ch, 'work', 1.3);
            emitParticle(ch.px, ch.py - 15, '⛏️', '#94a3b8', 'resource', ch.areaId);
          } else if (item.typeId === 'easel' || item.typeId === 'craft_bench') {
            setBubble(ch, 'paint', 1.3);
            emitParticle(ch.px, ch.py - 15, '🎨', '#f9a8d4', 'paint', ch.areaId);
          } else if (item.typeId === 'computer_desk' || item.typeId === 'streaming_desk' || item.typeId === 'arcade') {
            setBubble(ch, 'work', 1.3);
          } else if (item.typeId === 'fireplace' || item.typeId === 'campfire') {
            setBubble(ch, 'heart', 1.3);
            emitParticle(ch.px, ch.py - 14, '❤️', '#fb7185', 'heart', ch.areaId);
          }
        }

        if (act.elapsed >= act.duration) {
          releaseCurrentAction(ch);
          applyItemCompletionRewards(ch, item, actionDef);
          startNextAction(ch);
        }
      }
      return;
    }

    if (act.type === 'chat') {
      const other = findChar(act.targetCharId);
      if (!other || other.areaId !== ch.areaId) {
        releaseCurrentAction(ch);
        startNextAction(ch);
        return;
      }

      if (act.phase === 'walking') {
        const arrived = stepWalkAlongPath(ch, act, dt);
        if (arrived) {
          const dist = Math.abs(ch.gx - other.gx) + Math.abs(ch.gy - other.gy);
          if (dist > 3) {
            // Re-path once if target wandered off
            beginAction(ch, act);
            return;
          }
          act.phase = 'chatting';
          act.elapsed = 0;
          ch.pose = 'idle';
          faceToward(ch, other.px, other.py);
          setBubble(ch, 'chat', 2.0);
          if (ch.areaId === state.currentAreaId) playSfx('chat');
          if (!other.currentAction) {
            faceToward(other, ch.px, ch.py);
            setBubble(other, 'chat', 2.0);
          }
        }
        return;
      }

      if (act.phase === 'chatting') {
        act.elapsed += dt;
        act.progress = clamp(act.elapsed / act.duration, 0, 1);
        faceToward(ch, other.px, other.py);
        const socialMult =
          ch.trait === 'social' || other.trait === 'social' ? 1.3 : 1.0;

        ch.needs.social = clamp(
          ch.needs.social + (24 * socialMult * dt) / act.duration,
          0,
          100
        );
        ch.needs.fun = clamp(
          ch.needs.fun + (10 * socialMult * dt) / act.duration,
          0,
          100
        );
        other.needs.social = clamp(
          other.needs.social + (22 * socialMult * dt) / act.duration,
          0,
          100
        );

        act.particleTimer -= dt;
        if (act.particleTimer <= 0) {
          act.particleTimer = 1.35;
          setBubble(ch, 'chat', 1.4);
          emitParticle(
            (ch.px + other.px) / 2,
            Math.min(ch.py, other.py) - 16,
            '❤️',
            '#fb7185',
            'heart',
            ch.areaId
          );
        }

        if (act.elapsed >= act.duration) {
          releaseCurrentAction(ch);
          state.stats.chatsCompleted += 1;
          refreshWishes(true);
          startNextAction(ch);
        }
      }
      return;
    }

    if (act.type === 'spar') {
      tickCharacterSpar(ch, act, dt);
      return;
    }

    if (act.type === 'drinkWater') {
      tickCharacterDrinkWater(ch, act, dt);
      return;
    }

    if (act.type === 'hunt') {
      tickCharacterHunt(ch, act, dt);
      return;
    }

    if (act.type === 'buildHouse') {
      tickCharacterBuildHouse(ch, act, dt);
    }
  }

  const WILDLIFE_SPECS = {
    rabbit: { kind: 'rabbit', name: '野兔', maxHp: 22, speed: 30, meat: 2, money: 10, xp: 12 },
    deer: { kind: 'deer', name: '梅花鹿', maxHp: 42, speed: 34, meat: 4, money: 18, xp: 20 },
    boar: { kind: 'boar', name: '野猪', maxHp: 65, speed: 28, meat: 6, money: 25, xp: 30 }
  };

  function spawnAreaWildlife(areaId, maxCount) {
    if (!state) return;
    const area = getArea(areaId);
    if (!area || area.kind === 'public') return;
    if (!Array.isArray(area.wildlife)) area.wildlife = [];
    const targetMax = typeof maxCount === 'number' ? maxCount : 4;
    if (area.wildlife.length >= targetMax) return;

    const { TILE, GRID_W, GRID_H } = getGridSize();
    const kinds = ['rabbit', 'rabbit', 'deer', 'boar'];

    let attempts = 0;
    while (area.wildlife.length < targetMax && attempts < 90) {
      attempts++;
      const gx = randInt(0, GRID_W - 1);
      const gy = randInt(0, GRID_H - 1);
      const floorId = area.floors[gy] && area.floors[gy][gx];
      if (
        floorId !== 'grass' &&
        floorId !== 'sand' &&
        floorId !== 'forest_floor' &&
        floorId !== 'red_rock'
      ) {
        continue;
      }
      if (!isWalkable(gx, gy, area.id)) continue;
      if (area.wildlife.some((a) => a.gx === gx && a.gy === gy)) continue;

      const kind = pickRandom(kinds);
      const spec = WILDLIFE_SPECS[kind];
      area.wildlife.push({
        id: 'wild_' + state.nextUid++,
        kind: spec.kind,
        name: spec.name,
        areaId: area.id,
        gx,
        gy,
        px: gx * TILE + TILE / 2,
        py: gy * TILE + TILE / 2,
        hp: spec.maxHp,
        maxHp: spec.maxHp,
        speed: spec.speed,
        dir: pickRandom(['left', 'right', 'down', 'up']),
        walkPhase: Math.random() * 6,
        hitFlash: 0,
        fleeTimer: 0,
        wanderTimer: 1.0 + Math.random() * 2.5,
        targetGx: gx,
        targetGy: gy
      });
    }
  }

  function handleAnimalHunted(ch, animal, area) {
    if (!area || !Array.isArray(area.wildlife)) return;
    const idx = area.wildlife.findIndex((a) => a.id === animal.id);
    if (idx === -1) return;
    area.wildlife.splice(idx, 1);

    const spec = WILDLIFE_SPECS[animal.kind] || WILDLIFE_SPECS.rabbit;
    state.resources.meat = (state.resources.meat || 0) + spec.meat;
    state.money += spec.money;
    state.stats.moneyEarned += spec.money;
    state.stats.animalsHunted = (state.stats.animalsHunted || 0) + 1;

    emitParticle(animal.px, animal.py - 10, `+${spec.meat}🍖`, '#fb7185', 'resource', area.id);
    emitParticle(animal.px + 6, animal.py - 20, `+💰${spec.money}`, '#ffd166', 'coin', area.id);
    if (ch) {
      grantCombatXp(ch, spec.xp);
      if (ch.currentAction && ch.currentAction.type === 'hunt' && ch.currentAction.animalId === animal.id) {
        ch.inCombat = false;
        ch.pose = 'idle';
        ch.currentAction = null;
        startNextAction(ch);
      }
      emitToast(`🏹 ${ch.name} 捕获「${animal.name}」获得 +${spec.meat}🍖 +💰${spec.money}！`, 'success');
    }
    refreshWishes(true);
  }

  function tickAreaWildlife(area, simDt) {
    if (!area || !Array.isArray(area.wildlife) || area.wildlife.length === 0) return;
    const { TILE, GRID_W, GRID_H } = getGridSize();

    for (let i = 0; i < area.wildlife.length; i++) {
      const a = area.wildlife[i];
      a.hitFlash = Math.max(0, (a.hitFlash || 0) - simDt);
      a.fleeTimer = Math.max(0, (a.fleeTimer || 0) - simDt);

      const tx = a.targetGx * TILE + TILE / 2;
      const ty = a.targetGy * TILE + TILE / 2;
      const dx = tx - a.px;
      const dy = ty - a.py;
      const dist = Math.hypot(dx, dy);

      if (dist > 1) {
        const spd = (a.fleeTimer > 0 ? a.speed * 1.45 : a.speed) * simDt;
        const step = Math.min(dist, spd);
        if (Math.abs(dx) > Math.abs(dy)) a.dir = dx >= 0 ? 'right' : 'left';
        else a.dir = dy >= 0 ? 'down' : 'up';
        a.px += (dx / dist) * step;
        a.py += (dy / dist) * step;
        a.gx = clamp(Math.floor(a.px / TILE), 0, GRID_W - 1);
        a.gy = clamp(Math.floor(a.py / TILE), 0, GRID_H - 1);
        a.walkPhase = (a.walkPhase || 0) + simDt * 8;
      } else {
        a.wanderTimer = (a.wanderTimer || 0) - simDt;
        if (a.wanderTimer <= 0) {
          a.wanderTimer = a.fleeTimer > 0 ? 0.5 : 2.0 + Math.random() * 2.5;
          for (let t = 0; t < 8; t++) {
            const nx = clamp(a.gx + randInt(-2, 2), 0, GRID_W - 1);
            const ny = clamp(a.gy + randInt(-2, 2), 0, GRID_H - 1);
            const fl = area.floors[ny] && area.floors[ny][nx];
            if (
              (fl === 'grass' || fl === 'sand' || fl === 'forest_floor' || fl === 'red_rock') &&
              isWalkable(nx, ny, area.id)
            ) {
              a.targetGx = nx;
              a.targetGy = ny;
              break;
            }
          }
        }
      }
    }
  }

  function tickCharacterDrinkWater(ch, act, dt) {
    const { TILE } = getGridSize();
    if (act.phase === 'walking') {
      const arrived = stepWalkAlongPath(ch, act, dt);
      if (arrived) {
        act.phase = 'drinking';
        act.elapsed = 0;
        ch.pose = 'idle';
        faceToward(ch, act.waterGx * TILE + TILE / 2, act.waterGy * TILE + TILE / 2);
        setBubble(ch, 'water', 1.8);
        if (ch.areaId === state.currentAreaId) playSfx('drink');
      }
      return;
    }

    if (act.phase === 'drinking') {
      act.elapsed += dt;
      act.progress = clamp(act.elapsed / act.duration, 0, 1);
      ch.needs.thirst = clamp((ch.needs.thirst || 0) + (75 * dt) / act.duration, 0, 100);
      act.particleTimer -= dt;
      if (act.particleTimer <= 0) {
        act.particleTimer = 0.9;
        setBubble(ch, 'water', 1.1);
        emitParticle(ch.px, ch.py - 15, '💧', '#38bdf8', 'water', ch.areaId);
      }
      if (act.elapsed >= act.duration) {
        ch.pose = 'idle';
        ch.currentAction = null;
        startNextAction(ch);
      }
    }
  }

  function tickCharacterHunt(ch, act, dt) {
    const { TILE } = getGridSize();
    const area = getArea(ch.areaId);
    const animal =
      area && Array.isArray(area.wildlife)
        ? area.wildlife.find((a) => a.id === act.animalId && a.hp > 0)
        : null;
    if (!animal) {
      ch.inCombat = false;
      ch.pose = 'idle';
      ch.currentAction = null;
      startNextAction(ch);
      return;
    }

    ch.inCombat = true;
    const distTiles = Math.hypot(animal.px - ch.px, animal.py - ch.py) / TILE;
    const wRec = getEquippedWeaponRecipe(ch);
    const isGun = !!(wRec && wRec.weaponType === 'gun');
    const range = isGun ? (wRec.range || 5.5) : 1.35;

    if (distTiles <= range) {
      ch.pose = 'fight';
      faceToward(ch, animal.px, animal.py);
      setBubble(ch, 'hunt', 1.2);
      if ((ch.attackCooldown || 0) <= 0) {
        if (isGun) {
          if (!Array.isArray(state.projectiles)) state.projectiles = [];
          fireResidentGun(ch, animal, wRec, state.projectiles, null, animal.id);
        } else {
          ch.attackCooldown = 0.85;
          ch.attackFlash = 0.22;
          animal.hitFlash = 0.22;
          animal.fleeTimer = 2.5;
          const dmg = Math.max(4, ch.atk || 10);
          animal.hp = Math.max(0, animal.hp - dmg);
          if (ch.areaId === state.currentAreaId) playSfx('sword');
          emitParticle(animal.px, animal.py - 14, `-${dmg}`, '#fb923c', 'combat', ch.areaId);
          if (animal.hp <= 0) {
            handleAnimalHunted(ch, animal, area);
          }
        }
      }
    } else {
      ch.pose = 'walk';
      stepTowardPx(ch, animal.px, animal.py, WALK_SPEED_PX, ch.areaId, dt, true);
    }
  }

  function generateHouseBuildPlan(area, builderId) {
    if (!area) return null;
    let x1 = 13;
    let x2 = 21;
    let y1 = 7;
    let y2 = 12;
    if (area.id === 'lakeside_plot') {
      x1 = 8;
      x2 = 16;
    } else if (area.id === 'desert_canyon') {
      x1 = 6;
      x2 = 12;
      y1 = 6;
      y2 = 12;
    } else if (area.id === 'pine_forest') {
      x1 = 5;
      x2 = 10;
      y1 = 8;
      y2 = 12;
    }
    const doorX = Math.floor((x1 + x2) / 2);
    const fmap = getFurnitureMap();
    const hasFurnAt = (gx, gy) =>
      area.furniture.some((it) => {
        const spec = fmap[it.typeId];
        if (spec && spec.isRug) return false;
        return gx >= it.x && gx < it.x + it.w && gy >= it.y && gy < it.y + it.h;
      });

    const steps = [];
    // 1. Interior wooden floors
    for (let y = y1 + 1; y <= y2 - 1; y++) {
      for (let x = x1 + 1; x <= x2 - 1; x++) {
        if (area.floors[y][x] === 'wood') continue;
        const needWood = (x + y) % 2 === 0 ? 1 : 0;
        steps.push({ kind: 'floor', gx: x, gy: y, id: 'wood', cost: needWood ? { wood: 1 } : {}, done: false });
      }
    }
    // Doorway floor
    if (area.floors[y2][doorX] !== 'wood') {
      steps.push({ kind: 'floor', gx: doorX, gy: y2, id: 'wood', cost: {}, done: false });
    }

    // 2. Perimeter walls, windows, and front door
    for (let x = x1; x <= x2; x++) {
      const topWall = x === x1 + 2 || x === x2 - 2 ? 'wall_window' : 'wall_wood';
      if (area.walls[y1][x] !== topWall && !hasFurnAt(x, y1)) {
        steps.push({ kind: 'wall', gx: x, gy: y1, id: topWall, cost: { wood: 1 }, done: false });
      }
      const botWall = x === doorX ? 'wall_door' : x === x1 + 1 || x === x2 - 1 ? 'wall_window' : 'wall_wood';
      if (area.walls[y2][x] !== botWall && !hasFurnAt(x, y2)) {
        steps.push({ kind: 'wall', gx: x, gy: y2, id: botWall, cost: { stone: 1 }, done: false });
      }
    }
    for (let y = y1 + 1; y <= y2 - 1; y++) {
      const sideWall = y === y1 + 2 ? 'wall_window' : 'wall_wood';
      if (area.walls[y][x1] !== sideWall && !hasFurnAt(x1, y)) {
        steps.push({ kind: 'wall', gx: x1, gy: y, id: sideWall, cost: { wood: 1 }, done: false });
      }
      if (area.walls[y][x2] !== sideWall && !hasFurnAt(x2, y)) {
        steps.push({ kind: 'wall', gx: x2, gy: y, id: sideWall, cost: { wood: 1 }, done: false });
      }
    }

    // 3. Starter furniture (bed, lamp, stove, outdoor campfire)
    const desiredFurn = [
      { id: 'bed', gx: x1 + 1, gy: y1 + 1, cost: { wood: 2 } },
      { id: 'lamp', gx: x1 + 2, gy: y1 + 1, cost: { wood: 1, stone: 1 } },
      { id: 'stove', gx: x2 - 1, gy: y1 + 1, cost: { stone: 2 } },
      { id: 'campfire', gx: x2 - 1, gy: y2 + 2, cost: { wood: 1, stone: 1 } }
    ];
    for (let i = 0; i < desiredFurn.length; i++) {
      const df = desiredFurn[i];
      if (canSeedPropAt(area, df.id, df.gx, df.gy)) {
        steps.push({ kind: 'furniture', gx: df.gx, gy: df.gy, id: df.id, cost: df.cost, done: false });
      }
    }

    return {
      active: true,
      builderId,
      totalSteps: steps.length,
      doneSteps: 0,
      steps
    };
  }

  function findGatherTargetForResource(area, resKey, fromGx, fromGy) {
    if (!area) return null;
    const wantTypes = resKey === 'stone' ? ['stone_rock', 'iron_ore'] : ['tree', 'sakura_tree'];
    const actId = resKey === 'stone' ? 'mine_stone' : 'chop_wood';
    for (let i = 0; i < area.furniture.length; i++) {
      const it = area.furniture[i];
      if (it.inUseBy || !wantTypes.includes(it.typeId)) continue;
      const spec = getFurnitureMap()[it.typeId];
      const act = spec && spec.actions && (spec.actions.find((a) => a.id === actId) || spec.actions[0]);
      if (!act) continue;
      const tile = getInteractTile(it, fromGx, fromGy, area.id);
      if (tile) return { item: it, act };
    }
    return null;
  }

  function tickCharacterBuildHouse(ch, act, dt) {
    const { TILE } = getGridSize();
    const area = getArea(act.areaId || ch.areaId);
    if (!area || !area.buildPlan || !area.buildPlan.active) {
      ch.pose = 'idle';
      ch.currentAction = null;
      startNextAction(ch);
      return;
    }

    const plan = area.buildPlan;
    const step = plan.steps.find((s) => !s.done);
    if (!step) {
      plan.active = false;
      state.stats.plotsBuilt = (state.stats.plotsBuilt || 0) + 1;
      computeCozyScore(area.id);
      syncCurrentArea();
      updateAllMoods();
      refreshWishes(true);
      ch.pose = 'idle';
      ch.currentAction = null;
      playSfx('wish');
      emitToast(`🏡 ${ch.name} 自主搭建完成了温馨小屋！`, 'success');
      startNextAction(ch);
      return;
    }

    // Check materials for this step
    const needWood = (step.cost && step.cost.wood) || 0;
    const needStone = (step.cost && step.cost.stone) || 0;
    const missingKey =
      (state.resources.wood || 0) < needWood
        ? 'wood'
        : (state.resources.stone || 0) < needStone
          ? 'stone'
          : null;

    if (missingKey) {
      const gather = findGatherTargetForResource(area, missingKey, ch.gx, ch.gy);
      ch.currentAction = null;
      if (gather) {
        ch.queue.unshift({ type: 'buildHouse', areaId: area.id, label: '继续自主盖房', icon: 'build', fromAutonomy: act.fromAutonomy });
        beginAction(ch, {
          type: 'useFurniture',
          itemUid: gather.item.uid,
          actionId: gather.act.id,
          label: gather.act.label,
          icon: gather.act.icon,
          fromAutonomy: true
        });
      } else {
        // Fallback scavenge if no nodes exist in area
        state.resources[missingKey] = (state.resources[missingKey] || 0) + 3;
        emitParticle(ch.px, ch.py - 16, missingKey === 'wood' ? '+3🪵' : '+3🪨', '#d9a066', 'resource', area.id);
        beginAction(ch, act);
      }
      return;
    }

    // Walk adjacent to step tile (manhattan <= 1)
    const targetWx = step.gx * TILE + TILE / 2;
    const targetWy = step.gy * TILE + TILE / 2;
    const manhattan = Math.abs(ch.gx - step.gx) + Math.abs(ch.gy - step.gy);

    if (manhattan > 1) {
      ch.pose = 'walk';
      setBubble(ch, 'build', 1.2);
      stepTowardPx(ch, targetWx, targetWy, WALK_SPEED_PX, area.id, dt, true);
      return;
    }

    // Hammer & build step
    ch.pose = 'work';
    faceToward(ch, targetWx, targetWy);
    setBubble(ch, 'build', 1.2);
    act.stepWorkTimer = (act.stepWorkTimer || 0) + dt;
    if (act.stepWorkTimer < 0.38) return;
    act.stepWorkTimer = 0;

    if (needWood > 0) state.resources.wood = Math.max(0, (state.resources.wood || 0) - needWood);
    if (needStone > 0) state.resources.stone = Math.max(0, (state.resources.stone || 0) - needStone);

    if (step.kind === 'floor') {
      area.floors[step.gy][step.gx] = step.id;
    } else if (step.kind === 'wall') {
      if (canSeedPropAt(area, 'lamp', step.gx, step.gy) || !area.furniture.some((f) => step.gx >= f.x && step.gx < f.x + f.w && step.gy >= f.y && step.gy < f.y + f.h)) {
        area.walls[step.gy][step.gx] = step.id;
      }
      ensureAreaCharactersWalkable(area.id);
    } else if (step.kind === 'furniture') {
      if (canSeedPropAt(area, step.id, step.gx, step.gy)) {
        area.furniture.push(makeItemRecord('item_' + state.nextUid++, step.id, step.gx, step.gy, 0));
      }
      ensureAreaCharactersWalkable(area.id);
    }

    step.done = true;
    plan.doneSteps += 1;
    act.progress = clamp(plan.doneSteps / Math.max(1, plan.totalSteps), 0, 1);
    if (area.id === state.currentAreaId) playSfx('place');
    emitParticle(targetWx, targetWy - 10, '🔨', '#fde047', 'sparkle', area.id);
    computeCozyScore(area.id);
    if (area.id === state.currentAreaId) syncCurrentArea();
  }

  function getEquippedWeaponRecipe(ch) {
    if (!ch || !ch.equipment || !ch.equipment.weapon) return null;
    const armItem = findArmoryItem(ch.equipment.weapon);
    if (!armItem) return null;
    return getCraftRecipesMap()[armItem.recipeId] || null;
  }

  function stepTowardPx(actor, targetPx, targetPy, speedPx, areaId, dt, allowDirect) {
    const { TILE, GRID_W, GRID_H } = getGridSize();
    let goalX = targetPx;
    let goalY = targetPy;

    const targetGx = clamp(Math.floor(targetPx / TILE), 0, GRID_W - 1);
    const targetGy = clamp(Math.floor(targetPy / TILE), 0, GRID_H - 1);
    if (Math.abs(actor.gx - targetGx) + Math.abs(actor.gy - targetGy) > 1) {
      const path = findPath(actor.gx, actor.gy, targetGx, targetGy, areaId);
      if (path && path.length > 0) {
        goalX = path[0].gx * TILE + TILE / 2;
        goalY = path[0].gy * TILE + TILE / 2;
      } else if (!allowDirect) {
        return;
      }
    }

    const dx = goalX - actor.px;
    const dy = goalY - actor.py;
    const dist = Math.hypot(dx, dy);
    if (dist <= 0.001) return;

    const step = Math.min(dist, speedPx * dt);
    if (Math.abs(dx) > Math.abs(dy)) {
      actor.dir = dx >= 0 ? 'right' : 'left';
    } else if (Math.abs(dy) > 0.1) {
      actor.dir = dy >= 0 ? 'down' : 'up';
    }
    actor.px += (dx / dist) * step;
    actor.py += (dy / dist) * step;
    actor.gx = clamp(Math.floor(actor.px / TILE), 0, GRID_W - 1);
    actor.gy = clamp(Math.floor(actor.py / TILE), 0, GRID_H - 1);
    actor.walkPhase = (actor.walkPhase || 0) + dt * 9.5;
  }

  function fireResidentGun(ch, target, wRec, projList, sparTargetId, huntTargetId, policeTargetId) {
    const pellets = Math.max(1, wRec.pellets || 1);
    const projKind = wRec.projKind || 'bullet';
    const spd = projKind === 'laser' ? 240 : 185;
    const baseAngle = Math.atan2(target.py - ch.py, target.px - ch.px);
    const isCrit = Math.random() < 0.15;
    let rawDmg = Math.max(2, (ch.atk || 10) - (target.def || 0));
    if (isCrit) rawDmg = Math.round(rawDmg * 1.5);
    const perShotDmg = pellets > 1 ? Math.max(2, Math.round(rawDmg * 0.55)) : rawDmg;
    const spread = 0.18;

    for (let i = 0; i < pellets; i++) {
      const offset = pellets > 1 ? (i - (pellets - 1) / 2) * spread : 0;
      const a = baseAngle + offset;
      projList.push({
        id: 'proj_' + state.nextUid++,
        areaId: ch.areaId,
        kind: projKind,
        ownerType: 'resident',
        ownerId: ch.id,
        sparTargetId: sparTargetId || null,
        huntTargetId: huntTargetId || null,
        policeTargetId: policeTargetId || null,
        px: ch.px,
        py: ch.py - 6,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        dmg: perShotDmg,
        isCrit,
        ttl: 1.4
      });
    }

    ch.attackCooldown = wRec.fireCooldown || 0.9;
    ch.attackFlash = 0.22;
    if (ch.areaId === state.currentAreaId) {
      playSfx(projKind === 'laser' ? 'laser' : 'gun');
    }
  }

  function finishSparMatch(ch, other) {
    const chPct = ch.maxHp > 0 ? ch.hp / ch.maxHp : 0;
    const otPct = other.maxHp > 0 ? other.hp / other.maxHp : 0;
    const winner = chPct >= otPct ? ch : other;

    [ch, other].forEach((c) => {
      c.inCombat = false;
      c.pose = 'idle';
      c.currentAction = null;
      c.needs.fun = clamp(c.needs.fun + 18, 0, 100);
      grantCombatXp(c, 25);
      emitParticle(c.px, c.py - 18, '+25经验 +娱乐', '#fde047', 'sparkle', c.areaId);
    });
    playSfx('wish');
    emitToast(`🏆 切磋结束！「${winner.name}」略胜一筹（双方 +25战斗经验）`, 'success');
  }

  function tickCharacterSpar(ch, act, dt) {
    const { TILE } = getGridSize();
    const other = findChar(act.targetCharId);
    if (
      !other ||
      other.areaId !== ch.areaId ||
      other.koTimer > 0 ||
      ch.koTimer > 0 ||
      !other.currentAction ||
      other.currentAction.type !== 'spar' ||
      (state.raid && state.raid.active && state.raid.areaId === ch.areaId)
    ) {
      ch.inCombat = false;
      ch.pose = 'idle';
      ch.currentAction = null;
      return;
    }

    const chFloor = Math.max(1, Math.ceil(ch.maxHp * 0.25));
    const otFloor = Math.max(1, Math.ceil(other.maxHp * 0.25));
    if (ch.hp <= chFloor || other.hp <= otFloor) {
      finishSparMatch(ch, other);
      return;
    }

    ch.inCombat = true;
    const distTiles = Math.hypot(other.px - ch.px, other.py - ch.py) / TILE;
    const wRec = getEquippedWeaponRecipe(ch);
    const isGun = !!(wRec && wRec.weaponType === 'gun');
    const range = isGun ? (wRec.range || 5.5) : 1.35;

    if (distTiles <= range) {
      ch.pose = 'fight';
      faceToward(ch, other.px, other.py);
      if ((ch.attackCooldown || 0) <= 0) {
        if (isGun) {
          if (!Array.isArray(state.projectiles)) state.projectiles = [];
          fireResidentGun(ch, other, wRec, state.projectiles, other.id);
        } else {
          ch.attackCooldown = 0.9;
          ch.attackFlash = 0.22;
          other.hitFlash = 0.22;
          const isCrit = Math.random() < 0.15;
          let dmg = Math.max(2, (ch.atk || 10) - (other.def || 0));
          if (isCrit) dmg = Math.round(dmg * 1.5);
          other.hp = Math.max(otFloor, other.hp - dmg);
          if (ch.areaId === state.currentAreaId) playSfx('sword');
          emitParticle(
            other.px,
            other.py - 16,
            isCrit ? `💥-${dmg}` : `-${dmg}`,
            isCrit ? '#facc15' : '#fb923c',
            'combat',
            ch.areaId
          );
          if (other.hp <= otFloor) {
            finishSparMatch(ch, other);
          }
        }
      }
    } else {
      ch.pose = 'walk';
      stepTowardPx(ch, other.px, other.py, WALK_SPEED_PX, ch.areaId, dt, true);
    }
  }

  function pickAutonomousAction(ch) {
    if (!state || !state.autonomy || ch.dead) return;
    const area = getArea(ch.areaId);
    if (!area) return;
    const fmap = getFurnitureMap();
    const areaPeers = state.characters.filter(
      (c) => c.id !== ch.id && !c.dead && c.areaId === ch.areaId
    );

    // Find lowest need (including thirst)
    const needKeys = ['hunger', 'thirst', 'energy', 'fun', 'hygiene', 'social'];
    let lowestNeed = 'fun';
    let lowestVal = 100;
    for (let i = 0; i < needKeys.length; i++) {
      const k = needKeys[i];
      const val = typeof ch.needs[k] === 'number' ? ch.needs[k] : 85;
      if (val < lowestVal) {
        lowestVal = val;
        lowestNeed = k;
      }
    }

    // Emergency or low-need satisfaction (< 42)
    if (lowestVal < 42) {
      if (lowestNeed === 'social' && areaPeers.length > 0) {
        const target = pickRandom(areaPeers);
        if (target) {
          beginAction(ch, {
            type: 'chat',
            targetCharId: target.id,
            label: `与 ${target.name} 聊天`,
            icon: 'chat',
            fromAutonomy: true
          });
          return;
        }
      }

      const candidates = [];
      for (let i = 0; i < area.furniture.length; i++) {
        const item = area.furniture[i];
        if (item.inUseBy) continue;
        const spec = fmap[item.typeId];
        if (!spec || !spec.actions) continue;
        for (let j = 0; j < spec.actions.length; j++) {
          const act = spec.actions[j];
          if (act.openDressUp || act.openCrafting) continue;
          const consumeType = getActionConsumeFood(act);
          if (consumeType && !hasFoodFor(consumeType)) continue;
          if (act.forage && typeof item.charges === 'number' && item.charges <= 0) continue;
          const gain = (act.needs && act.needs[lowestNeed]) || 0;
          if (gain > 0) {
            const interact = getInteractTile(item, ch.gx, ch.gy, ch.areaId);
            if (interact) {
              candidates.push({ item, act, score: gain });
            }
          }
        }
      }

      if (candidates.length > 0) {
        candidates.sort((a, b) => b.score - a.score);
        const chosen = candidates[randInt(0, Math.min(1, candidates.length - 1))];
        beginAction(ch, {
          type: 'useFurniture',
          itemUid: chosen.item.uid,
          actionId: chosen.act.id,
          label: chosen.act.label,
          icon: chosen.act.icon,
          fromAutonomy: true
        });
        return;
      }

      // Fallback: drink at water edge if thirsty
      if (lowestNeed === 'thirst') {
        const { GRID_W, GRID_H } = getGridSize();
        for (let y = 0; y < GRID_H; y++) {
          for (let x = 0; x < GRID_W; x++) {
            if (area.floors[y][x] === 'water') {
              beginAction(ch, { type: 'drinkWater', waterGx: x, waterGy: y, label: '湖畔饮水', icon: 'water', fromAutonomy: true });
              if (ch.currentAction) return;
            }
          }
        }
      }

      // Hungry (< 48): eat from pantry if food > 0, else forage charged bushes/mushrooms/cacti or hunt wildlife!
      if (lowestNeed === 'hunger' || ch.needs.hunger < 48) {
        if (getTotalFood() > 0) {
          const pantryKind = (state.resources.berries || 0) > 0
            ? 'berries'
            : (state.resources.mushrooms || 0) > 0
              ? 'mushrooms'
              : 'meat';
          if (eatForagedFood(ch.id, pantryKind)) return;
        } else {
          // Try foraging a charged bush/mushroom/cactus first
          for (let i = 0; i < area.furniture.length; i++) {
            const item = area.furniture[i];
            if (item.inUseBy) continue;
            const spec = fmap[item.typeId];
            if (!spec || !spec.actions) continue;
            const forageAct = spec.actions.find((a) => a.forage);
            if (forageAct && (typeof item.charges !== 'number' || item.charges > 0)) {
              if (getInteractTile(item, ch.gx, ch.gy, ch.areaId)) {
                beginAction(ch, {
                  type: 'useFurniture',
                  itemUid: item.uid,
                  actionId: forageAct.id,
                  label: forageAct.label,
                  icon: forageAct.icon,
                  fromAutonomy: true
                });
                return;
              }
            }
          }
          // Otherwise hunt wildlife
          if (Array.isArray(area.wildlife) && area.wildlife.length > 0) {
            const prey = area.wildlife[0];
            beginAction(ch, { type: 'hunt', animalId: prey.id, label: `狩猎 ${prey.name}`, icon: 'hunt', fromAutonomy: true });
            return;
          }
        }
      }
    }

    // Also trigger hunger forage/hunt if hunger < 48 even when another need was slightly lower
    if (ch.needs.hunger < 48 && getTotalFood() === 0) {
      for (let i = 0; i < area.furniture.length; i++) {
        const item = area.furniture[i];
        if (item.inUseBy) continue;
        const spec = fmap[item.typeId];
        const forageAct = spec && spec.actions && spec.actions.find((a) => a.forage);
        if (forageAct && (typeof item.charges !== 'number' || item.charges > 0)) {
          if (getInteractTile(item, ch.gx, ch.gy, ch.areaId)) {
            beginAction(ch, {
              type: 'useFurniture',
              itemUid: item.uid,
              actionId: forageAct.id,
              label: forageAct.label,
              icon: forageAct.icon,
              fromAutonomy: true
            });
            return;
          }
        }
      }
      if (Array.isArray(area.wildlife) && area.wildlife.length > 0) {
        const prey = area.wildlife[0];
        beginAction(ch, { type: 'hunt', animalId: prey.id, label: `狩猎 ${prey.name}`, icon: 'hunt', fromAutonomy: true });
        return;
      }
    }

    // Resume or auto-start house building on empty plots
    if (area.buildPlan && area.buildPlan.active && area.buildPlan.builderId === ch.id) {
      beginAction(ch, { type: 'buildHouse', areaId: area.id, label: '自主盖房', icon: 'build', fromAutonomy: true });
      return;
    }
    if (area.kind === 'empty_plot' && !area.buildPlan && (state.resources.wood || 0) >= 6 && Math.random() < 0.25) {
      const hasHouseWall = area.walls.some((row) => row.some((w) => w && w !== 'wall_fence'));
      if (!hasHouseWall) {
        commandBuildHouse(ch.id, area.id);
        return;
      }
    }

    // Healthy autonomy: chat, productive hobbies, or cozy stroll
    const roll = Math.random();
    if (roll < 0.2 && areaPeers.length > 0) {
      const idlePeers = areaPeers.filter((c) => !c.currentAction);
      if (idlePeers.length > 0) {
        const target = pickRandom(idlePeers);
        beginAction(ch, {
          type: 'chat',
          targetCharId: target.id,
          label: `与 ${target.name} 聊天`,
          icon: 'chat',
          fromAutonomy: true
        });
        return;
      }
    }

    if (roll < 0.8) {
      const preferredTypes =
        ch.trait === 'coder'
          ? ['computer_desk', 'streaming_desk', 'arcade', 'coffee_maker', 'sofa', 'guitar']
          : ch.trait === 'foodie'
            ? ['stove', 'kitchen_counter', 'cake_display', 'coffee_maker', 'fridge', 'dining_table', 'tea_table']
            : ch.trait === 'artist'
              ? ['easel', 'piano', 'craft_bench', 'bookshelf', 'sakura_tree', 'flowers', 'guitar']
              : ch.trait === 'social'
                ? ['tea_table', 'piano', 'cat_tree', 'fountain', 'park_bench', 'campfire', 'sofa']
                : ['cat_tree', 'hammock', 'guitar', 'tv', 'bookshelf', 'flowers', 'campfire', 'sofa', 'sakura_tree', 'park_bench'];

      const weighted = [];
      for (let i = 0; i < area.furniture.length; i++) {
        const item = area.furniture[i];
        if (item.inUseBy) continue;
        const spec = fmap[item.typeId];
        if (!spec || !spec.actions || spec.actions.length === 0) continue;
        const eligibleActions = spec.actions.filter(
          (a) =>
            !a.openDressUp &&
            !a.openCrafting &&
            !(getActionConsumeFood(a) && !hasFoodFor(getActionConsumeFood(a))) &&
            !(a.forage && typeof item.charges === 'number' && item.charges <= 0) &&
            !(a.gather && ch.needs.energy < 24)
        );
        if (eligibleActions.length === 0) continue;
        const act = pickRandom(eligibleActions);
        if (act.pose === 'sleep' && ch.needs.energy > 72) continue;
        if (act.pose === 'bath' && ch.needs.hygiene > 75) continue;
        if (!getInteractTile(item, ch.gx, ch.gy, ch.areaId)) continue;
        const weight = preferredTypes.includes(item.typeId) ? 3 : 1;
        for (let w = 0; w < weight; w++) weighted.push({ item, act });
      }

      if (weighted.length > 0) {
        const chosen = pickRandom(weighted);
        beginAction(ch, {
          type: 'useFurniture',
          itemUid: chosen.item.uid,
          actionId: chosen.act.id,
          label: chosen.act.label,
          icon: chosen.act.icon,
          fromAutonomy: true
        });
        return;
      }
    }

    // Gentle stroll inside current area
    const { GRID_W, GRID_H } = getGridSize();
    for (let tries = 0; tries < 14; tries++) {
      const gx = randInt(2, GRID_W - 3);
      const gy = randInt(2, GRID_H - 2);
      if (isWalkable(gx, gy, ch.areaId) && findPath(ch.gx, ch.gy, gx, gy, ch.areaId) !== null) {
        beginAction(ch, {
          type: 'walk',
          gx,
          gy,
          label: '散步中',
          icon: 'walk',
          fromAutonomy: true
        });
        return;
      }
    }
  }

  function findRaidPath(sx, sy, tx, ty, areaId) {
    const { GRID_W, GRID_H } = getGridSize();
    if (sx === tx && sy === ty) return [];
    const total = GRID_W * GRID_H;
    const gScore = new Int32Array(total);
    const parent = new Int32Array(total);
    const closed = new Uint8Array(total);
    const inOpen = new Uint8Array(total);
    gScore.fill(1e9);
    parent.fill(-1);

    const startIdx = sy * GRID_W + sx;
    const targetIdx = ty * GRID_W + tx;
    gScore[startIdx] = 0;
    const open = [startIdx];
    inOpen[startIdx] = 1;
    const dirs = [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0]
    ];

    while (open.length > 0) {
      let bestPos = 0;
      let bestF = Infinity;
      for (let i = 0; i < open.length; i++) {
        const idx = open[i];
        const x = idx % GRID_W;
        const y = (idx - x) / GRID_W;
        const f = gScore[idx] + Math.abs(x - tx) + Math.abs(y - ty);
        if (f < bestF) {
          bestF = f;
          bestPos = i;
        }
      }
      const curr = open.splice(bestPos, 1)[0];
      inOpen[curr] = 0;
      if (curr === targetIdx) {
        const path = [];
        let p = curr;
        while (p !== -1 && p !== startIdx) {
          const px = p % GRID_W;
          const py = (p - px) / GRID_W;
          path.push({ gx: px, gy: py });
          p = parent[p];
        }
        path.reverse();
        return path;
      }
      closed[curr] = 1;
      const cx = curr % GRID_W;
      const cy = (curr - cx) / GRID_W;
      for (let d = 0; d < 4; d++) {
        const nx = cx + dirs[d][0];
        const ny = cy + dirs[d][1];
        if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
        const nIdx = ny * GRID_W + nx;
        if (closed[nIdx]) continue;
        if (nIdx !== targetIdx && !isWalkable(nx, ny, areaId)) continue;
        const tentativeG = gScore[curr] + 1;
        if (tentativeG < gScore[nIdx]) {
          parent[nIdx] = curr;
          gScore[nIdx] = tentativeG;
          if (!inOpen[nIdx]) {
            open.push(nIdx);
            inOpen[nIdx] = 1;
          }
        }
      }
    }
    return null;
  }

  function stepRaiderToward(raider, targetPx, targetPy, areaId, dt) {
    const { TILE, GRID_W, GRID_H } = getGridSize();
    let goalX = targetPx;
    let goalY = targetPy;
    const targetGx = clamp(Math.floor(targetPx / TILE), 0, GRID_W - 1);
    const targetGy = clamp(Math.floor(targetPy / TILE), 0, GRID_H - 1);
    if (Math.abs(raider.gx - targetGx) + Math.abs(raider.gy - targetGy) > 1) {
      const path = findRaidPath(raider.gx, raider.gy, targetGx, targetGy, areaId);
      if (path && path.length > 0) {
        goalX = path[0].gx * TILE + TILE / 2;
        goalY = path[0].gy * TILE + TILE / 2;
      }
      // If enclosed (path === null), fall through and move directly toward target
    }
    const dx = goalX - raider.px;
    const dy = goalY - raider.py;
    const dist = Math.hypot(dx, dy);
    if (dist <= 0.001) return;
    const step = Math.min(dist, (raider.speed || 38) * dt);
    if (Math.abs(dx) > Math.abs(dy)) {
      raider.dir = dx >= 0 ? 'right' : 'left';
    } else if (Math.abs(dy) > 0.1) {
      raider.dir = dy >= 0 ? 'down' : 'up';
    }
    raider.px += (dx / dist) * step;
    raider.py += (dy / dist) * step;
    raider.gx = clamp(Math.floor(raider.px / TILE), 0, GRID_W - 1);
    raider.gy = clamp(Math.floor(raider.py / TILE), 0, GRID_H - 1);
    raider.walkPhase = (raider.walkPhase || 0) + dt * 9;
  }

  function clearCombatStateAfterRaid() {
    if (!state) return;
    for (let i = 0; i < state.characters.length; i++) {
      const ch = state.characters[i];
      ch.inCombat = false;
      if (ch.currentAction && ch.currentAction.type === 'attackRaider') {
        ch.currentAction = null;
        ch.pose = 'idle';
      } else if (ch.pose === 'fight') {
        ch.pose = 'idle';
      }
    }
  }

  function advanceNextRaidDay() {
    if (!state || !state.raid) return;
    state.raid.nextRaidDay = Math.floor(state.day / 10) * 10 + 10;
    state.raid.daysUntilRaid = Math.max(0, state.raid.nextRaidDay - state.day);
  }

  function handleRaiderDefeated(raider) {
    if (!state || !state.raid) return;
    const idx = state.raid.raiders.findIndex((r) => r.id === raider.id);
    if (idx === -1) return;
    state.raid.raiders.splice(idx, 1);

    const areaId = state.raid.areaId;
    state.money += 25;
    state.stats.moneyEarned += 25;
    state.stats.raidersDefeated = (state.stats.raidersDefeated || 0) + 1;

    const lootRoll = Math.random();
    const lootAmt = raider.isBoss ? 2 : 1;
    let lootIcon = '🪵';
    if (lootRoll < 0.4) {
      state.resources.wood = (state.resources.wood || 0) + lootAmt;
      lootIcon = '🪵';
    } else if (lootRoll < 0.8) {
      state.resources.stone = (state.resources.stone || 0) + lootAmt;
      lootIcon = '🪨';
    } else {
      state.resources.ore = (state.resources.ore || 0) + lootAmt;
      lootIcon = '💎';
    }

    emitParticle(raider.px, raider.py - 8, '+💰25', '#ffd166', 'coin', areaId);
    emitParticle(raider.px + 6, raider.py - 18, `+${lootAmt}${lootIcon}`, '#93c5fd', 'resource', areaId);

    if (state.raid.raiders.length === 0) {
      state.raid.active = false;
      state.raid.projectiles = [];
      state.raid.idleTimer = 0;
      state.raid.wavesDefeated = (state.raid.wavesDefeated || 0) + 1;
      state.stats.wavesDefeated = (state.stats.wavesDefeated || 0) + 1;

      state.money += 80;
      state.stats.moneyEarned += 80;
      state.resources.wood = (state.resources.wood || 0) + 4;
      state.resources.stone = (state.resources.stone || 0) + 4;
      state.resources.ore = (state.resources.ore || 0) + 2;

      advanceNextRaidDay();
      clearCombatStateAfterRaid();
      playSfx('victory');
      emitToast(
        `🎉 击退第 ${state.raid.wave} 波掠夺者！奖励 +💰80 +4🪵 +4🪨 +2💎`,
        'success'
      );
      refreshWishes(true);
      emit({ type: 'raid_victory', wave: state.raid.wave, areaId });
    }
  }

  function retreatRaid() {
    if (!state || !state.raid || !state.raid.active) return;
    const stolen = Math.min(120, Math.floor((state.money || 0) * 0.1));
    state.money = Math.max(0, state.money - stolen);
    state.raid.active = false;
    state.raid.raiders = [];
    state.raid.projectiles = [];
    state.raid.idleTimer = 0;
    advanceNextRaidDay();
    clearCombatStateAfterRaid();
    playSfx('error');
    emitToast(`掠夺者抢走了 💰${stolen} 后撤退了……快锻造装备做好防御！`, 'warn');
    emit({ type: 'raid_retreat', wave: state.raid.wave, stolen });
  }

  function findWalkableBorderSpawns(areaId, neededCount) {
    const { GRID_W, GRID_H } = getGridSize();
    const midX = Math.floor(GRID_W / 2);
    const midY = Math.floor(GRID_H / 2);
    const preferredSpawns = [
      [midX, GRID_H - 1],
      [1, midY],
      [GRID_W - 2, midY],
      [midX, 1],
      [1, 1],
      [GRID_W - 2, GRID_H - 2]
    ];

    const validSpawns = [];
    for (let i = 0; i < preferredSpawns.length; i++) {
      const [sx, sy] = preferredSpawns[i];
      if (isWalkable(sx, sy, areaId)) {
        validSpawns.push({ gx: sx, gy: sy });
      }
    }
    if (validSpawns.length < neededCount) {
      for (let y = 0; y < GRID_H; y++) {
        for (let x = 0; x < GRID_W; x++) {
          if (x <= 1 || x >= GRID_W - 2 || y <= 1 || y >= GRID_H - 2) {
            if (isWalkable(x, y, areaId)) {
              validSpawns.push({ gx: x, gy: y });
            }
          }
        }
      }
    }
    if (validSpawns.length === 0) {
      validSpawns.push(findSpawnTile(areaId));
    }
    return validSpawns;
  }

  function startRaid(areaId) {
    if (!state || !state.raid) return false;
    if (state.raid.active) return false;

    const targetAreaId = areaId && state.areas[areaId] ? areaId : state.currentAreaId;
    const { TILE } = getGridSize();

    state.raid.active = true;
    state.raid.wave = (state.raid.wave || 0) + 1;
    state.raid.areaId = targetAreaId;
    state.raid.raiders = [];
    state.raid.projectiles = [];
    state.raid.idleTimer = 0;

    const wave = state.raid.wave;
    const count = Math.min(7, 2 + wave);
    const validSpawns = findWalkableBorderSpawns(targetAreaId, count);

    for (let i = 0; i < count; i++) {
      const sp = validSpawns[i % validSpawns.length];
      const isBoss = wave >= 2 && i === count - 1;
      const isRanged = isBoss || i === 0;
      const maxHp = isBoss ? 100 + wave * 20 : 45 + wave * 10;
      const atk = isBoss ? 11 + wave * 2 : 7 + wave * 2;
      const def = isBoss ? 3 + Math.floor(wave / 2) : 1 + Math.floor(wave / 2);

      state.raid.raiders.push({
        id: 'raider_' + state.nextUid++,
        name: isBoss ? '掠夺者首领' : isRanged ? '暗影枪手' : '暗影掠夺者',
        isBoss,
        isRanged,
        range: isBoss ? 5.5 : 4.8,
        areaId: targetAreaId,
        gx: sp.gx,
        gy: sp.gy,
        px: sp.gx * TILE + TILE / 2,
        py: sp.gy * TILE + TILE / 2,
        hp: maxHp,
        maxHp,
        atk,
        def,
        speed: isBoss ? 30 : 38,
        dir: 'down',
        walkPhase: 0,
        attackCooldown: 0.4 + i * 0.2,
        attackFlash: 0,
        hitFlash: 0,
        targetCharId: null
      });
    }

    playSfx('alarm');
    const areaObj = getArea(targetAreaId);
    emitToast(
      `🚨 第 ${wave} 波暗影掠夺者突袭「${areaObj ? areaObj.name : targetAreaId}」（共 ${count} 人）！`,
      'warn'
    );
    emit({ type: 'raid_started', wave, count, areaId: targetAreaId });
    return true;
  }

  function findNearestRaider(px, py) {
    if (!state || !state.raid || !state.raid.active) return null;
    let best = null;
    let bestD = Infinity;
    for (let i = 0; i < state.raid.raiders.length; i++) {
      const r = state.raid.raiders[i];
      if (r.hp <= 0) continue;
      const d = Math.hypot(r.px - px, r.py - py);
      if (d < bestD) {
        bestD = d;
        best = r;
      }
    }
    return best;
  }

  function tickResidentRaidCombat(ch, simDt) {
    if (!state || !state.raid || !state.raid.active) return;
    const { TILE } = getGridSize();
    const act = ch.currentAction;
    let target = null;
    if (act && act.type === 'attackRaider' && act.raiderId) {
      target = state.raid.raiders.find((r) => r.id === act.raiderId && r.hp > 0) || null;
    }
    if (!target) {
      target = findNearestRaider(ch.px, ch.py);
    }
    if (!target) {
      ch.inCombat = false;
      if (act && act.type === 'attackRaider') {
        ch.currentAction = null;
        ch.pose = 'idle';
      }
      return;
    }

    ch.inCombat = true;
    const distTiles = Math.hypot(target.px - ch.px, target.py - ch.py) / TILE;
    const wRec = getEquippedWeaponRecipe(ch);
    const isGun = !!(wRec && wRec.weaponType === 'gun');
    const range = isGun ? (wRec.range || 5.5) : 1.35;

    if (distTiles <= range) {
      ch.pose = 'fight';
      faceToward(ch, target.px, target.py);
      if ((ch.attackCooldown || 0) <= 0) {
        if (isGun) {
          fireResidentGun(ch, target, wRec, state.raid.projectiles, null);
        } else {
          ch.attackCooldown = 0.85;
          ch.attackFlash = 0.22;
          target.hitFlash = 0.22;
          const isCrit = Math.random() < 0.15;
          let dmg = Math.max(2, (ch.atk || 10) - (target.def || 0));
          if (isCrit) dmg = Math.round(dmg * 1.5);
          target.hp = Math.max(0, target.hp - dmg);
          if (ch.areaId === state.currentAreaId) playSfx('sword');
          emitParticle(
            target.px,
            target.py - 16,
            isCrit ? `💥-${dmg}` : `-${dmg}`,
            isCrit ? '#facc15' : '#fb923c',
            'combat',
            ch.areaId
          );
          const xpGain = target.hp <= 0 ? (target.isBoss ? 50 : 25) : 10;
          grantCombatXp(ch, xpGain);
          if (target.hp <= 0) {
            handleRaiderDefeated(target);
            if (ch.currentAction && ch.currentAction.type === 'attackRaider') {
              ch.currentAction = null;
              ch.pose = 'idle';
            }
          }
        }
      }
    } else {
      ch.pose = 'walk';
      stepTowardPx(ch, target.px, target.py, WALK_SPEED_PX, ch.areaId, simDt, true);
    }
  }

  function tickWorldProjectiles(simDt) {
    if (!state || !Array.isArray(state.projectiles) || state.projectiles.length === 0) return;
    const { TILE, GRID_W, GRID_H } = getGridSize();
    const maxX = GRID_W * TILE + 16;
    const maxY = GRID_H * TILE + 16;

    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      if (!p) continue;
      p.px += p.vx * simDt;
      p.py += p.vy * simDt;
      p.ttl -= simDt;

      let hit = false;
      if (p.huntTargetId) {
        const area = getArea(p.areaId);
        const animal =
          area && Array.isArray(area.wildlife)
            ? area.wildlife.find((a) => a.id === p.huntTargetId && a.hp > 0)
            : null;
        if (animal && Math.hypot(animal.px - p.px, animal.py - 4 - p.py) <= 11) {
          hit = true;
          animal.hp = Math.max(0, animal.hp - p.dmg);
          animal.hitFlash = 0.22;
          animal.fleeTimer = 2.5;
          if (p.areaId === state.currentAreaId) playSfx('hit');
          emitParticle(
            animal.px,
            animal.py - 14,
            p.isCrit ? `💥-${p.dmg}` : `-${p.dmg}`,
            p.isCrit ? '#facc15' : '#fb923c',
            'combat',
            p.areaId
          );
          if (animal.hp <= 0) {
            const owner = findChar(p.ownerId);
            handleAnimalHunted(owner, animal, area);
          }
        }
      } else if (p.policeTargetId) {
        const tp = state.taxPolice;
        const off =
          tp && tp.active && Array.isArray(tp.officers)
            ? tp.officers.find((o) => o.id === p.policeTargetId && o.hp > 0)
            : null;
        if (off && off.areaId === p.areaId && Math.hypot(off.px - p.px, off.py - 4 - p.py) <= 11) {
          hit = true;
          off.hp = Math.max(0, off.hp - p.dmg);
          off.hitFlash = 0.22;
          if (p.areaId === state.currentAreaId) playSfx('hit');
          emitParticle(
            off.px,
            off.py - 16,
            p.isCrit ? `💥-${p.dmg}` : `-${p.dmg}`,
            p.isCrit ? '#facc15' : '#fb923c',
            'combat',
            p.areaId
          );
          if (off.hp <= 0) {
            handlePoliceOfficerDefeated(off);
          }
        }
      } else if (p.ownerType === 'police' && state.taxPolice && state.taxPolice.active) {
        const areaResidents = state.characters.filter(
          (c) => c.areaId === p.areaId && !c.dead && c.koTimer <= 0 && c.hp > 0
        );
        for (let j = 0; j < areaResidents.length; j++) {
          const ch = areaResidents[j];
          if (Math.hypot(ch.px - p.px, ch.py - 4 - p.py) <= 10) {
            hit = true;
            const dmg = Math.max(2, p.dmg - (ch.def || 0));
            ch.hp = Math.max(0, ch.hp - dmg);
            ch.hitFlash = 0.25;
            if (p.areaId === state.currentAreaId) playSfx('hit');
            emitParticle(ch.px, ch.py - 16, `-${dmg}`, '#ef4444', 'combat', p.areaId);
            if (ch.hp <= 0) {
              ch.hp = 0;
              ch.koTimer = 15;
              ch.inCombat = false;
              ch.queue = [];
              releaseCurrentAction(ch);
              emitParticle(ch.px, ch.py - 20, '💫 晕倒', '#fca5a5', 'combat', p.areaId);
              emitToast(`💫 ${ch.name} 被税务警员击晕（15秒后恢复）`, 'warn');
            }
            break;
          }
        }
      } else if (p.sparTargetId) {
        const target = findChar(p.sparTargetId);
        if (target && target.areaId === p.areaId && target.koTimer <= 0 && !target.dead) {
          if (Math.hypot(target.px - p.px, target.py - 4 - p.py) <= 11) {
            hit = true;
            const floorHp = Math.max(1, Math.ceil(target.maxHp * 0.25));
            target.hp = Math.max(floorHp, target.hp - p.dmg);
            target.hitFlash = 0.2;
            if (p.areaId === state.currentAreaId) playSfx('hit');
            emitParticle(
              target.px,
              target.py - 16,
              p.isCrit ? `💥-${p.dmg}` : `-${p.dmg}`,
              p.isCrit ? '#facc15' : '#60a5fa',
              'combat',
              p.areaId
            );
            if (target.hp <= floorHp) {
              const owner = findChar(p.ownerId);
              if (owner && owner.currentAction && owner.currentAction.type === 'spar') {
                finishSparMatch(owner, target);
              }
            }
          }
        }
      }

      if (hit || p.ttl <= 0 || p.px < -16 || p.py < -16 || p.px > maxX || p.py > maxY) {
        state.projectiles.splice(i, 1);
      }
    }
  }

  function tickRaid(simDt) {
    if (!state || !state.raid || !state.raid.active) return;
    const raid = state.raid;
    const areaId = raid.areaId;
    const area = getArea(areaId);
    const { TILE, GRID_W, GRID_H } = getGridSize();

    const areaResidents = state.characters.filter((c) => c.areaId === areaId && !c.dead);
    const aliveResidents = areaResidents.filter((c) => (c.koTimer || 0) <= 0 && c.hp > 0);

    if (areaResidents.length > 0 && aliveResidents.length === 0) {
      retreatRaid();
      return;
    }
    if (areaResidents.length === 0) {
      raid.idleTimer = (raid.idleTimer || 0) + simDt;
      if (raid.idleTimer >= 25) {
        retreatRaid();
        return;
      }
    } else {
      raid.idleTimer = 0;
    }

    // Update raiders
    for (let i = 0; i < raid.raiders.length; i++) {
      const r = raid.raiders[i];
      r.attackCooldown = Math.max(0, (r.attackCooldown || 0) - simDt);
      r.attackFlash = Math.max(0, (r.attackFlash || 0) - simDt);
      r.hitFlash = Math.max(0, (r.hitFlash || 0) - simDt);

      if (aliveResidents.length === 0) continue;

      let nearest = aliveResidents[0];
      let bestDist = Math.hypot(nearest.px - r.px, nearest.py - r.py);
      for (let j = 1; j < aliveResidents.length; j++) {
        const d = Math.hypot(aliveResidents[j].px - r.px, aliveResidents[j].py - r.py);
        if (d < bestDist) {
          bestDist = d;
          nearest = aliveResidents[j];
        }
      }

      r.targetCharId = nearest.id;
      const distTiles = bestDist / TILE;
      const engageRange = r.isRanged ? (r.range || 4.8) : 1.25;

      if (distTiles <= engageRange) {
        if (nearest.px > r.px + 1) r.dir = 'right';
        else if (nearest.px < r.px - 1) r.dir = 'left';
        else r.dir = nearest.py >= r.py ? 'down' : 'up';

        if (r.attackCooldown <= 0) {
          if (r.isRanged && distTiles > 1.25) {
            r.attackCooldown = r.isBoss ? 1.45 : 1.75;
            r.attackFlash = 0.25;
            const ang = Math.atan2(nearest.py - r.py, nearest.px - r.px);
            const spd = 145;
            raid.projectiles.push({
              id: 'proj_' + state.nextUid++,
              areaId,
              kind: 'enemy_bullet',
              ownerType: 'raider',
              ownerId: r.id,
              px: r.px,
              py: r.py - 6,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              dmg: r.atk,
              ttl: 1.6
            });
            if (areaId === state.currentAreaId) playSfx('gun');
          } else {
            r.attackCooldown = r.isBoss ? 1.15 : 1.3;
            r.attackFlash = 0.25;
            nearest.hitFlash = 0.25;
            const dmg = Math.max(2, r.atk - (nearest.def || 0));
            nearest.hp = Math.max(0, nearest.hp - dmg);
            if (areaId === state.currentAreaId) playSfx('hit');
            emitParticle(nearest.px, nearest.py - 16, `-${dmg}`, '#ef4444', 'combat', areaId);

            if (nearest.hp <= 0) {
              nearest.hp = 0;
              nearest.koTimer = 15;
              nearest.inCombat = false;
              nearest.queue = [];
              releaseCurrentAction(nearest);
              emitParticle(nearest.px, nearest.py - 20, '💫 晕倒', '#fca5a5', 'combat', areaId);
              emitToast(`💫 ${nearest.name} 体力不支暂时晕倒（15秒后恢复）`, 'warn');
            }
          }
        }
      } else {
        stepRaiderToward(r, nearest.px, nearest.py, areaId, simDt);
      }
    }

    // Guard turrets fire arrows at nearby raiders
    if (area && Array.isArray(area.furniture) && raid.raiders.length > 0) {
      for (let i = 0; i < area.furniture.length; i++) {
        const it = area.furniture[i];
        if (it.typeId !== 'guard_turret') continue;
        it._fireCooldown = Math.max(0, (it._fireCooldown || 0) - simDt);
        if (it._fireCooldown > 0) continue;

        const tx = (it.x + it.w / 2) * TILE;
        const ty = (it.y + it.h / 2) * TILE - 4;
        let bestRaider = null;
        let bestD = 6.5 * TILE;
        for (let j = 0; j < raid.raiders.length; j++) {
          const r = raid.raiders[j];
          if (r.hp <= 0) continue;
          const d = Math.hypot(r.px - tx, r.py - ty);
          if (d <= bestD) {
            bestD = d;
            bestRaider = r;
          }
        }

        if (bestRaider) {
          it._fireCooldown = 1.6;
          const ang = Math.atan2(bestRaider.py - ty, bestRaider.px - tx);
          const spd = 165;
          raid.projectiles.push({
            id: 'proj_' + state.nextUid++,
            areaId,
            kind: 'arrow',
            ownerType: 'turret',
            ownerId: it.uid,
            px: tx,
            py: ty,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            dmg: 15,
            ttl: 1.5
          });
        }
      }
    }

    // Update raid projectiles
    const maxX = GRID_W * TILE + 16;
    const maxY = GRID_H * TILE + 16;
    for (let i = raid.projectiles.length - 1; i >= 0; i--) {
      if (!raid.active) break;
      const p = raid.projectiles[i];
      if (!p) continue;
      p.px += p.vx * simDt;
      p.py += p.vy * simDt;
      p.ttl -= simDt;

      let hit = false;
      if (p.ownerType === 'raider') {
        for (let j = 0; j < aliveResidents.length; j++) {
          const ch = aliveResidents[j];
          if (ch.hp <= 0 || ch.koTimer > 0) continue;
          if (Math.hypot(ch.px - p.px, ch.py - 4 - p.py) <= 10) {
            hit = true;
            const dmg = Math.max(2, p.dmg - (ch.def || 0));
            ch.hp = Math.max(0, ch.hp - dmg);
            ch.hitFlash = 0.25;
            if (areaId === state.currentAreaId) playSfx('hit');
            emitParticle(ch.px, ch.py - 16, `-${dmg}`, '#ef4444', 'combat', areaId);
            if (ch.hp <= 0) {
              ch.hp = 0;
              ch.koTimer = 15;
              ch.inCombat = false;
              ch.queue = [];
              releaseCurrentAction(ch);
              emitParticle(ch.px, ch.py - 20, '💫 晕倒', '#fca5a5', 'combat', areaId);
              emitToast(`💫 ${ch.name} 体力不支暂时晕倒（15秒后恢复）`, 'warn');
            }
            break;
          }
        }
      } else {
        for (let j = 0; j < raid.raiders.length; j++) {
          const r = raid.raiders[j];
          if (r.hp <= 0) continue;
          if (Math.hypot(r.px - p.px, r.py - 4 - p.py) <= 11) {
            hit = true;
            r.hp = Math.max(0, r.hp - p.dmg);
            r.hitFlash = 0.22;
            if (areaId === state.currentAreaId) playSfx('hit');
            emitParticle(
              r.px,
              r.py - 16,
              p.isCrit ? `💥-${p.dmg}` : `-${p.dmg}`,
              p.kind === 'arrow' ? '#93c5fd' : p.isCrit ? '#facc15' : '#fb923c',
              'combat',
              areaId
            );
            if (p.ownerType === 'resident' && p.ownerId) {
              const owner = findChar(p.ownerId);
              if (owner) {
                grantCombatXp(owner, r.hp <= 0 ? (r.isBoss ? 50 : 25) : 10);
              }
            }
            if (r.hp <= 0) {
              handleRaiderDefeated(r);
            }
            break;
          }
        }
      }

      if (!raid.active) break;
      if (hit || p.ttl <= 0 || p.px < -16 || p.py < -16 || p.px > maxX || p.py > maxY) {
        raid.projectiles.splice(i, 1);
      }
    }
  }

  function clearCombatStateAfterPolice() {
    if (!state) return;
    for (let i = 0; i < state.characters.length; i++) {
      const ch = state.characters[i];
      ch.inCombat = false;
      if (ch.currentAction && ch.currentAction.type === 'attackPolice') {
        ch.currentAction = null;
        ch.pose = 'idle';
      } else if (ch.pose === 'fight') {
        ch.pose = 'idle';
      }
    }
  }

  function computeCurrentTaxDue() {
    if (!state) return 120;
    const tp = state.taxPolice || {};
    const wanted = tp.wantedLevel || 0;
    return Math.min(400, 100 + wanted * 60 + Math.floor((state.money || 0) * 0.12));
  }

  function spawnTaxPoliceVisit(areaId) {
    if (!state || !state.taxPolice) return false;
    const tp = state.taxPolice;
    if (tp.active) return false;

    const targetAreaId = areaId && state.areas[areaId] ? areaId : state.currentAreaId;
    const { TILE } = getGridSize();
    const wanted = tp.wantedLevel || 0;
    const taxDue = computeCurrentTaxDue();
    const count = Math.min(3, 2 + Math.floor(wanted / 2));
    const validSpawns = findWalkableBorderSpawns(targetAreaId, count);

    tp.active = true;
    tp.alertOpen = true;
    tp.areaId = targetAreaId;
    tp.taxDue = taxDue;
    tp.visitsCount = (tp.visitsCount || 0) + 1;
    tp.idleTimer = 0;
    tp.officers = [];

    for (let i = 0; i < count; i++) {
      const sp = validSpawns[i % validSpawns.length];
      const isCaptain = i === count - 1 && wanted >= 1;
      const isRanged = isCaptain || i === 0;
      const maxHp = (isCaptain ? 85 : 60) + wanted * 15;
      const atk = (isCaptain ? 13 : 9) + wanted * 2;
      const def = (isCaptain ? 4 : 2) + Math.floor(wanted / 2);

      tp.officers.push({
        id: 'police_' + state.nextUid++,
        name: isCaptain ? '税务稽查队长' : '税务警员',
        isCaptain,
        isRanged,
        range: 4.5,
        hostile: false,
        areaId: targetAreaId,
        gx: sp.gx,
        gy: sp.gy,
        px: sp.gx * TILE + TILE / 2,
        py: sp.gy * TILE + TILE / 2,
        hp: maxHp,
        maxHp,
        atk,
        def,
        speed: 40,
        dir: 'down',
        walkPhase: 0,
        attackCooldown: 0.4 + i * 0.2,
        attackFlash: 0,
        hitFlash: 0,
        targetCharId: null
      });
    }

    playSfx('siren');
    const areaObj = getArea(targetAreaId);
    emitToast(
      `🚔 税务警员已抵达「${areaObj ? areaObj.name : targetAreaId}」查税！应缴 💰${taxDue}`,
      'warn'
    );
    emit({
      type: 'tax_police_arrived',
      taxDue,
      wantedLevel: wanted,
      areaId: targetAreaId,
      visitsCount: tp.visitsCount
    });
    return true;
  }

  function findNearestOfficer(px, py) {
    if (!state || !state.taxPolice || !state.taxPolice.active) return null;
    let best = null;
    let bestD = Infinity;
    for (let i = 0; i < state.taxPolice.officers.length; i++) {
      const o = state.taxPolice.officers[i];
      if (o.hp <= 0) continue;
      const d = Math.hypot(o.px - px, o.py - py);
      if (d < bestD) {
        bestD = d;
        best = o;
      }
    }
    return best;
  }

  function handlePoliceOfficerDefeated(officer) {
    if (!state || !state.taxPolice) return;
    const tp = state.taxPolice;
    const idx = tp.officers.findIndex((o) => o.id === officer.id);
    if (idx === -1) return;
    tp.officers.splice(idx, 1);

    const areaId = tp.areaId;
    state.money += 35;
    state.stats.moneyEarned = (state.stats.moneyEarned || 0) + 35;
    emitParticle(officer.px, officer.py - 10, '+💰35', '#ffd166', 'coin', areaId);

    if (tp.officers.length === 0) {
      tp.active = false;
      tp.alertOpen = false;
      tp.idleTimer = 0;
      tp.countdownSec = tp.intervalSec || 180;
      tp.taxDue = computeCurrentTaxDue();
      state.money += 100;
      state.stats.moneyEarned = (state.stats.moneyEarned || 0) + 100;
      clearCombatStateAfterPolice();
      playSfx('victory');
      emitToast('🎉 成功击退税务警员！夺回资金 +💰100（下次查税将在 3 分钟后到来）', 'success');
      emit({ type: 'tax_police_cleared', outcome: 'defeated', areaId });
    }
  }

  function tickResidentPoliceCombat(ch, simDt) {
    if (!state || !state.taxPolice || !state.taxPolice.active) return;
    const { TILE } = getGridSize();
    const act = ch.currentAction;
    let target = null;
    if (act && act.type === 'attackPolice' && act.officerId) {
      target = state.taxPolice.officers.find((o) => o.id === act.officerId && o.hp > 0) || null;
    }
    if (!target) {
      target = findNearestOfficer(ch.px, ch.py);
    }
    if (!target) {
      ch.inCombat = false;
      if (act && act.type === 'attackPolice') {
        ch.currentAction = null;
        ch.pose = 'idle';
      }
      return;
    }

    ch.inCombat = true;
    const distTiles = Math.hypot(target.px - ch.px, target.py - ch.py) / TILE;
    const wRec = getEquippedWeaponRecipe(ch);
    const isGun = !!(wRec && wRec.weaponType === 'gun');
    const range = isGun ? (wRec.range || 5.5) : 1.35;

    if (distTiles <= range) {
      ch.pose = 'fight';
      faceToward(ch, target.px, target.py);
      if ((ch.attackCooldown || 0) <= 0) {
        target.hostile = true;
        if (isGun) {
          fireResidentGun(ch, target, wRec, state.projectiles, null, null, target.id);
        } else {
          ch.attackCooldown = 0.85;
          ch.attackFlash = 0.22;
          target.hitFlash = 0.22;
          const isCrit = Math.random() < 0.15;
          let dmg = Math.max(2, (ch.atk || 10) - (target.def || 0));
          if (isCrit) dmg = Math.round(dmg * 1.5);
          target.hp = Math.max(0, target.hp - dmg);
          if (ch.areaId === state.currentAreaId) playSfx('sword');
          emitParticle(
            target.px,
            target.py - 16,
            isCrit ? `💥-${dmg}` : `-${dmg}`,
            isCrit ? '#facc15' : '#fb923c',
            'combat',
            ch.areaId
          );
          grantCombatXp(ch, target.hp <= 0 ? 30 : 10);
          if (target.hp <= 0) {
            handlePoliceOfficerDefeated(target);
            if (ch.currentAction && ch.currentAction.type === 'attackPolice') {
              ch.currentAction = null;
              ch.pose = 'idle';
            }
          }
        }
      }
    } else {
      ch.pose = 'walk';
      stepTowardPx(ch, target.px, target.py, WALK_SPEED_PX, ch.areaId, simDt, true);
    }
  }

  function tickTaxPolice(simDt) {
    if (!state || !state.taxPolice || !state.taxPolice.active) return;
    const tp = state.taxPolice;
    const areaId = tp.areaId;
    const { TILE } = getGridSize();

    const areaResidents = state.characters.filter((c) => c.areaId === areaId && !c.dead);
    const aliveResidents = areaResidents.filter((c) => (c.koTimer || 0) <= 0 && c.hp > 0);
    const anyHostile = tp.officers.some((o) => o.hostile);

    if (anyHostile && ((areaResidents.length > 0 && aliveResidents.length === 0) || (areaResidents.length === 0 && (tp.idleTimer || 0) >= 20))) {
      const seized = Math.min(state.money || 0, (tp.taxDue || 120) + 60);
      state.money = Math.max(0, (state.money || 0) - seized);
      tp.active = false;
      tp.alertOpen = false;
      tp.officers = [];
      tp.idleTimer = 0;
      tp.countdownSec = tp.intervalSec || 180;
      tp.taxDue = computeCurrentTaxDue();
      clearCombatStateAfterPolice();
      playSfx('error');
      emitToast(`🚔 抗法失败！税务警员查扣了 💰${seized} 后收队`, 'warn');
      emit({ type: 'tax_police_cleared', outcome: 'seized', seized, areaId });
      return;
    }

    if (anyHostile && areaResidents.length === 0) {
      tp.idleTimer = (tp.idleTimer || 0) + simDt;
    } else {
      tp.idleTimer = 0;
    }

    const patrolGoal = findSpawnTile(areaId);
    const patrolPx = patrolGoal.gx * TILE + TILE / 2;
    const patrolPy = patrolGoal.gy * TILE + TILE / 2;

    for (let i = 0; i < tp.officers.length; i++) {
      if (!tp.active) break;
      const o = tp.officers[i];
      o.attackCooldown = Math.max(0, (o.attackCooldown || 0) - simDt);
      o.attackFlash = Math.max(0, (o.attackFlash || 0) - simDt);
      o.hitFlash = Math.max(0, (o.hitFlash || 0) - simDt);

      if (!o.hostile) {
        const dPatrol = Math.hypot(patrolPx - o.px, patrolPy - o.py) / TILE;
        if (dPatrol > 2.8) {
          stepRaiderToward(o, patrolPx, patrolPy, areaId, simDt);
        }
        continue;
      }

      if (aliveResidents.length === 0) continue;

      let nearest = aliveResidents[0];
      let bestDist = Math.hypot(nearest.px - o.px, nearest.py - o.py);
      for (let j = 1; j < aliveResidents.length; j++) {
        const d = Math.hypot(aliveResidents[j].px - o.px, aliveResidents[j].py - o.py);
        if (d < bestDist) {
          bestDist = d;
          nearest = aliveResidents[j];
        }
      }

      o.targetCharId = nearest.id;
      const distTiles = bestDist / TILE;
      const engageRange = o.isRanged ? (o.range || 4.5) : 1.25;

      if (distTiles <= engageRange) {
        if (nearest.px > o.px + 1) o.dir = 'right';
        else if (nearest.px < o.px - 1) o.dir = 'left';
        else o.dir = nearest.py >= o.py ? 'down' : 'up';

        if (o.attackCooldown <= 0) {
          if (o.isRanged && distTiles > 1.25) {
            o.attackCooldown = o.isCaptain ? 1.4 : 1.75;
            o.attackFlash = 0.24;
            const ang = Math.atan2(nearest.py - o.py, nearest.px - o.px);
            const spd = 155;
            state.projectiles.push({
              id: 'proj_' + state.nextUid++,
              areaId,
              kind: 'enemy_bullet',
              ownerType: 'police',
              ownerId: o.id,
              px: o.px,
              py: o.py - 6,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              dmg: o.atk,
              ttl: 1.5
            });
            if (areaId === state.currentAreaId) playSfx('gun');
          } else {
            o.attackCooldown = 1.2;
            o.attackFlash = 0.24;
            nearest.hitFlash = 0.24;
            const dmg = Math.max(2, o.atk - (nearest.def || 0));
            nearest.hp = Math.max(0, nearest.hp - dmg);
            if (areaId === state.currentAreaId) playSfx('hit');
            emitParticle(nearest.px, nearest.py - 16, `-${dmg}`, '#ef4444', 'combat', areaId);
            if (nearest.hp <= 0) {
              nearest.hp = 0;
              nearest.koTimer = 15;
              nearest.inCombat = false;
              nearest.queue = [];
              releaseCurrentAction(nearest);
              emitParticle(nearest.px, nearest.py - 20, '💫 晕倒', '#fca5a5', 'combat', areaId);
              emitToast(`💫 ${nearest.name} 被税务警员击晕（15秒后恢复）`, 'warn');
            }
          }
        }
      } else {
        stepRaiderToward(o, nearest.px, nearest.py, areaId, simDt);
      }
    }
  }

  function tick(dtSeconds) {
    if (!state) return;
    const rawDt = clamp(dtSeconds || 0, 0, 0.1);
    const speed = state.speed || 0;
    if (speed === 0 || rawDt <= 0) {
      return;
    }

    const simDt = rawDt * speed;
    const simMinutesDelta = simDt * SIM_MINUTES_PER_REAL_SEC;
    state.timeMinutes += simMinutesDelta;
    if (state.timeMinutes >= 1440) {
      state.timeMinutes -= 1440;
      state.day += 1;
      emitToast(`第 ${state.day} 天开始了，早安！`, 'info');
      regrowAllForageNodes();
      spawnAreaWildlife('homestead', 4);
      spawnAreaWildlife('meadow_plot', 4);
      spawnAreaWildlife('lakeside_plot', 4);
      spawnAreaWildlife('pine_forest', 6);
      spawnAreaWildlife('desert_canyon', 4);
    }

    // 3-minute real-time Tax Evasion Police timer
    if (state.taxPolice) {
      if (!state.taxPolice.active) {
        state.taxPolice.countdownSec = Math.max(0, (state.taxPolice.countdownSec || 0) - rawDt);
        if (state.taxPolice.countdownSec <= 0) {
          spawnTaxPoliceVisit(state.currentAreaId);
        }
      }
    }

    if (state.raid) {
      state.raid.daysUntilRaid = Math.max(0, state.raid.nextRaidDay - state.day);
      if (!state.raid.active && state.day >= state.raid.nextRaidDay) {
        if (state.timeMinutes >= 720 && state.timeMinutes < 1080 && state.raid.warningShownForDay !== state.day) {
          state.raid.warningShownForDay = state.day;
          playSfx('alarm');
          emitToast('⚠️ 侦察警报：暗影掠夺者将于今晚 18:00 来袭！快锻造装备做好防御！', 'warn');
        } else if (state.timeMinutes >= 1080) {
          startRaid(state.currentAreaId);
        }
      }
    }

    const simHours = simMinutesDelta / 60;

    for (let i = 0; i < state.characters.length; i++) {
      const ch = state.characters[i];

      if (ch.dead) {
        ch.inCombat = false;
        ch.pose = 'idle';
        continue;
      }

      ch.attackCooldown = Math.max(0, (ch.attackCooldown || 0) - simDt);
      ch.attackFlash = Math.max(0, (ch.attackFlash || 0) - simDt);
      ch.hitFlash = Math.max(0, (ch.hitFlash || 0) - simDt);

      // Blink timer
      ch.blinkTimer = (ch.blinkTimer || 0) - rawDt;
      if (ch.blinkTimer <= -0.15) {
        ch.blinkTimer = 2.0 + Math.random() * 2.5;
      }

      // Bubble decay
      if (ch.bubble) {
        ch.bubble.timer -= rawDt;
        if (ch.bubble.timer <= 0) ch.bubble = null;
      }

      // Needs decay
      const isSleeping = ch.pose === 'sleep';
      const decayMult = isSleeping ? 0.35 : 1.0;
      ch.needs.hunger = clamp(ch.needs.hunger - 3.2 * decayMult * simHours, 0, 100);
      ch.needs.thirst = clamp(
        (typeof ch.needs.thirst === 'number' ? ch.needs.thirst : 85) - 3.6 * decayMult * simHours,
        0,
        100
      );
      if (!isSleeping) {
        ch.needs.energy = clamp(ch.needs.energy - 2.6 * simHours, 0, 100);
      }
      ch.needs.fun = clamp(ch.needs.fun - 3.0 * simHours, 0, 100);
      ch.needs.hygiene = clamp(ch.needs.hygiene - 2.0 * decayMult * simHours, 0, 100);
      ch.needs.social = clamp(ch.needs.social - 2.0 * simHours, 0, 100);

      // Starvation / dehydration mortality check
      const starving = ch.needs.hunger <= 0;
      const dehydrated = ch.needs.thirst <= 0;
      if (starving || dehydrated) {
        const drainRate = starving && dehydrated ? 6.0 : 3.5;
        ch.hp = Math.max(0, ch.hp - drainRate * simDt);
        ch._starveWarnTimer = Math.max(0, (ch._starveWarnTimer || 0) - simDt);
        if (ch._starveWarnTimer <= 0) {
          ch._starveWarnTimer = 8;
          setBubble(ch, dehydrated ? 'water' : 'food', 2.2);
          emitToast(
            dehydrated
              ? `💧 ${ch.name} 极度口渴，生命值正在流失！`
              : `🍽️ ${ch.name} 极度饥饿，生命值正在流失！`,
            'warn'
          );
        }
        if (ch.hp <= 0) {
          ch.hp = 0;
          ch.dead = true;
          ch.deathCause = dehydrated ? 'thirst' : 'hunger';
          ch.koTimer = 0;
          ch.inCombat = false;
          ch.queue = [];
          releaseCurrentAction(ch);
          const area = getArea(ch.areaId);
          if (area) {
            if (!Array.isArray(area.graves)) area.graves = [];
            area.graves.push({
              id: 'grave_' + state.nextUid++,
              charId: ch.id,
              name: ch.name,
              cause: ch.deathCause,
              day: state.day,
              gx: ch.gx,
              gy: ch.gy
            });
          }
          playSfx('death');
          emitParticle(ch.px, ch.py - 20, '🪦 离世', '#94a3b8', 'combat', ch.areaId);
          emitToast(
            `🪦 ${ch.name} 因${ch.deathCause === 'thirst' ? '严重脱水' : '极度饥饿'}不幸离世……可花费 💰150 复活`,
            'warn'
          );
          emit({ type: 'character_died', charId: ch.id, cause: ch.deathCause, areaId: ch.areaId });
          continue;
        }
      }

      // KO recovery
      if ((ch.koTimer || 0) > 0) {
        ch.koTimer = Math.max(0, ch.koTimer - simDt);
        ch.inCombat = false;
        ch.pose = 'idle';
        if (ch.koTimer <= 0) {
          ch.koTimer = 0;
          ch.hp = Math.max(1, Math.round((ch.maxHp || 100) * 0.45));
          emitParticle(ch.px, ch.py - 18, `+${ch.hp}❤️ 苏醒`, '#4ade80', 'heart', ch.areaId);
        }
        continue;
      }

      // Raid combat interception
      const raidNowActive = !!(state.raid && state.raid.active);
      const inRaidZone = raidNowActive && ch.areaId === state.raid.areaId && state.raid.raiders.length > 0;
      const hasPlayerOverride =
        ch.currentAction &&
        !ch.currentAction.fromAutonomy &&
        ch.currentAction.type !== 'attackRaider';

      if (inRaidZone && !hasPlayerOverride) {
        if (ch.currentAction && ch.currentAction.type !== 'attackRaider') {
          releaseCurrentAction(ch);
        }
        tickResidentRaidCombat(ch, simDt);
        continue;
      }

      // Hostile Tax Police interception
      const tp = state.taxPolice;
      const inHostilePoliceZone =
        tp &&
        tp.active &&
        ch.areaId === tp.areaId &&
        tp.officers.some((o) => o.hp > 0 && o.hostile);
      const policeOverride =
        ch.currentAction &&
        !ch.currentAction.fromAutonomy &&
        ch.currentAction.type !== 'attackPolice';

      if (
        (ch.currentAction && ch.currentAction.type === 'attackPolice') ||
        (inHostilePoliceZone && !policeOverride)
      ) {
        if (ch.currentAction && ch.currentAction.type !== 'attackPolice') {
          releaseCurrentAction(ch);
        }
        tickResidentPoliceCombat(ch, simDt);
        continue;
      }

      ch.inCombat = !!(ch.currentAction && (ch.currentAction.type === 'spar' || ch.currentAction.type === 'hunt'));

      // Passive HP regeneration outside raids (only when not starving or dehydrated)
      if (!raidNowActive && !ch.inCombat && !starving && !dehydrated && ch.hp < ch.maxHp) {
        const resting = isSleeping || ch.pose === 'sit';
        const regenRate = resting ? 1.5 : 0.4;
        ch.hp = Math.min(ch.maxHp, ch.hp + regenRate * simDt);
      }

      // Action / Autonomy
      if (ch.currentAction) {
        tickCharacterAction(ch, simDt);
      } else if (ch.queue.length > 0) {
        startNextAction(ch);
      } else if (state.autonomy) {
        ch._autoCooldown = (ch._autoCooldown || 0) - simDt;
        if (ch._autoCooldown <= 0) {
          ch._autoCooldown = 1.6 + Math.random() * 2.2;
          pickAutonomousAction(ch);
        }
      }
    }

    if (state.raid && state.raid.active) {
      tickRaid(simDt);
    }
    if (state.taxPolice && state.taxPolice.active) {
      tickTaxPolice(simDt);
    }
    tickWorldProjectiles(simDt);
    for (let i = 0; i < AREA_ORDER.length; i++) {
      tickAreaWildlife(state.areas[AREA_ORDER[i]], simDt);
    }

    updateAllMoods();

    autoSaveAccum += rawDt;
    if (autoSaveAccum >= 12) {
      autoSaveAccum = 0;
      saveGame(true);
    }
  }

  function sanitizeFurnitureList(list, fmap, hasCatalog) {
    const clean = [];
    if (!Array.isArray(list)) return clean;
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (!it || !it.typeId) continue;
      if (hasCatalog && !fmap[it.typeId]) continue;
      const rec = makeItemRecord(
        it.uid || 'item_' + (i + 1),
        it.typeId,
        it.x | 0,
        it.y | 0,
        it.rot || 0
      );
      if (typeof it.charges === 'number') {
        rec.charges = Math.max(0, it.charges | 0);
      }
      clean.push(rec);
    }
    return clean;
  }

  function sanitizeArmory(rawArmory) {
    const clean = [];
    if (!Array.isArray(rawArmory)) return clean;
    const recipes = getCraftRecipesMap();
    for (let i = 0; i < rawArmory.length; i++) {
      const it = rawArmory[i];
      if (!it || !it.uid || !it.recipeId) continue;
      const rec = recipes[it.recipeId];
      if (!rec) continue;
      clean.push({
        uid: String(it.uid),
        recipeId: rec.id,
        slot: rec.slot || it.slot || 'weapon',
        equippedBy: it.equippedBy ? String(it.equippedBy) : null
      });
    }
    return clean;
  }

  function canSeedPropAt(area, typeId, gx, gy) {
    const { GRID_W, GRID_H } = getGridSize();
    const fmap = getFurnitureMap();
    const spec = fmap[typeId] || DEFAULT_FURNITURE_FALLBACK[typeId];
    if (!spec || !area) return false;
    if (gx < 0 || gy < 0 || gx + spec.w > GRID_W || gy + spec.h > GRID_H) return false;
    const floorsMap = getFloorsMap();
    for (let y = gy; y < gy + spec.h; y++) {
      for (let x = gx; x < gx + spec.w; x++) {
        const fl = floorsMap[area.floors[y][x]];
        if (!fl || !fl.walkable) return false;
        if (area.walls[y][x]) return false;
      }
    }
    for (let i = 0; i < area.furniture.length; i++) {
      const other = area.furniture[i];
      const oSpec = fmap[other.typeId];
      if (oSpec && oSpec.isRug) continue;
      if (gx < other.x + other.w && gx + spec.w > other.x && gy < other.y + other.h && gy + spec.h > other.y) {
        return false;
      }
    }
    return true;
  }

  function seedMissingV3Props(areasMap, uidRef) {
    if (!areasMap) return;
    const trySeed = (area, typeId, preferredCoords) => {
      if (!area) return;
      for (let i = 0; i < preferredCoords.length; i++) {
        const [x, y] = preferredCoords[i];
        if (canSeedPropAt(area, typeId, x, y)) {
          area.furniture.push(makeItemRecord('item_' + uidRef.val++, typeId, x, y, 0));
          return true;
        }
      }
      return false;
    };
    const hasType = (area, typeId) =>
      area && Array.isArray(area.furniture) && area.furniture.some((it) => it.typeId === typeId);

    const home = areasMap.homestead;
    if (home) {
      if (!hasType(home, 'stone_rock')) {
        trySeed(home, 'stone_rock', [[2, 7], [1, 5], [7, 9]]);
        trySeed(home, 'stone_rock', [[2, 12], [1, 9], [7, 13]]);
      }
      if (!hasType(home, 'iron_ore')) {
        trySeed(home, 'iron_ore', [[33, 16], [28, 9], [33, 6]]);
      }
      if (!hasType(home, 'craft_bench')) {
        trySeed(home, 'craft_bench', [[9, 17], [10, 17], [8, 17]]);
      }
      if (!hasType(home, 'water_well')) {
        trySeed(home, 'water_well', [[27, 17], [25, 17], [22, 17]]);
      }
      if (!hasType(home, 'berry_bush')) {
        trySeed(home, 'berry_bush', [[4, 10], [11, 20], [3, 6]]);
        trySeed(home, 'berry_bush', [[25, 21], [11, 20], [31, 18]]);
      }
      if (!hasType(home, 'mushroom_patch')) {
        trySeed(home, 'mushroom_patch', [[3, 15], [31, 4], [4, 18]]);
      }
    }

    const meadow = areasMap.meadow_plot;
    if (meadow) {
      if (!hasType(meadow, 'stone_rock')) {
        trySeed(meadow, 'stone_rock', [[2, 8], [7, 10]]);
        trySeed(meadow, 'stone_rock', [[33, 8], [28, 10]]);
      }
      if (!hasType(meadow, 'iron_ore')) {
        trySeed(meadow, 'iron_ore', [[33, 14], [28, 13]]);
      }
      if (!hasType(meadow, 'water_well')) {
        trySeed(meadow, 'water_well', [[14, 19], [16, 15]]);
      }
      if (!hasType(meadow, 'berry_bush')) {
        trySeed(meadow, 'berry_bush', [[3, 11], [32, 11]]);
      }
      if (!hasType(meadow, 'mushroom_patch')) {
        trySeed(meadow, 'mushroom_patch', [[2, 5], [33, 5]]);
      }
    }

    const lake = areasMap.lakeside_plot;
    if (lake) {
      if (!hasType(lake, 'stone_rock')) {
        trySeed(lake, 'stone_rock', [[1, 8], [7, 10]]);
      }
      if (!hasType(lake, 'iron_ore')) {
        trySeed(lake, 'iron_ore', [[1, 11], [7, 13]]);
      }
      if (!hasType(lake, 'berry_bush')) {
        trySeed(lake, 'berry_bush', [[2, 5], [22, 21]]);
      }
      if (!hasType(lake, 'mushroom_patch')) {
        trySeed(lake, 'mushroom_patch', [[2, 17], [4, 20]]);
      }
    }
  }

  function sanitizeCharacters(rawChars, areasMap, armoryList) {
    const { TILE, GRID_W, GRID_H } = getGridSize();
    return rawChars.slice(0, MAX_RESIDENTS).map((ch, idx) => {
      const areaId = ch.areaId && areasMap[ch.areaId] ? ch.areaId : 'homestead';
      const gx = clamp(ch.gx | 0, 0, GRID_W - 1);
      const gy = clamp(ch.gy | 0, 0, GRID_H - 1);
      const combatLv = typeof ch.combatLv === 'number' && ch.combatLv >= 1 ? ch.combatLv | 0 : 1;
      const baseMaxHp = typeof ch.baseMaxHp === 'number' ? ch.baseMaxHp : 100 + (combatLv - 1) * 12;
      const baseAtk = typeof ch.baseAtk === 'number' ? ch.baseAtk : 10 + (combatLv - 1) * 3;
      const baseDef = typeof ch.baseDef === 'number' ? ch.baseDef : 2 + (combatLv - 1) * 1;
      const clean = {
        id: ch.id || 'char_' + (idx + 1),
        name: ch.name || `居民${idx + 1}`,
        trait: ch.trait || 'cozy',
        areaId,
        appearance: normalizeAppearance(ch.appearance),
        gx,
        gy,
        px: gx * TILE + TILE / 2,
        py: gy * TILE + TILE / 2,
        dir: ch.dir || 'down',
        pose: 'idle',
        walkPhase: 0,
        blinkTimer: 2.0,
        needs: Object.assign(
          { hunger: 80, thirst: 85, energy: 80, fun: 80, hygiene: 80, social: 80 },
          ch.needs || {}
        ),
        mood: typeof ch.mood === 'number' ? ch.mood : 80,
        skills: Object.assign(
          { cooking: 0, coding: 0, creativity: 0 },
          ch.skills || {}
        ),
        hp: typeof ch.hp === 'number' ? ch.hp : baseMaxHp,
        maxHp: baseMaxHp,
        baseMaxHp,
        baseAtk,
        baseDef,
        atk: baseAtk,
        def: baseDef,
        combatLv,
        combatXp: typeof ch.combatXp === 'number' ? ch.combatXp : 0,
        equipment: {
          weapon: ch.equipment && ch.equipment.weapon ? ch.equipment.weapon : null,
          armor: ch.equipment && ch.equipment.armor ? ch.equipment.armor : null
        },
        koTimer: 0,
        attackCooldown: 0,
        attackFlash: 0,
        hitFlash: 0,
        inCombat: false,
        dead: !!ch.dead,
        deathCause: ch.deathCause || null,
        _starveWarnTimer: 0,
        currentAction: null,
        queue: [],
        bubble: null,
        _autoCooldown: 1.5 + idx * 0.8
      };
      recalcCombatStats(clean, armoryList || []);
      return clean;
    });
  }

  function mergeWishes(savedWishes) {
    const starterWishes = buildStarterWishes();
    const savedWishMap = {};
    if (Array.isArray(savedWishes)) {
      savedWishes.forEach((w) => {
        if (w && w.id) savedWishMap[w.id] = w;
      });
    }
    return starterWishes.map((w) => {
      const prev = savedWishMap[w.id];
      return prev
        ? Object.assign({}, w, {
            progress: prev.progress || 0,
            completed: !!prev.completed,
            claimed: !!prev.claimed
          })
        : w;
    });
  }

  function migrate24x16AreaTo36x24(raw, def, fmap, hasCatalog) {
    const { GRID_W, GRID_H } = getGridSize();
    const baseFloor = def.id === 'town_plaza' ? 'stone' : def.id === 'pine_forest' ? 'forest_floor' : def.id === 'desert_canyon' ? 'sand' : 'grass';
    const floors = createEmptyGrid(GRID_W, GRID_H, baseFloor);
    const walls = createEmptyGrid(GRID_W, GRID_H, null);
    const ox = 6;
    const oy = 4;

    for (let y = 0; y < 16; y++) {
      const fRow = raw.floors[y];
      const wRow = raw.walls[y];
      for (let x = 0; x < 24; x++) {
        if (fRow && fRow[x]) floors[y + oy][x + ox] = fRow[x];
        if (wRow && wRow[x]) walls[y + oy][x + ox] = wRow[x];
      }
    }

    if (def.id === 'lakeside_plot') {
      fillRect(floors, 26, 0, GRID_W - 1, GRID_H - 1, 'water');
    }

    const furniture = sanitizeFurnitureList(raw.furniture, fmap, hasCatalog)
      .map((it) => {
        it.x += ox;
        it.y += oy;
        return it;
      })
      .filter((it) => it.x >= 0 && it.y >= 0 && it.x + it.w <= GRID_W && it.y + it.h <= GRID_H);

    const graves = Array.isArray(raw.graves)
      ? raw.graves.map((g) => Object.assign({}, g, { gx: (g.gx | 0) + ox, gy: (g.gy | 0) + oy }))
      : [];

    return {
      id: def.id,
      name: def.name,
      icon: def.icon,
      kind: def.kind,
      desc: def.desc,
      floors,
      walls,
      furniture,
      graves,
      wildlife: [],
      buildPlan: null,
      cozyScore: 0
    };
  }

  function sanitizeLoadedState(saved) {
    if (!saved || typeof saved !== 'object') return null;
    if (!saved.areas || typeof saved.areas !== 'object') return null;
    if (!Array.isArray(saved.characters) || saved.characters.length === 0) return null;

    const { GRID_W, GRID_H } = getGridSize();
    const fmap = getFurnitureMap();
    const hasCatalog = Object.keys(fmap).length > 0;
    const uidRef = { val: typeof saved.nextUid === 'number' ? saved.nextUid : 500 };
    const defaultAreas = buildAllAreas(uidRef);

    const areas = {};
    const shiftedAreas = {};
    for (let i = 0; i < AREA_ORDER.length; i++) {
      const id = AREA_ORDER[i];
      const def = defaultAreas[id];
      const raw = saved.areas[id];
      if (
        raw &&
        Array.isArray(raw.floors) &&
        raw.floors.length === GRID_H &&
        Array.isArray(raw.floors[0]) &&
        raw.floors[0].length === GRID_W &&
        Array.isArray(raw.walls) &&
        raw.walls.length === GRID_H &&
        Array.isArray(raw.walls[0]) &&
        raw.walls[0].length === GRID_W
      ) {
        areas[id] = {
          id: def.id,
          name: def.name,
          icon: def.icon,
          kind: def.kind,
          desc: def.desc,
          floors: raw.floors,
          walls: raw.walls,
          furniture: sanitizeFurnitureList(raw.furniture, fmap, hasCatalog),
          graves: Array.isArray(raw.graves) ? raw.graves.map((g) => Object.assign({}, g)) : [],
          wildlife: [],
          buildPlan: raw.buildPlan && raw.buildPlan.active ? raw.buildPlan : null,
          cozyScore: 0
        };
      } else if (
        raw &&
        Array.isArray(raw.floors) &&
        raw.floors.length === 16 &&
        Array.isArray(raw.floors[0]) &&
        raw.floors[0].length === 24 &&
        Array.isArray(raw.walls) &&
        raw.walls.length === 16
      ) {
        areas[id] = migrate24x16AreaTo36x24(raw, def, fmap, hasCatalog);
        shiftedAreas[id] = true;
      } else {
        areas[id] = def;
      }
    }

    if ((saved.version || 2) < 5) {
      seedMissingV3Props(areas, uidRef);
    }

    const cleanArmory = sanitizeArmory(saved.armory);
    const shiftedChars = saved.characters.map((c) => {
      if (c && shiftedAreas[c.areaId || 'homestead']) {
        return Object.assign({}, c, { gx: (c.gx | 0) + 6, gy: (c.gy | 0) + 4 });
      }
      return c;
    });
    const cleanChars = sanitizeCharacters(shiftedChars, areas, cleanArmory);

    // Reconcile armory equippedBy flags with character equipment slots
    const equippedMap = {};
    for (let i = 0; i < cleanChars.length; i++) {
      const ch = cleanChars[i];
      if (ch.equipment.weapon) equippedMap[ch.equipment.weapon] = ch.id;
      if (ch.equipment.armor) equippedMap[ch.equipment.armor] = ch.id;
    }
    for (let i = 0; i < cleanArmory.length; i++) {
      cleanArmory[i].equippedBy = equippedMap[cleanArmory[i].uid] || null;
    }

    const day = typeof saved.day === 'number' ? saved.day : 1;
    const savedRaid = saved.raid && typeof saved.raid === 'object' ? saved.raid : {};
    const nextRaidDay =
      typeof savedRaid.nextRaidDay === 'number'
        ? savedRaid.nextRaidDay
        : day < 10
          ? 10
          : Math.floor(day / 10) * 10 + 10;

    const currentAreaId = areas[saved.currentAreaId] ? saved.currentAreaId : 'homestead';
    const cur = areas[currentAreaId];
    const savedMoney = typeof saved.money === 'number' ? saved.money : 1200;
    const savedTp = saved.taxPolice && typeof saved.taxPolice === 'object' ? saved.taxPolice : {};
    const tpWanted = typeof savedTp.wantedLevel === 'number' ? Math.max(0, savedTp.wantedLevel | 0) : 0;
    const tpInterval = typeof savedTp.intervalSec === 'number' ? savedTp.intervalSec : 180;
    const tpCountdown =
      typeof savedTp.countdownSec === 'number' && savedTp.countdownSec > 0
        ? savedTp.countdownSec
        : tpInterval;

    return {
      version: 5,
      money: savedMoney,
      resources: Object.assign(
        { wood: 10, stone: 10, ore: 4, meat: 2, berries: 3, mushrooms: 2 },
        saved.resources && typeof saved.resources === 'object' ? saved.resources : {}
      ),
      armory: cleanArmory,
      pendingCraftTurrets:
        typeof saved.pendingCraftTurrets === 'number' ? Math.max(0, saved.pendingCraftTurrets | 0) : 0,
      projectiles: [],
      raid: {
        active: false,
        wave: typeof savedRaid.wave === 'number' ? savedRaid.wave : 0,
        nextRaidDay,
        daysUntilRaid: Math.max(0, nextRaidDay - day),
        warningShownForDay: typeof savedRaid.warningShownForDay === 'number' ? savedRaid.warningShownForDay : 0,
        areaId: areas[savedRaid.areaId] ? savedRaid.areaId : 'homestead',
        raiders: [],
        projectiles: [],
        wavesDefeated: typeof savedRaid.wavesDefeated === 'number' ? savedRaid.wavesDefeated : 0,
        idleTimer: 0
      },
      taxPolice: {
        active: false,
        countdownSec: tpCountdown,
        intervalSec: tpInterval,
        taxDue:
          typeof savedTp.taxDue === 'number'
            ? savedTp.taxDue
            : Math.min(400, 100 + tpWanted * 60 + Math.floor(savedMoney * 0.12)),
        wantedLevel: tpWanted,
        visitsCount: typeof savedTp.visitsCount === 'number' ? savedTp.visitsCount : 0,
        areaId: areas[savedTp.areaId] ? savedTp.areaId : currentAreaId,
        officers: [],
        alertOpen: false,
        idleTimer: 0
      },
      day,
      timeMinutes: typeof saved.timeMinutes === 'number' ? saved.timeMinutes : 540,
      speed: [0, 1, 2, 4].includes(saved.speed) ? saved.speed : 1,
      weather: ['sunny', 'rain', 'fireflies'].includes(saved.weather) ? saved.weather : 'sunny',
      autonomy: typeof saved.autonomy === 'boolean' ? saved.autonomy : true,
      selectedCharId: cleanChars.some((c) => c.id === saved.selectedCharId)
        ? saved.selectedCharId
        : cleanChars[0].id,
      currentAreaId,
      areas,
      floors: cur.floors,
      walls: cur.walls,
      furniture: cur.furniture,
      characters: cleanChars,
      wishes: mergeWishes(saved.wishes),
      stats: Object.assign(
        {
          furnitureBought: 0,
          moneyEarned: 0,
          chatsCompleted: 0,
          mealsCooked: 0,
          paintingsDone: 0,
          plotsBuilt: 0,
          dressUps: 0,
          plazaVisits: 0,
          woodGathered: 0,
          stoneGathered: 0,
          oreGathered: 0,
          itemsCrafted: 0,
          raidersDefeated: 0,
          wavesDefeated: 0,
          animalsHunted: 0,
          foodForaged: 0
        },
        saved.stats || {}
      ),
      nextUid: typeof saved.nextUid === 'number' ? Math.max(saved.nextUid, uidRef.val) : uidRef.val,
      nextCharId: typeof saved.nextCharId === 'number' ? saved.nextCharId : cleanChars.length + 1,
      cozyScore: 0
    };
  }

  function migrateV1State(savedV1) {
    if (!savedV1 || typeof savedV1 !== 'object') return null;
    const { GRID_W, GRID_H } = getGridSize();
    const isV1_24x16 =
      Array.isArray(savedV1.floors) &&
      savedV1.floors.length === 16 &&
      Array.isArray(savedV1.floors[0]) &&
      savedV1.floors[0].length === 24 &&
      Array.isArray(savedV1.walls) &&
      savedV1.walls.length === 16;
    const isV1_36x24 =
      Array.isArray(savedV1.floors) &&
      savedV1.floors.length === GRID_H &&
      Array.isArray(savedV1.floors[0]) &&
      savedV1.floors[0].length === GRID_W &&
      Array.isArray(savedV1.walls) &&
      savedV1.walls.length === GRID_H;
    if (!isV1_24x16 && !isV1_36x24) return null;
    if (!Array.isArray(savedV1.characters) || savedV1.characters.length === 0) return null;

    const fmap = getFurnitureMap();
    const hasCatalog = Object.keys(fmap).length > 0;
    const uidRef = { val: Math.max(200, typeof savedV1.nextUid === 'number' ? savedV1.nextUid : 200) };
    const areas = buildAllAreas(uidRef);

    if (isV1_24x16) {
      areas.homestead = migrate24x16AreaTo36x24(
        { floors: savedV1.floors, walls: savedV1.walls, furniture: savedV1.furniture, graves: [] },
        areas.homestead,
        fmap,
        hasCatalog
      );
    } else {
      areas.homestead = {
        id: 'homestead',
        name: '暖阳小屋',
        icon: '🏡',
        kind: 'home',
        desc: '宽敞温暖的初始家园与庭院',
        floors: savedV1.floors,
        walls: savedV1.walls,
        furniture: sanitizeFurnitureList(savedV1.furniture, fmap, hasCatalog),
        graves: [],
        wildlife: [],
        buildPlan: null,
        cozyScore: 0
      };
    }

    seedMissingV3Props(areas, uidRef);

    const shiftedChars = isV1_24x16
      ? savedV1.characters.map((c) => Object.assign({}, c, { gx: (c.gx | 0) + 6, gy: (c.gy | 0) + 4 }))
      : savedV1.characters;
    const cleanChars = sanitizeCharacters(shiftedChars, areas, []);
    const home = areas.homestead;
    const day = typeof savedV1.day === 'number' ? savedV1.day : 1;
    const nextRaidDay = day < 10 ? 10 : Math.floor(day / 10) * 10 + 10;
    const money = (typeof savedV1.money === 'number' ? savedV1.money : 500) + 600;

    return {
      version: 5,
      money,
      resources: { wood: 10, stone: 10, ore: 4, meat: 2, berries: 3, mushrooms: 2 },
      armory: [],
      pendingCraftTurrets: 0,
      projectiles: [],
      raid: {
        active: false,
        wave: 0,
        nextRaidDay,
        daysUntilRaid: Math.max(0, nextRaidDay - day),
        warningShownForDay: 0,
        areaId: 'homestead',
        raiders: [],
        projectiles: [],
        wavesDefeated: 0,
        idleTimer: 0
      },
      taxPolice: {
        active: false,
        countdownSec: 180,
        intervalSec: 180,
        taxDue: Math.min(400, 100 + Math.floor(money * 0.12)),
        wantedLevel: 0,
        visitsCount: 0,
        areaId: 'homestead',
        officers: [],
        alertOpen: false,
        idleTimer: 0
      },
      day,
      timeMinutes: typeof savedV1.timeMinutes === 'number' ? savedV1.timeMinutes : 540,
      speed: [0, 1, 2, 4].includes(savedV1.speed) ? savedV1.speed : 1,
      weather: ['sunny', 'rain', 'fireflies'].includes(savedV1.weather) ? savedV1.weather : 'sunny',
      autonomy: typeof savedV1.autonomy === 'boolean' ? savedV1.autonomy : true,
      selectedCharId: cleanChars.some((c) => c.id === savedV1.selectedCharId)
        ? savedV1.selectedCharId
        : cleanChars[0].id,
      currentAreaId: 'homestead',
      areas,
      floors: home.floors,
      walls: home.walls,
      furniture: home.furniture,
      characters: cleanChars,
      wishes: mergeWishes(savedV1.wishes),
      stats: Object.assign(
        {
          furnitureBought: 0,
          moneyEarned: 0,
          chatsCompleted: 0,
          mealsCooked: 0,
          paintingsDone: 0,
          plotsBuilt: 0,
          dressUps: 0,
          plazaVisits: 0,
          woodGathered: 0,
          stoneGathered: 0,
          oreGathered: 0,
          itemsCrafted: 0,
          raidersDefeated: 0,
          wavesDefeated: 0,
          animalsHunted: 0,
          foodForaged: 0
        },
        savedV1.stats || {}
      ),
      nextUid: uidRef.val,
      nextCharId: typeof savedV1.nextCharId === 'number' ? savedV1.nextCharId : cleanChars.length + 1,
      cozyScore: 0
    };
  }

  function isValidSavePayload(parsed, isV1) {
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
    if (!Array.isArray(parsed.characters) || parsed.characters.length === 0) return false;
    if (!parsed.characters.some((c) => c && typeof c === 'object')) return false;
    if (isV1) {
      const { GRID_W, GRID_H } = getGridSize();
      const is24x16 =
        Array.isArray(parsed.floors) &&
        parsed.floors.length === 16 &&
        Array.isArray(parsed.floors[0]) &&
        parsed.floors[0].length === 24 &&
        Array.isArray(parsed.walls) &&
        parsed.walls.length === 16;
      const is36x24 =
        Array.isArray(parsed.floors) &&
        parsed.floors.length === GRID_H &&
        Array.isArray(parsed.floors[0]) &&
        parsed.floors[0].length === GRID_W &&
        Array.isArray(parsed.walls) &&
        parsed.walls.length === GRID_H;
      return is24x16 || is36x24;
    }
    return !!(parsed.areas && typeof parsed.areas === 'object' && !Array.isArray(parsed.areas));
  }

  function readValidSaveRecord() {
    try {
      if (typeof localStorage === 'undefined') return null;
      const keys = [STORAGE_KEY, V4_STORAGE_KEY, V3_STORAGE_KEY, V2_STORAGE_KEY, V1_STORAGE_KEY];
      for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        const isV1 = key === V1_STORAGE_KEY;
        let raw = null;
        try {
          raw = localStorage.getItem(key);
        } catch (_) {
          raw = null;
        }
        if (!raw || typeof raw !== 'string' || !raw.trim()) continue;
        let parsed = null;
        try {
          parsed = JSON.parse(raw);
        } catch (_) {
          parsed = null;
        }
        if (isValidSavePayload(parsed, isV1)) {
          return { key, data: parsed, isV1 };
        }
      }
    } catch (_) {
      return null;
    }
    return null;
  }

  function hasSavedGame() {
    return !!readValidSaveRecord();
  }

  function getSavePreview() {
    const rec = readValidSaveRecord();
    if (!rec) return null;
    const data = rec.data;
    const day = typeof data.day === 'number' && isFinite(data.day) ? Math.max(1, data.day | 0) : 1;
    let money =
      typeof data.money === 'number' && isFinite(data.money)
        ? data.money
        : rec.isV1
          ? 500
          : 1200;
    if (rec.isV1 && typeof data.money === 'number' && isFinite(data.money)) {
      money = data.money + 600;
    }
    const chars = data.characters.filter((c) => c && typeof c === 'object');
    const residentCount = Math.min(MAX_RESIDENTS, chars.length);
    const areaId =
      !rec.isV1 && typeof data.currentAreaId === 'string' && AREA_ORDER.includes(data.currentAreaId)
        ? data.currentAreaId
        : 'homestead';
    const areaObj = !rec.isV1 && data.areas && data.areas[areaId];
    const areaName =
      (areaObj && typeof areaObj.name === 'string' && areaObj.name) ||
      AREA_NAMES[areaId] ||
      '暖阳小屋';
    const player =
      chars.find((c) => c.id === 'char_1') ||
      chars.find((c) => c.id === data.selectedCharId) ||
      chars[0];
    const playerName =
      player && typeof player.name === 'string' && player.name.trim()
        ? player.name.trim()
        : '居民';
    return {
      day,
      money,
      residentCount,
      areaId,
      areaName,
      playerName
    };
  }

  function finalizeWorldState() {
    computeCozyScore();
    syncCurrentArea();
    for (let i = 0; i < AREA_ORDER.length; i++) {
      ensureAreaCharactersWalkable(AREA_ORDER[i]);
    }
    spawnAreaWildlife('homestead', 4);
    spawnAreaWildlife('meadow_plot', 4);
    spawnAreaWildlife('lakeside_plot', 4);
    spawnAreaWildlife('pine_forest', 6);
    spawnAreaWildlife('desert_canyon', 4);
    updateAllMoods();
    refreshWishes(false);
  }

  function init(loadSaved = true) {
    let loaded = null;
    if (loadSaved) {
      try {
        if (typeof localStorage !== 'undefined') {
          const vKeys = [STORAGE_KEY, V4_STORAGE_KEY, V3_STORAGE_KEY, V2_STORAGE_KEY];
          for (let k = 0; k < vKeys.length && !loaded; k++) {
            const raw = localStorage.getItem(vKeys[k]);
            if (raw) loaded = sanitizeLoadedState(JSON.parse(raw));
          }
          if (!loaded) {
            const rawV1 = localStorage.getItem(V1_STORAGE_KEY);
            if (rawV1) {
              loaded = migrateV1State(JSON.parse(rawV1));
            }
          }
        }
      } catch (_) {
        loaded = null;
      }
    }

    state = loaded || buildStarterState();
    autoSaveAccum = 0;
    finalizeWorldState();
    return getState();
  }

  function saveGame(silent = false) {
    if (!state) return false;
    try {
      if (typeof localStorage !== 'undefined') {
        const serializedAreas = {};
        const keys = Object.keys(state.areas || {});
        for (let i = 0; i < keys.length; i++) {
          const id = keys[i];
          const area = state.areas[id];
          serializedAreas[id] = {
            id: area.id,
            name: area.name,
            icon: area.icon,
            kind: area.kind,
            desc: area.desc,
            floors: area.floors,
            walls: area.walls,
            furniture: area.furniture.map((f) => {
              const out = {
                uid: f.uid,
                typeId: f.typeId,
                x: f.x,
                y: f.y,
                rot: f.rot
              };
              if (typeof f.charges === 'number') out.charges = f.charges;
              return out;
            }),
            graves: area.graves || [],
            buildPlan: area.buildPlan || null
          };
        }

        const snapshot = {
          version: 5,
          money: state.money,
          resources: state.resources,
          armory: state.armory,
          pendingCraftTurrets: state.pendingCraftTurrets || 0,
          raid: state.raid
            ? {
                wave: state.raid.wave || 0,
                nextRaidDay: state.raid.nextRaidDay || 10,
                warningShownForDay: state.raid.warningShownForDay || 0,
                areaId: state.raid.areaId || 'homestead',
                wavesDefeated: state.raid.wavesDefeated || 0
              }
            : null,
          taxPolice: state.taxPolice
            ? {
                countdownSec: state.taxPolice.countdownSec,
                intervalSec: state.taxPolice.intervalSec || 180,
                taxDue: state.taxPolice.taxDue || 120,
                wantedLevel: state.taxPolice.wantedLevel || 0,
                visitsCount: state.taxPolice.visitsCount || 0,
                areaId: state.taxPolice.areaId || 'homestead'
              }
            : null,
          day: state.day,
          timeMinutes: state.timeMinutes,
          speed: state.speed,
          weather: state.weather,
          autonomy: state.autonomy,
          selectedCharId: state.selectedCharId,
          currentAreaId: state.currentAreaId,
          areas: serializedAreas,
          characters: state.characters.map((c) => ({
            id: c.id,
            name: c.name,
            trait: c.trait,
            areaId: c.areaId,
            appearance: c.appearance,
            gx: c.gx,
            gy: c.gy,
            dir: c.dir,
            needs: c.needs,
            mood: c.mood,
            skills: c.skills,
            hp: c.hp,
            baseMaxHp: c.baseMaxHp,
            baseAtk: c.baseAtk,
            baseDef: c.baseDef,
            combatLv: c.combatLv,
            combatXp: c.combatXp,
            equipment: c.equipment,
            dead: !!c.dead,
            deathCause: c.deathCause || null
          })),
          wishes: state.wishes,
          stats: state.stats,
          nextUid: state.nextUid,
          nextCharId: state.nextCharId
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
        if (!silent) {
          playSfx('click');
          emitToast('存档已保存', 'success');
        }
        return true;
      }
    } catch (_) {
      if (!silent) {
        emitToast('当前环境禁止本地存档', 'warn');
      }
    }
    return false;
  }

  function resetGame() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(V4_STORAGE_KEY);
        localStorage.removeItem(V3_STORAGE_KEY);
        localStorage.removeItem(V2_STORAGE_KEY);
        localStorage.removeItem(V1_STORAGE_KEY);
      }
    } catch (_) {
      // Ignore sandbox storage restrictions
    }
    init(false);
    playSfx('click');
    emitToast('已重置为初始像素小镇', 'info');
    return getState();
  }

  function startNewGame(options) {
    const optsObj = options && typeof options === 'object' ? options : {};
    const startAreaId =
      typeof optsObj.startAreaId === 'string' && AREA_ORDER.includes(optsObj.startAreaId)
        ? optsObj.startAreaId
        : 'homestead';
    const includeCompanion = optsObj.includeCompanion !== false;
    const rawPlayer =
      optsObj.playerChar && typeof optsObj.playerChar === 'object' ? optsObj.playerChar : {};

    const appOpts = getAppearanceOptions();
    const { TILE } = getGridSize();

    // Build a clean fresh 36x24 V5 world state
    const fresh = buildStarterState();
    state = fresh;
    autoSaveAccum = 0;

    state.currentAreaId = startAreaId;
    syncCurrentArea();

    const starterPlayer = fresh.characters[0];
    const starterCompanion = fresh.characters[1];

    // Clear characters before placing so spawn checks only collide with the real map/already-placed chars
    state.characters = [];

    const cleanName =
      typeof rawPlayer.name === 'string' && rawPlayer.name.trim()
        ? rawPlayer.name.trim().slice(0, 16)
        : (starterPlayer && starterPlayer.name) || '小满';
    const validTrait =
      (appOpts.traits || []).some((t) => t.id === rawPlayer.trait)
        ? rawPlayer.trait
        : (starterPlayer && starterPlayer.trait) || 'cozy';
    const normalizedApp = normalizeAppearance(
      rawPlayer.appearance || (starterPlayer && starterPlayer.appearance)
    );

    const playerSpawn = findSpawnTile(startAreaId, true);
    const playerChar = Object.assign(
      {
        id: 'char_1',
        name: cleanName,
        trait: validTrait,
        areaId: startAreaId,
        appearance: normalizedApp,
        gx: playerSpawn.gx,
        gy: playerSpawn.gy,
        px: playerSpawn.gx * TILE + TILE / 2,
        py: playerSpawn.gy * TILE + TILE / 2,
        dir: 'down',
        pose: 'idle',
        walkPhase: 0,
        blinkTimer: 1.8,
        needs: {
          hunger: 78,
          thirst: 85,
          energy: 86,
          fun: 80,
          hygiene: 88,
          social: 76
        },
        mood: 84,
        skills: {
          cooking: validTrait === 'foodie' ? 1 : 0,
          coding: validTrait === 'coder' ? 1 : 0,
          creativity: validTrait === 'artist' ? 1 : 0
        },
        currentAction: null,
        queue: [],
        bubble: null,
        _autoCooldown: 2.0
      },
      makeCombatDefaults()
    );
    state.characters.push(playerChar);

    if (includeCompanion && starterCompanion) {
      const compSpawn = findSpawnTile(startAreaId, true);
      starterCompanion.areaId = startAreaId;
      starterCompanion.gx = compSpawn.gx;
      starterCompanion.gy = compSpawn.gy;
      starterCompanion.px = compSpawn.gx * TILE + TILE / 2;
      starterCompanion.py = compSpawn.gy * TILE + TILE / 2;
      starterCompanion.dir = 'down';
      starterCompanion.pose = 'idle';
      starterCompanion.walkPhase = 0;
      starterCompanion.currentAction = null;
      starterCompanion.queue = [];
      starterCompanion.bubble = null;
      state.characters.push(starterCompanion);
      state.nextCharId = 3;
    } else {
      state.nextCharId = 2;
    }

    state.selectedCharId = playerChar.id;
    state.speed = 1;
    if (state.taxPolice) {
      state.taxPolice.active = false;
      state.taxPolice.countdownSec = 180;
      state.taxPolice.areaId = startAreaId;
      state.taxPolice.officers = [];
      state.taxPolice.alertOpen = false;
    }
    if (state.raid) {
      state.raid.areaId = startAreaId;
    }

    finalizeWorldState();
    saveGame(true);
    emit({ type: 'new_game_started', startAreaId, charId: playerChar.id });
    return getState();
  }

  function getState() {
    if (!state) init(true);
    const ambient = getAmbientLight();
    syncCurrentArea();
    if (state.raid) {
      state.raid.daysUntilRaid = Math.max(0, state.raid.nextRaidDay - state.day);
    }
    return {
      gridW: getGridSize().GRID_W,
      gridH: getGridSize().GRID_H,
      tileSize: getGridSize().TILE,
      money: state.money,
      resources: state.resources,
      totalFood: getTotalFood(),
      armory: state.armory,
      pendingCraftTurrets: state.pendingCraftTurrets || 0,
      projectiles: state.projectiles || [],
      raid: state.raid,
      taxPolice: state.taxPolice,
      day: state.day,
      timeMinutes: state.timeMinutes,
      timeFormatted: formatTime(state.timeMinutes),
      timePhase: ambient.phase,
      isNight: ambient.isNight,
      ambientLight: ambient,
      speed: state.speed,
      weather: state.weather,
      autonomy: state.autonomy,
      selectedCharId: state.selectedCharId,
      currentAreaId: state.currentAreaId,
      currentArea: state.areas[state.currentAreaId],
      areas: state.areas,
      cozyScore: state.cozyScore,
      totalCozyScore: getTotalCozyScore(),
      maxResidents: MAX_RESIDENTS,
      residentCost: RESIDENT_COST,
      floors: state.floors,
      walls: state.walls,
      furniture: state.furniture,
      characters: state.characters,
      wishes: state.wishes,
      stats: state.stats
    };
  }

  function getAreasSummary() {
    if (!state) init(true);
    return AREA_ORDER.filter((id) => !!state.areas[id]).map((id) => {
      const a = state.areas[id];
      const residents = state.characters.filter((c) => c.areaId === id);
      return {
        id: a.id,
        name: a.name,
        icon: a.icon,
        kind: a.kind,
        desc: a.desc,
        cozyScore: a.cozyScore || 0,
        residentCount: residents.length,
        residentNames: residents.map((r) => r.name)
      };
    });
  }

  function switchArea(areaId) {
    if (!state || !state.areas || !state.areas[areaId]) return false;
    state.currentAreaId = areaId;
    syncCurrentArea();
    playSfx('travel');
    emit({ type: 'area_changed', areaId, area: state.areas[areaId] });
    return true;
  }

  function findSpawnTile(areaId, preferInterior = false) {
    const id = areaId || (state && state.currentAreaId) || 'homestead';
    const preferredByArea = {
      homestead: preferInterior
        ? [
            [17, 12],
            [18, 12],
            [16, 12],
            [18, 8],
            [19, 12],
            [17, 16],
            [20, 16]
          ]
        : [
            [17, 16],
            [17, 12],
            [18, 12],
            [18, 8],
            [16, 12],
            [20, 16]
          ],
      meadow_plot: [
        [17, 18],
        [18, 18],
        [17, 15],
        [18, 15],
        [16, 17],
        [19, 17]
      ],
      lakeside_plot: [
        [11, 18],
        [12, 18],
        [12, 12],
        [24, 12],
        [15, 14],
        [10, 15]
      ],
      town_plaza: [
        [17, 15],
        [18, 15],
        [15, 11],
        [20, 11],
        [17, 8],
        [18, 8]
      ],
      pine_forest: [
        [11, 12],
        [12, 10],
        [10, 11],
        [24, 11],
        [13, 12],
        [21, 11]
      ],
      desert_canyon: [
        [14, 15],
        [17, 15],
        [11, 12],
        [15, 16],
        [10, 10],
        [21, 14]
      ]
    };

    const occupied = new Set();
    if (state && state.characters) {
      for (let i = 0; i < state.characters.length; i++) {
        const c = state.characters[i];
        if (c.areaId === id) {
          occupied.add(c.gx + ',' + c.gy);
        }
      }
    }

    const preferred = preferredByArea[id] || preferredByArea.homestead;
    for (let i = 0; i < preferred.length; i++) {
      const [x, y] = preferred[i];
      if (isWalkable(x, y, id) && !occupied.has(x + ',' + y)) {
        return { gx: x, gy: y };
      }
    }

    const { GRID_W, GRID_H } = getGridSize();
    for (let y = 2; y < GRID_H; y++) {
      for (let x = 2; x < GRID_W; x++) {
        if (isWalkable(x, y, id) && !occupied.has(x + ',' + y)) {
          return { gx: x, gy: y };
        }
      }
    }

    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        if (isWalkable(x, y, id)) return { gx: x, gy: y };
      }
    }
    return { gx: 11, gy: 10 };
  }

  function ensureAreaCharactersWalkable(areaId) {
    if (!state) return;
    const { TILE, GRID_W, GRID_H } = getGridSize();
    for (let i = 0; i < state.characters.length; i++) {
      const ch = state.characters[i];
      if (ch.areaId !== areaId) continue;
      if (isWalkable(ch.gx, ch.gy, areaId)) continue;

      releaseCurrentAction(ch);
      ch.queue = [];

      // BFS / spiral search for nearest walkable tile
      let placed = false;
      for (let r = 1; r <= Math.max(GRID_W, GRID_H) && !placed; r++) {
        for (let dy = -r; dy <= r && !placed; dy++) {
          for (let dx = -r; dx <= r && !placed; dx++) {
            const nx = ch.gx + dx;
            const ny = ch.gy + dy;
            if (isWalkable(nx, ny, areaId)) {
              ch.gx = nx;
              ch.gy = ny;
              ch.px = nx * TILE + TILE / 2;
              ch.py = ny * TILE + TILE / 2;
              placed = true;
            }
          }
        }
      }
      if (!placed) {
        const sp = findSpawnTile(areaId);
        ch.gx = sp.gx;
        ch.gy = sp.gy;
        ch.px = sp.gx * TILE + TILE / 2;
        ch.py = sp.gy * TILE + TILE / 2;
      }
    }
  }

  function moveCharacterToArea(charId, targetAreaId) {
    if (!state) return false;
    const ch = findChar(charId || state.selectedCharId);
    const targetArea = state.areas[targetAreaId];
    if (!ch || !targetArea) return false;

    if (ch.areaId === targetAreaId) {
      if (!isWalkable(ch.gx, ch.gy, targetAreaId)) {
        ensureAreaCharactersWalkable(targetAreaId);
      }
      return true;
    }

    const { TILE } = getGridSize();
    ch.queue = [];
    releaseCurrentAction(ch);

    const spawn = findSpawnTile(targetAreaId);
    ch.areaId = targetAreaId;
    ch.gx = spawn.gx;
    ch.gy = spawn.gy;
    ch.px = spawn.gx * TILE + TILE / 2;
    ch.py = spawn.gy * TILE + TILE / 2;
    ch.dir = 'down';
    ch.pose = 'idle';
    ch._autoCooldown = 1.5;
    ch.bubble = { icon: 'heart', timer: 2.0, maxTimer: 2.0 };

    if (targetAreaId === 'town_plaza') {
      state.stats.plazaVisits = (state.stats.plazaVisits || 0) + 1;
    }

    updateAllMoods();
    refreshWishes(true);
    playSfx('travel');
    emitParticle(ch.px, ch.py - 18, `来到 ${targetArea.name}`, '#fde047', 'sparkle', targetAreaId);
    emitToast(`已将「${ch.name}」带到 ${targetArea.icon} ${targetArea.name}`, 'info');
    emit({ type: 'character_moved', charId: ch.id, areaId: targetAreaId });
    return true;
  }

  function getBuildableBounds(areaId) {
    if (areaId === 'lakeside_plot') {
      return { minX: 3, maxX: 22, minY: 3, maxY: 18 };
    }
    if (areaId === 'desert_canyon') {
      return { minX: 5, maxX: 12, minY: 5, maxY: 17 };
    }
    if (areaId === 'pine_forest') {
      return { minX: 4, maxX: 14, minY: 4, maxY: 17 };
    }
    return { minX: 5, maxX: 30, minY: 4, maxY: 18 };
  }

  function applyPlotTemplate(areaId, templateId) {
    if (!state) return false;
    const targetId = areaId || state.currentAreaId;
    const area = state.areas[targetId];
    if (!area) return false;
    if (!['clear', 'cabin', 'villa'].includes(templateId)) return false;

    const bounds = getBuildableBounds(targetId);
    const { minX, maxX, minY, maxY } = bounds;
    const fmap = getFurnitureMap();
    const baseClearFloor =
      targetId === 'desert_canyon'
        ? 'sand'
        : targetId === 'pine_forest'
          ? 'forest_floor'
          : 'grass';

    if (templateId === 'clear') {
      let refund = 0;
      const keptFurniture = [];
      for (let i = 0; i < area.furniture.length; i++) {
        const it = area.furniture[i];
        const overlapsZone =
          it.x + it.w > minX &&
          it.x <= maxX &&
          it.y + it.h > minY &&
          it.y <= maxY;
        if (overlapsZone) {
          if (it.inUseBy) {
            const user = findChar(it.inUseBy);
            if (user) releaseCurrentAction(user);
          }
          const spec = fmap[it.typeId] || DEFAULT_FURNITURE_FALLBACK[it.typeId];
          refund += spec ? Math.round((spec.cost || 0) * 0.8) : 0;
        } else {
          keptFurniture.push(it);
        }
      }
      area.furniture = keptFurniture;

      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          area.walls[y][x] = null;
          area.floors[y][x] = baseClearFloor;
        }
      }

      state.money += refund;
      computeCozyScore(targetId);
      syncCurrentArea();
      ensureAreaCharactersWalkable(targetId);
      updateAllMoods();
      refreshWishes(false);
      playSfx('remove');
      emitToast(
        refund > 0
          ? `已清空「${area.name}」建造区，返还 💰${refund}`
          : `已清空「${area.name}」建造区`,
        'info'
      );
      return { ok: true, templateId, areaId: targetId, refund };
    }

    // Clear existing walls inside buildable zone and reset zone floors cleanly
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        area.walls[y][x] = null;
        area.floors[y][x] = baseClearFloor;
      }
    }

    const hasFurnitureAt = (gx, gy) => {
      for (let i = 0; i < area.furniture.length; i++) {
        const it = area.furniture[i];
        const spec = fmap[it.typeId];
        if (spec && spec.isRug) continue;
        if (gx >= it.x && gx < it.x + it.w && gy >= it.y && gy < it.y + it.h) {
          return true;
        }
      }
      return false;
    };

    const setWallSafe = (gx, gy, wallId) => {
      if (gx < minX || gx > maxX || gy < minY || gy > maxY) return;
      if (hasFurnitureAt(gx, gy)) return;
      area.walls[gy][gx] = wallId;
    };

    const isCompactZone = maxX - minX < 14;
    if (templateId === 'cabin') {
      if (targetId === 'lakeside_plot') {
        // Spacious lakeside cabin shell x=6..19, y=5..14
        fillRect(area.floors, 7, 6, 18, 13, 'wood');
        area.floors[14][12] = 'wood';
        area.floors[14][13] = 'wood';
        fillRect(area.floors, 11, 15, 14, 15, 'deck');

        for (let x = 6; x <= 19; x++) {
          setWallSafe(x, 5, 'wall_wood');
          setWallSafe(x, 14, 'wall_wood');
        }
        for (let y = 6; y <= 13; y++) {
          setWallSafe(6, y, 'wall_wood');
          setWallSafe(19, y, 'wall_wood');
        }
        setWallSafe(9, 5, 'wall_window');
        setWallSafe(16, 5, 'wall_window');
        setWallSafe(9, 14, 'wall_window');
        setWallSafe(16, 14, 'wall_window');
        setWallSafe(6, 9, 'wall_window');
        setWallSafe(19, 9, 'wall_window');
        setWallSafe(12, 14, 'wall_door');
        setWallSafe(13, 14, 'wall_door');
      } else if (isCompactZone) {
        const x1 = minX + 1;
        const x2 = maxX - 1;
        const y1 = minY + 1;
        const y2 = minY + 8;
        const doorX = Math.floor((x1 + x2) / 2);
        fillRect(area.floors, x1 + 1, y1 + 1, x2 - 1, y2 - 1, 'wood');
        area.floors[y2][doorX] = 'wood';
        fillRect(area.floors, doorX - 1, y2 + 1, doorX + 1, y2 + 1, 'deck');

        for (let x = x1; x <= x2; x++) {
          setWallSafe(x, y1, 'wall_wood');
          setWallSafe(x, y2, 'wall_wood');
        }
        for (let y = y1 + 1; y <= y2 - 1; y++) {
          setWallSafe(x1, y, 'wall_wood');
          setWallSafe(x2, y, 'wall_wood');
        }
        setWallSafe(x1 + 2, y1, 'wall_window');
        setWallSafe(x2 - 2, y1, 'wall_window');
        setWallSafe(doorX, y2, 'wall_door');
      } else {
        // Grand meadow cabin shell x=9..26, y=5..15
        fillRect(area.floors, 10, 6, 25, 14, 'wood');
        area.floors[15][17] = 'wood';
        area.floors[15][18] = 'wood';
        fillRect(area.floors, 16, 16, 19, 16, 'deck');

        for (let x = 9; x <= 26; x++) {
          setWallSafe(x, 5, 'wall_wood');
          setWallSafe(x, 15, 'wall_wood');
        }
        for (let y = 6; y <= 14; y++) {
          setWallSafe(9, y, 'wall_wood');
          setWallSafe(26, y, 'wall_wood');
        }
        setWallSafe(13, 5, 'wall_window');
        setWallSafe(18, 5, 'wall_window');
        setWallSafe(22, 5, 'wall_window');
        setWallSafe(13, 15, 'wall_window');
        setWallSafe(22, 15, 'wall_window');
        setWallSafe(9, 10, 'wall_window');
        setWallSafe(26, 10, 'wall_window');
        setWallSafe(17, 15, 'wall_door');
        setWallSafe(18, 15, 'wall_door');
      }
    } else if (templateId === 'villa') {
      if (targetId === 'lakeside_plot') {
        // 2-room modern lakeside glass villa x=5..20, y=5..15
        fillRect(area.floors, 6, 6, 11, 14, 'wood');
        fillRect(area.floors, 12, 6, 19, 14, 'marble');
        area.floors[15][15] = 'marble';
        area.floors[15][16] = 'marble';
        fillRect(area.floors, 14, 16, 17, 16, 'deck');

        for (let x = 5; x <= 20; x++) {
          setWallSafe(x, 5, 'wall_cream');
          setWallSafe(x, 15, 'wall_cream');
        }
        for (let y = 6; y <= 14; y++) {
          setWallSafe(5, y, 'wall_cream');
          setWallSafe(20, y, 'wall_cream');
          setWallSafe(12, y, 'wall_cream');
        }
        for (let x = 7; x <= 10; x++) {
          setWallSafe(x, 5, 'wall_glass');
          setWallSafe(x, 15, 'wall_glass');
        }
        for (let x = 14; x <= 18; x++) {
          setWallSafe(x, 5, 'wall_glass');
        }
        setWallSafe(18, 15, 'wall_glass');
        for (let y = 8; y <= 11; y++) setWallSafe(5, y, 'wall_glass');
        for (let y = 7; y <= 13; y++) setWallSafe(20, y, 'wall_glass');
        setWallSafe(12, 10, 'wall_door');
        setWallSafe(15, 15, 'wall_door');
        setWallSafe(16, 15, 'wall_door');
      } else if (isCompactZone) {
        const x1 = minX;
        const x2 = maxX;
        const y1 = minY + 1;
        const y2 = minY + 9;
        const doorX = Math.floor((x1 + x2) / 2);
        fillRect(area.floors, x1 + 1, y1 + 1, x2 - 1, y2 - 1, 'marble');
        area.floors[y2][doorX] = 'marble';
        fillRect(area.floors, doorX - 1, y2 + 1, doorX + 1, y2 + 1, 'deck');

        for (let x = x1; x <= x2; x++) {
          setWallSafe(x, y1, 'wall_cream');
          setWallSafe(x, y2, 'wall_cream');
        }
        for (let y = y1 + 1; y <= y2 - 1; y++) {
          setWallSafe(x1, y, 'wall_cream');
          setWallSafe(x2, y, 'wall_cream');
        }
        setWallSafe(x1 + 2, y1, 'wall_glass');
        setWallSafe(x2 - 2, y1, 'wall_glass');
        setWallSafe(doorX, y2, 'wall_door');
      } else {
        // Grand 2-room modern glass villa x=8..27, y=5..15
        fillRect(area.floors, 9, 6, 16, 14, 'wood');
        fillRect(area.floors, 17, 6, 26, 14, 'marble');
        area.floors[15][21] = 'marble';
        area.floors[15][22] = 'marble';
        fillRect(area.floors, 20, 16, 23, 16, 'deck');

        for (let x = 8; x <= 27; x++) {
          setWallSafe(x, 5, 'wall_cream');
          setWallSafe(x, 15, 'wall_cream');
        }
        for (let y = 6; y <= 14; y++) {
          setWallSafe(8, y, 'wall_cream');
          setWallSafe(27, y, 'wall_cream');
          setWallSafe(17, y, 'wall_cream');
        }
        for (let x = 10; x <= 14; x++) setWallSafe(x, 5, 'wall_glass');
        for (let x = 19; x <= 25; x++) setWallSafe(x, 5, 'wall_glass');
        for (let x = 10; x <= 14; x++) setWallSafe(x, 15, 'wall_glass');
        setWallSafe(25, 15, 'wall_glass');
        for (let y = 8; y <= 11; y++) {
          setWallSafe(8, y, 'wall_glass');
          setWallSafe(27, y, 'wall_glass');
        }
        setWallSafe(17, 10, 'wall_door');
        setWallSafe(21, 15, 'wall_door');
        setWallSafe(22, 15, 'wall_door');
      }
    }

    state.stats.plotsBuilt = (state.stats.plotsBuilt || 0) + 1;
    computeCozyScore(targetId);
    syncCurrentArea();
    ensureAreaCharactersWalkable(targetId);
    updateAllMoods();
    refreshWishes(true);
    playSfx('place');
    const tplLabel = templateId === 'cabin' ? '木屋框架' : '现代玻璃别墅';
    emitToast(`已在「${area.name}」免费搭建「${tplLabel}」`, 'success');
    return { ok: true, templateId, areaId: targetId, refund: 0 };
  }

  function selectCharacter(id) {
    if (!state) return false;
    const ch = findChar(id);
    if (!ch) return false;
    state.selectedCharId = id;
    playSfx('click');
    return true;
  }

  function commandWalk(charId, gx, gy, enqueue = false) {
    const ch = findChar(charId || (state && state.selectedCharId));
    if (!ch) return false;
    return enqueueOrRun(
      ch,
      {
        type: 'walk',
        gx: gx | 0,
        gy: gy | 0,
        label: '前往',
        icon: 'walk',
        fromAutonomy: false
      },
      enqueue
    );
  }

  function commandUseFurniture(charId, itemUid, actionId, enqueue = false) {
    const ch = findChar(charId || (state && state.selectedCharId));
    if (!ch) return false;
    const item = findItem(itemUid, ch.areaId);
    if (!item) return false;
    const spec = getFurnitureMap()[item.typeId];
    const actionDef =
      (spec && spec.actions && spec.actions.find((a) => a.id === actionId)) ||
      (spec && spec.actions && spec.actions[0]);
    if (!actionDef) return false;

    return enqueueOrRun(
      ch,
      {
        type: 'useFurniture',
        itemUid,
        actionId: actionDef.id,
        label: actionDef.label,
        icon: actionDef.icon || 'work',
        fromAutonomy: false
      },
      enqueue
    );
  }

  function commandChat(charId, targetCharId, enqueue = false) {
    const ch = findChar(charId || (state && state.selectedCharId));
    const target = findChar(targetCharId);
    if (!ch || !target || ch.id === target.id || ch.dead || target.dead) return false;
    if (ch.areaId !== target.areaId) {
      playSfx('error');
      emitToast(`${ch.name} 与 ${target.name} 不在同一区域`, 'warn');
      return false;
    }
    return enqueueOrRun(
      ch,
      {
        type: 'chat',
        targetCharId: target.id,
        label: `与 ${target.name} 聊天`,
        icon: 'chat',
        fromAutonomy: false
      },
      enqueue
    );
  }

  function cancelAction(charId, queueIdx) {
    const ch = findChar(charId || (state && state.selectedCharId));
    if (!ch) return false;
    if (queueIdx === -1 || queueIdx === undefined || queueIdx === null) {
      releaseCurrentAction(ch);
      playSfx('click');
      startNextAction(ch);
      return true;
    }
    if (queueIdx >= 0 && queueIdx < ch.queue.length) {
      ch.queue.splice(queueIdx, 1);
      playSfx('click');
      return true;
    }
    return false;
  }

  function canPlaceFurniture(typeId, gx, gy, rot = 0, ignoreUid = null) {
    if (!state) return false;
    const area = getArea(state.currentAreaId);
    if (!area) return false;
    const fmap = getFurnitureMap();
    const spec = fmap[typeId];
    if (!spec) return false;

    const { GRID_W, GRID_H } = getGridSize();
    const dims = getRotatedDims(spec, rot);
    const x0 = gx | 0;
    const y0 = gy | 0;
    if (x0 < 0 || y0 < 0 || x0 + dims.w > GRID_W || y0 + dims.h > GRID_H) {
      return false;
    }

    const floorsMap = getFloorsMap();
    for (let y = y0; y < y0 + dims.h; y++) {
      for (let x = x0; x < x0 + dims.w; x++) {
        const floorSpec = floorsMap[area.floors[y][x]];
        if (!floorSpec || !floorSpec.walkable) return false;
        if (area.walls[y][x]) return false;
      }
    }

    for (let i = 0; i < area.furniture.length; i++) {
      const other = area.furniture[i];
      if (ignoreUid && other.uid === ignoreUid) continue;
      const otherSpec = fmap[other.typeId];
      const bothRugs = !!(spec.isRug && otherSpec && otherSpec.isRug);
      const neitherRug = !spec.isRug && !(otherSpec && otherSpec.isRug);
      if (!bothRugs && !neitherRug) continue;

      const overlapX = x0 < other.x + other.w && x0 + dims.w > other.x;
      const overlapY = y0 < other.y + other.h && y0 + dims.h > other.y;
      if (overlapX && overlapY) return false;
    }

    return true;
  }

  function placeFurniture(typeId, gx, gy, rot = 0, freeMoveUid = null) {
    if (!state) return null;
    const area = getArea(state.currentAreaId);
    if (!area) return null;
    const fmap = getFurnitureMap();
    const spec = fmap[typeId];
    if (!spec) return null;

    if (!canPlaceFurniture(typeId, gx, gy, rot, freeMoveUid)) {
      playSfx('error');
      emitToast('该位置无法摆放此家具', 'warn');
      return null;
    }

    const { TILE } = getGridSize();
    const dims = getRotatedDims(spec, rot);

    if (freeMoveUid) {
      const existing = findItem(freeMoveUid, area.id);
      if (!existing) return null;
      if (existing.inUseBy) {
        const user = findChar(existing.inUseBy);
        if (user) releaseCurrentAction(user);
      }
      existing.x = gx | 0;
      existing.y = gy | 0;
      existing.w = dims.w;
      existing.h = dims.h;
      existing.rot = dims.rot;
      playSfx('place');
      emitToast(`已移动「${spec.name}」`, 'info');
      return existing;
    }

    const usePendingTurret =
      typeId === 'guard_turret' && (state.pendingCraftTurrets || 0) > 0;
    const paidCost = usePendingTurret ? 0 : spec.cost;

    if (!usePendingTurret && state.money < spec.cost) {
      playSfx('error');
      emitToast(`金币不足！需要 💰${spec.cost}`, 'warn');
      return null;
    }

    if (usePendingTurret) {
      state.pendingCraftTurrets -= 1;
    } else {
      state.money -= spec.cost;
    }
    const item = makeItemRecord(
      'item_' + state.nextUid++,
      typeId,
      gx | 0,
      gy | 0,
      dims.rot
    );
    area.furniture.push(item);
    state.stats.furnitureBought += 1;
    if (area.kind === 'empty_plot') {
      state.stats.plotsBuilt = (state.stats.plotsBuilt || 0) + 1;
    }

    computeCozyScore(area.id);
    syncCurrentArea();
    updateAllMoods();
    refreshWishes(true);

    playSfx('place');
    emitParticle(
      (item.x + item.w / 2) * TILE,
      item.y * TILE,
      usePendingTurret ? '🛡️ 箭塔就位' : `-💰${paidCost}`,
      usePendingTurret ? '#86efac' : '#fca5a5',
      usePendingTurret ? 'sparkle' : 'coin',
      area.id
    );
    return item;
  }

  function sellFurniture(itemUid) {
    if (!state) return null;
    const area = getArea(state.currentAreaId);
    if (!area) return null;
    const idx = area.furniture.findIndex((it) => it.uid === itemUid);
    if (idx === -1) return null;

    const item = area.furniture[idx];
    const spec = getFurnitureMap()[item.typeId];
    if (item.inUseBy) {
      const user = findChar(item.inUseBy);
      if (user) releaseCurrentAction(user);
    }

    const { TILE } = getGridSize();
    const refund = spec ? Math.round(spec.cost * 0.8) : 0;
    area.furniture.splice(idx, 1);
    state.money += refund;

    computeCozyScore(area.id);
    syncCurrentArea();
    updateAllMoods();
    refreshWishes(false);

    playSfx('remove');
    emitParticle(
      (item.x + item.w / 2) * TILE,
      item.y * TILE,
      `+💰${refund}`,
      '#ffd166',
      'coin',
      area.id
    );
    emitToast(`出售「${spec ? spec.name : item.typeId}」+💰${refund}`, 'info');
    return { refund, item };
  }

  function paintFloor(gx, gy, floorId) {
    if (!state) return false;
    const area = getArea(state.currentAreaId);
    if (!area) return false;
    const { GRID_W, GRID_H, TILE } = getGridSize();
    if (gx < 0 || gy < 0 || gx >= GRID_W || gy >= GRID_H) return false;

    const floorSpec = getFloorsMap()[floorId];
    if (!floorSpec) return false;
    if (area.floors[gy][gx] === floorId) return false;

    if (!floorSpec.walkable) {
      if (area.walls[gy][gx]) {
        playSfx('error');
        return false;
      }
      const fmap = getFurnitureMap();
      for (let i = 0; i < area.furniture.length; i++) {
        const it = area.furniture[i];
        const spec = fmap[it.typeId];
        if (gx >= it.x && gx < it.x + it.w && gy >= it.y && gy < it.y + it.h) {
          if (spec) {
            playSfx('error');
            return false;
          }
        }
      }
      for (let i = 0; i < state.characters.length; i++) {
        const ch = state.characters[i];
        if (ch.areaId === area.id && ch.gx === gx && ch.gy === gy) {
          playSfx('error');
          return false;
        }
      }
    }

    if (state.money < floorSpec.cost) {
      playSfx('error');
      emitToast(`铺设「${floorSpec.name}」需要 💰${floorSpec.cost}`, 'warn');
      return false;
    }

    state.money -= floorSpec.cost;
    area.floors[gy][gx] = floorId;
    if (area.kind === 'empty_plot') {
      state.stats.plotsBuilt = (state.stats.plotsBuilt || 0) + 1;
      refreshWishes(true);
    }
    playSfx('place');
    if (floorSpec.cost > 0) {
      emitParticle(gx * TILE + 8, gy * TILE, `-💰${floorSpec.cost}`, '#fca5a5', 'coin', area.id);
    }
    return true;
  }

  function placeWall(gx, gy, wallId) {
    if (!state) return false;
    const area = getArea(state.currentAreaId);
    if (!area) return false;
    const { GRID_W, GRID_H, TILE } = getGridSize();
    if (gx < 0 || gy < 0 || gx >= GRID_W || gy >= GRID_H) return false;

    if (!wallId || wallId === 'erase') {
      if (!area.walls[gy][gx]) return false;
      area.walls[gy][gx] = null;
      playSfx('remove');
      return true;
    }

    const wallSpec = getWallsMap()[wallId];
    if (!wallSpec) return false;
    if (area.walls[gy][gx] === wallId) return false;

    // Prevent building over furniture or characters in this area
    for (let i = 0; i < area.furniture.length; i++) {
      const it = area.furniture[i];
      if (gx >= it.x && gx < it.x + it.w && gy >= it.y && gy < it.y + it.h) {
        playSfx('error');
        emitToast('请先移开此处的家具再建造墙体', 'warn');
        return false;
      }
    }
    for (let i = 0; i < state.characters.length; i++) {
      const ch = state.characters[i];
      if (ch.areaId === area.id && ch.gx === gx && ch.gy === gy && !wallSpec.walkable) {
        playSfx('error');
        return false;
      }
    }

    if (state.money < wallSpec.cost) {
      playSfx('error');
      emitToast(`建造「${wallSpec.name}」需要 💰${wallSpec.cost}`, 'warn');
      return false;
    }

    state.money -= wallSpec.cost;
    area.walls[gy][gx] = wallId;
    if (area.kind === 'empty_plot') {
      state.stats.plotsBuilt = (state.stats.plotsBuilt || 0) + 1;
      refreshWishes(true);
    }
    playSfx('place');
    emitParticle(gx * TILE + 8, gy * TILE, `-💰${wallSpec.cost}`, '#fca5a5', 'coin', area.id);
    return true;
  }

  function createResident({ name, trait, appearance, areaId } = {}) {
    if (!state) return null;
    if (state.characters.length >= MAX_RESIDENTS) {
      playSfx('error');
      emitToast(`小镇最多可住 ${MAX_RESIDENTS} 位居民`, 'warn');
      return null;
    }
    if (RESIDENT_COST > 0 && state.money < RESIDENT_COST) {
      playSfx('error');
      emitToast(`邀请新居民需要 💰${RESIDENT_COST}`, 'warn');
      return null;
    }

    const targetAreaId = areaId && state.areas[areaId] ? areaId : state.currentAreaId;
    const opts = getAppearanceOptions();
    const { TILE } = getGridSize();
    const spawn = findSpawnTile(targetAreaId);
    const cleanName = (name || '').trim() || `新居民${state.nextCharId}`;
    const validTrait =
      (opts.traits || []).some((t) => t.id === trait) ? trait : 'cozy';

    const outfitObj = pickRandom(opts.outfitStyles);
    const hatObj = pickRandom(opts.hats);
    const accObj = pickRandom(opts.accessories);
    const defaultApp = normalizeAppearance({
      skin: pickRandom(opts.skins),
      hairStyle: pickRandom(opts.hairStyles),
      hairColor: pickRandom(opts.hairColors),
      outfitStyle: outfitObj ? outfitObj.id : 'tshirt',
      shirtColor: pickRandom(opts.shirtColors),
      pantsColor: pickRandom(opts.pantsColors),
      shoesColor: pickRandom(opts.shoesColors),
      hat: hatObj ? hatObj.id : 'none',
      accessory: accObj ? accObj.id : 'none'
    });
    const finalApp = normalizeAppearance(Object.assign(defaultApp, appearance || {}));

    if (RESIDENT_COST > 0) {
      state.money -= RESIDENT_COST;
    }
    const ch = Object.assign(
      {
        id: 'char_' + state.nextCharId++,
        name: cleanName,
        trait: validTrait,
        areaId: targetAreaId,
        appearance: finalApp,
        gx: spawn.gx,
        gy: spawn.gy,
        px: spawn.gx * TILE + TILE / 2,
        py: spawn.gy * TILE + TILE / 2,
        dir: 'down',
        pose: 'idle',
        walkPhase: 0,
        blinkTimer: 2.2,
        needs: {
          hunger: 85,
          thirst: 85,
          energy: 88,
          fun: 82,
          hygiene: 90,
          social: 80
        },
        mood: 88,
        skills: {
          cooking: 0,
          coding: 0,
          creativity: 0
        },
        currentAction: null,
        queue: [],
        bubble: { icon: 'heart', timer: 2.5, maxTimer: 2.5 },
        _autoCooldown: 1.8
      },
      makeCombatDefaults()
    );

    state.characters.push(ch);
    state.selectedCharId = ch.id;
    updateAllMoods();
    refreshWishes(true);

    playSfx('wish');
    const areaObj = getArea(targetAreaId);
    emitParticle(ch.px, ch.py - 18, `欢迎 ${ch.name}!`, '#fde047', 'sparkle', targetAreaId);
    emitToast(`新居民「${ch.name}」加入了${areaObj ? areaObj.name : '小镇'}！`, 'success');
    return ch;
  }

  function updateCharacter(charId, updates) {
    if (!state) return null;
    const ch = findChar(charId || state.selectedCharId);
    if (!ch) return null;
    const opts = getAppearanceOptions();
    const data = updates && typeof updates === 'object' ? updates : {};

    if (typeof data.name === 'string' && data.name.trim()) {
      ch.name = data.name.trim().slice(0, 16);
    }
    if (data.trait && (opts.traits || []).some((t) => t.id === data.trait)) {
      ch.trait = data.trait;
    }
    if (data.appearance && typeof data.appearance === 'object') {
      ch.appearance = normalizeAppearance(Object.assign({}, ch.appearance, data.appearance));
      state.stats.dressUps = (state.stats.dressUps || 0) + 1;
    }

    updateAllMoods();
    refreshWishes(true);
    playSfx('click');
    emitParticle(ch.px, ch.py - 18, '✨ 焕新造型', '#f6d365', 'sparkle', ch.areaId);
    emitToast(`已更新「${ch.name}」的装扮与资料`, 'success');
    return ch;
  }

  function randomizeOutfit(charId) {
    const ch = findChar(charId || (state && state.selectedCharId));
    if (!ch) return null;
    const opts = getAppearanceOptions();
    const outfitObj = pickRandom(opts.outfitStyles);
    const hatObj = Math.random() < 0.55 ? pickRandom(opts.hats) : null;
    const accObj = Math.random() < 0.5 ? pickRandom(opts.accessories) : null;
    ch.appearance = normalizeAppearance({
      skin: (ch.appearance && ch.appearance.skin) || pickRandom(opts.skins),
      hairStyle: pickRandom(opts.hairStyles),
      hairColor: pickRandom(opts.hairColors),
      outfitStyle: outfitObj ? outfitObj.id : 'tshirt',
      shirtColor: pickRandom(opts.shirtColors),
      pantsColor: pickRandom(opts.pantsColors),
      shoesColor: pickRandom(opts.shoesColors),
      hat: hatObj ? hatObj.id : 'none',
      accessory: accObj ? accObj.id : 'none'
    });
    if (state && state.stats) {
      state.stats.dressUps = (state.stats.dressUps || 0) + 1;
      refreshWishes(true);
    }
    playSfx('click');
    emitParticle(ch.px, ch.py - 16, '✨', '#fde047', 'sparkle', ch.areaId);
    return ch.appearance;
  }

  function claimWish(wishId) {
    if (!state) return 0;
    const wish = state.wishes.find((w) => w.id === wishId);
    if (!wish || !wish.completed || wish.claimed) return 0;

    wish.claimed = true;
    state.money += wish.reward;
    state.stats.moneyEarned += wish.reward;
    refreshWishes(false);

    const ch = findChar(state.selectedCharId) || state.characters[0];
    if (ch) {
      emitParticle(ch.px, ch.py - 20, `+💰${wish.reward}`, '#ffd166', 'coin', ch.areaId);
    }
    playSfx('wish');
    emitToast(`领取心愿奖励「${wish.title}」+💰${wish.reward}`, 'success');
    return wish.reward;
  }

  function getItemAt(gx, gy, areaId) {
    if (!state) return null;
    const area = getArea(areaId);
    if (!area) return null;
    const fmap = getFurnitureMap();
    let rugHit = null;
    for (let i = area.furniture.length - 1; i >= 0; i--) {
      const it = area.furniture[i];
      if (gx >= it.x && gx < it.x + it.w && gy >= it.y && gy < it.y + it.h) {
        const spec = fmap[it.typeId];
        if (spec && spec.isRug) {
          if (!rugHit) rugHit = it;
        } else {
          return it;
        }
      }
    }
    return rugHit;
  }

  function getCharAt(gx, gy, areaId) {
    if (!state) return null;
    const targetAreaId = areaId || state.currentAreaId;
    const { TILE } = getGridSize();
    const wx = gx * TILE + TILE / 2;
    const wy = gy * TILE + TILE / 2;
    for (let i = 0; i < state.characters.length; i++) {
      const ch = state.characters[i];
      if (ch.areaId !== targetAreaId) continue;
      if (ch.gx === gx && ch.gy === gy) return ch;
      if (Math.abs(ch.px - wx) <= 9 && Math.abs(ch.py - wy) <= 11) return ch;
    }
    return null;
  }

  function equipItem(charId, armoryUid) {
    if (!state) return false;
    const ch = findChar(charId || state.selectedCharId);
    const item = findArmoryItem(armoryUid);
    if (!ch || !item) return false;
    if (item.slot !== 'weapon' && item.slot !== 'armor') return false;

    if (!ch.equipment) ch.equipment = { weapon: null, armor: null };

    if (item.equippedBy && item.equippedBy !== ch.id) {
      const prevOwner = findChar(item.equippedBy);
      if (prevOwner && prevOwner.equipment && prevOwner.equipment[item.slot] === item.uid) {
        prevOwner.equipment[item.slot] = null;
        recalcCombatStats(prevOwner);
      }
    }

    const oldUid = ch.equipment[item.slot];
    if (oldUid && oldUid !== item.uid) {
      const oldItem = findArmoryItem(oldUid);
      if (oldItem) oldItem.equippedBy = null;
    }

    item.equippedBy = ch.id;
    ch.equipment[item.slot] = item.uid;
    recalcCombatStats(ch);
    playSfx('click');
    return true;
  }

  function unequipSlot(charId, slot) {
    if (!state) return false;
    if (slot !== 'weapon' && slot !== 'armor') return false;
    const ch = findChar(charId || state.selectedCharId);
    if (!ch || !ch.equipment) return false;
    const uid = ch.equipment[slot];
    if (!uid) return false;

    const item = findArmoryItem(uid);
    if (item) item.equippedBy = null;
    ch.equipment[slot] = null;
    recalcCombatStats(ch);
    playSfx('click');
    return true;
  }

  function craftItem(recipeId, charId) {
    if (!state) return null;
    const recipe = getCraftRecipesMap()[recipeId];
    if (!recipe) {
      playSfx('error');
      return null;
    }

    const cost = recipe.cost || {};
    const costKeys = Object.keys(cost);
    for (let i = 0; i < costKeys.length; i++) {
      const k = costKeys[i];
      if ((state.resources[k] || 0) < (cost[k] || 0)) {
        playSfx('error');
        emitToast(`材料不足！无法打造「${recipe.name}」`, 'warn');
        return null;
      }
    }

    const targetChar = charId ? findChar(charId) : null;
    if (recipe.slot === 'consumable' && !targetChar && state.characters.length === 0) {
      return null;
    }

    for (let i = 0; i < costKeys.length; i++) {
      const k = costKeys[i];
      state.resources[k] = Math.max(0, (state.resources[k] || 0) - (cost[k] || 0));
    }

    state.stats.itemsCrafted = (state.stats.itemsCrafted || 0) + 1;
    playSfx('craft');

    if (recipe.slot === 'weapon' || recipe.slot === 'armor') {
      const armItem = {
        uid: 'arm_' + state.nextUid++,
        recipeId: recipe.id,
        slot: recipe.slot,
        equippedBy: null
      };
      state.armory.push(armItem);
      if (targetChar) {
        equipItem(targetChar.id, armItem.uid);
        const icon = recipe.slot === 'weapon' ? '⚔️' : '🛡️';
        emitParticle(targetChar.px, targetChar.py - 18, `${icon} ${recipe.name}`, '#fde047', 'sparkle', targetChar.areaId);
        emitToast(`已打造并为「${targetChar.name}」装备「${recipe.name}」！`, 'success');
      } else {
        emitToast(`已打造「${recipe.name}」并放入装备库！`, 'success');
      }
      refreshWishes(true);
      return { ok: true, recipe, item: armItem, charId: targetChar ? targetChar.id : null };
    }

    if (recipe.slot === 'consumable') {
      const ch = targetChar || findChar(state.selectedCharId) || state.characters[0];
      if (recipe.id === 'heal_potion') {
        const healAmt = recipe.healHp || 65;
        const energyAmt = recipe.healEnergy || 25;
        ch.hp = clamp((ch.hp || 0) + healAmt, 0, ch.maxHp);
        ch.needs.energy = clamp(ch.needs.energy + energyAmt, 0, 100);
        ch.koTimer = 0;
        emitParticle(ch.px, ch.py - 18, `+${healAmt}❤️`, '#4ade80', 'heart', ch.areaId);

        for (let i = 0; i < state.characters.length; i++) {
          const peer = state.characters[i];
          if (peer.id !== ch.id && peer.areaId === ch.areaId && (peer.hp < peer.maxHp || peer.koTimer > 0)) {
            peer.hp = clamp((peer.hp || 0) + 35, 0, peer.maxHp);
            peer.koTimer = 0;
            emitParticle(peer.px, peer.py - 16, '+35❤️', '#4ade80', 'heart', peer.areaId);
          }
        }
        emitToast(`已对「${ch.name}」使用生命合剂，全队恢复生命！`, 'success');
      } else if (recipe.id === 'power_tonic') {
        grantCombatLevelUp(ch, recipe.combatLvUp || 1);
        emitParticle(ch.px, ch.py - 20, `⬆️ Lv.${ch.combatLv}!`, '#fde047', 'sparkle', ch.areaId);
        emitToast(`「${ch.name}」饮用力量特饮，战斗力永久提升至 Lv.${ch.combatLv}！`, 'success');
      } else if (recipe.id === 'water_flask') {
        const thirstAmt = recipe.healThirst || 90;
        const energyAmt = recipe.healEnergy || 10;
        ch.needs.thirst = clamp((typeof ch.needs.thirst === 'number' ? ch.needs.thirst : 85) + thirstAmt, 0, 100);
        ch.needs.energy = clamp(ch.needs.energy + energyAmt, 0, 100);
        playSfx('drink');
        emitParticle(ch.px, ch.py - 18, `+${thirstAmt}💧`, '#38bdf8', 'water', ch.areaId);
        emitToast(`「${ch.name}」饮用清泉水壶，解渴 +${thirstAmt}！`, 'success');
      } else if (recipe.id === 'roast_meat') {
        const hungerAmt = recipe.healHunger || 75;
        const hpAmt = recipe.healHp || 25;
        ch.needs.hunger = clamp(ch.needs.hunger + hungerAmt, 0, 100);
        ch.hp = clamp((ch.hp || 0) + hpAmt, 0, ch.maxHp);
        emitParticle(ch.px, ch.py - 18, `+${hungerAmt}🍖 +${hpAmt}❤️`, '#fb7185', 'heart', ch.areaId);
        emitToast(`「${ch.name}」享用香煎烤肉，饱腹 +${hungerAmt} · 生命 +${hpAmt}！`, 'success');
      } else if (recipe.id === 'berry_juice') {
        const hungerAmt = recipe.healHunger || 45;
        const thirstAmt = recipe.healThirst || 70;
        ch.needs.hunger = clamp(ch.needs.hunger + hungerAmt, 0, 100);
        ch.needs.thirst = clamp((typeof ch.needs.thirst === 'number' ? ch.needs.thirst : 85) + thirstAmt, 0, 100);
        playSfx('drink');
        emitParticle(ch.px, ch.py - 18, `+${hungerAmt}🍖 +${thirstAmt}💧`, '#38bdf8', 'water', ch.areaId);
        emitToast(`「${ch.name}」饮用野果特饮，饱腹 +${hungerAmt} · 解渴 +${thirstAmt}！`, 'success');
      } else if (recipe.id === 'mushroom_stew') {
        const hungerAmt = recipe.healHunger || 95;
        const hpAmt = recipe.healHp || 40;
        const thirstAmt = recipe.healThirst || 30;
        ch.needs.hunger = clamp(ch.needs.hunger + hungerAmt, 0, 100);
        ch.needs.thirst = clamp((typeof ch.needs.thirst === 'number' ? ch.needs.thirst : 85) + thirstAmt, 0, 100);
        ch.hp = clamp((ch.hp || 0) + hpAmt, 0, ch.maxHp);
        playSfx('eat');
        emitParticle(ch.px, ch.py - 18, `+${hungerAmt}🍖 +${hpAmt}❤️`, '#f59e0b', 'heart', ch.areaId);
        emitToast(`「${ch.name}」享用猎人炖肉，饱腹 +${hungerAmt} · 生命 +${hpAmt}！`, 'success');
      }
      refreshWishes(true);
      return { ok: true, recipe, charId: ch.id };
    }

    if (recipe.slot === 'turret' || recipe.id === 'craft_turret') {
      state.pendingCraftTurrets = (state.pendingCraftTurrets || 0) + 1;
      emitToast(`已打造「${recipe.name}」，可在地图上免费放置！`, 'success');
      refreshWishes(true);
      return { ok: true, recipe, pendingCraftTurrets: state.pendingCraftTurrets };
    }

    refreshWishes(true);
    return { ok: true, recipe };
  }

  function eatForagedFood(charId, foodType) {
    if (!state) return false;
    const ch = findChar(charId || state.selectedCharId);
    if (!ch || ch.dead || ch.koTimer > 0) return false;
    const type = ['berries', 'mushrooms', 'meat'].includes(foodType) ? foodType : 'berries';
    if ((state.resources[type] || 0) <= 0) {
      playSfx('error');
      emitToast('⚠️ 食物不足！必须通过狩猎动物或采集浆果/蘑菇获取食物！', 'warn');
      return false;
    }
    state.resources[type] -= 1;
    let hungerGain = 38;
    let thirstGain = 0;
    let label = '野果';
    if (type === 'berries') {
      hungerGain = 38;
      thirstGain = 12;
      label = '野果';
    } else if (type === 'mushrooms') {
      hungerGain = 32;
      label = '蘑菇';
    } else {
      hungerGain = 25;
      label = '生肉';
    }
    ch.needs.hunger = clamp((ch.needs.hunger || 0) + hungerGain, 0, 100);
    if (thirstGain > 0) {
      ch.needs.thirst = clamp((typeof ch.needs.thirst === 'number' ? ch.needs.thirst : 85) + thirstGain, 0, 100);
    }
    playSfx('eat');
    emitParticle(
      ch.px,
      ch.py - 18,
      thirstGain > 0 ? `+${hungerGain}🍖 +${thirstGain}💧` : `+${hungerGain}🍖`,
      '#4ade80',
      'heart',
      ch.areaId
    );
    emitToast(`🍽️ 「${ch.name}」食用${label}，饱腹 +${hungerGain}`, 'success');
    updateAllMoods();
    refreshWishes(true);
    return { ok: true, foodType: type, hunger: ch.needs.hunger, thirst: ch.needs.thirst };
  }

  function triggerTaxPoliceNow() {
    if (!state || !state.taxPolice) return false;
    if (state.taxPolice.active) {
      state.taxPolice.alertOpen = true;
      playSfx('siren');
      emitToast('🚔 税务警员已在现场，请做出选择！', 'warn');
      return false;
    }
    state.taxPolice.countdownSec = 0;
    return spawnTaxPoliceVisit(state.currentAreaId);
  }

  function payTaxes() {
    if (!state || !state.taxPolice) return false;
    const tp = state.taxPolice;
    const due = tp.active ? tp.taxDue : computeCurrentTaxDue();
    if ((state.money || 0) < due) {
      playSfx('error');
      emitToast(`金币不足 💰${due}！可尝试伪造账本巧辩或逃税抵抗`, 'warn');
      return false;
    }
    state.money -= due;
    tp.active = false;
    tp.alertOpen = false;
    tp.officers = [];
    tp.idleTimer = 0;
    tp.countdownSec = tp.intervalSec || 180;
    tp.wantedLevel = Math.max(0, (tp.wantedLevel || 0) - 1);
    tp.taxDue = computeCurrentTaxDue();
    clearCombatStateAfterPolice();
    playSfx('coin');
    emitToast(`💰 已缴清税款 💰${due}，税务警员满意收队！`, 'success');
    emit({ type: 'tax_police_cleared', outcome: 'paid', paid: due });
    return { ok: true, outcome: 'paid', paid: due, countdownSec: tp.countdownSec };
  }

  function bluffTaxPolice() {
    if (!state || !state.taxPolice || !state.taxPolice.active) return false;
    const tp = state.taxPolice;
    let bestSkill = 0;
    for (let i = 0; i < state.characters.length; i++) {
      const c = state.characters[i];
      if (c.dead) continue;
      const s = (c.skills && ((c.skills.coding || 0) + (c.skills.creativity || 0))) || 0;
      if (s > bestSkill) bestSkill = s;
    }
    const chance = clamp(0.55 + bestSkill * 0.04 - (tp.wantedLevel || 0) * 0.1, 0.25, 0.85);
    if (Math.random() < chance) {
      tp.active = false;
      tp.alertOpen = false;
      tp.officers = [];
      tp.idleTimer = 0;
      tp.countdownSec = tp.intervalSec || 180;
      tp.taxDue = computeCurrentTaxDue();
      clearCombatStateAfterPolice();
      playSfx('wish');
      emitToast('📄 伪造账本巧辩成功！税务警员相信了申报并撤离！', 'success');
      emit({ type: 'tax_police_cleared', outcome: 'bluffed', success: true });
      return { ok: true, outcome: 'bluffed', success: true };
    }
    tp.alertOpen = false;
    tp.wantedLevel = (tp.wantedLevel || 0) + 1;
    tp.taxDue = Math.min(450, (tp.taxDue || 120) + 60);
    for (let i = 0; i < tp.officers.length; i++) {
      tp.officers[i].hostile = true;
    }
    playSfx('siren');
    emitToast(`🚨 账本破绽被识破！通缉等级升至 ${tp.wantedLevel}，税务警员开始武装执法！`, 'warn');
    emit({ type: 'tax_police_hostile', reason: 'bluff_failed', wantedLevel: tp.wantedLevel });
    return { ok: true, outcome: 'bluff_failed', success: false, wantedLevel: tp.wantedLevel };
  }

  function evadeTaxPolice() {
    if (!state || !state.taxPolice || !state.taxPolice.active) return false;
    const tp = state.taxPolice;
    tp.alertOpen = false;
    tp.wantedLevel = (tp.wantedLevel || 0) + 1;
    for (let i = 0; i < tp.officers.length; i++) {
      tp.officers[i].hostile = true;
    }
    playSfx('siren');
    emitToast(`🏃 拒缴逃税！通缉等级升至 ${tp.wantedLevel}，点击警员或自动迎战！`, 'warn');
    emit({ type: 'tax_police_hostile', reason: 'evade', wantedLevel: tp.wantedLevel });
    return { ok: true, outcome: 'evade', wantedLevel: tp.wantedLevel };
  }

  function getPoliceAt(gx, gy, areaId) {
    if (!state || !state.taxPolice || !state.taxPolice.active) return null;
    const targetAreaId = areaId || state.currentAreaId;
    if (state.taxPolice.areaId !== targetAreaId) return null;
    const { TILE } = getGridSize();
    const wx = gx * TILE + TILE / 2;
    const wy = gy * TILE + TILE / 2;
    for (let i = 0; i < state.taxPolice.officers.length; i++) {
      const o = state.taxPolice.officers[i];
      if (o.hp <= 0) continue;
      if (o.gx === gx && o.gy === gy) return o;
      if (Math.abs(o.px - wx) <= 11 && Math.abs(o.py - wy) <= 13) return o;
    }
    return null;
  }

  function commandAttackPolice(charId, officerId) {
    if (!state || !state.taxPolice || !state.taxPolice.active) return false;
    const ch = findChar(charId || state.selectedCharId);
    if (!ch || ch.dead) return false;
    if (ch.koTimer > 0) {
      playSfx('error');
      emitToast(`${ch.name} 正在恢复体力，暂无法迎战`, 'warn');
      return false;
    }
    if (ch.areaId !== state.taxPolice.areaId) {
      playSfx('error');
      emitToast(`${ch.name} 不在查税区域`, 'warn');
      return false;
    }
    const officer =
      (officerId && state.taxPolice.officers.find((o) => o.id === officerId && o.hp > 0)) ||
      findNearestOfficer(ch.px, ch.py);
    if (!officer) return false;

    state.taxPolice.alertOpen = false;
    for (let i = 0; i < state.taxPolice.officers.length; i++) {
      state.taxPolice.officers[i].hostile = true;
    }

    ch.queue = [];
    releaseCurrentAction(ch);
    ch.currentAction = {
      type: 'attackPolice',
      officerId: officer.id,
      label: `抗击 ${officer.name}`,
      icon: 'work',
      fromAutonomy: false
    };
    ch.inCombat = true;
    playSfx('click');
    return true;
  }

  function triggerRaidNow() {
    if (!state || !state.raid) return false;
    if (state.raid.active) {
      emitToast('暗影掠夺者袭击正在进行中！', 'warn');
      return false;
    }
    return startRaid(state.currentAreaId);
  }

  function commandAttackRaider(charId, raiderId) {
    if (!state || !state.raid || !state.raid.active) return false;
    const ch = findChar(charId || state.selectedCharId);
    if (!ch) return false;
    if (ch.koTimer > 0) {
      playSfx('error');
      emitToast(`${ch.name} 正在恢复体力，暂无法迎战`, 'warn');
      return false;
    }
    if (ch.areaId !== state.raid.areaId) {
      playSfx('error');
      emitToast(`${ch.name} 不在受袭区域`, 'warn');
      return false;
    }
    const raider =
      (raiderId && state.raid.raiders.find((r) => r.id === raiderId && r.hp > 0)) ||
      findNearestRaider(ch.px, ch.py);
    if (!raider) return false;

    ch.queue = [];
    releaseCurrentAction(ch);
    ch.currentAction = {
      type: 'attackRaider',
      raiderId: raider.id,
      label: `迎战 ${raider.name}`,
      icon: 'work',
      fromAutonomy: false
    };
    ch.inCombat = true;
    playSfx('click');
    return true;
  }

  function commandSpar(charId, targetCharId) {
    if (!state) return false;
    const ch = findChar(charId || state.selectedCharId);
    const other = findChar(targetCharId);
    if (!ch || !other || ch.id === other.id) return false;
    if (ch.dead || other.dead) {
      playSfx('error');
      emitToast('已故居民无法参与切磋', 'warn');
      return false;
    }
    if (ch.areaId !== other.areaId) {
      playSfx('error');
      emitToast(`${ch.name} 与 ${other.name} 不在同一区域`, 'warn');
      return false;
    }
    if (ch.koTimer > 0 || other.koTimer > 0) {
      playSfx('error');
      emitToast('晕倒中的居民无法参与切磋', 'warn');
      return false;
    }
    if (state.raid && state.raid.active && state.raid.areaId === ch.areaId) {
      playSfx('error');
      emitToast('袭击期间请优先击退掠夺者！', 'warn');
      return false;
    }
    const chFloor = Math.max(1, Math.ceil(ch.maxHp * 0.25));
    const otFloor = Math.max(1, Math.ceil(other.maxHp * 0.25));
    if (ch.hp <= chFloor + 2 || other.hp <= otFloor + 2) {
      playSfx('error');
      emitToast('双方体力不足，先休息恢复生命后再切磋吧', 'warn');
      return false;
    }

    ch.queue = [];
    other.queue = [];
    releaseCurrentAction(ch);
    releaseCurrentAction(other);

    ch.currentAction = {
      type: 'spar',
      targetCharId: other.id,
      label: `与 ${other.name} 切磋`,
      icon: 'work',
      fromAutonomy: false
    };
    other.currentAction = {
      type: 'spar',
      targetCharId: ch.id,
      label: `与 ${ch.name} 切磋`,
      icon: 'work',
      fromAutonomy: false
    };
    ch.inCombat = true;
    other.inCombat = true;
    playSfx('click');
    emitToast(`⚔️ ${ch.name} 与 ${other.name} 开始切磋比武！`, 'info');
    return true;
  }

  function getRaiderAt(gx, gy, areaId) {
    if (!state || !state.raid || !state.raid.active) return null;
    const targetAreaId = areaId || state.currentAreaId;
    if (state.raid.areaId !== targetAreaId) return null;
    const { TILE } = getGridSize();
    const wx = gx * TILE + TILE / 2;
    const wy = gy * TILE + TILE / 2;
    for (let i = 0; i < state.raid.raiders.length; i++) {
      const r = state.raid.raiders[i];
      if (r.hp <= 0) continue;
      if (r.gx === gx && r.gy === gy) return r;
      if (Math.abs(r.px - wx) <= 11 && Math.abs(r.py - wy) <= 13) return r;
    }
    return null;
  }

  function commandDrinkWater(charId, gx, gy, enqueue = false) {
    if (!state) return false;
    const ch = findChar(charId || state.selectedCharId);
    if (!ch || ch.dead || ch.koTimer > 0) return false;
    const area = getArea(ch.areaId);
    const { GRID_W, GRID_H } = getGridSize();
    const tx = gx | 0;
    const ty = gy | 0;
    if (!area || tx < 0 || ty < 0 || tx >= GRID_W || ty >= GRID_H || area.floors[ty][tx] !== 'water') {
      return false;
    }
    return enqueueOrRun(
      ch,
      {
        type: 'drinkWater',
        waterGx: tx,
        waterGy: ty,
        label: '湖畔饮水',
        icon: 'water',
        fromAutonomy: false
      },
      enqueue
    );
  }

  function getWildlifeAt(gx, gy, areaId) {
    if (!state) return null;
    const area = getArea(areaId || state.currentAreaId);
    if (!area || !Array.isArray(area.wildlife)) return null;
    const { TILE } = getGridSize();
    const wx = gx * TILE + TILE / 2;
    const wy = gy * TILE + TILE / 2;
    for (let i = 0; i < area.wildlife.length; i++) {
      const a = area.wildlife[i];
      if (a.hp <= 0) continue;
      if (a.gx === gx && a.gy === gy) return a;
      if (Math.abs(a.px - wx) <= 11 && Math.abs(a.py - wy) <= 11) return a;
    }
    return null;
  }

  function commandHuntAnimal(charId, animalId, enqueue = false) {
    if (!state) return false;
    const ch = findChar(charId || state.selectedCharId);
    if (!ch || ch.dead || ch.koTimer > 0) return false;
    const area = getArea(ch.areaId);
    if (!area || !Array.isArray(area.wildlife)) return false;
    const animal =
      (animalId && area.wildlife.find((a) => a.id === animalId && a.hp > 0)) ||
      area.wildlife[0];
    if (!animal) return false;
    return enqueueOrRun(
      ch,
      {
        type: 'hunt',
        animalId: animal.id,
        label: `狩猎 ${animal.name}`,
        icon: 'hunt',
        fromAutonomy: false
      },
      enqueue
    );
  }

  function commandBuildHouse(charId, areaId) {
    if (!state) return false;
    const ch = findChar(charId || state.selectedCharId);
    if (!ch || ch.dead || ch.koTimer > 0) {
      playSfx('error');
      emitToast('请选择健康的居民来建造房屋', 'warn');
      return false;
    }
    const targetAreaId = areaId && state.areas[areaId] ? areaId : ch.areaId;
    const area = getArea(targetAreaId);
    if (!area) return false;

    if (ch.areaId !== targetAreaId) {
      moveCharacterToArea(ch.id, targetAreaId);
    }

    if (!area.buildPlan || !area.buildPlan.active) {
      area.buildPlan = generateHouseBuildPlan(area, ch.id);
    } else {
      area.buildPlan.builderId = ch.id;
    }

    if (!area.buildPlan || !area.buildPlan.steps || area.buildPlan.steps.length === 0) {
      area.buildPlan = null;
      emitToast(`「${area.name}」小屋已经建好啦！`, 'info');
      return false;
    }

    ch.queue = [];
    releaseCurrentAction(ch);
    beginAction(ch, {
      type: 'buildHouse',
      areaId: targetAreaId,
      label: '自主盖房',
      icon: 'build',
      fromAutonomy: false
    });
    playSfx('click');
    emitToast(`🏗️ ${ch.name} 开始在「${area.name}」自主盖房（共 ${area.buildPlan.totalSteps} 步）！`, 'info');
    return true;
  }

  function reviveCharacter(charId) {
    if (!state) return false;
    const ch = findChar(charId || state.selectedCharId);
    if (!ch || !ch.dead) return false;
    const cost = 150;
    if (state.money < cost) {
      playSfx('error');
      emitToast(`复活居民需要 💰${cost}`, 'warn');
      return false;
    }
    state.money -= cost;
    ch.dead = false;
    ch.deathCause = null;
    ch.koTimer = 0;
    ch.inCombat = false;
    ch.hp = ch.maxHp;
    ch.needs.hunger = 100;
    ch.needs.thirst = 100;
    ch.needs.energy = Math.max(ch.needs.energy, 80);

    for (let i = 0; i < AREA_ORDER.length; i++) {
      const a = state.areas[AREA_ORDER[i]];
      if (a && Array.isArray(a.graves)) {
        a.graves = a.graves.filter((g) => g.charId !== ch.id);
      }
    }
    ensureAreaCharactersWalkable(ch.areaId);
    updateAllMoods();
    playSfx('wish');
    emitParticle(ch.px, ch.py - 20, '✨ 复活重生!', '#fde047', 'sparkle', ch.areaId);
    emitToast(`✨ 「${ch.name}」已复活并恢复满状态！`, 'success');
    return true;
  }

  function removeDeadCharacter(charId) {
    if (!state) return false;
    const idx = state.characters.findIndex((c) => c.id === charId);
    if (idx === -1 || !state.characters[idx].dead) return false;
    if (state.characters.length <= 1) {
      playSfx('error');
      emitToast('至少保留 1 位居民（可点击复活或重置小镇）', 'warn');
      return false;
    }
    const [removed] = state.characters.splice(idx, 1);
    if (state.selectedCharId === removed.id) {
      state.selectedCharId = state.characters[0].id;
    }
    playSfx('remove');
    emitToast(`已将「${removed.name}」移出居民名单`, 'info');
    return true;
  }

  function setSpeed(s) {
    if (!state) return 1;
    if ([0, 1, 2, 4].includes(s)) {
      state.speed = s;
      playSfx('click');
    }
    return state.speed;
  }

  function setWeather(w) {
    if (!state) return 'sunny';
    if (['sunny', 'rain', 'fireflies'].includes(w)) {
      state.weather = w;
      playSfx('click');
    }
    return state.weather;
  }

  function toggleAutonomy() {
    if (!state) return true;
    state.autonomy = !state.autonomy;
    playSfx('click');
    emitToast(
      state.autonomy ? '已开启居民自主行动' : '已切换为纯手动控制',
      'info'
    );
    return state.autonomy;
  }

  function setTimePreset(preset) {
    if (!state) return 540;
    const map = {
      morning: 450, // 07:30
      noon: 750, // 12:30
      sunset: 1065, // 17:45
      night: 1320 // 22:00
    };
    if (preset in map) {
      state.timeMinutes = map[preset];
      playSfx('click');
    }
    return state.timeMinutes;
  }

  function onEvent(cb) {
    if (typeof cb !== 'function') return function () {};
    listeners.add(cb);
    return function () {
      listeners.delete(cb);
    };
  }

  root.PixelSim = {
    init,
    getState,
    hasSavedGame,
    getSavePreview,
    startNewGame,
    resetGame,
    saveGame,
    tick,
    selectCharacter,
    switchArea,
    moveCharacterToArea,
    applyPlotTemplate,
    getAreasSummary,
    commandWalk,
    commandUseFurniture,
    commandChat,
    commandAttackRaider,
    commandSpar,
    commandDrinkWater,
    commandHuntAnimal,
    commandBuildHouse,
    reviveCharacter,
    removeDeadCharacter,
    cancelAction,
    canPlaceFurniture,
    placeFurniture,
    sellFurniture,
    paintFloor,
    placeWall,
    createResident,
    updateCharacter,
    randomizeOutfit,
    craftItem,
    eatForagedFood,
    getTotalFood,
    equipItem,
    unequipSlot,
    recalcCombatStats,
    triggerRaidNow,
    triggerTaxPoliceNow,
    payTaxes,
    bluffTaxPolice,
    evadeTaxPolice,
    getPoliceAt,
    commandAttackPolice,
    claimWish,
    getItemAt,
    getCharAt,
    getRaiderAt,
    getWildlifeAt,
    getAmbientLight,
    setSpeed,
    setWeather,
    toggleAutonomy,
    setTimePreset,
    onEvent,
    isWalkable,
    getInteractTile,
    findPath
  };
})(typeof window !== 'undefined' ? window : globalThis);
