(function (global) {
  'use strict';

  var TILE = 16;
  var GRID_W = 36;
  var GRID_H = 24;
  var WORLD_W = 576;
  var WORLD_H = 384;

  var FLOORS = {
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

  var WALLS = {
    wall_cream: { id: 'wall_cream', name: '奶油墙', cost: 8, walkable: false },
    wall_brick: { id: 'wall_brick', name: '红砖墙', cost: 10, walkable: false },
    wall_fence: { id: 'wall_fence', name: '木栅栏', cost: 6, walkable: false },
    wall_window: { id: 'wall_window', name: '暖光窗墙', cost: 14, walkable: false, isLightSource: true },
    wall_door: { id: 'wall_door', name: '木门框', cost: 12, walkable: true },
    wall_wood: { id: 'wall_wood', name: '原木墙', cost: 8, walkable: false },
    wall_pastel: { id: 'wall_pastel', name: '樱粉墙', cost: 10, walkable: false },
    wall_glass: { id: 'wall_glass', name: '落地玻璃窗', cost: 16, walkable: false, isLightSource: true }
  };

  var CATEGORIES = [
    { id: 'bedroom', name: '卧室' },
    { id: 'living', name: '客厅' },
    { id: 'kitchen', name: '厨房' },
    { id: 'bath', name: '卫浴' },
    { id: 'work', name: '工作' },
    { id: 'garden', name: '庭院装饰' }
  ];

  var FURNITURE_CATALOG = [
    // Bedroom
    {
      id: 'bed',
      name: '单人木床',
      category: 'bedroom',
      w: 1,
      h: 2,
      cost: 80,
      cozy: 4,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'sleep_deep', label: '深度睡眠', duration: 8, icon: 'sleep', needs: { energy: 68, hygiene: -4 }, pose: 'sleep' },
        { id: 'nap', label: '午后小憩', duration: 4, icon: 'sleep', needs: { energy: 32 }, pose: 'sleep' }
      ]
    },
    {
      id: 'double_bed',
      name: '双人暖床',
      category: 'bedroom',
      w: 2,
      h: 2,
      cost: 160,
      cozy: 8,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'sleep_deep', label: '深度睡眠', duration: 8, icon: 'sleep', needs: { energy: 78, hygiene: -3 }, pose: 'sleep' },
        { id: 'nap', label: '慵懒小憩', duration: 4, icon: 'sleep', needs: { energy: 36, fun: 8 }, pose: 'sleep' }
      ]
    },
    {
      id: 'lamp',
      name: '暖光台灯',
      category: 'bedroom',
      w: 1,
      h: 1,
      cost: 35,
      cozy: 3,
      isRug: false,
      rotatable: false,
      lightRadius: 56,
      lightColor: 'rgba(255, 214, 130, 0.92)',
      actions: [
        { id: 'admire_lamp', label: '调暖夜灯', duration: 2.5, icon: 'heart', needs: { fun: 10, energy: 4 }, pose: 'idle' }
      ]
    },
    {
      id: 'wardrobe',
      name: '原木衣柜',
      category: 'bedroom',
      w: 1,
      h: 1,
      cost: 70,
      cozy: 3,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'open_dressup', label: '打开换装间', duration: 0.6, icon: 'fun', needs: { fun: 8 }, pose: 'idle', openDressUp: true },
        { id: 'change_outfit', label: '随机换装', duration: 2.5, icon: 'fun', needs: { fun: 14 }, pose: 'idle' }
      ]
    },
    {
      id: 'bunk_bed',
      name: '双层木床',
      category: 'bedroom',
      w: 1,
      h: 2,
      cost: 130,
      cozy: 6,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'sleep_deep', label: '深度睡眠', duration: 8, icon: 'sleep', needs: { energy: 70, hygiene: -4 }, pose: 'sleep' },
        { id: 'nap', label: '上铺小憩', duration: 4, icon: 'sleep', needs: { energy: 35, fun: 6 }, pose: 'sleep' }
      ]
    },
    {
      id: 'vanity',
      name: '梳妆台',
      category: 'bedroom',
      w: 1,
      h: 1,
      cost: 85,
      cozy: 5,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'open_dressup', label: '打开换装间', duration: 0.6, icon: 'fun', needs: { fun: 8 }, pose: 'idle', openDressUp: true },
        { id: 'groom', label: '整理仪容', duration: 3, icon: 'bath', needs: { hygiene: 18, fun: 10 }, pose: 'idle' }
      ]
    },
    {
      id: 'nightstand',
      name: '床头柜',
      category: 'bedroom',
      w: 1,
      h: 1,
      cost: 40,
      cozy: 2,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'organize_nightstand', label: '整理床头小物', duration: 2.5, icon: 'heart', needs: { fun: 8, energy: 4 }, pose: 'idle' }
      ]
    },

    // Living
    {
      id: 'sofa',
      name: '软绵沙发',
      category: 'living',
      w: 2,
      h: 1,
      cost: 110,
      cozy: 5,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'relax', label: '放松休息', duration: 4.5, icon: 'sleep', needs: { energy: 26, fun: 10 }, pose: 'sit' },
        { id: 'nap_sofa', label: '沙发小憩', duration: 3.5, icon: 'sleep', needs: { energy: 22 }, pose: 'sit' }
      ]
    },
    {
      id: 'tv',
      name: '复古电视',
      category: 'living',
      w: 1,
      h: 1,
      cost: 120,
      cozy: 4,
      isRug: false,
      rotatable: true,
      lightRadius: 34,
      lightColor: 'rgba(135, 215, 255, 0.8)',
      actions: [
        { id: 'watch_tv', label: '看像素动画', duration: 5, icon: 'fun', needs: { fun: 34, energy: -4 }, pose: 'sit' }
      ]
    },
    {
      id: 'bookshelf',
      name: '实木书架',
      category: 'living',
      w: 1,
      h: 1,
      cost: 65,
      cozy: 4,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'read_book', label: '读设计书', duration: 5, icon: 'work', needs: { fun: 16, energy: -5 }, skill: 'creativity', pose: 'idle' }
      ]
    },
    {
      id: 'guitar',
      name: '民谣吉他',
      category: 'living',
      w: 1,
      h: 1,
      cost: 75,
      cozy: 4,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'play_guitar', label: '弹奏吉他', duration: 5, icon: 'music', needs: { fun: 28, social: 18, energy: -6 }, skill: 'creativity', pose: 'idle' }
      ]
    },
    {
      id: 'fireplace',
      name: '石砌壁炉',
      category: 'living',
      w: 2,
      h: 1,
      cost: 150,
      cozy: 8,
      isRug: false,
      rotatable: false,
      lightRadius: 68,
      lightColor: 'rgba(255, 165, 80, 0.95)',
      actions: [
        { id: 'warm_fire', label: '烤火取暖', duration: 4.5, icon: 'heart', needs: { fun: 18, energy: 14 }, pose: 'sit' }
      ]
    },
    {
      id: 'coffee_table',
      name: '矮脚茶几',
      category: 'living',
      w: 2,
      h: 1,
      cost: 45,
      cozy: 2,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'tea_break', label: '喝茶看杂志', duration: 3, icon: 'fun', needs: { fun: 12, energy: 6 }, pose: 'sit' }
      ]
    },
    {
      id: 'piano',
      name: '立式钢琴',
      category: 'living',
      w: 2,
      h: 1,
      cost: 180,
      cozy: 8,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'play_piano', label: '弹奏钢琴', duration: 5, icon: 'music', needs: { fun: 30, social: 16 }, skill: 'creativity', pose: 'sit' }
      ]
    },
    {
      id: 'arcade',
      name: '像素街机',
      category: 'living',
      w: 1,
      h: 1,
      cost: 160,
      cozy: 5,
      isRug: false,
      rotatable: true,
      lightRadius: 38,
      lightColor: 'rgba(140,210,255,0.82)',
      actions: [
        { id: 'play_arcade', label: '玩像素街机', duration: 4.5, icon: 'fun', needs: { fun: 38, energy: -6 }, pose: 'work' }
      ]
    },
    {
      id: 'cat_tree',
      name: '猫咪爬架',
      category: 'living',
      w: 1,
      h: 1,
      cost: 95,
      cozy: 6,
      isRug: false,
      rotatable: false,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'pet_cat', label: '撸猫互动', duration: 3.5, icon: 'heart', needs: { fun: 26, social: 18 }, pose: 'idle' }
      ]
    },

    // Kitchen
    {
      id: 'fridge',
      name: '薄荷冰箱',
      category: 'kitchen',
      w: 1,
      h: 1,
      cost: 100,
      cozy: 2,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'eat_berries', label: '吃储备野果 (-1🫐)', duration: 2.5, icon: 'food', consumeFood: 'berries', needs: { hunger: 42, thirst: 12 }, pose: 'idle' },
        { id: 'eat_meat_fridge', label: '享用鲜肉餐 (-1🍖)', duration: 3, icon: 'food', consumeFood: 'meat', needs: { hunger: 72, fun: 10 }, pose: 'idle' }
      ]
    },
    {
      id: 'stove',
      name: '暖心灶台',
      category: 'kitchen',
      w: 1,
      h: 1,
      cost: 110,
      cozy: 3,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'cook_meat', label: '炭烤鲜肉 (-1🍖)', duration: 3.5, icon: 'food', consumeFood: 'meat', needs: { hunger: 80, fun: 18 }, healHp: 30, skill: 'cooking', pose: 'work' },
        { id: 'cook_soup', label: '野菇浓汤 (-1🍄)', duration: 3.5, icon: 'food', consumeFood: 'mushrooms', needs: { hunger: 60, thirst: 35, fun: 12 }, skill: 'cooking', pose: 'work' }
      ]
    },
    {
      id: 'dining_table',
      name: '木质餐桌',
      category: 'kitchen',
      w: 2,
      h: 1,
      cost: 85,
      cozy: 4,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'dine', label: '餐桌进食 (-1食物)', duration: 4, icon: 'food', consumeFood: 'any', needs: { hunger: 65, social: 12 }, pose: 'sit' }
      ]
    },
    {
      id: 'coffee_maker',
      name: '手冲咖啡机',
      category: 'kitchen',
      w: 1,
      h: 1,
      cost: 65,
      cozy: 3,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'brew_coffee', label: '喝手冲咖啡', duration: 3, icon: 'water', needs: { energy: 24, thirst: 55, fun: 8 }, pose: 'idle' }
      ]
    },
    {
      id: 'kitchen_counter',
      name: '料理台',
      category: 'kitchen',
      w: 1,
      h: 1,
      cost: 55,
      cozy: 3,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'prep_salad', label: '制作采集沙拉 (-1果/菇)', duration: 3, icon: 'food', consumeFood: 'any_forage', needs: { hunger: 55, thirst: 15 }, skill: 'cooking', pose: 'work' }
      ]
    },
    {
      id: 'cake_display',
      name: '甜品展示柜',
      category: 'kitchen',
      w: 2,
      h: 1,
      cost: 140,
      cozy: 7,
      isRug: false,
      rotatable: true,
      lightRadius: 30,
      lightColor: 'rgba(255,220,170,0.85)',
      actions: [
        { id: 'eat_cake', label: '浆果甜点 (-1🫐)', duration: 3, icon: 'food', consumeFood: 'berries', needs: { hunger: 50, fun: 22 }, pose: 'idle' }
      ]
    },
    {
      id: 'tea_table',
      name: '日式茶桌',
      category: 'kitchen',
      w: 2,
      h: 1,
      cost: 95,
      cozy: 6,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'drink_tea', label: '品茗聊天', duration: 4, icon: 'chat', needs: { energy: 14, social: 18, thirst: 65, fun: 14 }, pose: 'sit' }
      ]
    },

    // Bath
    {
      id: 'bathtub',
      name: '泡泡浴缸',
      category: 'bath',
      w: 2,
      h: 1,
      cost: 130,
      cozy: 5,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'bubble_bath', label: '泡泡浴', duration: 6, icon: 'bath', needs: { hygiene: 68, energy: 16, fun: 16 }, pose: 'bath' }
      ]
    },
    {
      id: 'sink',
      name: '陶瓷洗手台',
      category: 'bath',
      w: 1,
      h: 1,
      cost: 55,
      cozy: 2,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'wash_up', label: '洗漱清爽', duration: 3, icon: 'bath', needs: { hygiene: 32, thirst: 55, energy: 6 }, pose: 'idle' }
      ]
    },
    {
      id: 'shower',
      name: '玻璃淋浴间',
      category: 'bath',
      w: 1,
      h: 1,
      cost: 105,
      cozy: 4,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'quick_shower', label: '快速淋浴', duration: 3, icon: 'bath', needs: { hygiene: 48, energy: 6 }, pose: 'bath' }
      ]
    },
    {
      id: 'toilet',
      name: '陶瓷马桶',
      category: 'bath',
      w: 1,
      h: 1,
      cost: 65,
      cozy: 2,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'use_toilet', label: '如厕整理', duration: 2, icon: 'bath', needs: { hygiene: 22 }, pose: 'sit' }
      ]
    },

    // Work
    {
      id: 'computer_desk',
      name: '像素工作台',
      category: 'work',
      w: 2,
      h: 1,
      cost: 150,
      cozy: 4,
      isRug: false,
      rotatable: true,
      lightRadius: 36,
      lightColor: 'rgba(155, 225, 255, 0.85)',
      actions: [
        { id: 'code_work', label: '写代码赚金币', duration: 6, icon: 'coin', needs: { energy: -14, fun: -4 }, money: 55, skill: 'coding', pose: 'work' },
        { id: 'play_game', label: '打像素游戏', duration: 5, icon: 'fun', needs: { fun: 36, energy: -8 }, pose: 'work' }
      ]
    },
    {
      id: 'easel',
      name: '松木画架',
      category: 'work',
      w: 1,
      h: 1,
      cost: 90,
      cozy: 5,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'paint_art', label: '画像素画', duration: 6, icon: 'paint', needs: { fun: 22, energy: -10 }, money: 45, skill: 'creativity', pose: 'work' }
      ]
    },
    {
      id: 'streaming_desk',
      name: '主播工作台',
      category: 'work',
      w: 2,
      h: 1,
      cost: 190,
      cozy: 6,
      isRug: false,
      rotatable: true,
      lightRadius: 42,
      lightColor: 'rgba(165,190,255,0.85)',
      actions: [
        { id: 'stream_live', label: '像素直播赚金币', duration: 5.5, icon: 'coin', needs: { social: 18, fun: 14, energy: -14 }, money: 75, skill: 'coding', pose: 'work' }
      ]
    },
    {
      id: 'craft_bench',
      name: '手工木工台',
      category: 'work',
      w: 2,
      h: 1,
      cost: 125,
      cozy: 5,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'open_crafting', label: '打开锻造工坊', duration: 0.5, icon: 'work', needs: {}, pose: 'work', openCrafting: true },
        { id: 'make_craft', label: '制作手工摆件', duration: 5, icon: 'work', needs: { fun: 12, energy: -10 }, money: 55, skill: 'creativity', pose: 'work' }
      ]
    },

    // Garden / Decor
    {
      id: 'plant',
      name: '龟背竹盆栽',
      category: 'garden',
      w: 1,
      h: 1,
      cost: 25,
      cozy: 3,
      isRug: false,
      rotatable: false,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'tend_plant', label: '照料绿植', duration: 3, icon: 'heart', needs: { fun: 12, social: 4 }, pose: 'idle' }
      ]
    },
    {
      id: 'tree',
      name: '庭院大树',
      category: 'garden',
      w: 2,
      h: 2,
      cost: 60,
      cozy: 6,
      isRug: false,
      rotatable: false,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'chop_wood', label: '砍伐木材', duration: 3.5, icon: 'work', needs: { energy: -8 }, gather: 'wood', pose: 'work' },
        { id: 'tree_shade', label: '树下乘凉', duration: 4, icon: 'heart', needs: { energy: 14, fun: 12 }, pose: 'idle' }
      ]
    },
    {
      id: 'flowers',
      name: '五彩花圃',
      category: 'garden',
      w: 1,
      h: 1,
      cost: 20,
      cozy: 3,
      isRug: false,
      rotatable: false,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'water_flowers', label: '浇花照料', duration: 3.5, icon: 'heart', needs: { fun: 18, energy: -3 }, money: 15, pose: 'idle' }
      ]
    },
    {
      id: 'campfire',
      name: '户外篝火',
      category: 'garden',
      w: 1,
      h: 1,
      cost: 70,
      cozy: 5,
      isRug: false,
      rotatable: false,
      lightRadius: 64,
      lightColor: 'rgba(255, 160, 75, 0.95)',
      actions: [
        { id: 'cook_meat', label: '营火烤肉 (-1🍖)', duration: 3.5, icon: 'food', consumeFood: 'meat', needs: { hunger: 75, fun: 18 }, healHp: 25, skill: 'cooking', pose: 'work' },
        { id: 'roast_berries', label: '烤野果串 (-1🫐)', duration: 3, icon: 'food', consumeFood: 'berries', needs: { hunger: 45, fun: 10 }, pose: 'work' },
        { id: 'sit_campfire', label: '围炉取暖', duration: 4.5, icon: 'heart', needs: { fun: 20, social: 14, energy: 8 }, pose: 'sit' }
      ]
    },
    {
      id: 'rug_cozy',
      name: '编织长地毯',
      category: 'garden',
      w: 2,
      h: 1,
      cost: 40,
      cozy: 4,
      isRug: true,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'sit_rug', label: '盘腿发呆', duration: 3, icon: 'heart', needs: { fun: 10, energy: 8 }, pose: 'sit' }
      ]
    },
    {
      id: 'rug_round',
      name: '圆形森系地毯',
      category: 'garden',
      w: 2,
      h: 2,
      cost: 55,
      cozy: 5,
      isRug: true,
      rotatable: false,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'stretch_rug', label: '舒展伸懒腰', duration: 3, icon: 'heart', needs: { fun: 12, energy: 10 }, pose: 'sit' }
      ]
    },
    {
      id: 'fountain',
      name: '喷泉水池',
      category: 'garden',
      w: 2,
      h: 2,
      cost: 160,
      cozy: 9,
      isRug: false,
      rotatable: false,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'wish_fountain', label: '喷泉边许愿', duration: 3.5, icon: 'heart', needs: { fun: 20, social: 14, thirst: 65 }, pose: 'idle' }
      ]
    },
    {
      id: 'park_bench',
      name: '公园长椅',
      category: 'garden',
      w: 2,
      h: 1,
      cost: 60,
      cozy: 4,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'bench_rest', label: '长椅吹风', duration: 4, icon: 'sleep', needs: { energy: 20, fun: 14 }, pose: 'sit' }
      ]
    },
    {
      id: 'street_lamp',
      name: '复古路灯',
      category: 'garden',
      w: 1,
      h: 1,
      cost: 55,
      cozy: 4,
      isRug: false,
      rotatable: false,
      lightRadius: 72,
      lightColor: 'rgba(255,214,135,0.92)',
      actions: [
        { id: 'stroll_lamp', label: '路灯下散步', duration: 2.5, icon: 'heart', needs: { fun: 10 }, pose: 'idle' }
      ]
    },
    {
      id: 'sakura_tree',
      name: '樱花树',
      category: 'garden',
      w: 2,
      h: 2,
      cost: 95,
      cozy: 8,
      isRug: false,
      rotatable: false,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'chop_wood', label: '砍伐木材', duration: 3.5, icon: 'work', needs: { energy: -8 }, gather: 'wood', pose: 'work' },
        { id: 'enjoy_sakura', label: '赏樱花', duration: 4, icon: 'heart', needs: { fun: 24, energy: 8 }, pose: 'idle' }
      ]
    },
    {
      id: 'hammock',
      name: '庭院吊床',
      category: 'garden',
      w: 2,
      h: 1,
      cost: 110,
      cozy: 7,
      isRug: false,
      rotatable: true,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'hammock_nap', label: '吊床打盹', duration: 4.5, icon: 'sleep', needs: { energy: 34, fun: 16 }, pose: 'sleep' }
      ]
    },
    {
      id: 'stone_rock',
      name: '矿石巨岩',
      category: 'garden',
      w: 1,
      h: 1,
      cost: 30,
      cozy: 1,
      isRug: false,
      rotatable: false,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'mine_stone', label: '开采石料', duration: 3.5, icon: 'work', needs: { energy: -8 }, gather: 'stone', pose: 'work' }
      ]
    },
    {
      id: 'iron_ore',
      name: '晶石矿脉',
      category: 'garden',
      w: 1,
      h: 1,
      cost: 50,
      cozy: 2,
      isRug: false,
      rotatable: false,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'mine_ore', label: '挖掘矿晶', duration: 4, icon: 'work', needs: { energy: -10 }, gather: 'ore', pose: 'work' }
      ]
    },
    {
      id: 'guard_turret',
      name: '守卫箭塔',
      category: 'garden',
      w: 1,
      h: 1,
      cost: 220,
      cozy: 4,
      isRug: false,
      rotatable: false,
      lightRadius: 32,
      lightColor: 'rgba(255,200,120,0.85)',
      actions: [
        { id: 'inspect_turret', label: '检修箭塔', duration: 2.5, icon: 'work', needs: { fun: 8 }, pose: 'work' }
      ]
    },
    {
      id: 'water_well',
      name: '古朴水井',
      category: 'garden',
      w: 1,
      h: 1,
      cost: 45,
      cozy: 4,
      isRug: false,
      rotatable: false,
      lightRadius: 0,
      lightColor: null,
      actions: [
        { id: 'drink_water', label: '打井水喝', duration: 2.5, icon: 'water', needs: { thirst: 85, hygiene: 10 }, pose: 'idle' }
      ]
    },
    {
      id: 'berry_bush',
      name: '浆果灌木',
      category: 'garden',
      w: 1,
      h: 1,
      cost: 25,
      cozy: 3,
      isRug: false,
      rotatable: false,
      lightRadius: 0,
      lightColor: null,
      maxCharges: 3,
      actions: [
        { id: 'forage_berries', label: '采集野果 (+🫐)', duration: 3, icon: 'food', forage: 'berries', needs: { energy: -5 }, pose: 'work' }
      ]
    },
    {
      id: 'mushroom_patch',
      name: '野生蘑菇丛',
      category: 'garden',
      w: 1,
      h: 1,
      cost: 25,
      cozy: 3,
      isRug: false,
      rotatable: false,
      lightRadius: 0,
      lightColor: null,
      maxCharges: 3,
      actions: [
        { id: 'forage_mushrooms', label: '采摘蘑菇 (+🍄)', duration: 3, icon: 'food', forage: 'mushrooms', needs: { energy: -5 }, pose: 'work' }
      ]
    },
    {
      id: 'cactus',
      name: '沙漠仙人掌',
      category: 'garden',
      w: 1,
      h: 1,
      cost: 25,
      cozy: 3,
      isRug: false,
      rotatable: false,
      lightRadius: 0,
      lightColor: null,
      maxCharges: 2,
      actions: [
        { id: 'forage_cactus', label: '采仙人掌果 (+🫐+💧)', duration: 3, icon: 'water', forage: 'berries', needs: { thirst: 25, energy: -5 }, pose: 'work' }
      ]
    }
  ];

  var FURNITURE_MAP = {};
  for (var i = 0; i < FURNITURE_CATALOG.length; i++) {
    FURNITURE_MAP[FURNITURE_CATALOG[i].id] = FURNITURE_CATALOG[i];
  }

  var CRAFT_RECIPES = [
    // Weapons
    { id: 'wood_sword', name: '木剑与手斧', slot: 'weapon', cost: { wood: 5 }, atk: 8, gatherBonus: 1, desc: '攻击+8 · 采集+1' },
    { id: 'stone_axe', name: '石刃战斧', slot: 'weapon', cost: { wood: 6, stone: 6 }, atk: 16, gatherBonus: 2, desc: '攻击+16 · 采集+2' },
    { id: 'iron_blade', name: '精钢长剑', slot: 'weapon', cost: { wood: 4, stone: 8, ore: 5 }, atk: 28, gatherBonus: 3, desc: '攻击+28 · 采集+3' },
    { id: 'star_hammer', name: '星晶战锤', slot: 'weapon', cost: { wood: 8, stone: 12, ore: 10 }, atk: 42, gatherBonus: 4, desc: '攻击+42 · 采集+4' },
    // Ranged Guns
    { id: 'pixel_pistol', name: '像素手枪', slot: 'weapon', weaponType: 'gun', cost: { wood: 3, stone: 5, ore: 2 }, atk: 18, range: 5.5, fireCooldown: 0.9, projKind: 'bullet', desc: '远程射击 · 攻击+18 · 射程5.5格' },
    { id: 'pixel_shotgun', name: '双管霰弹枪', slot: 'weapon', weaponType: 'gun', cost: { wood: 5, stone: 8, ore: 5 }, atk: 26, range: 4.0, fireCooldown: 1.25, pellets: 3, projKind: 'pellet', desc: '3发散射 · 攻击+26 · 射程4格' },
    { id: 'plasma_rifle', name: '星能脉冲枪', slot: 'weapon', weaponType: 'gun', cost: { wood: 4, stone: 10, ore: 9 }, atk: 38, range: 7.0, fireCooldown: 0.75, projKind: 'laser', desc: '高速光束 · 攻击+38 · 射程7格' },
    // Armor
    { id: 'wood_shield', name: '木制圆盾', slot: 'armor', cost: { wood: 6 }, def: 5, maxHp: 25, desc: '防御+5 · 生命+25' },
    { id: 'stone_armor', name: '岩甲护胸', slot: 'armor', cost: { wood: 4, stone: 8 }, def: 11, maxHp: 55, desc: '防御+11 · 生命+55' },
    { id: 'crystal_plate', name: '晶钢重甲', slot: 'armor', cost: { stone: 6, ore: 8 }, def: 20, maxHp: 100, desc: '防御+20 · 生命+100' },
    // Consumables
    { id: 'heal_potion', name: '生命合剂', slot: 'consumable', cost: { wood: 3, stone: 2 }, healHp: 65, healEnergy: 25, desc: '回复生命+65 · 精力+25' },
    { id: 'power_tonic', name: '力量特饮', slot: 'consumable', cost: { wood: 4, stone: 4, ore: 2 }, combatLvUp: 1, desc: '永久提升1级战斗力' },
    { id: 'water_flask', name: '清泉水壶', slot: 'consumable', cost: { wood: 2, stone: 1 }, healThirst: 90, healEnergy: 10, desc: '解渴+90 · 精力+10' },
    { id: 'roast_meat', name: '香煎烤肉', slot: 'consumable', cost: { meat: 1 }, healHunger: 75, healHp: 25, desc: '饱腹+75 · 生命+25' },
    { id: 'berry_juice', name: '野果特饮', slot: 'consumable', cost: { berries: 2 }, healHunger: 45, healThirst: 70, desc: '饱腹+45 · 解渴+70' },
    { id: 'mushroom_stew', name: '猎人炖肉', slot: 'consumable', cost: { meat: 1, mushrooms: 1 }, healHunger: 95, healHp: 40, healThirst: 30, desc: '饱腹+95 · 生命+40 · 解渴+30' },
    // Defense
    { id: 'craft_turret', name: '打造守卫箭塔', slot: 'turret', cost: { wood: 10, stone: 8, ore: 2 }, furnitureId: 'guard_turret', desc: '自动向附近掠夺者发射箭矢' }
  ];

  var CRAFT_RECIPE_MAP = {};
  for (var ri = 0; ri < CRAFT_RECIPES.length; ri++) {
    CRAFT_RECIPE_MAP[CRAFT_RECIPES[ri].id] = CRAFT_RECIPES[ri];
  }

  var APPEARANCE_OPTIONS = {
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

  // --- Offscreen pixel helpers & caches ---
  var cache = {};

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    return { canvas: c, ctx: g };
  }

  function px(g, x, y, color) {
    g.fillStyle = color;
    g.fillRect(x | 0, y | 0, 1, 1);
  }

  function rect(g, x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x | 0, y | 0, w | 0, h | 0);
  }

  function shadeHex(hex, amt) {
    if (!hex || hex[0] !== '#' || hex.length < 7) return hex || '#888888';
    var r = parseInt(hex.slice(1, 3), 16) + amt;
    var g = parseInt(hex.slice(3, 5), 16) + amt;
    var b = parseInt(hex.slice(5, 7), 16) + amt;
    r = Math.max(0, Math.min(255, r));
    g = Math.max(0, Math.min(255, g));
    b = Math.max(0, Math.min(255, b));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  // --- Floors ---
  function getFloorCanvas(floorId, gx, gy, animFrame) {
    var frameIdx = 0;
    if (floorId === 'grass' || floorId === 'sand' || floorId === 'forest_floor' || floorId === 'red_rock') {
      var hash = (((gx * 73856093) ^ (gy * 19349663)) >>> 0) % 3;
      frameIdx = hash;
    } else if (floorId === 'water') {
      frameIdx = Math.floor((animFrame || 0) / 20) % 2;
    }
    var key = 'floor:' + floorId + ':' + frameIdx;
    if (cache[key]) return cache[key];

    var obj = makeCanvas(16, 16);
    var g = obj.ctx;

    if (floorId === 'grass') {
      rect(g, 0, 0, 16, 16, '#6ea854');
      // subtle meadow dither
      rect(g, 0, 0, 16, 1, '#75b05a');
      px(g, 2, 3, '#5d9344'); px(g, 3, 2, '#7ec060');
      px(g, 11, 11, '#5d9344'); px(g, 12, 10, '#7ec060');
      px(g, 7, 14, '#5d9344');
      if (frameIdx === 1) {
        px(g, 5, 6, '#5b9042'); px(g, 6, 5, '#84c665'); px(g, 7, 6, '#5b9042');
        px(g, 13, 3, '#84c665'); px(g, 14, 4, '#5b9042');
      } else if (frameIdx === 2) {
        px(g, 9, 4, '#84c665'); px(g, 10, 5, '#5b9042');
        px(g, 3, 11, '#f4e285'); px(g, 4, 12, '#5b9042'); // tiny dandelion dot
        px(g, 13, 13, '#84c665');
      }
    } else if (floorId === 'wood') {
      rect(g, 0, 0, 16, 16, '#c88e55');
      // horizontal planks (4px tall each)
      rect(g, 0, 3, 16, 1, '#9b6738');
      rect(g, 0, 7, 16, 1, '#9b6738');
      rect(g, 0, 11, 16, 1, '#9b6738');
      rect(g, 0, 15, 16, 1, '#9b6738');
      // alternating plank shades
      rect(g, 0, 4, 16, 3, '#bd834b');
      rect(g, 0, 12, 16, 3, '#c1874f');
      // highlights
      rect(g, 1, 0, 14, 1, '#d79e66');
      rect(g, 2, 8, 12, 1, '#d79e66');
      // vertical plank joints + nail dots
      rect(g, 7, 0, 1, 3, '#9b6738'); px(g, 6, 1, '#7c5029');
      rect(g, 12, 4, 1, 3, '#9b6738'); px(g, 11, 5, '#7c5029');
      rect(g, 4, 8, 1, 3, '#9b6738'); px(g, 5, 9, '#7c5029');
      rect(g, 10, 12, 1, 3, '#9b6738'); px(g, 9, 13, '#7c5029');
    } else if (floorId === 'carpet') {
      rect(g, 0, 0, 16, 16, '#c26d63');
      for (var cy = 0; cy < 16; cy += 2) {
        for (var cx = 0; cx < 16; cx += 2) {
          px(g, cx + ((cy / 2) % 2), cy, '#b15c53');
        }
      }
      rect(g, 2, 2, 12, 1, '#d48278');
      rect(g, 2, 13, 12, 1, '#d48278');
      px(g, 7, 7, '#e29e94'); px(g, 8, 8, '#e29e94');
    } else if (floorId === 'tile') {
      rect(g, 0, 0, 16, 16, '#c9c0ae'); // grout
      rect(g, 0, 0, 7, 7, '#efe9dc');
      rect(g, 8, 0, 7, 7, '#ddd5c5');
      rect(g, 0, 8, 7, 7, '#ddd5c5');
      rect(g, 8, 8, 7, 7, '#efe9dc');
      // crisp top-left highlights
      px(g, 1, 1, '#faf6ee'); px(g, 9, 9, '#faf6ee');
      px(g, 9, 1, '#e8e1d3'); px(g, 1, 9, '#e8e1d3');
    } else if (floorId === 'tatami') {
      rect(g, 0, 0, 16, 16, '#cfc17e');
      for (var ty = 0; ty < 16; ty += 2) {
        rect(g, 2, ty, 12, 1, '#c3b46e');
      }
      // traditional dark green cloth borders
      rect(g, 0, 0, 2, 16, '#3b6443');
      rect(g, 14, 0, 2, 16, '#3b6443');
      rect(g, 1, 0, 1, 16, '#4d7c56');
      px(g, 14, 3, '#2b4a31'); px(g, 14, 11, '#2b4a31');
    } else if (floorId === 'stone') {
      rect(g, 0, 0, 16, 16, '#767d87'); // mortar
      // cobblestone blocks
      rect(g, 1, 1, 6, 6, '#a5adb7'); rect(g, 1, 1, 5, 1, '#c1c8d1');
      rect(g, 8, 1, 7, 5, '#99a1ab'); rect(g, 8, 1, 6, 1, '#b6bec7');
      rect(g, 1, 8, 8, 7, '#9ba3ad'); rect(g, 1, 8, 7, 1, '#b9c1ca');
      rect(g, 10, 7, 5, 8, '#aab2bc'); rect(g, 10, 7, 4, 1, '#c4cbd4');
      px(g, 6, 6, '#848b95'); px(g, 14, 14, '#848b95');
    } else if (floorId === 'water') {
      rect(g, 0, 0, 16, 16, '#4392d6');
      rect(g, 0, 0, 16, 2, '#3a84c6');
      if (frameIdx === 0) {
        rect(g, 2, 4, 5, 1, '#84c7f7');
        rect(g, 9, 9, 4, 1, '#a9dcff');
        rect(g, 3, 13, 3, 1, '#6eb7ec');
        px(g, 12, 3, '#6eb7ec');
      } else {
        rect(g, 4, 5, 5, 1, '#a9dcff');
        rect(g, 7, 10, 5, 1, '#84c7f7');
        rect(g, 1, 12, 4, 1, '#6eb7ec');
        px(g, 13, 4, '#a9dcff');
      }
    } else if (floorId === 'sand') {
      rect(g, 0, 0, 16, 16, '#e7d39b');
      rect(g, 0, 0, 16, 1, '#efe0b3');
      // gentle sand ripples
      rect(g, 2, 4, 5, 1, '#dcc588');
      rect(g, 9, 9, 5, 1, '#dcc588');
      rect(g, 3, 13, 4, 1, '#f2e3b8');
      px(g, 12, 3, '#d2b778'); px(g, 6, 8, '#f4e8c4');
      if (frameIdx === 1) {
        px(g, 11, 13, '#f7d6e0'); // tiny pink shell
        px(g, 12, 13, '#e8b3c3');
        px(g, 4, 2, '#d2b778');
      } else if (frameIdx === 2) {
        px(g, 3, 10, '#c9b17b'); // tiny pebble
        px(g, 13, 6, '#f4e8c4');
      }
    } else if (floorId === 'marble') {
      rect(g, 0, 0, 16, 16, '#c2cbd4'); // crisp grout
      rect(g, 0, 0, 15, 15, '#dde2e8');
      rect(g, 0, 0, 15, 1, '#f3f6fa'); // glossy top bevel
      rect(g, 0, 0, 1, 15, '#eef2f7'); // glossy left bevel
      // subtle marble veining
      px(g, 3, 3, '#c7d0da'); px(g, 4, 4, '#c7d0da'); px(g, 5, 4, '#cfd7e0');
      px(g, 6, 5, '#c7d0da'); px(g, 7, 6, '#cfd7e0');
      px(g, 10, 8, '#eef2f7'); px(g, 11, 9, '#c7d0da'); px(g, 12, 10, '#c7d0da');
      px(g, 4, 11, '#eef2f7'); px(g, 5, 12, '#cfd7e0');
    } else if (floorId === 'deck') {
      rect(g, 0, 0, 16, 16, '#b97a49');
      // 4 crisp vertical terrace planks
      rect(g, 3, 0, 1, 16, '#7a4b28');
      rect(g, 7, 0, 1, 16, '#7a4b28');
      rect(g, 11, 0, 1, 16, '#7a4b28');
      rect(g, 15, 0, 1, 16, '#7a4b28');
      // subtle alternating plank tone & highlights
      rect(g, 0, 0, 1, 16, '#cf915f');
      rect(g, 4, 0, 3, 16, '#ae7041');
      rect(g, 4, 0, 1, 16, '#c38452');
      rect(g, 8, 0, 1, 16, '#cf915f');
      rect(g, 12, 0, 3, 16, '#b17343');
      rect(g, 12, 0, 1, 16, '#c78856');
      // horizontal cross seams + nails
      rect(g, 0, 5, 3, 1, '#8c5832'); px(g, 1, 4, '#5e381b');
      rect(g, 4, 11, 3, 1, '#8c5832'); px(g, 5, 10, '#5e381b');
      rect(g, 8, 3, 3, 1, '#8c5832'); px(g, 9, 2, '#5e381b');
      rect(g, 12, 9, 3, 1, '#8c5832'); px(g, 13, 8, '#5e381b');
    } else if (floorId === 'forest_floor') {
      rect(g, 0, 0, 16, 16, '#4a7c44');
      rect(g, 0, 0, 16, 1, '#558c4e');
      // deep woodland moss & pine needle dither
      px(g, 2, 3, '#396334'); px(g, 3, 4, '#5d9654');
      px(g, 10, 11, '#396334'); px(g, 11, 10, '#5d9654');
      px(g, 6, 14, '#396334');
      if (frameIdx === 1) {
        rect(g, 4, 7, 3, 1, '#365e31');
        px(g, 5, 6, '#6aad60'); px(g, 12, 3, '#365e31'); px(g, 13, 2, '#6aad60');
      } else if (frameIdx === 2) {
        px(g, 8, 4, '#6aad60'); px(g, 9, 5, '#396334');
        px(g, 3, 12, '#84cc16'); px(g, 4, 12, '#396334'); // tiny clover
        px(g, 13, 13, '#6aad60');
      }
    } else if (floorId === 'red_rock') {
      rect(g, 0, 0, 16, 16, '#c67a52');
      rect(g, 0, 0, 16, 1, '#d48961');
      // terracotta canyon sediment & sandstone pebbles
      rect(g, 2, 4, 4, 1, '#a95f3a');
      rect(g, 9, 10, 5, 1, '#a95f3a');
      px(g, 5, 13, '#de9870'); px(g, 12, 3, '#96502e');
      if (frameIdx === 1) {
        rect(g, 7, 6, 3, 2, '#b36741');
        px(g, 7, 6, '#e09d75');
        px(g, 3, 11, '#8c4828');
      } else if (frameIdx === 2) {
        px(g, 10, 5, '#e3a57e'); px(g, 11, 6, '#96502e');
        rect(g, 2, 9, 2, 2, '#a95f3a');
        px(g, 13, 13, '#de9870');
      }
    } else {
      rect(g, 0, 0, 16, 16, '#6ea854');
    }

    cache[key] = obj.canvas;
    return obj.canvas;
  }

  function drawFloor(ctx, floorId, gx, gy, animFrame) {
    var c = getFloorCanvas(floorId || 'grass', gx | 0, gy | 0, animFrame | 0);
    ctx.drawImage(c, (gx | 0) * TILE, (gy | 0) * TILE);
  }

  // --- Walls (16x22 drawn at (gx*16, gy*16 - 6)) ---
  function getWallCanvas(wallId, isNight) {
    var nightKey = (wallId === 'wall_window' || wallId === 'wall_glass') ? (isNight ? ':night' : ':day') : '';
    var key = 'wall:' + wallId + nightKey;
    if (cache[key]) return cache[key];

    var obj = makeCanvas(16, 22);
    var g = obj.ctx;

    if (wallId === 'wall_cream') {
      rect(g, 0, 0, 16, 22, '#3b2d24');
      rect(g, 0, 1, 16, 5, '#fff6e5'); // oblique top cap
      rect(g, 0, 5, 16, 1, '#dfd2be');
      rect(g, 0, 6, 16, 14, '#f2e6d0'); // front face
      rect(g, 0, 19, 16, 2, '#bfa588'); // baseboard
      rect(g, 0, 21, 16, 1, '#4a382c');
      px(g, 3, 10, '#e6d8be'); px(g, 12, 14, '#e6d8be');
    } else if (wallId === 'wall_brick') {
      rect(g, 0, 0, 16, 22, '#3a2420');
      rect(g, 0, 1, 16, 5, '#9e4c3d');
      rect(g, 0, 5, 16, 1, '#7a372b');
      rect(g, 0, 6, 16, 13, '#d6c6b6'); // mortar
      // staggered bricks
      for (var row = 0; row < 4; row++) {
        var by = 6 + row * 3;
        var off = (row % 2) * 4;
        for (var bx = -off; bx < 16; bx += 8) {
          var rx = Math.max(0, bx);
          var rw = Math.min(16, bx + 7) - rx;
          if (rw > 0) {
            rect(g, rx, by, rw, 2, (row + bx) % 3 === 0 ? '#a94b3b' : '#bd5947');
          }
        }
      }
      rect(g, 0, 19, 16, 2, '#694338');
      rect(g, 0, 21, 16, 1, '#3a2420');
    } else if (wallId === 'wall_fence') {
      // transparent background so grass shows through
      // horizontal rails
      rect(g, 0, 10, 16, 2, '#9c663b');
      rect(g, 0, 16, 16, 2, '#8a5730');
      // left & right picket posts
      rect(g, 1, 6, 4, 15, '#b87d4b');
      rect(g, 2, 5, 2, 1, '#d19864');
      rect(g, 1, 6, 1, 15, '#d19864');
      rect(g, 4, 6, 1, 15, '#734625');
      rect(g, 11, 6, 4, 15, '#b87d4b');
      rect(g, 12, 5, 2, 1, '#d19864');
      rect(g, 11, 6, 1, 15, '#d19864');
      rect(g, 14, 6, 1, 15, '#734625');
      // shadow base
      rect(g, 1, 21, 4, 1, 'rgba(0,0,0,0.22)');
      rect(g, 11, 21, 4, 1, 'rgba(0,0,0,0.22)');
    } else if (wallId === 'wall_window') {
      rect(g, 0, 0, 16, 22, '#3b2d24');
      rect(g, 0, 1, 16, 5, '#fff6e5');
      rect(g, 0, 5, 16, 1, '#dfd2be');
      rect(g, 0, 6, 16, 14, '#f2e6d0');
      rect(g, 0, 19, 16, 2, '#bfa588');
      rect(g, 0, 21, 16, 1, '#4a382c');
      // window frame
      rect(g, 2, 7, 12, 11, '#7a4f30');
      var glassMain = isNight ? '#ffd166' : '#8ecae6';
      var glassHi = isNight ? '#fff3b0' : '#caf0f8';
      var glassWarm = isNight ? '#f4a261' : '#72b4d4';
      rect(g, 3, 8, 10, 8, glassMain);
      rect(g, 3, 8, 4, 3, glassHi);
      rect(g, 9, 12, 4, 4, glassWarm);
      // mullions
      rect(g, 7, 8, 2, 8, '#7a4f30');
      rect(g, 3, 11, 10, 2, '#7a4f30');
      // sill
      rect(g, 2, 17, 12, 1, '#a9774d');
    } else if (wallId === 'wall_door') {
      // top header lintel + warm open doorway
      rect(g, 0, 0, 16, 7, '#3b2d24');
      rect(g, 0, 1, 16, 5, '#fff6e5');
      rect(g, 0, 5, 16, 2, '#dfd2be');
      // side jambs
      rect(g, 0, 6, 2, 15, '#7a4f30');
      rect(g, 14, 6, 2, 15, '#7a4f30');
      rect(g, 2, 6, 12, 2, '#8e5c38');
      rect(g, 2, 8, 12, 1, '#5e3a22');
      // warm threshold mat at floor level
      rect(g, 2, 18, 12, 3, '#c89b6e');
      rect(g, 3, 19, 10, 1, '#b08052');
    } else if (wallId === 'wall_wood') {
      rect(g, 0, 0, 16, 22, '#362116');
      rect(g, 0, 1, 16, 5, '#c68a58'); // top cap
      rect(g, 0, 5, 16, 1, '#9c6539');
      rect(g, 0, 6, 16, 13, '#a86e40'); // vertical cedar planks
      for (var wx = 0; wx < 16; wx += 4) {
        rect(g, wx, 6, 1, 13, '#7d4d28');
        rect(g, wx + 1, 6, 1, 13, '#ba7e4e');
      }
      px(g, 2, 10, '#8f5b32'); px(g, 10, 14, '#8f5b32');
      rect(g, 0, 19, 16, 2, '#693f20'); // baseboard
      rect(g, 0, 21, 16, 1, '#362116');
    } else if (wallId === 'wall_pastel') {
      rect(g, 0, 0, 16, 22, '#472b36');
      rect(g, 0, 1, 16, 5, '#ffebf2'); // soft cream-pink top cap
      rect(g, 0, 5, 16, 1, '#ebbac9');
      rect(g, 0, 6, 16, 13, '#f7c8d6'); // sakura pink face
      // subtle wainscoting trim
      rect(g, 0, 14, 16, 1, '#ffe4ec');
      rect(g, 0, 15, 16, 4, '#eba8bc');
      rect(g, 2, 16, 5, 2, '#f5bed0');
      rect(g, 9, 16, 5, 2, '#f5bed0');
      rect(g, 0, 19, 16, 2, '#c97b93');
      rect(g, 0, 21, 16, 1, '#472b36');
    } else if (wallId === 'wall_glass') {
      rect(g, 0, 0, 16, 22, '#2d323b');
      rect(g, 0, 1, 16, 4, '#ece6dc'); // slim architectural top cap
      rect(g, 0, 4, 16, 1, '#c8c0b4');
      // slim dark metal frame sides
      rect(g, 0, 5, 2, 15, '#495057');
      rect(g, 14, 5, 2, 15, '#495057');
      rect(g, 2, 5, 12, 1, '#6c757d');
      // full-height glass panes
      var gMain = isNight ? '#ffd166' : '#8ed4ed';
      var gLight = isNight ? '#fff3b8' : '#d2f4ff';
      var gWarm = isNight ? '#f4a261' : '#6cb9d6';
      rect(g, 2, 6, 12, 13, gMain);
      // diagonal specular gleam
      rect(g, 3, 7, 3, 5, gLight);
      px(g, 4, 12, gLight); px(g, 5, 13, gLight);
      rect(g, 9, 13, 4, 5, gWarm);
      // center slender mullion & mid transom
      rect(g, 7, 6, 2, 13, '#495057');
      rect(g, 2, 12, 12, 1, '#5a626a');
      // bottom sill
      rect(g, 0, 19, 16, 2, '#adb5bd');
      rect(g, 0, 21, 16, 1, '#2d323b');
    } else {
      rect(g, 0, 0, 16, 22, '#f2e6d0');
    }

    cache[key] = obj.canvas;
    return obj.canvas;
  }

  function drawWall(ctx, wallId, gx, gy, isNight) {
    var c = getWallCanvas(wallId || 'wall_cream', !!isNight);
    ctx.drawImage(c, (gx | 0) * TILE, (gy | 0) * TILE - 6);
  }

  // --- Furniture ---
  function rotateCanvasInt(src, rot) {
    rot = rot & 3;
    if (rot === 0) return src;
    var w = src.width;
    var h = src.height;
    var sg = src.getContext('2d');
    var sData = sg.getImageData(0, 0, w, h).data;
    var dw = (rot % 2 === 1) ? h : w;
    var dh = (rot % 2 === 1) ? w : h;
    var dst = makeCanvas(dw, dh);
    var dImg = dst.ctx.createImageData(dw, dh);
    var dd = dImg.data;
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var si = (y * w + x) * 4;
        var nx, ny;
        if (rot === 1) {
          nx = h - 1 - y;
          ny = x;
        } else if (rot === 2) {
          nx = w - 1 - x;
          ny = y; // horizontal mirror keeps 3/4 oblique perspective upright!
        } else {
          nx = y;
          ny = w - 1 - x;
        }
        var di = (ny * dw + nx) * 4;
        dd[di] = sData[si];
        dd[di + 1] = sData[si + 1];
        dd[di + 2] = sData[si + 2];
        dd[di + 3] = sData[si + 3];
      }
    }
    dst.ctx.putImageData(dImg, 0, 0);
    return dst.canvas;
  }

  function buildFurnitureSprite(typeId, variantKey, isNight, animStep, inUse, hasCharges) {
    var spec = FURNITURE_MAP[typeId];
    var fw = (spec ? spec.w : 1) * 16;
    var fh = (spec ? spec.h : 1) * 16;
    var padTop = 0;

    if (typeId === 'lamp' || typeId === 'wardrobe' || typeId === 'bookshelf' || typeId === 'fridge' || typeId === 'easel' || typeId === 'fireplace' || typeId === 'vanity' || typeId === 'piano' || typeId === 'cake_display' || typeId === 'streaming_desk' || typeId === 'cactus') {
      padTop = 6;
    } else if (typeId === 'tv' || typeId === 'guitar' || typeId === 'stove' || typeId === 'sink' || typeId === 'plant' || typeId === 'bathtub' || typeId === 'sofa' || typeId === 'computer_desk' || typeId === 'kitchen_counter' || typeId === 'toilet' || typeId === 'craft_bench' || typeId === 'park_bench' || typeId === 'hammock' || typeId === 'iron_ore' || typeId === 'berry_bush') {
      padTop = 4;
    } else if (typeId === 'tree' || typeId === 'bunk_bed' || typeId === 'arcade' || typeId === 'cat_tree' || typeId === 'shower' || typeId === 'fountain' || typeId === 'street_lamp' || typeId === 'sakura_tree' || typeId === 'guard_turret' || typeId === 'water_well') {
      padTop = 8;
    } else if (typeId === 'bed' || typeId === 'double_bed' || typeId === 'dining_table' || typeId === 'coffee_maker' || typeId === 'nightstand' || typeId === 'tea_table' || typeId === 'stone_rock' || typeId === 'mushroom_patch') {
      padTop = 2;
    }

    var obj = makeCanvas(fw, fh + padTop);
    var g = obj.ctx;
    var O = '#2e221d'; // warm dark pixel outline

    switch (typeId) {
      case 'bed': {
        // 16 x 34 (padTop 2)
        rect(g, 1, 0, 14, 33, O);
        rect(g, 2, 1, 12, 5, '#8c5835'); // headboard
        rect(g, 2, 1, 12, 1, '#b3794c');
        rect(g, 2, 6, 12, 24, '#f5efe2'); // mattress
        rect(g, 3, 7, 10, 5, '#fffdf7'); // pillow
        rect(g, 4, 8, 8, 3, '#ebe2d0');
        rect(g, 2, 13, 12, 17, '#58999e'); // teal quilt
        rect(g, 2, 13, 12, 2, '#7ec2c7'); // fold
        rect(g, 3, 16, 10, 12, '#4c878c');
        rect(g, 2, 30, 12, 2, '#734528'); // footboard
        break;
      }

      case 'double_bed': {
        // 32 x 34 (padTop 2)
        rect(g, 1, 0, 30, 33, O);
        rect(g, 2, 1, 28, 5, '#8c5835');
        rect(g, 2, 1, 28, 1, '#b57b4e');
        rect(g, 2, 6, 28, 24, '#f7f1e5');
        // two pillows
        rect(g, 4, 7, 10, 5, '#fffdf7');
        rect(g, 18, 7, 10, 5, '#fffdf7');
        rect(g, 5, 8, 8, 3, '#ebe2d0');
        rect(g, 19, 8, 8, 3, '#ebe2d0');
        // coral-rose quilt
        rect(g, 2, 13, 28, 17, '#d96b52');
        rect(g, 2, 13, 28, 2, '#f0947d');
        rect(g, 3, 16, 26, 12, '#c85c45');
        rect(g, 4, 24, 24, 3, '#f2cc8f'); // cozy throw strip
        rect(g, 2, 30, 28, 2, '#734528');
        break;
      }

      case 'lamp': {
        // 16 x 22 (padTop 6)
        rect(g, 4, 17, 8, 4, O);
        rect(g, 5, 18, 6, 2, '#6b472f'); // base
        rect(g, 7, 11, 2, 7, '#a87c4f'); // pole
        rect(g, 3, 2, 10, 10, O);
        if (isNight) {
          rect(g, 4, 3, 8, 8, '#ffe07d');
          rect(g, 5, 4, 6, 5, '#fff7cc');
          rect(g, 4, 10, 8, 1, '#ffb703');
        } else {
          rect(g, 4, 3, 8, 8, '#f5e6c8');
          rect(g, 5, 4, 6, 6, '#fff8eb');
          rect(g, 4, 10, 8, 1, '#d9c39e');
        }
        break;
      }

      case 'wardrobe': {
        // 16 x 22 (padTop 6)
        rect(g, 1, 0, 14, 21, O);
        rect(g, 2, 1, 12, 3, '#b57b4e'); // top
        rect(g, 2, 4, 12, 15, '#965f39'); // doors
        rect(g, 3, 5, 4, 13, '#a86e46');
        rect(g, 9, 5, 4, 13, '#a86e46');
        rect(g, 7, 4, 2, 15, '#6e4226'); // center seam
        px(g, 6, 11, '#f4c95d'); px(g, 9, 11, '#f4c95d'); // brass knobs
        rect(g, 2, 19, 12, 1, '#5e371f');
        break;
      }

      case 'sofa': {
        // 32 x 20 (padTop 4)
        rect(g, 1, 2, 30, 17, O);
        rect(g, 2, 3, 28, 5, '#467c7e'); // backrest
        rect(g, 3, 3, 26, 2, '#65a2a3');
        rect(g, 2, 8, 28, 8, '#5a9799'); // seat cushions
        rect(g, 15, 8, 2, 8, '#417072'); // cushion split
        rect(g, 2, 7, 4, 9, '#3d6b6d'); // left arm
        rect(g, 26, 7, 4, 9, '#3d6b6d'); // right arm
        // accent pillow
        rect(g, 6, 6, 5, 4, '#f2cc8f');
        rect(g, 7, 7, 3, 2, '#f9e3b8');
        // wooden feet
        rect(g, 3, 16, 3, 2, '#6e4226');
        rect(g, 26, 16, 3, 2, '#6e4226');
        rect(g, 2, 15, 28, 1, '#396264');
        break;
      }

      case 'tv': {
        // 16 x 20 (padTop 4)
        // antenna
        px(g, 5, 0, O); px(g, 6, 1, O);
        px(g, 10, 0, O); px(g, 9, 1, O);
        rect(g, 1, 2, 14, 11, O); // TV box
        rect(g, 2, 3, 12, 9, '#7a4f30');
        rect(g, 3, 4, 8, 7, '#252b3b'); // screen
        // animated pixel screen
        if (animStep === 0) {
          rect(g, 4, 5, 6, 2, '#5ec2f2');
          rect(g, 4, 7, 3, 2, '#ffca3a');
          rect(g, 7, 8, 3, 2, '#8ac926');
        } else {
          rect(g, 4, 5, 4, 3, '#ff595e');
          rect(g, 8, 5, 2, 4, '#64dfdf');
          rect(g, 5, 8, 4, 2, '#ffca3a');
        }
        px(g, 12, 5, '#d4a373'); px(g, 12, 7, '#d4a373'); // dials
        rect(g, 2, 13, 12, 6, O);
        rect(g, 3, 14, 10, 4, '#965f39'); // stand
        break;
      }

      case 'bookshelf': {
        // 16 x 22 (padTop 6)
        rect(g, 1, 0, 14, 21, O);
        rect(g, 2, 1, 12, 19, '#8c5835');
        rect(g, 3, 3, 10, 4, '#3e271c');
        rect(g, 3, 9, 10, 4, '#3e271c');
        rect(g, 3, 15, 10, 4, '#3e271c');
        // colorful books
        rect(g, 3, 4, 2, 3, '#e06c75'); rect(g, 5, 3, 2, 4, '#e5c07b');
        rect(g, 7, 4, 2, 3, '#61afef'); rect(g, 10, 3, 2, 4, '#98c379');
        rect(g, 4, 9, 2, 4, '#c678dd'); rect(g, 6, 10, 3, 3, '#f4ede2');
        rect(g, 10, 9, 2, 4, '#e06c75');
        rect(g, 3, 15, 3, 4, '#56b6c2'); rect(g, 7, 16, 2, 3, '#e5c07b');
        rect(g, 10, 15, 2, 4, '#61afef');
        break;
      }

      case 'guitar': {
        // 16 x 20 (padTop 4)
        var gxOff = inUse && animStep === 1 ? 1 : 0;
        // stand feet
        rect(g, 4, 17, 8, 2, O);
        rect(g, 5, 17, 6, 1, '#5c4b3b');
        // neck
        rect(g, 6 + gxOff, 1, 4, 8, O);
        rect(g, 7 + gxOff, 2, 2, 7, '#6b3e26');
        px(g, 6 + gxOff, 2, '#d6d9e0'); px(g, 9 + gxOff, 2, '#d6d9e0');
        // body
        rect(g, 4 + gxOff, 8, 8, 9, O);
        rect(g, 5 + gxOff, 9, 6, 7, '#d98a3c');
        rect(g, 4 + gxOff, 12, 8, 4, '#e39b4f');
        rect(g, 7 + gxOff, 10, 2, 2, '#3a2217'); // soundhole
        rect(g, 6 + gxOff, 14, 4, 1, '#5e341e'); // bridge
        break;
      }

      case 'fireplace': {
        // 32 x 22 (padTop 6)
        rect(g, 1, 0, 30, 21, O);
        rect(g, 2, 1, 28, 3, '#8c5835'); // wood mantel
        rect(g, 2, 1, 28, 1, '#b57b4e');
        // tiny candle & frame on mantel
        rect(g, 6, 0, 2, 2, '#fff3b0');
        rect(g, 22, 0, 4, 2, '#d6c6b6');
        // stone surround
        rect(g, 2, 4, 28, 16, '#8d99ae');
        rect(g, 3, 5, 6, 3, '#a7b2c4');
        rect(g, 11, 5, 9, 3, '#a7b2c4');
        rect(g, 22, 5, 7, 3, '#a7b2c4');
        rect(g, 3, 9, 4, 5, '#7c879b');
        rect(g, 25, 9, 4, 5, '#7c879b');
        // firebox
        rect(g, 8, 10, 16, 9, '#241b1a');
        rect(g, 10, 17, 12, 2, '#6b3e26'); // logs
        // animated pixel flame
        if (animStep === 0) {
          rect(g, 12, 13, 8, 4, '#ff6b35');
          rect(g, 14, 11, 4, 5, '#ffbe0b');
          rect(g, 15, 13, 2, 3, '#fff3b0');
        } else {
          rect(g, 11, 14, 10, 3, '#ff595e');
          rect(g, 13, 12, 6, 4, '#ff9f1c');
          rect(g, 15, 11, 2, 4, '#fff3b0');
        }
        rect(g, 2, 19, 28, 2, '#6b7585'); // hearth stone
        break;
      }

      case 'coffee_table': {
        // 32 x 16 (padTop 0)
        rect(g, 2, 2, 28, 12, O);
        rect(g, 3, 3, 26, 7, '#bd834d'); // top
        rect(g, 4, 4, 24, 5, '#cf965f');
        rect(g, 3, 10, 26, 2, '#8c5835'); // front lip
        // legs
        rect(g, 4, 12, 3, 3, '#6b4125');
        rect(g, 25, 12, 3, 3, '#6b4125');
        // magazine & ceramic mug
        rect(g, 8, 5, 6, 4, '#f8f9fa');
        rect(g, 9, 6, 4, 2, '#61afef');
        rect(g, 19, 5, 4, 3, '#e06c75');
        rect(g, 20, 5, 2, 1, '#5c3a21');
        break;
      }

      case 'fridge': {
        // 16 x 22 (padTop 6)
        rect(g, 1, 0, 14, 21, O);
        rect(g, 2, 1, 12, 18, '#ccebd6');
        rect(g, 2, 1, 12, 2, '#e3f7e9');
        rect(g, 12, 1, 2, 18, '#9fd4b0'); // right shade
        rect(g, 2, 8, 12, 1, '#7ab88f'); // freezer split
        rect(g, 3, 4, 1, 3, '#8d99ae'); // top handle
        rect(g, 3, 11, 1, 4, '#8d99ae'); // bottom handle
        // colorful magnets
        px(g, 8, 4, '#e06c75'); px(g, 10, 5, '#ffca3a');
        rect(g, 2, 19, 12, 1, '#6b9e7c');
        break;
      }

      case 'stove': {
        // 16 x 20 (padTop 4)
        rect(g, 1, 2, 14, 17, O);
        rect(g, 2, 3, 12, 6, '#e9ecef'); // cooktop
        rect(g, 3, 4, 4, 3, '#343a40'); // left burner
        rect(g, 9, 4, 4, 3, '#343a40'); // right burner
        // stew pot on left burner
        rect(g, 3, 1, 5, 4, '#4a4e69');
        rect(g, 4, 2, 3, 1, '#ff9f1c');
        // animated steam when inUse
        if (inUse) {
          var sy = animStep === 0 ? 0 : 1;
          px(g, 4, sy, '#ffffff'); px(g, 6, 1 - sy, '#dee2e6');
        }
        rect(g, 2, 9, 12, 9, '#ced4da'); // front oven
        rect(g, 4, 12, 8, 4, inUse ? '#ff9f1c' : '#495057'); // oven window
        px(g, 4, 10, '#6c757d'); px(g, 8, 10, '#6c757d'); px(g, 11, 10, '#6c757d');
        break;
      }

      case 'dining_table': {
        // 32 x 18 (padTop 2)
        rect(g, 1, 1, 30, 15, O);
        rect(g, 2, 2, 28, 9, '#a66d3f');
        rect(g, 3, 3, 26, 7, '#bd834d');
        rect(g, 12, 2, 8, 9, '#f8f5ed'); // white runner
        rect(g, 2, 11, 28, 2, '#7d4e29');
        // plates & mugs
        rect(g, 5, 4, 5, 4, '#ffffff'); rect(g, 6, 5, 3, 2, '#e9ecef');
        rect(g, 22, 4, 5, 4, '#ffffff'); rect(g, 23, 5, 3, 2, '#e9ecef');
        rect(g, 15, 5, 2, 2, '#e06c75');
        // legs
        rect(g, 3, 13, 3, 4, '#6b4125');
        rect(g, 26, 13, 3, 4, '#6b4125');
        break;
      }

      case 'coffee_maker': {
        // 16 x 18 (padTop 2)
        rect(g, 1, 4, 14, 13, O);
        rect(g, 2, 5, 12, 5, '#d7a876'); // wooden counter top
        rect(g, 2, 10, 12, 6, '#965f39'); // cabinet
        // brewer machine
        rect(g, 4, 0, 8, 8, O);
        rect(g, 5, 1, 6, 6, '#4a4e69');
        rect(g, 6, 4, 4, 3, '#3b251e'); // coffee pot
        px(g, 9, 2, '#ff595e'); // power LED
        break;
      }

      case 'bathtub': {
        // 32 x 20 (padTop 4)
        rect(g, 1, 2, 30, 17, O);
        rect(g, 2, 3, 28, 12, '#f8f9fa'); // rim
        rect(g, 4, 5, 24, 8, '#66d2e8'); // water
        rect(g, 5, 6, 22, 5, '#8ce5f5');
        rect(g, 2, 15, 28, 3, '#ced4da'); // tub body front
        rect(g, 26, 2, 3, 4, '#e9c46a'); // brass faucet
        if (inUse) {
          var bx = animStep === 0 ? 0 : 2;
          rect(g, 7 + bx, 6, 4, 3, '#ffffff');
          rect(g, 15 - bx, 7, 5, 3, '#ffffff');
          px(g, 11, 3 - (animStep === 0 ? 1 : 0), '#ffffff');
          px(g, 20, 2 + animStep, '#e0fbfc');
        }
        break;
      }

      case 'sink': {
        // 16 x 20 (padTop 4)
        rect(g, 3, 0, 10, 6, O);
        rect(g, 4, 1, 8, 4, '#a8dadc'); // wall mirror
        px(g, 5, 2, '#ffffff');
        rect(g, 1, 6, 14, 13, O);
        rect(g, 2, 7, 12, 5, '#f8f9fa'); // porcelain top
        rect(g, 4, 8, 8, 3, '#90e0ef'); // basin
        rect(g, 7, 6, 2, 2, '#adb5bd'); // faucet
        rect(g, 2, 12, 12, 6, '#965f39'); // vanity cabinet
        px(g, 6, 14, '#e9c46a'); px(g, 9, 14, '#e9c46a');
        break;
      }

      case 'computer_desk': {
        // 32 x 20 (padTop 4)
        rect(g, 1, 5, 30, 14, O);
        rect(g, 2, 6, 28, 7, '#b57b4e'); // desk top
        rect(g, 2, 13, 28, 2, '#8c5835');
        rect(g, 3, 15, 3, 4, '#6b4125');
        rect(g, 26, 15, 3, 4, '#6b4125');
        // monitor
        rect(g, 9, 0, 14, 9, O);
        rect(g, 10, 1, 12, 7, '#2b2d42');
        rect(g, 11, 2, 10, 5, '#1d3557');
        // animated code lines on screen
        if (animStep === 0) {
          rect(g, 12, 3, 5, 1, '#80ffdb');
          rect(g, 12, 5, 7, 1, '#ffd166');
        } else {
          rect(g, 12, 3, 7, 1, '#64dfdf');
          rect(g, 13, 5, 5, 1, '#ff758f');
        }
        rect(g, 14, 9, 4, 1, '#8d99ae'); // monitor stand
        rect(g, 11, 10, 8, 2, '#e9ecef'); // keyboard
        rect(g, 21, 10, 2, 2, '#adb5bd'); // mouse
        rect(g, 4, 8, 3, 3, '#e06c75'); // coffee mug
        break;
      }

      case 'easel': {
        // 16 x 22 (padTop 6)
        // A-frame legs
        rect(g, 3, 14, 2, 7, '#7a4f30');
        rect(g, 11, 14, 2, 7, '#7a4f30');
        rect(g, 7, 0, 2, 19, '#8c5835');
        // canvas
        rect(g, 2, 2, 12, 12, O);
        rect(g, 3, 3, 10, 10, '#fffdf7');
        // mini landscape painting
        rect(g, 4, 4, 8, 4, '#8ecae6');
        rect(g, 4, 8, 8, 4, '#52b788');
        px(g, 9, 5, '#ffca3a'); // sun
        px(g, 5, 7, '#2d6a4f'); px(g, 6, 6, '#2d6a4f'); // hill
        rect(g, 2, 13, 12, 2, '#a66d3f'); // ledge
        break;
      }

      case 'plant': {
        // 16 x 20 (padTop 4)
        // lush leaves
        rect(g, 3, 1, 10, 10, '#2d6a4f');
        rect(g, 2, 3, 5, 5, '#40916c');
        rect(g, 9, 2, 5, 6, '#52b788');
        rect(g, 5, 0, 6, 6, '#74c69d');
        px(g, 4, 4, '#95d5b2'); px(g, 11, 4, '#95d5b2');
        // terracotta pot
        rect(g, 4, 11, 8, 8, O);
        rect(g, 4, 11, 8, 2, '#d47451');
        rect(g, 5, 13, 6, 5, '#b85c3d');
        break;
      }

      case 'tree': {
        // 32 x 40 (padTop 8)
        // shadow
        rect(g, 6, 35, 20, 4, 'rgba(0,0,0,0.22)');
        // trunk
        rect(g, 12, 24, 8, 13, O);
        rect(g, 13, 24, 6, 12, '#6f4e37');
        rect(g, 14, 25, 2, 10, '#8b6347');
        // canopy outline & layers
        rect(g, 4, 4, 24, 22, '#1b4332');
        rect(g, 2, 8, 28, 14, '#1b4332');
        rect(g, 5, 5, 22, 20, '#2d6a4f');
        rect(g, 3, 9, 26, 12, '#2d6a4f');
        rect(g, 6, 5, 20, 14, '#40916c');
        rect(g, 8, 4, 14, 10, '#52b788');
        rect(g, 10, 5, 8, 5, '#74c69d');
        // tiny berries / blossoms
        px(g, 7, 13, '#ff758f'); px(g, 22, 11, '#ff758f'); px(g, 15, 8, '#ffd166');
        break;
      }

      case 'flowers': {
        // 16 x 16 (padTop 0)
        rect(g, 1, 4, 14, 11, '#4d8a3c');
        rect(g, 2, 6, 12, 8, '#5ea34a');
        // stems & blooms
        px(g, 4, 5, '#ff595e'); px(g, 3, 6, '#ff595e'); px(g, 5, 6, '#ff595e'); px(g, 4, 6, '#ffca3a');
        px(g, 11, 4, '#ffca3a'); px(g, 10, 5, '#ffca3a'); px(g, 12, 5, '#ffca3a'); px(g, 11, 5, '#fff3b0');
        px(g, 7, 9, '#c77dff'); px(g, 6, 10, '#c77dff'); px(g, 8, 10, '#c77dff'); px(g, 7, 10, '#ffffff');
        px(g, 12, 10, '#ff758f'); px(g, 11, 11, '#ff758f'); px(g, 12, 11, '#ffca3a');
        break;
      }

      case 'campfire': {
        // 16 x 16 (padTop 0)
        // stone ring
        rect(g, 2, 10, 12, 5, '#6c757d');
        rect(g, 3, 9, 3, 3, '#adb5bd');
        rect(g, 10, 9, 3, 3, '#adb5bd');
        rect(g, 5, 12, 6, 3, '#9aa2ab');
        // crossed logs
        rect(g, 4, 9, 8, 3, '#5c3a21');
        // flickering flame
        if (animStep === 0) {
          rect(g, 5, 5, 6, 5, '#ff6b35');
          rect(g, 6, 3, 4, 5, '#ffbe0b');
          rect(g, 7, 5, 2, 3, '#fff3b0');
          px(g, 5, 2, '#ffbe0b');
        } else {
          rect(g, 4, 6, 8, 4, '#ff595e');
          rect(g, 6, 4, 4, 5, '#ff9f1c');
          rect(g, 7, 2, 2, 4, '#fff3b0');
          px(g, 10, 2, '#ff6b35');
        }
        break;
      }

      case 'rug_cozy': {
        // 32 x 16 (padTop 0)
        rect(g, 2, 1, 28, 14, '#b85c4f');
        rect(g, 3, 2, 26, 12, '#d97b6c');
        rect(g, 5, 4, 22, 8, '#f2cc8f');
        rect(g, 7, 5, 18, 6, '#e07a5f');
        // cream diamond
        rect(g, 14, 6, 4, 4, '#f4f1de');
        // fringes left & right
        for (var fy = 2; fy <= 13; fy += 2) {
          px(g, 1, fy, '#f4f1de');
          px(g, 30, fy, '#f4f1de');
        }
        break;
      }

      case 'rug_round': {
        // 32 x 32 (padTop 0)
        rect(g, 6, 2, 20, 28, '#5c8374');
        rect(g, 2, 6, 28, 20, '#5c8374');
        rect(g, 4, 4, 24, 24, '#5c8374');
        rect(g, 6, 5, 20, 22, '#9ec8b9');
        rect(g, 5, 6, 22, 20, '#9ec8b9');
        rect(g, 9, 8, 14, 16, '#e6f2ed');
        rect(g, 8, 9, 16, 14, '#e6f2ed');
        rect(g, 12, 12, 8, 8, '#f2cc8f');
        break;
      }

      case 'bunk_bed': {
        // 16 x 40 (padTop 8)
        rect(g, 1, 0, 14, 39, O);
        // posts
        rect(g, 2, 1, 2, 37, '#7a4b29');
        rect(g, 12, 1, 2, 37, '#7a4b29');
        // top bunk frame & quilt
        rect(g, 2, 2, 12, 14, '#a66d3f');
        rect(g, 3, 3, 10, 4, '#fffdf7'); // top pillow
        rect(g, 3, 7, 10, 8, '#e07a5f'); // warm coral top quilt
        rect(g, 3, 7, 10, 2, '#f29e88');
        rect(g, 2, 14, 12, 2, '#8c5835'); // top rail
        // lower bunk (fits cleanly inside 32px footprint too!)
        rect(g, 2, 19, 12, 18, '#a66d3f');
        rect(g, 3, 20, 10, 4, '#fffdf7'); // bottom pillow
        rect(g, 3, 24, 10, 12, '#61afef'); // sky blue bottom quilt
        rect(g, 3, 24, 10, 2, '#98d1ff');
        rect(g, 2, 36, 12, 2, '#6e4226');
        // side ladder rungs on right
        rect(g, 11, 10, 3, 1, '#d4a373');
        rect(g, 11, 16, 3, 1, '#d4a373');
        rect(g, 11, 22, 3, 1, '#d4a373');
        rect(g, 11, 28, 3, 1, '#d4a373');
        break;
      }

      case 'vanity': {
        // 16 x 22 (padTop 6)
        // oval mirror
        rect(g, 3, 0, 10, 9, O);
        rect(g, 4, 1, 8, 7, '#f2d0a4'); // gilded frame
        rect(g, 5, 2, 6, 5, '#bde0fe'); // mirror glass
        px(g, 6, 3, '#ffffff'); px(g, 7, 2, '#ffffff');
        // desk & drawers
        rect(g, 1, 9, 14, 12, O);
        rect(g, 2, 10, 12, 3, '#f7e6d4'); // vanity top
        px(g, 4, 10, '#ff758f'); // lipstick/blush jar
        px(g, 11, 10, '#ffd166'); // perfume bottle
        rect(g, 2, 13, 12, 5, '#e8c2a6');
        rect(g, 3, 14, 4, 3, '#d9aa89'); px(g, 5, 15, '#f4c95d');
        rect(g, 9, 14, 4, 3, '#d9aa89'); px(g, 11, 15, '#f4c95d');
        // legs
        rect(g, 2, 18, 2, 3, '#a66d3f');
        rect(g, 12, 18, 2, 3, '#a66d3f');
        break;
      }

      case 'nightstand': {
        // 16 x 18 (padTop 2)
        rect(g, 2, 2, 12, 14, O);
        rect(g, 3, 3, 10, 3, '#c88e55'); // top
        rect(g, 3, 6, 10, 8, '#a66d3f'); // body
        rect(g, 4, 7, 8, 3, '#b87c4b'); // drawer
        px(g, 7, 8, '#f4c95d'); px(g, 8, 8, '#f4c95d');
        rect(g, 4, 11, 8, 2, '#7a4b29'); // lower cubby
        // little clock & book on top
        rect(g, 4, 1, 3, 3, '#e06c75'); px(g, 5, 2, '#fffdf7');
        rect(g, 9, 2, 3, 2, '#61afef');
        rect(g, 3, 14, 2, 2, '#6b4125');
        rect(g, 11, 14, 2, 2, '#6b4125');
        break;
      }

      case 'piano': {
        // 32 x 22 (padTop 6)
        rect(g, 1, 0, 30, 21, O);
        rect(g, 2, 1, 28, 9, '#5e3422'); // upright mahogany body
        rect(g, 3, 2, 26, 2, '#7d462e'); // top sheen
        // sheet music stand + music page
        rect(g, 11, 4, 10, 5, '#fdfaf0');
        px(g, 13, 6, '#3a2d28'); px(g, 16, 5, '#3a2d28'); px(g, 18, 7, '#3a2d28');
        // keyboard shelf
        rect(g, 2, 10, 28, 5, '#422316');
        rect(g, 4, 11, 24, 3, '#ffffff'); // white keys
        for (var pk = 5; pk < 27; pk += 3) {
          rect(g, pk, 11, 1, 2, '#241a18'); // black keys
        }
        if (inUse && animStep === 1) {
          px(g, 12, 12, '#ffd166');
          px(g, 19, 12, '#ffd166');
        }
        // lower cabinet & brass pedals
        rect(g, 3, 15, 26, 5, '#4f2b1b');
        rect(g, 14, 18, 4, 2, '#ffd166');
        break;
      }

      case 'arcade': {
        // 16 x 24 (padTop 8)
        rect(g, 2, 0, 12, 23, O);
        // marquee header
        rect(g, 3, 1, 10, 3, '#ff595e');
        rect(g, 4, 2, 8, 1, '#ffca3a');
        // CRT screen bezel
        rect(g, 3, 4, 10, 8, '#2b2d42');
        rect(g, 4, 5, 8, 6, '#141a29');
        if (animStep === 0) {
          rect(g, 5, 6, 2, 2, '#64dfdf');
          rect(g, 9, 8, 2, 2, '#ff758f');
          px(g, 7, 7, '#ffca3a');
        } else {
          rect(g, 6, 7, 2, 2, '#80ffdb');
          rect(g, 8, 6, 2, 2, '#ffbe0b');
          px(g, 5, 9, '#ff595e');
        }
        // control deck with joystick & buttons
        rect(g, 2, 12, 12, 3, '#4361ee');
        px(g, 4, 12, '#ff595e'); px(g, 5, 13, '#d9d9d9');
        px(g, 9, 13, '#ffca3a'); px(g, 11, 13, '#8ac926');
        // cabinet body + coin slot
        rect(g, 3, 15, 10, 7, '#3a0ca3');
        rect(g, 6, 17, 4, 3, '#242038');
        px(g, 7, 18, '#ff9f1c');
        break;
      }

      case 'cat_tree': {
        // 16 x 24 (padTop 8)
        // base platform
        rect(g, 1, 18, 14, 5, O);
        rect(g, 2, 19, 12, 3, '#d4a373');
        // sisal scratching posts
        rect(g, 4, 10, 3, 9, O);
        rect(g, 5, 11, 1, 7, '#e9c46a');
        rect(g, 10, 14, 3, 5, O);
        rect(g, 11, 15, 1, 3, '#e9c46a');
        // cozy perch
        rect(g, 2, 8, 11, 3, O);
        rect(g, 3, 9, 9, 1, '#faedcd');
        // cute animated pixel cat perched on top!
        var tailWag = animStep === 0 ? 0 : 1;
        rect(g, 4, 2, 7, 6, O);
        rect(g, 5, 3, 5, 4, '#f4a261'); // ginger cat body/head
        px(g, 5, 2, '#f4a261'); px(g, 9, 2, '#f4a261'); // ears
        px(g, 6, 4, '#241a18'); px(g, 8, 4, '#241a18'); // eyes
        px(g, 7, 5, '#ff9aa2'); // nose
        // wagging tail
        rect(g, 11, 5 - tailWag, 2, 2, '#e76f51');
        break;
      }

      case 'kitchen_counter': {
        // 16 x 20 (padTop 4)
        rect(g, 1, 3, 14, 16, O);
        rect(g, 2, 4, 12, 5, '#f5efe6'); // stone countertop
        rect(g, 2, 4, 12, 1, '#ffffff');
        // cutting board + fresh veggies
        rect(g, 4, 5, 6, 3, '#c88e55');
        px(g, 5, 6, '#e63946'); px(g, 7, 6, '#52b788'); px(g, 8, 6, '#ffbe0b');
        px(g, 11, 5, '#9d4edd'); // bowl
        // front cabinet doors
        rect(g, 2, 9, 12, 9, '#b57b4e');
        rect(g, 3, 10, 4, 7, '#c88e55');
        rect(g, 9, 10, 4, 7, '#c88e55');
        px(g, 6, 13, '#e9c46a'); px(g, 9, 13, '#e9c46a');
        break;
      }

      case 'cake_display': {
        // 32 x 22 (padTop 6)
        rect(g, 1, 0, 30, 21, O);
        // glass display case upper
        rect(g, 2, 1, 28, 12, isNight ? '#fff3d6' : '#dff5ff');
        rect(g, 3, 2, 26, 10, isNight ? '#ffe8b8' : '#eefaff');
        // glass shelf
        rect(g, 2, 7, 28, 1, '#8ecae6');
        // strawberry cake & pastries!
        rect(g, 5, 3, 6, 4, '#fffdf7'); rect(g, 5, 3, 6, 1, '#ff758f'); px(g, 7, 2, '#e63946');
        rect(g, 14, 4, 5, 3, '#e9c46a'); px(g, 16, 3, '#6b3e26');
        rect(g, 22, 3, 5, 4, '#f4a261'); px(g, 24, 2, '#ff758f');
        // bottom shelf treats
        rect(g, 6, 8, 5, 4, '#ffd6e0'); px(g, 8, 8, '#e63946');
        rect(g, 15, 9, 6, 3, '#8d5b4c'); rect(g, 16, 8, 4, 1, '#fffdf7');
        rect(g, 23, 8, 4, 4, '#95d5b2');
        // warm wood counter base
        rect(g, 2, 13, 28, 7, '#a66d3f');
        rect(g, 3, 14, 26, 5, '#bd834d');
        break;
      }

      case 'tea_table': {
        // 32 x 18 (padTop 2)
        // floor tatami cushions left & right
        rect(g, 2, 7, 6, 7, '#588157');
        rect(g, 24, 7, 6, 7, '#588157');
        // low japanese wood table
        rect(g, 6, 2, 20, 13, O);
        rect(g, 7, 3, 18, 8, '#b57b4e');
        rect(g, 8, 4, 16, 6, '#c88e55');
        rect(g, 7, 11, 18, 2, '#7a4b29');
        rect(g, 8, 13, 3, 2, '#5c371d');
        rect(g, 21, 13, 3, 2, '#5c371d');
        // ceramic teapot & two matcha cups
        rect(g, 14, 4, 4, 4, '#3d5a80'); px(g, 15, 3, '#293241');
        rect(g, 10, 6, 2, 2, '#95d5b2');
        rect(g, 20, 6, 2, 2, '#95d5b2');
        break;
      }

      case 'shower': {
        // 16 x 24 (padTop 8)
        rect(g, 1, 0, 14, 23, O);
        // tiled back wall
        rect(g, 2, 1, 12, 17, '#d8f3f8');
        rect(g, 2, 5, 12, 1, '#a8dce6');
        rect(g, 2, 10, 12, 1, '#a8dce6');
        // chrome showerhead
        rect(g, 7, 2, 2, 2, '#adb5bd');
        rect(g, 6, 4, 4, 1, '#ced4da');
        // water spray (animated when inUse)
        if (inUse) {
          var dropOff = animStep === 0 ? 0 : 1;
          px(g, 6, 6 + dropOff, '#48cae4'); px(g, 8, 7 - dropOff, '#90e0ef'); px(g, 9, 6 + dropOff, '#48cae4');
          px(g, 7, 11 + dropOff, '#90e0ef'); px(g, 9, 12 - dropOff, '#48cae4');
        } else {
          px(g, 7, 7, '#90e0ef'); px(g, 8, 10, '#90e0ef');
        }
        // glass enclosure highlight & white tray
        rect(g, 2, 1, 1, 17, '#ffffff');
        rect(g, 13, 1, 1, 17, '#8ecae6');
        rect(g, 2, 18, 12, 4, '#f8f9fa');
        rect(g, 3, 19, 10, 2, '#caf0f8');
        break;
      }

      case 'toilet': {
        // 16 x 20 (padTop 4)
        // tank
        rect(g, 3, 1, 10, 7, O);
        rect(g, 4, 2, 8, 5, '#f8f9fa');
        rect(g, 4, 2, 8, 1, '#ffffff');
        px(g, 10, 3, '#adb5bd'); // flush lever
        // bowl
        rect(g, 3, 8, 10, 10, O);
        rect(g, 4, 8, 8, 6, '#ffffff');
        rect(g, 5, 9, 6, 3, '#90e0ef'); // seat opening
        rect(g, 5, 14, 6, 4, '#dee2e6'); // pedestal
        break;
      }

      case 'streaming_desk': {
        // 32 x 22 (padTop 6)
        rect(g, 1, 7, 30, 14, O);
        rect(g, 2, 8, 28, 7, '#3d348b'); // sleek dark desk top
        rect(g, 2, 14, 28, 1, '#7678ed'); // RGB LED strip!
        rect(g, 3, 15, 3, 5, '#2b2d42');
        rect(g, 26, 15, 3, 5, '#2b2d42');
        // ring light & dual monitors
        rect(g, 4, 1, 10, 8, O);
        rect(g, 5, 2, 8, 6, '#1d3557');
        rect(g, 15, 2, 10, 7, O);
        rect(g, 16, 3, 8, 5, '#241b35');
        if (animStep === 0) {
          rect(g, 6, 3, 5, 2, '#ff758f');
          rect(g, 17, 4, 6, 1, '#80ffdb');
          rect(g, 17, 6, 4, 1, '#ffca3a');
        } else {
          rect(g, 6, 3, 6, 2, '#64dfdf');
          rect(g, 17, 4, 4, 1, '#ff758f');
          rect(g, 17, 6, 6, 1, '#80ffdb');
        }
        // studio mic + ring light glow dot
        rect(g, 26, 3, 3, 4, '#adb5bd');
        px(g, 27, 4, '#ff595e');
        rect(g, 10, 10, 9, 2, '#e9ecef'); // RGB keyboard
        px(g, 12, 10, '#64dfdf'); px(g, 15, 10, '#ff758f');
        break;
      }

      case 'craft_bench': {
        // 32 x 20 (padTop 4)
        rect(g, 1, 4, 30, 15, O);
        rect(g, 2, 5, 28, 7, '#c88e55'); // sturdy butcher block top
        rect(g, 3, 6, 26, 5, '#d7a16b');
        // hammer, saw, wood shavings, mini sculpture
        rect(g, 5, 7, 5, 2, '#8d99ae'); px(g, 5, 7, '#6b3e26');
        rect(g, 13, 6, 5, 4, '#a66d3f'); // half-carved craft piece
        px(g, 21, 8, '#ffca3a'); px(g, 23, 7, '#ff758f'); // paint pots
        rect(g, 2, 12, 28, 2, '#8c5835');
        // pegboard tools / legs
        rect(g, 3, 14, 3, 4, '#6b4125');
        rect(g, 26, 14, 3, 4, '#6b4125');
        rect(g, 8, 15, 16, 2, '#9b6738'); // lower shelf
        break;
      }

      case 'fountain': {
        // 32 x 40 (padTop 8)
        // stone octagonal basin
        rect(g, 2, 16, 28, 22, O);
        rect(g, 3, 17, 26, 18, '#adb5bd');
        rect(g, 5, 19, 22, 13, '#4ea8de'); // pool water
        rect(g, 6, 20, 20, 10, '#64dfdf');
        rect(g, 3, 35, 26, 2, '#6c757d');
        // center pedestal
        rect(g, 13, 10, 6, 16, O);
        rect(g, 14, 11, 4, 14, '#ced4da');
        rect(g, 10, 13, 12, 3, '#dee2e6'); // upper bowl
        // animated water spray & ripples!
        if (animStep === 0) {
          rect(g, 15, 2, 2, 9, '#caf0f8');
          px(g, 13, 4, '#ffffff'); px(g, 18, 4, '#ffffff');
          px(g, 11, 9, '#90e0ef'); px(g, 20, 9, '#90e0ef');
          rect(g, 9, 26, 14, 1, '#ffffff');
        } else {
          rect(g, 15, 4, 2, 7, '#90e0ef');
          px(g, 12, 6, '#caf0f8'); px(g, 19, 6, '#caf0f8');
          px(g, 10, 12, '#ffffff'); px(g, 21, 12, '#ffffff');
          rect(g, 11, 24, 10, 1, '#caf0f8');
        }
        break;
      }

      case 'park_bench': {
        // 32 x 20 (padTop 4)
        // cast iron armrests & legs
        rect(g, 2, 4, 28, 15, O);
        // wooden backrest slats
        rect(g, 4, 5, 24, 3, '#b57b4e');
        rect(g, 4, 9, 24, 2, '#a66d3f');
        // seat slats
        rect(g, 3, 12, 26, 4, '#c88e55');
        rect(g, 4, 12, 24, 1, '#dfa46b');
        // dark iron frame
        rect(g, 2, 6, 2, 12, '#343a40');
        rect(g, 28, 6, 2, 12, '#343a40');
        rect(g, 5, 16, 2, 3, '#343a40');
        rect(g, 25, 16, 2, 3, '#343a40');
        break;
      }

      case 'street_lamp': {
        // 16 x 24 (padTop 8)
        // cast-iron base & pole
        rect(g, 5, 19, 6, 4, O);
        rect(g, 6, 20, 4, 2, '#343a40');
        rect(g, 7, 9, 2, 11, '#2b2d42');
        // lantern housing
        rect(g, 4, 1, 8, 9, O);
        rect(g, 3, 2, 10, 1, '#343a40'); // cap
        if (isNight) {
          rect(g, 5, 3, 6, 6, '#ffe066');
          rect(g, 6, 4, 4, 4, '#fff9db');
        } else {
          rect(g, 5, 3, 6, 6, '#cce3de');
          rect(g, 6, 4, 4, 4, '#eaf4f4');
        }
        rect(g, 5, 9, 6, 1, '#495057');
        break;
      }

      case 'sakura_tree': {
        // 32 x 40 (padTop 8)
        rect(g, 6, 35, 20, 4, 'rgba(0,0,0,0.22)');
        // trunk
        rect(g, 12, 24, 8, 13, O);
        rect(g, 13, 24, 6, 12, '#6d4c41');
        rect(g, 14, 25, 2, 10, '#8d6e63');
        // lush sakura pink canopy
        rect(g, 4, 4, 24, 22, '#9d4d6d');
        rect(g, 2, 8, 28, 14, '#9d4d6d');
        rect(g, 5, 5, 22, 20, '#f48fb1');
        rect(g, 3, 9, 26, 12, '#f48fb1');
        rect(g, 6, 5, 20, 14, '#f8bbd0');
        rect(g, 8, 4, 14, 10, '#fce4ec');
        // blossom highlights
        px(g, 7, 12, '#ffffff'); px(g, 21, 9, '#ffffff'); px(g, 14, 7, '#ffffff');
        // gentle drifting petals (animated)
        if (animStep === 0) {
          px(g, 4, 28, '#ffc2d1'); px(g, 25, 25, '#ffb3c6'); px(g, 10, 32, '#ffe5ec');
        } else {
          px(g, 6, 31, '#ffc2d1'); px(g, 27, 29, '#ffb3c6'); px(g, 19, 34, '#ffe5ec');
        }
        break;
      }

      case 'hammock': {
        // 32 x 20 (padTop 4)
        // wooden stand posts
        rect(g, 2, 4, 4, 15, O);
        rect(g, 3, 5, 2, 13, '#7a4b29');
        rect(g, 26, 4, 4, 15, O);
        rect(g, 27, 5, 2, 13, '#7a4b29');
        // ropes
        rect(g, 5, 6, 3, 1, '#e9d8a6');
        rect(g, 24, 6, 3, 1, '#e9d8a6');
        // slung striped canvas hammock
        rect(g, 6, 7, 20, 8, O);
        rect(g, 7, 8, 18, 6, '#f4a261');
        rect(g, 9, 9, 14, 4, '#e9c46a');
        rect(g, 12, 9, 8, 4, '#2a9d8f');
        // cozy pillow on left
        rect(g, 8, 7, 4, 3, '#fffdf7');
        break;
      }

      case 'stone_rock': {
        // 16 x 18 (padTop 2)
        rect(g, 2, 14, 12, 3, 'rgba(0,0,0,0.22)'); // ground shadow
        rect(g, 2, 4, 12, 11, O);
        rect(g, 4, 2, 8, 13, O);
        rect(g, 1, 7, 14, 7, O);
        // granite layers
        rect(g, 3, 5, 10, 9, '#7d8590');
        rect(g, 5, 3, 6, 11, '#8d96a2');
        rect(g, 2, 8, 12, 5, '#6e7681');
        // sunlit bevel highlights
        rect(g, 5, 3, 5, 2, '#aeb7c2');
        rect(g, 3, 5, 4, 3, '#9da6b2');
        px(g, 6, 4, '#cdd5df'); px(g, 7, 4, '#cdd5df');
        // dark crack & moss tufts
        rect(g, 8, 8, 3, 1, '#4c535d');
        px(g, 10, 9, '#4c535d');
        rect(g, 3, 12, 3, 2, '#52b788');
        px(g, 4, 11, '#74c69d');
        break;
      }

      case 'iron_ore': {
        // 16 x 20 (padTop 4)
        rect(g, 2, 16, 12, 3, 'rgba(0,0,0,0.24)');
        rect(g, 2, 5, 12, 12, O);
        rect(g, 4, 3, 8, 14, O);
        rect(g, 1, 8, 14, 8, O);
        // dark slate-iron outcrop
        rect(g, 3, 6, 10, 10, '#495057');
        rect(g, 5, 4, 6, 12, '#5c646d');
        rect(g, 2, 9, 12, 6, '#3b4148');
        rect(g, 5, 4, 4, 2, '#747d88');
        // glinting blue crystal clusters & warm amber ore flecks
        rect(g, 4, 6, 3, 4, '#00b4d8');
        rect(g, 5, 5, 2, 3, '#48cae4');
        px(g, 5, 5, animStep === 0 ? '#ffffff' : '#90e0ef');
        rect(g, 10, 8, 3, 4, '#0096c7');
        px(g, 11, 8, '#90e0ef');
        px(g, 12, 9, animStep === 1 ? '#ffffff' : '#48cae4');
        // amber gold/copper flecks
        rect(g, 7, 11, 2, 2, '#f4a261');
        px(g, 8, 11, '#ffd166');
        px(g, 4, 12, '#ffb703');
        px(g, 10, 5, animStep === 0 ? '#ffd166' : '#f4a261');
        break;
      }

      case 'guard_turret': {
        // 16 x 24 (padTop 8)
        rect(g, 2, 20, 12, 3, 'rgba(0,0,0,0.25)');
        // stone foundation plinth
        rect(g, 2, 16, 12, 6, O);
        rect(g, 3, 17, 10, 4, '#7d8590');
        rect(g, 3, 17, 4, 2, '#9da6b2');
        rect(g, 8, 19, 5, 2, '#616872');
        // timber watchtower body
        rect(g, 3, 7, 10, 10, O);
        rect(g, 4, 8, 8, 8, '#8c5835');
        rect(g, 5, 8, 2, 8, '#a66d3f');
        rect(g, 9, 8, 2, 8, '#734528');
        // cross-brace
        px(g, 6, 10, '#5e371f'); px(g, 9, 10, '#5e371f');
        px(g, 7, 11, '#5e371f'); px(g, 8, 11, '#5e371f');
        px(g, 6, 12, '#5e371f'); px(g, 9, 12, '#5e371f');
        // battlements top platform
        rect(g, 1, 2, 14, 6, O);
        rect(g, 2, 4, 12, 3, '#b57b4e');
        rect(g, 2, 2, 3, 2, '#c88e55'); // left merlon
        rect(g, 6, 2, 4, 2, '#c88e55'); // center merlon
        rect(g, 11, 2, 3, 2, '#c88e55'); // right merlon
        // mounted crossbow / arrow quiver accent on top
        rect(g, 5, 1, 6, 1, '#495057');
        rect(g, 7, 0, 2, 3, '#ced4da');
        px(g, 7, 0, '#ffca3a');
        // warm lantern hanging on front-right
        rect(g, 10, 10, 3, 4, O);
        if (isNight) {
          rect(g, 11, 11, 1, 2, animStep === 0 ? '#fff3b0' : '#ffd166');
        } else {
          rect(g, 11, 11, 1, 2, '#ffb703');
        }
        break;
      }

      case 'water_well': {
        // 16 x 24 (padTop 8)
        rect(g, 2, 20, 12, 3, 'rgba(0,0,0,0.24)');
        // circular stone well base
        rect(g, 2, 12, 12, 10, O);
        rect(g, 3, 13, 10, 8, '#8d96a2');
        rect(g, 4, 13, 8, 3, '#38bdf8'); // shimmering water inside
        rect(g, 5, 14, 5, 1, animStep === 0 ? '#bae6fd' : '#7dd3fc');
        // stone masonry lip & bricks
        rect(g, 3, 16, 10, 5, '#7d8590');
        rect(g, 3, 16, 10, 1, '#aeb7c2');
        rect(g, 4, 18, 3, 2, '#9da6b2');
        rect(g, 9, 17, 3, 2, '#9da6b2');
        rect(g, 6, 19, 3, 2, '#6c757d');
        // timber roof posts
        rect(g, 3, 6, 2, 8, O);
        rect(g, 11, 6, 2, 8, O);
        rect(g, 3, 6, 1, 7, '#8c5835');
        rect(g, 12, 6, 1, 7, '#8c5835');
        // rope & wooden bucket
        rect(g, 7, 6, 1, 4, '#d4a373');
        rect(g, 6, 9, 4, 3, O);
        rect(g, 7, 10, 2, 2, '#b57b4e');
        // pitched wooden shingle roof
        rect(g, 1, 3, 14, 4, O);
        rect(g, 3, 1, 10, 3, O);
        rect(g, 2, 4, 12, 2, '#8c5835');
        rect(g, 4, 2, 8, 2, '#a66d3f');
        rect(g, 5, 1, 6, 1, '#c88e55');
        break;
      }

      case 'berry_bush': {
        // 16 x 20 (padTop 4)
        var charged = (hasCharges === undefined) ? true : !!hasCharges;
        rect(g, 2, 16, 12, 3, 'rgba(0,0,0,0.22)');
        rect(g, 2, 5, 12, 12, '#1b4332');
        rect(g, 1, 7, 14, 9, '#1b4332');
        rect(g, 4, 3, 8, 13, '#2d6a4f');
        rect(g, 2, 7, 12, 8, '#2d6a4f');
        rect(g, 3, 5, 10, 8, '#40916c');
        rect(g, 5, 4, 6, 5, '#52b788');
        if (charged) {
          // plump berries
          rect(g, 4, 6, 2, 2, '#e11d48'); px(g, 4, 6, '#fda4af');
          rect(g, 9, 5, 2, 2, '#7e22ce'); px(g, 9, 5, '#d8b4fe');
          rect(g, 11, 9, 2, 2, '#e11d48'); px(g, 11, 9, '#fda4af');
          rect(g, 6, 11, 2, 2, '#be123c'); px(g, 6, 11, '#fda4af');
          rect(g, 3, 11, 2, 2, '#7e22ce');
        } else {
          px(g, 5, 8, '#74c69d'); px(g, 10, 9, '#74c69d');
        }
        break;
      }

      case 'mushroom_patch': {
        // 16 x 18 (padTop 2)
        var hasShrooms = (hasCharges === undefined) ? true : !!hasCharges;
        rect(g, 2, 14, 12, 3, 'rgba(0,0,0,0.2)');
        rect(g, 2, 11, 12, 4, '#365314');
        rect(g, 3, 10, 10, 4, '#4d7c0f');
        if (hasShrooms) {
          // large left mushroom
          rect(g, 3, 7, 3, 5, O);
          rect(g, 4, 8, 1, 3, '#f5ebe0');
          rect(g, 1, 4, 7, 4, O);
          rect(g, 2, 5, 5, 2, '#dc2626');
          px(g, 3, 5, '#fef3c7'); px(g, 5, 6, '#fef3c7');
          // right mushroom
          rect(g, 9, 8, 3, 5, O);
          rect(g, 10, 9, 1, 3, '#f5ebe0');
          rect(g, 8, 5, 6, 4, O);
          rect(g, 9, 6, 4, 2, '#ea580c');
          px(g, 10, 6, '#fef3c7'); px(g, 12, 7, '#fef3c7');
        } else {
          // tiny sprouts when depleted
          px(g, 5, 10, '#84cc16'); px(g, 5, 9, '#bef264');
          px(g, 10, 10, '#84cc16'); px(g, 11, 9, '#bef264');
        }
        break;
      }

      case 'cactus': {
        // 16 x 22 (padTop 6)
        var hasFruit = (hasCharges === undefined) ? true : !!hasCharges;
        rect(g, 3, 18, 10, 3, 'rgba(0,0,0,0.22)');
        // main saguaro trunk
        rect(g, 5, 2, 6, 18, O);
        rect(g, 6, 3, 4, 16, '#2d6a4f');
        rect(g, 7, 3, 2, 16, '#40916c');
        // left & right arms
        rect(g, 1, 7, 5, 5, O);
        rect(g, 2, 8, 4, 3, '#40916c');
        rect(g, 2, 6, 3, 4, '#52b788');
        rect(g, 10, 9, 5, 5, O);
        rect(g, 10, 10, 4, 3, '#40916c');
        rect(g, 11, 8, 3, 4, '#52b788');
        // tiny spines
        px(g, 5, 6, '#d9ed92'); px(g, 10, 5, '#d9ed92'); px(g, 5, 14, '#d9ed92');
        if (hasFruit) {
          // bright prickly-pear fruits
          rect(g, 7, 1, 2, 2, '#ec4899'); px(g, 7, 1, '#fbcfe8');
          rect(g, 2, 4, 2, 2, '#f43f5e'); px(g, 2, 4, '#fde047');
          rect(g, 12, 6, 2, 2, '#ec4899'); px(g, 12, 6, '#fbcfe8');
        }
        break;
      }

      default: {
        rect(g, 2, 2, fw - 4, fh - 4, '#c88e55');
        break;
      }
    }

    return { canvas: obj.canvas, padTop: padTop };
  }

  function getFurnitureSprite(typeId, rot, animStep, isNight, inUse, hasCharges) {
    var spec = FURNITURE_MAP[typeId] || { w: 1, h: 1, rotatable: false };
    rot = spec.rotatable ? ((rot || 0) & 3) : 0;
    var animKey = (typeId === 'tv' || typeId === 'computer_desk' || typeId === 'fireplace' || typeId === 'campfire' || typeId === 'arcade' || typeId === 'cat_tree' || typeId === 'streaming_desk' || typeId === 'fountain' || typeId === 'sakura_tree' || typeId === 'iron_ore' || typeId === 'guard_turret' || typeId === 'water_well' || (inUse && (typeId === 'bathtub' || typeId === 'stove' || typeId === 'guitar' || typeId === 'piano' || typeId === 'shower'))) ? animStep : 0;
    var nightKey = ((typeId === 'lamp' || typeId === 'street_lamp' || typeId === 'cake_display' || typeId === 'guard_turret') && isNight) ? 1 : 0;
    var useKey = inUse ? 1 : 0;
    var chargeKey = (typeId === 'berry_bush' || typeId === 'mushroom_patch' || typeId === 'cactus') ? ((hasCharges === undefined || hasCharges) ? 1 : 0) : 1;
    var key = 'furn:' + typeId + ':' + rot + ':' + animKey + ':' + nightKey + ':' + useKey + ':' + chargeKey;
    if (cache[key]) return cache[key];

    var base = buildFurnitureSprite(typeId, key, isNight, animKey, inUse, chargeKey === 1);
    var resCanvas = base.canvas;
    var padTop = base.padTop;

    if (rot !== 0) {
      if (spec.w === 1 && spec.h === 1) {
        if (rot % 2 === 1 || rot === 2) {
          resCanvas = rotateCanvasInt(base.canvas, 2);
        }
      } else if (rot === 2) {
        resCanvas = rotateCanvasInt(base.canvas, 2);
      } else {
        // For multi-tile items (2x1, 1x2, 2x2): crop exact footprint from bottom so 90/270 deg rotation maps (w*16, h*16) -> (h*16, w*16) cleanly
        var fpW = spec.w * 16;
        var fpH = spec.h * 16;
        var cropped = makeCanvas(fpW, fpH);
        cropped.ctx.drawImage(base.canvas, 0, padTop, fpW, fpH, 0, 0, fpW, fpH);
        resCanvas = rotateCanvasInt(cropped.canvas, rot);
        padTop = 0;
      }
    }

    var entry = { canvas: resCanvas, padTop: padTop };
    cache[key] = entry;
    return entry;
  }

  function drawFurniture(ctx, item, animFrame, isNight) {
    if (!item) return;
    var typeId = item.typeId || item.id;
    var spec = FURNITURE_MAP[typeId];
    if (!spec) return;

    var animStep = Math.floor((animFrame || 0) / 14) % 2;
    var hasCharges = item.charges === undefined ? true : item.charges > 0;
    var sprite = getFurnitureSprite(typeId, item.rot || 0, animStep, !!isNight, !!item.inUseBy, hasCharges);
    var gx = (item.x !== undefined ? item.x : item.gx) | 0;
    var gy = (item.y !== undefined ? item.y : item.gy) | 0;
    var pxX = gx * TILE;
    var pxY = gy * TILE - sprite.padTop;
    ctx.drawImage(sprite.canvas, pxX, pxY);
  }

  // --- Characters (16x24 around ch.px, ch.py) ---
  function drawPixelHpBar(ctx, cx, barY, hp, maxHp, width, isEnemy, isBoss) {
    var w = width || 14;
    var ratio = maxHp > 0 ? Math.max(0, Math.min(1, (hp || 0) / maxHp)) : 0;
    var bx = Math.round(cx - w / 2);
    var by = Math.round(barY);
    // Crisp 1px pixel frame
    ctx.fillStyle = isBoss ? '#fbbf24' : '#1b1417';
    ctx.fillRect(bx - 1, by - 1, w + 2, 4);
    if (isBoss) {
      ctx.fillStyle = '#1b1417';
      ctx.fillRect(bx, by - 1, w, 4);
    }
    ctx.fillStyle = '#2b2025';
    ctx.fillRect(bx, by, w, 2);
    var fillW = Math.round(w * ratio);
    if (fillW > 0) {
      if (isEnemy) {
        ctx.fillStyle = isBoss ? '#f97316' : '#ef4444';
        ctx.fillRect(bx, by, fillW, 2);
        ctx.fillStyle = isBoss ? '#fde047' : '#fca5a5';
        ctx.fillRect(bx, by, fillW, 1);
      } else {
        ctx.fillStyle = ratio > 0.5 ? '#22c55e' : (ratio > 0.25 ? '#eab308' : '#ef4444');
        ctx.fillRect(bx, by, fillW, 2);
        ctx.fillStyle = ratio > 0.5 ? '#86efac' : (ratio > 0.25 ? '#fef08a' : '#fca5a5');
        ctx.fillRect(bx, by, fillW, 1);
      }
    }
  }

  function drawCharacterWeapon(ctx, weaponId, ox, bodyY, dir, swing, muzzleFlash) {
    if (!weaponId) return;
    var O = '#241a18';
    var recipe = CRAFT_RECIPE_MAP[weaponId];

    // Ranged Guns
    if (recipe && recipe.weaponType === 'gun') {
      var gx = dir === 'left' ? ox - 4 : (dir === 'right' ? ox + 12 : ox + 11);
      var gy = bodyY + 1 + (swing ? -1 : 0);
      var isPlasma = weaponId === 'plasma_rifle';
      var isShotgun = weaponId === 'pixel_shotgun';
      var barrelW = isPlasma ? 7 : (isShotgun ? 6 : 4);
      var bodyCol = isPlasma ? '#4c1d95' : (isShotgun ? '#6b3e26' : '#374151');
      var barrelCol = isPlasma ? '#06b6d4' : '#9ca3af';
      var barrelHi = isPlasma ? '#a5f3fc' : '#e5e7eb';

      if (dir === 'left') {
        gx = ox + 3 - barrelW;
        ctx.fillStyle = O;
        ctx.fillRect(gx - 1, gy - 1, barrelW + 3, 4);
        ctx.fillStyle = barrelCol;
        ctx.fillRect(gx, gy, barrelW, 2);
        ctx.fillStyle = barrelHi;
        ctx.fillRect(gx, gy, barrelW - 1, 1);
        ctx.fillStyle = bodyCol;
        ctx.fillRect(gx + barrelW - 1, gy + 1, 2, 2);
        if (muzzleFlash) {
          ctx.fillStyle = isPlasma ? '#67e8f9' : '#fb923c';
          ctx.fillRect(gx - 3, gy - 1, 3, 3);
          ctx.fillStyle = isPlasma ? '#ffffff' : '#fef08a';
          ctx.fillRect(gx - 2, gy, 2, 1);
        }
      } else if (dir === 'up') {
        ctx.fillStyle = O;
        ctx.fillRect(ox + 12, gy - 4, 3, 6);
        ctx.fillStyle = barrelCol;
        ctx.fillRect(ox + 13, gy - 3, 1, 4);
        if (muzzleFlash) {
          ctx.fillStyle = isPlasma ? '#67e8f9' : '#fb923c';
          ctx.fillRect(ox + 12, gy - 6, 3, 2);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ox + 13, gy - 5, 1, 1);
        }
      } else {
        ctx.fillStyle = O;
        ctx.fillRect(gx - 1, gy - 1, barrelW + 3, 4);
        ctx.fillStyle = bodyCol;
        ctx.fillRect(gx, gy + 1, 2, 2);
        ctx.fillStyle = barrelCol;
        ctx.fillRect(gx + 1, gy, barrelW, 2);
        ctx.fillStyle = barrelHi;
        ctx.fillRect(gx + 2, gy, barrelW - 1, 1);
        if (muzzleFlash) {
          var fx = gx + barrelW + 1;
          ctx.fillStyle = isPlasma ? '#67e8f9' : '#fb923c';
          ctx.fillRect(fx, gy - 1, 3, 3);
          ctx.fillStyle = isPlasma ? '#ffffff' : '#fef08a';
          ctx.fillRect(fx, gy, 2, 1);
        }
      }
      return;
    }

    var wx = dir === 'left' ? ox - 2 : (dir === 'right' ? ox + 13 : ox + 13);
    var wy = bodyY + (swing ? 2 : -1);
    if (dir === 'up') {
      wx = ox + 13;
    }

    if (weaponId === 'wood_sword') {
      // Wooden sword & hand-axe look
      ctx.fillStyle = O;
      ctx.fillRect(wx, wy - 4, 3, 7);
      ctx.fillStyle = '#c88e55';
      ctx.fillRect(wx + 1, wy - 3, 1, 4);
      ctx.fillStyle = '#e6b885';
      ctx.fillRect(wx + 1, wy - 3, 1, 2);
      ctx.fillStyle = '#6b3e26';
      ctx.fillRect(wx + 1, wy + 1, 1, 2);
    } else if (weaponId === 'stone_axe') {
      ctx.fillStyle = O;
      ctx.fillRect(wx, wy - 4, 4, 8);
      ctx.fillStyle = '#6b3e26';
      ctx.fillRect(wx + 1, wy - 2, 1, 5);
      ctx.fillStyle = '#9aa2ab';
      ctx.fillRect(wx + (dir === 'left' ? 0 : 2), wy - 3, 2, 3);
      ctx.fillStyle = '#dce2ea';
      ctx.fillRect(wx + (dir === 'left' ? 0 : 3), wy - 3, 1, 2);
    } else if (weaponId === 'iron_blade') {
      ctx.fillStyle = O;
      ctx.fillRect(wx, wy - 6, 3, 9);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(wx + 1, wy - 5, 1, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(wx + 1, wy - 5, 1, 2);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(wx, wy, 3, 1);
      ctx.fillStyle = '#495057';
      ctx.fillRect(wx + 1, wy + 1, 1, 2);
    } else if (weaponId === 'star_hammer') {
      ctx.fillStyle = O;
      ctx.fillRect(wx - 1, wy - 5, 5, 9);
      ctx.fillStyle = '#7a4b29';
      ctx.fillRect(wx + 1, wy - 1, 1, 4);
      ctx.fillStyle = '#7f5af0';
      ctx.fillRect(wx, wy - 4, 3, 3);
      ctx.fillStyle = '#48cae4';
      ctx.fillRect(wx, wy - 4, 2, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(wx, wy - 4, 1, 1);
    } else {
      ctx.fillStyle = O;
      ctx.fillRect(wx, wy - 4, 3, 7);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(wx + 1, wy - 3, 1, 4);
    }
  }

  function drawCharacter(ctx, ch, animFrame) {
    if (!ch) return;
    var app = ch.appearance || {};
    var skin = app.skin || APPEARANCE_OPTIONS.skins[0];
    var skinShade = shadeHex(skin, -24);
    var hairStyle = app.hairStyle || '短发';
    var hairColor = app.hairColor || '#2d232e';
    var hairHi = shadeHex(hairColor, 26);
    var hairShade = shadeHex(hairColor, -22);
    var outfitStyle = app.outfitStyle || 'tshirt';
    var shirt = app.shirtColor || '#e06c75';
    var shirtShade = shadeHex(shirt, -26);
    var shirtHi = shadeHex(shirt, 26);
    var pants = app.pantsColor || '#3b4252';
    var shoes = app.shoesColor || '#2d2a32';
    var hat = app.hat || 'none';
    var accessory = app.accessory || 'none';
    var dir = ch.dir || 'down';
    var pose = ch.pose || 'idle';
    var showHpBar = (ch.hp !== undefined && ch.maxHp && ch.hp < ch.maxHp) || !!ch.inCombat;

    var cx = Math.round(ch.px || 0);
    var cy = Math.round(ch.py || 0);
    var walkStep = 0;
    if (pose === 'walk') {
      var s = Math.sin(ch.walkPhase || 0);
      if (s > 0.35) walkStep = 1;
      else if (s < -0.35) walkStep = -1;
    }
    var idleBob = (pose === 'idle' && (Math.floor((animFrame || 0) / 28) % 2 === 1)) ? 1 : 0;
    var fightBob = (pose === 'fight' && (Math.floor((animFrame || 0) / 9) % 2 === 1)) ? 1 : 0;
    var sitDrop = (pose === 'sit' || pose === 'work') ? 2 : 0;
    var workTap = ((pose === 'work' || pose === 'fight') && (Math.floor((animFrame || 0) / 10) % 2 === 1)) ? 1 : 0;
    var blinking = (ch.blinkTimer !== undefined && ch.blinkTimer <= 0 && ch.blinkTimer > -0.16);

    var O = '#241a18';
    var ox = cx - 8;
    var oy = cy - 19;

    // KO / Dizzy pose: slumped sitting on ground with spinning pixel stars
    if (ch.koTimer > 0) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
      ctx.fillRect(cx - 6, cy + 2, 12, 3);
      var kHeadY = oy + 5;
      var kBodyY = kHeadY + 9;
      // Sitting legs splayed
      ctx.fillStyle = O;
      ctx.fillRect(ox + 2, kBodyY + 4, 12, 4);
      ctx.fillStyle = pants;
      ctx.fillRect(ox + 3, kBodyY + 5, 4, 2);
      ctx.fillRect(ox + 9, kBodyY + 5, 4, 2);
      ctx.fillStyle = shoes;
      ctx.fillRect(ox + 2, kBodyY + 5, 2, 2);
      ctx.fillRect(ox + 12, kBodyY + 5, 2, 2);
      // Slumped torso
      ctx.fillStyle = O;
      ctx.fillRect(ox + 3, kBodyY, 10, 6);
      ctx.fillStyle = shirt;
      ctx.fillRect(ox + 4, kBodyY + 1, 8, 4);
      // Head tilted slightly
      ctx.fillStyle = O;
      ctx.fillRect(ox + 3, kHeadY, 10, 10);
      ctx.fillStyle = skin;
      ctx.fillRect(ox + 4, kHeadY + 1, 8, 8);
      ctx.fillStyle = hairColor;
      ctx.fillRect(ox + 4, kHeadY + 1, 8, 3);
      // Dizzy X eyes
      ctx.fillStyle = O;
      ctx.fillRect(ox + 5, kHeadY + 5, 2, 1);
      ctx.fillRect(ox + 6, kHeadY + 6, 1, 1);
      ctx.fillRect(ox + 9, kHeadY + 5, 2, 1);
      ctx.fillRect(ox + 9, kHeadY + 6, 1, 1);
      // Spinning pixel stars above head
      var starPhase = Math.floor((animFrame || 0) / 8) % 4;
      var sx1 = cx - 5 + (starPhase === 0 ? 0 : starPhase === 1 ? 3 : starPhase === 2 ? 7 : 4);
      var sy1 = kHeadY - 4 + (starPhase % 2 === 0 ? 0 : 1);
      var sx2 = cx + 4 - (starPhase === 0 ? 0 : starPhase === 1 ? 3 : starPhase === 2 ? 7 : 4);
      var sy2 = kHeadY - 3 + (starPhase % 2 === 1 ? 0 : 1);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(sx1, sy1, 2, 2);
      ctx.fillRect(sx2, sy2, 2, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx1, sy1, 1, 1);
      ctx.fillRect(sx2, sy2, 1, 1);
      if (showHpBar) {
        drawPixelHpBar(ctx, cx, kHeadY - 8, ch.hp, ch.maxHp, 14, false, false);
      }
      return;
    }

    // Sleep pose: tucked horizontally
    if (pose === 'sleep') {
      var sx = ox;
      var sy = cy - 10;
      ctx.fillStyle = O;
      ctx.fillRect(sx + 1, sy + 2, 14, 10);
      ctx.fillStyle = skin;
      ctx.fillRect(sx + 3, sy + 3, 5, 7);
      ctx.fillStyle = hairColor;
      ctx.fillRect(sx + 2, sy + 3, 3, 7);
      ctx.fillRect(sx + 3, sy + 2, 4, 2);
      ctx.fillStyle = O;
      ctx.fillRect(sx + 5, sy + 6, 2, 1);
      ctx.fillStyle = shirt;
      ctx.fillRect(sx + 8, sy + 3, 6, 8);
      ctx.fillStyle = shirtShade;
      ctx.fillRect(sx + 8, sy + 9, 6, 2);
      if (showHpBar) {
        drawPixelHpBar(ctx, cx, sy - 3, ch.hp, ch.maxHp, 14, false, false);
      }
      return;
    }

    // Soft ground shadow
    if (pose !== 'bath') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
      ctx.fillRect(cx - 5, cy + 3, 10, 3);
    }

    // Bath pose: chest-up + bubbles
    if (pose === 'bath') {
      var by = oy + 4;
      ctx.fillStyle = O;
      ctx.fillRect(ox + 3, by, 10, 10);
      ctx.fillStyle = skin;
      ctx.fillRect(ox + 4, by + 2, 8, 7);
      ctx.fillStyle = hairColor;
      ctx.fillRect(ox + 4, by + 1, 8, 3);
      ctx.fillStyle = '#ff9aa2';
      ctx.fillRect(ox + 4, by + 6, 1, 1);
      ctx.fillRect(ox + 11, by + 6, 1, 1);
      ctx.fillStyle = O;
      if (blinking) {
        ctx.fillRect(ox + 5, by + 6, 2, 1);
        ctx.fillRect(ox + 9, by + 6, 2, 1);
      } else {
        ctx.fillRect(ox + 5, by + 5, 1, 2);
        ctx.fillRect(ox + 10, by + 5, 1, 2);
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + 2, by + 10, 12, 3);
      ctx.fillStyle = '#d0f4f7';
      ctx.fillRect(ox + 3, by + 12, 10, 1);
      if (showHpBar) {
        drawPixelHpBar(ctx, cx, by - 5, ch.hp, ch.maxHp, 14, false, false);
      }
      return;
    }

    var headY = oy + idleBob + sitDrop + fightBob;
    var bodyY = headY + 10;

    // Back hair layer behind torso for long hair
    if (hairStyle === '长直发' && dir !== 'up') {
      ctx.fillStyle = O;
      ctx.fillRect(ox + 2, headY + 3, 2, 10);
      ctx.fillRect(ox + 12, headY + 3, 2, 10);
      ctx.fillStyle = hairShade;
      if (dir === 'left') {
        ctx.fillRect(ox + 11, headY + 4, 3, 9);
      } else if (dir === 'right') {
        ctx.fillRect(ox + 2, headY + 4, 3, 9);
      } else {
        ctx.fillRect(ox + 2, headY + 4, 2, 8);
        ctx.fillRect(ox + 12, headY + 4, 2, 8);
      }
    }

    // Legs & Shoes (unless sitting)
    if (pose === 'sit' || pose === 'work') {
      ctx.fillStyle = O;
      ctx.fillRect(ox + 4, bodyY + 5, 8, 4);
      ctx.fillStyle = outfitStyle === 'dress' ? skin : pants;
      ctx.fillRect(ox + 5, bodyY + 5, 6, 3);
      ctx.fillStyle = shoes;
      ctx.fillRect(ox + 5, bodyY + 7, 2, 1);
      ctx.fillRect(ox + 9, bodyY + 7, 2, 1);
    } else {
      var lOff = walkStep === 1 ? -1 : (walkStep === -1 ? 1 : 0);
      var rOff = -lOff;
      var legFill = outfitStyle === 'dress' ? skin : pants;
      // Left leg
      ctx.fillStyle = O;
      ctx.fillRect(ox + 4, bodyY + 5 + lOff, 4, 6);
      ctx.fillStyle = legFill;
      ctx.fillRect(ox + 5, bodyY + 5 + lOff, 2, 4);
      ctx.fillStyle = shoes;
      ctx.fillRect(ox + 5, bodyY + 9 + lOff, 2, 1);
      // Right leg
      ctx.fillStyle = O;
      ctx.fillRect(ox + 8, bodyY + 5 + rOff, 4, 6);
      ctx.fillStyle = legFill;
      ctx.fillRect(ox + 9, bodyY + 5 + rOff, 2, 4);
      ctx.fillStyle = shoes;
      ctx.fillRect(ox + 9, bodyY + 9 + rOff, 2, 1);
    }

    // Torso (Outfit Styles) & Arms
    ctx.fillStyle = O;
    ctx.fillRect(ox + 3, bodyY, 10, 7);
    ctx.fillStyle = shirt;
    ctx.fillRect(ox + 4, bodyY + 1, 8, 5);
    ctx.fillStyle = shirtShade;
    ctx.fillRect(ox + 4, bodyY + 5, 8, 1);

    if (outfitStyle === 'hoodie') {
      // Cozy hoodie pocket + hood collar + drawstrings
      ctx.fillStyle = shirtShade;
      ctx.fillRect(ox + 5, bodyY + 3, 6, 3);
      if (dir === 'up') {
        ctx.fillStyle = shirtHi;
        ctx.fillRect(ox + 5, bodyY + 1, 6, 2);
      } else {
        ctx.fillStyle = '#f8f9fa';
        ctx.fillRect(ox + 6, bodyY + 1, 1, 2);
        ctx.fillRect(ox + 9, bodyY + 1, 1, 2);
      }
    } else if (outfitStyle === 'overalls') {
      // Denim/pants overalls over shirt
      ctx.fillStyle = pants;
      ctx.fillRect(ox + 5, bodyY + 2, 6, 4);
      ctx.fillRect(ox + 5, bodyY + 1, 1, 1);
      ctx.fillRect(ox + 10, bodyY + 1, 1, 1);
      if (dir !== 'up') {
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(ox + 5, bodyY + 2, 1, 1);
        ctx.fillRect(ox + 10, bodyY + 2, 1, 1);
      }
    } else if (outfitStyle === 'dress') {
      // Flared skirt over upper legs
      var skirtH = (pose === 'sit' || pose === 'work') ? 2 : 3;
      ctx.fillStyle = O;
      ctx.fillRect(ox + 3, bodyY + 5, 10, skirtH + 1);
      ctx.fillStyle = shirt;
      ctx.fillRect(ox + 4, bodyY + 5, 8, skirtH);
      ctx.fillStyle = shirtHi;
      ctx.fillRect(ox + 4, bodyY + 4 + skirtH, 8, 1);
    } else if (outfitStyle === 'blazer') {
      // Academy blazer with crisp white shirt & tie
      ctx.fillStyle = shirtShade;
      ctx.fillRect(ox + 4, bodyY + 1, 2, 4);
      ctx.fillRect(ox + 10, bodyY + 1, 2, 4);
      if (dir !== 'up') {
        ctx.fillStyle = '#fffdf7';
        ctx.fillRect(ox + 6, bodyY + 1, 4, 3);
        ctx.fillStyle = '#c94c4c';
        ctx.fillRect(ox + 7, bodyY + 1, 2, 3);
      }
    } else if (outfitStyle === 'sweater') {
      // Warm knit sweater stripe & collar
      ctx.fillStyle = shirtHi;
      ctx.fillRect(ox + 4, bodyY + 1, 8, 1);
      ctx.fillRect(ox + 4, bodyY + 3, 8, 1);
    } else {
      // Classic tshirt collar highlight
      ctx.fillStyle = shirtHi;
      ctx.fillRect(ox + 6, bodyY + 1, 4, 1);
    }

    // Arms
    var armL = walkStep === -1 ? -1 : 0;
    var armR = walkStep === 1 ? -1 : 0;
    if (pose === 'work' || pose === 'fight') {
      armL = -workTap;
      armR = workTap - 1;
    }
    ctx.fillStyle = O;
    ctx.fillRect(ox + 2, bodyY + 1 + armL, 2, 5);
    ctx.fillRect(ox + 12, bodyY + 1 + armR, 2, 5);
    ctx.fillStyle = shirt;
    ctx.fillRect(ox + 2, bodyY + 1 + armL, 2, 3);
    ctx.fillRect(ox + 12, bodyY + 1 + armR, 2, 3);
    ctx.fillStyle = skin;
    ctx.fillRect(ox + 2, bodyY + 4 + armL, 2, 2);
    ctx.fillRect(ox + 12, bodyY + 4 + armR, 2, 2);

    // Neck Accessories (Scarf / Bowtie)
    if (accessory === 'scarf') {
      ctx.fillStyle = O;
      ctx.fillRect(ox + 3, bodyY, 10, 3);
      ctx.fillStyle = '#e06c75';
      ctx.fillRect(ox + 4, bodyY, 8, 2);
      ctx.fillStyle = '#f4a29e';
      ctx.fillRect(ox + 5, bodyY, 5, 1);
      var scarfTailX = dir === 'left' ? ox + 5 : ox + 9;
      ctx.fillStyle = '#c94c4c';
      ctx.fillRect(scarfTailX, bodyY + 2, 2, 3);
    } else if (accessory === 'bowtie' && dir !== 'up') {
      ctx.fillStyle = O;
      ctx.fillRect(ox + 5, bodyY, 6, 3);
      ctx.fillStyle = '#ef476f';
      ctx.fillRect(ox + 6, bodyY + 1, 4, 2);
      ctx.fillStyle = '#ff8fa3';
      ctx.fillRect(ox + 7, bodyY + 1, 2, 1);
    }

    // Head base
    ctx.fillStyle = O;
    ctx.fillRect(ox + 3, headY, 10, 10);
    ctx.fillStyle = skin;
    ctx.fillRect(ox + 4, headY + 1, 8, 8);
    ctx.fillStyle = skinShade;
    ctx.fillRect(ox + 4, headY + 8, 8, 1);

    // Hair base + eyes
    ctx.fillStyle = hairColor;
    if (dir === 'up') {
      ctx.fillRect(ox + 4, headY + 1, 8, 8);
      ctx.fillStyle = hairHi;
      ctx.fillRect(ox + 5, headY + 2, 6, 2);
    } else if (dir === 'left') {
      ctx.fillRect(ox + 4, headY + 1, 8, 3);
      ctx.fillRect(ox + 7, headY + 3, 5, 5);
      ctx.fillStyle = hairHi;
      ctx.fillRect(ox + 5, headY + 1, 5, 1);
      // eye
      ctx.fillStyle = O;
      if (blinking) ctx.fillRect(ox + 5, headY + 6, 2, 1);
      else ctx.fillRect(ox + 5, headY + 5, 1, 2);
      ctx.fillStyle = '#ff9aa2';
      ctx.fillRect(ox + 6, headY + 7, 1, 1);
    } else if (dir === 'right') {
      ctx.fillRect(ox + 4, headY + 1, 8, 3);
      ctx.fillRect(ox + 4, headY + 3, 5, 5);
      ctx.fillStyle = hairHi;
      ctx.fillRect(ox + 6, headY + 1, 5, 1);
      // eye
      ctx.fillStyle = O;
      if (blinking) ctx.fillRect(ox + 9, headY + 6, 2, 1);
      else ctx.fillRect(ox + 10, headY + 5, 1, 2);
      ctx.fillStyle = '#ff9aa2';
      ctx.fillRect(ox + 9, headY + 7, 1, 1);
    } else {
      // down (front)
      ctx.fillRect(ox + 4, headY + 1, 8, 3);
      ctx.fillStyle = hairHi;
      ctx.fillRect(ox + 5, headY + 1, 6, 1);
      // bangs
      ctx.fillStyle = hairColor;
      ctx.fillRect(ox + 4, headY + 3, 2, 2);
      ctx.fillRect(ox + 10, headY + 3, 2, 2);
      // eyes
      ctx.fillStyle = O;
      if (blinking) {
        ctx.fillRect(ox + 5, headY + 6, 2, 1);
        ctx.fillRect(ox + 9, headY + 6, 2, 1);
      } else {
        ctx.fillRect(ox + 5, headY + 5, 1, 2);
        ctx.fillRect(ox + 10, headY + 5, 1, 2);
      }
      // blush
      ctx.fillStyle = '#ff9aa2';
      ctx.fillRect(ox + 4, headY + 7, 1, 1);
      ctx.fillRect(ox + 11, headY + 7, 1, 1);
    }

    // Face Accessories (Glasses / Round Glasses)
    if ((accessory === 'glasses' || accessory === 'round_glasses') && dir !== 'up') {
      var frameCol = accessory === 'glasses' ? '#1f242d' : '#b58342';
      var lensCol = accessory === 'glasses' ? '#cdeeff' : '#e0f7fa';
      ctx.fillStyle = frameCol;
      if (dir === 'down') {
        ctx.fillRect(ox + 4, headY + 5, 3, 2);
        ctx.fillRect(ox + 9, headY + 5, 3, 2);
        ctx.fillRect(ox + 7, headY + 5, 2, 1); // bridge
        ctx.fillStyle = lensCol;
        ctx.fillRect(ox + 4, headY + 5, 1, 1);
        ctx.fillRect(ox + 9, headY + 5, 1, 1);
      } else if (dir === 'left') {
        ctx.fillRect(ox + 4, headY + 5, 3, 2);
        ctx.fillRect(ox + 7, headY + 5, 3, 1);
        ctx.fillStyle = lensCol;
        ctx.fillRect(ox + 4, headY + 5, 1, 1);
      } else if (dir === 'right') {
        ctx.fillRect(ox + 9, headY + 5, 3, 2);
        ctx.fillRect(ox + 6, headY + 5, 3, 1);
        ctx.fillStyle = lensCol;
        ctx.fillRect(ox + 11, headY + 5, 1, 1);
      }
    }

    // Hair style accents (8 styles)
    ctx.fillStyle = hairColor;
    if (hairStyle === '双马尾') {
      if (dir === 'left') {
        ctx.fillStyle = O;
        ctx.fillRect(ox + 11, headY + 3, 3, 6);
        ctx.fillStyle = hairColor;
        ctx.fillRect(ox + 11, headY + 3, 2, 5);
        ctx.fillStyle = '#ff758f';
        ctx.fillRect(ox + 11, headY + 3, 1, 1);
      } else if (dir === 'right') {
        ctx.fillStyle = O;
        ctx.fillRect(ox + 2, headY + 3, 3, 6);
        ctx.fillStyle = hairColor;
        ctx.fillRect(ox + 3, headY + 3, 2, 5);
        ctx.fillStyle = '#ff758f';
        ctx.fillRect(ox + 4, headY + 3, 1, 1);
      } else {
        ctx.fillStyle = O;
        ctx.fillRect(ox + 1, headY + 3, 2, 6);
        ctx.fillRect(ox + 13, headY + 3, 2, 6);
        ctx.fillStyle = hairColor;
        ctx.fillRect(ox + 2, headY + 3, 1, 5);
        ctx.fillRect(ox + 13, headY + 3, 1, 5);
        ctx.fillStyle = '#ff758f';
        ctx.fillRect(ox + 2, headY + 3, 1, 1);
        ctx.fillRect(ox + 13, headY + 3, 1, 1);
      }
    } else if (hairStyle === '卷发') {
      ctx.fillStyle = hairColor;
      ctx.fillRect(ox + 2, headY + 2, 2, 6);
      ctx.fillRect(ox + 12, headY + 2, 2, 6);
      ctx.fillStyle = hairHi;
      ctx.fillRect(ox + 3, headY + 4, 1, 1);
      ctx.fillRect(ox + 12, headY + 4, 1, 1);
    } else if (hairStyle === '丸子头') {
      var bunX = dir === 'left' ? ox + 7 : (dir === 'right' ? ox + 3 : ox + 5);
      ctx.fillStyle = O;
      ctx.fillRect(bunX, headY - 3, 6, 3);
      ctx.fillStyle = hairColor;
      ctx.fillRect(bunX + 1, headY - 2, 4, 2);
      ctx.fillStyle = hairHi;
      ctx.fillRect(bunX + 2, headY - 2, 2, 1);
    } else if (hairStyle === '长直发') {
      if (dir === 'up') {
        ctx.fillStyle = O;
        ctx.fillRect(ox + 3, headY + 8, 10, 6);
        ctx.fillStyle = hairColor;
        ctx.fillRect(ox + 4, headY + 7, 8, 6);
        ctx.fillStyle = hairHi;
        ctx.fillRect(ox + 5, headY + 9, 6, 1);
      } else if (dir === 'down') {
        ctx.fillStyle = hairColor;
        ctx.fillRect(ox + 3, headY + 3, 2, 9);
        ctx.fillRect(ox + 11, headY + 3, 2, 9);
      }
    } else if (hairStyle === '偏分潮发') {
      if (dir === 'down') {
        ctx.fillStyle = hairColor;
        ctx.fillRect(ox + 5, headY + 3, 5, 2);
        ctx.fillRect(ox + 4, headY + 4, 3, 1);
        ctx.fillStyle = hairHi;
        ctx.fillRect(ox + 6, headY + 2, 4, 1);
      } else if (dir === 'left') {
        ctx.fillStyle = hairColor;
        ctx.fillRect(ox + 3, headY + 2, 4, 2);
      } else if (dir === 'right') {
        ctx.fillStyle = hairColor;
        ctx.fillRect(ox + 9, headY + 2, 4, 2);
      }
    } else if (hairStyle === '蘑菇头') {
      ctx.fillStyle = hairColor;
      ctx.fillRect(ox + 3, headY + 1, 10, 3);
      if (dir === 'down') {
        ctx.fillRect(ox + 4, headY + 3, 8, 2);
        ctx.fillRect(ox + 3, headY + 3, 1, 3);
        ctx.fillRect(ox + 12, headY + 3, 1, 3);
      } else if (dir === 'left') {
        ctx.fillRect(ox + 3, headY + 3, 9, 2);
      } else if (dir === 'right') {
        ctx.fillRect(ox + 4, headY + 3, 9, 2);
      } else {
        ctx.fillRect(ox + 3, headY + 3, 10, 5);
      }
    } else if (hairStyle === '高马尾') {
      if (dir === 'up') {
        ctx.fillStyle = '#ff758f';
        ctx.fillRect(ox + 7, headY + 2, 2, 1);
        ctx.fillStyle = O;
        ctx.fillRect(ox + 5, headY + 3, 6, 8);
        ctx.fillStyle = hairColor;
        ctx.fillRect(ox + 6, headY + 3, 4, 7);
        ctx.fillStyle = hairHi;
        ctx.fillRect(ox + 7, headY + 4, 2, 3);
      } else if (dir === 'left') {
        ctx.fillStyle = '#ff758f';
        ctx.fillRect(ox + 11, headY + 1, 1, 2);
        ctx.fillStyle = O;
        ctx.fillRect(ox + 12, headY + 1, 3, 8);
        ctx.fillStyle = hairColor;
        ctx.fillRect(ox + 12, headY + 2, 2, 6);
      } else if (dir === 'right') {
        ctx.fillStyle = '#ff758f';
        ctx.fillRect(ox + 4, headY + 1, 1, 2);
        ctx.fillStyle = O;
        ctx.fillRect(ox + 1, headY + 1, 3, 8);
        ctx.fillStyle = hairColor;
        ctx.fillRect(ox + 2, headY + 2, 2, 6);
      } else {
        ctx.fillStyle = O;
        ctx.fillRect(ox + 6, headY - 2, 4, 2);
        ctx.fillStyle = hairColor;
        ctx.fillRect(ox + 6, headY - 1, 4, 2);
        ctx.fillStyle = '#ff758f';
        ctx.fillRect(ox + 7, headY, 2, 1);
      }
    }

    // Hats (6 options)
    if (hat === 'cap') {
      ctx.fillStyle = O;
      ctx.fillRect(ox + 3, headY - 1, 10, 4);
      ctx.fillStyle = '#3a86ff';
      ctx.fillRect(ox + 4, headY, 8, 2);
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(ox + 5, headY, 6, 1);
      // visor
      ctx.fillStyle = '#2563eb';
      if (dir === 'left') ctx.fillRect(ox + 1, headY + 1, 5, 2);
      else if (dir === 'right') ctx.fillRect(ox + 10, headY + 1, 5, 2);
      else if (dir === 'down') ctx.fillRect(ox + 4, headY + 2, 8, 1);
      else {
        ctx.fillStyle = '#e5e7eb';
        ctx.fillRect(ox + 6, headY + 2, 4, 1);
      }
    } else if (hat === 'beret') {
      ctx.fillStyle = O;
      ctx.fillRect(ox + 2, headY - 2, 11, 4);
      ctx.fillStyle = '#b8405e';
      ctx.fillRect(ox + 3, headY - 1, 9, 3);
      ctx.fillStyle = '#d96b85';
      ctx.fillRect(ox + 4, headY - 1, 6, 1);
      ctx.fillStyle = O;
      ctx.fillRect(ox + 7, headY - 3, 2, 1);
    } else if (hat === 'straw') {
      ctx.fillStyle = O;
      ctx.fillRect(ox + 1, headY + 1, 14, 2);
      ctx.fillRect(ox + 4, headY - 2, 8, 3);
      ctx.fillStyle = '#f4d58d';
      ctx.fillRect(ox + 2, headY + 1, 12, 1);
      ctx.fillRect(ox + 5, headY - 1, 6, 2);
      ctx.fillStyle = '#e06c75';
      ctx.fillRect(ox + 5, headY, 6, 1);
    } else if (hat === 'cat_ears') {
      ctx.fillStyle = O;
      ctx.fillRect(ox + 3, headY - 2, 3, 3);
      ctx.fillRect(ox + 10, headY - 2, 3, 3);
      ctx.fillStyle = '#2d232e';
      ctx.fillRect(ox + 4, headY - 1, 2, 2);
      ctx.fillRect(ox + 10, headY - 1, 2, 2);
      ctx.fillStyle = '#ff9aa2';
      ctx.fillRect(ox + 4, headY, 1, 1);
      ctx.fillRect(ox + 11, headY, 1, 1);
    } else if (hat === 'crown') {
      ctx.fillStyle = O;
      ctx.fillRect(ox + 4, headY - 3, 8, 4);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(ox + 5, headY - 1, 6, 2);
      ctx.fillRect(ox + 5, headY - 2, 1, 1);
      ctx.fillRect(ox + 7, headY - 2, 2, 1);
      ctx.fillRect(ox + 10, headY - 2, 1, 1);
      ctx.fillStyle = '#ef476f';
      ctx.fillRect(ox + 7, headY - 1, 2, 1);
    }

    // Held weapon during fight, work, or attack flash
    if (ch.equipment && ch.equipment.weapon && (pose === 'fight' || pose === 'work' || (ch.attackFlash || 0) > 0)) {
      var swingNow = (ch.attackFlash > 0) || workTap === 1;
      var muzzleOn = (ch.attackFlash > 0) || (pose === 'fight');
      drawCharacterWeapon(ctx, ch.equipment.weapon, ox, bodyY, dir, swingNow, muzzleOn);
    }

    // Brief white hit flash overlay
    if (ch.hitFlash > 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.fillRect(ox + 3, headY, 10, 10);
      ctx.fillRect(ox + 3, bodyY, 10, 7);
    }

    // Slim crisp HP bar above head when injured or in combat
    if (showHpBar) {
      drawPixelHpBar(ctx, cx, headY - 6, ch.hp, ch.maxHp, 14, false, false);
    }
  }

  // --- Raiders (16x24 masked dark-cloak + crimson bandana; horned/caped Boss variant) ---
  function drawRaider(ctx, raider, animFrame) {
    if (!raider) return;
    var cx = Math.round(raider.px || 0);
    var cy = Math.round(raider.py || 0);
    var isBoss = !!raider.isBoss;
    var dir = raider.dir || 'down';
    var walkStep = 0;
    var s = Math.sin(raider.walkPhase || ((animFrame || 0) * 0.16));
    if (s > 0.35) walkStep = 1;
    else if (s < -0.35) walkStep = -1;
    var bob = (Math.floor((animFrame || 0) / 14) % 2 === 1) ? 1 : 0;
    var attacking = (raider.attackFlash || 0) > 0;
    var hit = (raider.hitFlash || 0) > 0;

    var O = '#140f17';
    var cloak = isBoss ? '#2c1626' : '#252131';
    var cloakShade = isBoss ? '#1c0c18' : '#181521';
    var cloakHi = isBoss ? '#4a213d' : '#3a344b';
    var bandana = '#dc2626';
    var bandanaHi = '#f87171';
    var skin = '#786268';

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(cx - (isBoss ? 7 : 5), cy + 3, isBoss ? 14 : 10, 3);

    var ox = cx - 8;
    var headY = cy - (isBoss ? 22 : 19) + bob;
    var bodyY = headY + 10;

    // Boss billowing dark crimson cape behind body
    if (isBoss) {
      ctx.fillStyle = O;
      ctx.fillRect(ox + 0, bodyY - 1, 16, 11);
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(ox + 1, bodyY, 14, 9);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(ox + 2, bodyY + 1, 12, 6);
    }

    // Boots / Legs
    var lOff = walkStep === 1 ? -1 : (walkStep === -1 ? 1 : 0);
    var rOff = -lOff;
    ctx.fillStyle = O;
    ctx.fillRect(ox + 4, bodyY + 5 + lOff, 4, 6);
    ctx.fillRect(ox + 8, bodyY + 5 + rOff, 4, 6);
    ctx.fillStyle = '#1b1822';
    ctx.fillRect(ox + 5, bodyY + 5 + lOff, 2, 5);
    ctx.fillRect(ox + 9, bodyY + 5 + rOff, 2, 5);

    // Dark Cloak Torso
    ctx.fillStyle = O;
    ctx.fillRect(ox + (isBoss ? 2 : 3), bodyY, isBoss ? 12 : 10, 8);
    ctx.fillStyle = cloak;
    ctx.fillRect(ox + (isBoss ? 3 : 4), bodyY + 1, isBoss ? 10 : 8, 6);
    ctx.fillStyle = cloakShade;
    ctx.fillRect(ox + (isBoss ? 3 : 4), bodyY + 5, isBoss ? 10 : 8, 2);
    // Belt + crimson/gold sash
    ctx.fillStyle = isBoss ? '#fbbf24' : '#991b1b';
    ctx.fillRect(ox + 4, bodyY + 4, 8, 1);

    // Arms
    var armL = walkStep === -1 ? -1 : 0;
    var armR = attacking ? -2 : (walkStep === 1 ? -1 : 0);
    ctx.fillStyle = O;
    ctx.fillRect(ox + 1, bodyY + 1 + armL, 3, 5);
    ctx.fillRect(ox + 12, bodyY + 1 + armR, 3, 5);
    ctx.fillStyle = cloakHi;
    ctx.fillRect(ox + 2, bodyY + 1 + armL, 2, 3);
    ctx.fillRect(ox + 12, bodyY + 1 + armR, 2, 3);

    // Head + Hood + Crimson Bandana Mask
    ctx.fillStyle = O;
    ctx.fillRect(ox + 3, headY, 10, 10);
    ctx.fillStyle = cloak;
    ctx.fillRect(ox + 4, headY + 1, 8, 4); // hood top
    ctx.fillStyle = cloakHi;
    ctx.fillRect(ox + 5, headY + 1, 6, 1);
    ctx.fillStyle = skin;
    ctx.fillRect(ox + 4, headY + 4, 8, 2); // eye slit
    ctx.fillStyle = bandana;
    ctx.fillRect(ox + 4, headY + 6, 8, 3); // lower face mask
    ctx.fillStyle = bandanaHi;
    ctx.fillRect(ox + 5, headY + 6, 5, 1);

    // Glowing Red Eyes
    if (dir !== 'up') {
      ctx.fillStyle = '#ff2a4b';
      if (dir === 'left') {
        ctx.fillRect(ox + 5, headY + 5, 2, 1);
      } else if (dir === 'right') {
        ctx.fillRect(ox + 9, headY + 5, 2, 1);
      } else {
        ctx.fillRect(ox + 5, headY + 5, 1, 1);
        ctx.fillRect(ox + 10, headY + 5, 1, 1);
      }
    }

    // Boss Iron Horns + Crimson Crest
    if (isBoss) {
      ctx.fillStyle = O;
      ctx.fillRect(ox + 1, headY - 2, 3, 4);
      ctx.fillRect(ox + 12, headY - 2, 3, 4);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(ox + 2, headY - 1, 1, 2);
      ctx.fillRect(ox + 13, headY - 1, 1, 2);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(ox + 6, headY - 2, 4, 2);
    }

    // Raider Blade / Boss Cleaver with attack swing
    var wepX = dir === 'left' ? ox - 2 : ox + 13;
    var wepY = bodyY + (attacking ? 1 : -2);
    ctx.fillStyle = O;
    ctx.fillRect(wepX, wepY - (isBoss ? 6 : 4), isBoss ? 4 : 3, isBoss ? 9 : 7);
    ctx.fillStyle = attacking ? '#fef08a' : '#cbd5e1';
    ctx.fillRect(wepX + 1, wepY - (isBoss ? 5 : 3), isBoss ? 2 : 1, isBoss ? 6 : 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(wepX + 1, wepY + 1, 1, 1);

    // Crisp White Hit Flash when damaged
    if (hit) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.fillRect(ox + 3, headY, 10, 10);
      ctx.fillRect(ox + 2, bodyY, 12, 8);
    }

    // Crisp Pixel HP Bar above head
    drawPixelHpBar(ctx, cx, headY - (isBoss ? 7 : 5), raider.hp, raider.maxHp, isBoss ? 18 : 14, true, isBoss);
  }

  // --- Tax Police Officer (16x24 navy uniform, peaked cap, gold star, dark shades, flashing siren pip) ---
  function drawPolice(ctx, officer, animFrame) {
    if (!officer) return;
    var cx = Math.round(officer.px || 0);
    var cy = Math.round(officer.py || 0);
    var dir = officer.dir || 'down';
    var pose = officer.pose || 'walk';
    var walkStep = 0;
    if (pose === 'walk' || pose === 'fight') {
      var s = Math.sin(officer.walkPhase || ((animFrame || 0) * 0.16));
      if (s > 0.35) walkStep = 1;
      else if (s < -0.35) walkStep = -1;
    }
    var bob = (Math.floor((animFrame || 0) / 16) % 2 === 1) ? 1 : 0;
    var attacking = (officer.attackFlash || 0) > 0 || pose === 'fight';
    var hit = (officer.hitFlash || 0) > 0;
    var sirenRed = Math.floor((animFrame || 0) / 8) % 2 === 0;

    var O = '#10141f';
    var navy = '#1e3a8a';
    var navyHi = '#2563eb';
    var navyDark = '#172554';
    var skin = '#f1c29b';

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(cx - 5, cy + 3, 10, 3);

    var ox = cx - 8;
    var headY = cy - 19 + bob;
    var bodyY = headY + 10;

    // Legs & Boots
    var lOff = walkStep === 1 ? -1 : (walkStep === -1 ? 1 : 0);
    var rOff = -lOff;
    ctx.fillStyle = O;
    ctx.fillRect(ox + 4, bodyY + 5 + lOff, 4, 6);
    ctx.fillRect(ox + 8, bodyY + 5 + rOff, 4, 6);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox + 5, bodyY + 5 + lOff, 2, 5);
    ctx.fillRect(ox + 9, bodyY + 5 + rOff, 2, 5);

    // Navy Uniform Torso + Gold Belt & Badge
    ctx.fillStyle = O;
    ctx.fillRect(ox + 3, bodyY, 10, 7);
    ctx.fillStyle = navy;
    ctx.fillRect(ox + 4, bodyY + 1, 8, 5);
    ctx.fillStyle = navyHi;
    ctx.fillRect(ox + 5, bodyY + 1, 6, 2);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(ox + 4, bodyY + 5, 8, 1); // belt
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(ox + 7, bodyY + 5, 2, 1); // gold buckle
    if (dir !== 'up') {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(ox + 9, bodyY + 2, 2, 1); // chest badge
    }

    // Arms
    var armL = walkStep === -1 ? -1 : 0;
    var armR = attacking ? -2 : (walkStep === 1 ? -1 : 0);
    ctx.fillStyle = O;
    ctx.fillRect(ox + 2, bodyY + 1 + armL, 2, 5);
    ctx.fillRect(ox + 12, bodyY + 1 + armR, 2, 5);
    ctx.fillStyle = navy;
    ctx.fillRect(ox + 2, bodyY + 1 + armL, 2, 3);
    ctx.fillRect(ox + 12, bodyY + 1 + armR, 2, 3);
    ctx.fillStyle = skin;
    ctx.fillRect(ox + 2, bodyY + 4 + armL, 2, 2);
    ctx.fillRect(ox + 12, bodyY + 4 + armR, 2, 2);

    // Head + Dark Shades
    ctx.fillStyle = O;
    ctx.fillRect(ox + 3, headY, 10, 10);
    ctx.fillStyle = skin;
    ctx.fillRect(ox + 4, headY + 2, 8, 7);
    if (dir !== 'up') {
      ctx.fillStyle = '#0f172a';
      if (dir === 'left') {
        ctx.fillRect(ox + 4, headY + 5, 4, 2);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(ox + 5, headY + 5, 1, 1);
      } else if (dir === 'right') {
        ctx.fillRect(ox + 8, headY + 5, 4, 2);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(ox + 10, headY + 5, 1, 1);
      } else {
        ctx.fillRect(ox + 4, headY + 5, 3, 2);
        ctx.fillRect(ox + 9, headY + 5, 3, 2);
        ctx.fillRect(ox + 7, headY + 5, 2, 1);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(ox + 5, headY + 5, 1, 1);
        ctx.fillRect(ox + 10, headY + 5, 1, 1);
      }
    } else {
      ctx.fillStyle = '#334155';
      ctx.fillRect(ox + 4, headY + 3, 8, 6);
    }

    // Peaked Police Cap + Gold Star Badge
    ctx.fillStyle = O;
    ctx.fillRect(ox + 2, headY - 2, 12, 5);
    ctx.fillStyle = navy;
    ctx.fillRect(ox + 3, headY - 1, 10, 3);
    ctx.fillStyle = navyDark;
    ctx.fillRect(ox + 3, headY + 2, 10, 1); // visor
    if (dir !== 'up') {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(ox + 7, headY, 2, 2); // gold star badge
    }

    // Flashing Red/Blue Pixel Siren Pip Overhead
    ctx.fillStyle = sirenRed ? '#ef4444' : '#3b82f6';
    ctx.fillRect(cx - 2, headY - 5, 4, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 1, headY - 5, 2, 1);

    // Baton / Taser
    var bx = dir === 'left' ? ox - 2 : ox + 13;
    var by = bodyY + (attacking ? 0 : 1);
    ctx.fillStyle = O;
    ctx.fillRect(bx, by - 4, 3, 7);
    ctx.fillStyle = '#334155';
    ctx.fillRect(bx + 1, by - 2, 1, 4);
    ctx.fillStyle = attacking ? '#38bdf8' : '#94a3b8';
    ctx.fillRect(bx + 1, by - 3, 1, 2);

    // Hit Flash
    if (hit) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.fillRect(ox + 3, headY, 10, 10);
      ctx.fillRect(ox + 3, bodyY, 10, 7);
    }

    // Crisp Pixel HP Bar above siren pip
    if (officer.hp !== undefined && officer.maxHp) {
      drawPixelHpBar(ctx, cx, headY - 9, officer.hp, officer.maxHp, 14, true, false);
    }
  }

  // --- Turret Arrow / Gun / Laser Projectiles ---
  function drawProjectile(ctx, proj) {
    if (!proj) return;
    var pxPos = Math.round(proj.px || 0);
    var pyPos = Math.round(proj.py || 0);
    var vx = proj.vx || 0;
    var vy = proj.vy || 0;
    var angle = Math.atan2(vy, vx);
    var kind = proj.kind || 'arrow';

    ctx.save();
    ctx.translate(pxPos, pyPos);
    ctx.rotate(angle);
    if (kind === 'laser') {
      // Glowing cyan plasma laser bolt
      ctx.fillStyle = '#0891b2';
      ctx.fillRect(-7, -2, 14, 4);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(-6, -1, 12, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-4, 0, 9, 1);
      ctx.fillStyle = '#a5f3fc';
      ctx.fillRect(-9, 0, 2, 1);
    } else if (kind === 'bullet') {
      // Bright yellow/orange bullet with tracer tail
      ctx.fillStyle = '#1b1417';
      ctx.fillRect(-3, -1, 7, 3);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(-5, 0, 3, 1);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-2, -1, 4, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(1, 0, 2, 1);
    } else if (kind === 'pellet') {
      // Compact fiery buckshot pellet
      ctx.fillStyle = '#1b1417';
      ctx.fillRect(-2, -1, 5, 3);
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(-2, 0, 2, 1);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(0, -1, 2, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(1, 0, 1, 1);
    } else if (kind === 'enemy_bullet') {
      // Crimson enemy blaster bolt
      ctx.fillStyle = '#1b1417';
      ctx.fillRect(-4, -1, 8, 3);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-4, -1, 6, 2);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(-2, 0, 5, 1);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(1, 0, 2, 1);
    } else {
      // Crisp pixel arrow oriented along +X
      ctx.fillStyle = '#1b1417';
      ctx.fillRect(-5, -1, 10, 3);
      // Fletching (red/amber tail)
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-5, -1, 2, 1);
      ctx.fillRect(-5, 1, 2, 1);
      // Wooden shaft
      ctx.fillStyle = '#f4d58d';
      ctx.fillRect(-4, 0, 6, 1);
      // Bright gleaming arrowhead
      ctx.fillStyle = '#e0fbfc';
      ctx.fillRect(2, -1, 2, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(3, 0, 2, 1);
      // Sparkle dot behind
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(-7, 0, 1, 1);
    }
    ctx.restore();
  }

  // --- Crisp 48x48 Recipe Icons ---
  function getRecipeIconDataURL(recipeId) {
    var key = 'recipe:' + recipeId;
    if (cache[key]) return cache[key];

    var mini = makeCanvas(16, 16);
    var g = mini.ctx;
    var O = '#241a18';

    switch (recipeId) {
      case 'wood_sword':
        rect(g, 9, 2, 4, 4, O); rect(g, 10, 3, 2, 2, '#d4a373');
        rect(g, 7, 4, 4, 4, O); rect(g, 8, 5, 2, 2, '#c88e55');
        rect(g, 5, 6, 4, 4, O); rect(g, 6, 7, 2, 2, '#b57b4e');
        rect(g, 3, 8, 4, 4, O); rect(g, 4, 9, 2, 2, '#8c5835');
        rect(g, 2, 11, 3, 3, O); rect(g, 3, 12, 1, 1, '#5e371f');
        px(g, 11, 3, '#f4d58d');
        break;
      case 'stone_axe':
        rect(g, 4, 3, 9, 10, O);
        rect(g, 3, 11, 4, 3, O);
        rect(g, 4, 11, 2, 2, '#7a4b29');
        rect(g, 6, 8, 2, 3, '#7a4b29');
        rect(g, 8, 5, 2, 4, '#7a4b29');
        rect(g, 5, 3, 6, 4, '#8d96a2');
        rect(g, 4, 4, 3, 3, '#cbd5e1');
        rect(g, 10, 4, 2, 4, '#6e7681');
        break;
      case 'iron_blade':
        rect(g, 10, 1, 4, 4, O); rect(g, 11, 2, 2, 2, '#e2e8f0');
        rect(g, 8, 3, 4, 4, O); rect(g, 9, 4, 2, 2, '#cbd5e1');
        rect(g, 6, 5, 4, 4, O); rect(g, 7, 6, 2, 2, '#e2e8f0');
        rect(g, 4, 7, 5, 5, O);
        rect(g, 4, 8, 4, 1, '#ffd166'); rect(g, 6, 9, 2, 2, '#ffd166'); // crossguard
        rect(g, 2, 11, 3, 3, O); rect(g, 3, 12, 1, 1, '#495057');
        px(g, 12, 2, '#ffffff');
        break;
      case 'star_hammer':
        rect(g, 3, 2, 10, 7, O);
        rect(g, 4, 3, 8, 5, '#5b21b6');
        rect(g, 5, 3, 6, 3, '#7f5af0');
        rect(g, 4, 4, 2, 3, '#48cae4');
        rect(g, 10, 4, 2, 3, '#48cae4');
        px(g, 7, 4, '#ffffff'); px(g, 8, 5, '#ffd166');
        rect(g, 6, 9, 4, 6, O);
        rect(g, 7, 9, 2, 5, '#8c5835');
        break;
      case 'pixel_pistol':
        rect(g, 3, 4, 11, 5, O);
        rect(g, 3, 8, 5, 5, O);
        rect(g, 4, 5, 9, 3, '#4b5563');
        rect(g, 5, 5, 8, 1, '#d1d5db');
        rect(g, 4, 8, 3, 4, '#8c5835');
        px(g, 7, 8, '#9ca3af');
        px(g, 12, 6, '#fbbf24');
        break;
      case 'pixel_shotgun':
        rect(g, 1, 5, 14, 5, O);
        rect(g, 1, 8, 5, 4, O);
        rect(g, 2, 8, 4, 3, '#7a4b29');
        rect(g, 5, 6, 9, 3, '#495057');
        rect(g, 6, 6, 8, 1, '#ced4da');
        rect(g, 6, 8, 8, 1, '#adb5bd');
        rect(g, 5, 7, 4, 2, '#9b6738');
        break;
      case 'plasma_rifle':
        rect(g, 1, 4, 14, 6, O);
        rect(g, 2, 8, 4, 4, O);
        rect(g, 2, 5, 11, 4, '#3b0764');
        rect(g, 3, 5, 9, 2, '#6d28d9');
        rect(g, 5, 6, 5, 2, '#06b6d4');
        rect(g, 10, 6, 4, 2, '#67e8f9');
        px(g, 13, 6, '#ffffff');
        rect(g, 3, 9, 2, 2, '#1f2937');
        break;
      case 'wood_shield':
        rect(g, 3, 2, 10, 12, O);
        rect(g, 2, 4, 12, 8, O);
        rect(g, 3, 4, 10, 8, '#9b6738');
        rect(g, 4, 3, 8, 10, '#b57b4e');
        rect(g, 5, 4, 6, 8, '#c88e55');
        rect(g, 6, 6, 4, 4, '#6e7681'); // iron boss
        rect(g, 7, 7, 2, 2, '#cbd5e1');
        break;
      case 'stone_armor':
        rect(g, 2, 2, 12, 12, O);
        rect(g, 3, 3, 3, 3, '#8d96a2'); rect(g, 10, 3, 3, 3, '#8d96a2');
        rect(g, 4, 5, 8, 8, '#6e7681');
        rect(g, 5, 6, 6, 5, '#9da6b2');
        rect(g, 5, 11, 6, 2, '#495057');
        px(g, 6, 7, '#cdd5df'); px(g, 9, 7, '#cdd5df');
        break;
      case 'crystal_plate':
        rect(g, 2, 2, 12, 12, O);
        rect(g, 3, 3, 3, 3, '#00b4d8'); rect(g, 10, 3, 3, 3, '#00b4d8');
        rect(g, 4, 5, 8, 8, '#0096c7');
        rect(g, 5, 6, 6, 5, '#48cae4');
        rect(g, 6, 7, 4, 2, '#caf0f8');
        rect(g, 4, 11, 8, 2, '#ffd166');
        px(g, 7, 7, '#ffffff');
        break;
      case 'heal_potion':
        rect(g, 6, 1, 4, 3, O); rect(g, 7, 2, 2, 1, '#c88e55'); // cork
        rect(g, 5, 4, 6, 2, O); rect(g, 6, 4, 4, 2, '#e2e8f0'); // neck
        rect(g, 3, 6, 10, 8, O);
        rect(g, 4, 7, 8, 6, '#e11d48');
        rect(g, 5, 8, 6, 4, '#fb7185');
        rect(g, 5, 8, 2, 2, '#ffffff'); // shine
        break;
      case 'power_tonic':
        rect(g, 6, 1, 4, 3, O); rect(g, 7, 2, 2, 1, '#7f5af0');
        rect(g, 5, 4, 6, 2, O); rect(g, 6, 4, 4, 2, '#fef08a');
        rect(g, 3, 6, 10, 8, O);
        rect(g, 4, 7, 8, 6, '#f59e0b');
        rect(g, 5, 8, 6, 4, '#fde047');
        rect(g, 7, 8, 2, 4, '#ffffff'); // spark
        break;
      case 'water_flask':
        rect(g, 6, 1, 4, 3, O); rect(g, 7, 2, 2, 1, '#8c5835'); // cork
        rect(g, 5, 3, 6, 2, O); rect(g, 6, 4, 4, 1, '#94a3b8'); // neck
        rect(g, 3, 5, 10, 9, O);
        rect(g, 4, 6, 8, 7, '#0284c7');
        rect(g, 5, 7, 6, 5, '#38bdf8');
        rect(g, 5, 7, 2, 2, '#e0f2fe'); // water gleam
        rect(g, 4, 10, 8, 1, '#7a4b29'); // leather strap
        break;
      case 'roast_meat':
        rect(g, 2, 5, 11, 7, O);
        rect(g, 11, 7, 4, 3, O); rect(g, 12, 8, 2, 1, '#fef3c7'); // bone end
        rect(g, 3, 6, 9, 5, '#b91c1c');
        rect(g, 4, 6, 7, 3, '#ef4444');
        rect(g, 5, 7, 2, 2, '#78350f'); // grill sear
        rect(g, 8, 7, 2, 2, '#78350f');
        px(g, 5, 6, '#fca5a5');
        break;
      case 'berry_juice':
        rect(g, 5, 1, 6, 3, O); rect(g, 6, 2, 4, 1, '#f43f5e');
        rect(g, 4, 4, 8, 10, O);
        rect(g, 5, 5, 6, 8, '#be123c');
        rect(g, 6, 6, 4, 5, '#fb7185');
        rect(g, 6, 6, 2, 2, '#ffe4e6');
        px(g, 10, 2, '#22c55e'); // leaf garnish
        break;
      case 'mushroom_stew':
        rect(g, 2, 7, 12, 7, O);
        rect(g, 3, 8, 10, 5, '#78350f'); // wood bowl
        rect(g, 4, 7, 8, 3, '#d97706'); // rich broth
        rect(g, 5, 6, 3, 2, '#dc2626'); px(g, 6, 6, '#fef3c7'); // mushroom chunk
        rect(g, 9, 7, 2, 2, '#b91c1c'); // meat chunk
        px(g, 6, 3, '#e2e8f0'); px(g, 9, 4, '#e2e8f0'); // steam
        break;
      case 'craft_turret':
        rect(g, 2, 2, 12, 12, O);
        rect(g, 3, 3, 2, 2, '#c88e55'); rect(g, 7, 3, 2, 2, '#c88e55'); rect(g, 11, 3, 2, 2, '#c88e55');
        rect(g, 3, 5, 10, 2, '#b57b4e');
        rect(g, 4, 7, 8, 5, '#8c5835');
        rect(g, 3, 11, 10, 2, '#7d8590');
        rect(g, 9, 8, 2, 2, '#ffd166');
        break;
      default:
        rect(g, 3, 3, 10, 10, '#94a3b8');
        break;
    }

    var out = makeCanvas(48, 48);
    out.ctx.imageSmoothingEnabled = false;
    out.ctx.drawImage(mini.canvas, 0, 0, 16, 16, 0, 0, 48, 48);
    var url = out.canvas.toDataURL('image/png');
    cache[key] = url;
    return url;
  }

  // --- Plumbob ---
  function drawPlumbob(ctx, cx, cy, tick) {
    var bob = Math.round(Math.sin((tick || 0) * 0.1) * 2);
    var x = Math.round(cx);
    var y = Math.round(cy + bob);
    // Crisp 7x11 emerald-cyan pixel diamond
    ctx.fillStyle = '#134e4a';
    ctx.fillRect(x - 1, y - 5, 2, 1);
    ctx.fillRect(x - 2, y - 4, 4, 2);
    ctx.fillRect(x - 3, y - 2, 6, 4);
    ctx.fillRect(x - 2, y + 2, 4, 2);
    ctx.fillRect(x - 1, y + 4, 2, 1);

    ctx.fillStyle = '#2ec4b6';
    ctx.fillRect(x - 1, y - 4, 2, 8);
    ctx.fillRect(x - 2, y - 2, 4, 4);

    ctx.fillStyle = '#80ffdb';
    ctx.fillRect(x - 1, y - 3, 1, 5);
    ctx.fillRect(x - 2, y - 1, 1, 2);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 1, y - 2, 1, 1);
  }

  // --- Thought / Speech Bubbles ---
  function drawBubble(ctx, cx, cy, iconId) {
    var bx = Math.round(cx - 7);
    var by = Math.round(cy - 14);

    // Bubble frame (15x13 + 2px pointer)
    ctx.fillStyle = '#2e221d';
    ctx.fillRect(bx + 1, by, 13, 1);
    ctx.fillRect(bx, by + 1, 15, 10);
    ctx.fillRect(bx + 1, by + 11, 13, 1);
    ctx.fillRect(bx + 6, by + 12, 3, 1);
    ctx.fillRect(bx + 7, by + 13, 1, 1);

    // Inner fill
    ctx.fillStyle = '#fffdf7';
    ctx.fillRect(bx + 1, by + 1, 13, 10);
    ctx.fillRect(bx + 7, by + 12, 1, 1);

    // 7x7 Pixel Icon centered at (bx+4, by+2)
    var ix = bx + 4;
    var iy = by + 2;
    switch (iconId) {
      case 'food':
        ctx.fillStyle = '#e06c75';
        ctx.fillRect(ix + 1, iy + 2, 5, 4);
        ctx.fillStyle = '#6ea854';
        ctx.fillRect(ix + 3, iy, 2, 2);
        break;
      case 'sleep':
        ctx.fillStyle = '#5c7cfa';
        ctx.fillRect(ix + 1, iy + 1, 5, 1);
        ctx.fillRect(ix + 4, iy + 2, 1, 1);
        ctx.fillRect(ix + 2, iy + 3, 2, 1);
        ctx.fillRect(ix + 1, iy + 4, 1, 1);
        ctx.fillRect(ix + 1, iy + 5, 5, 1);
        break;
      case 'fun':
        ctx.fillStyle = '#ffbe0b';
        ctx.fillRect(ix + 3, iy, 1, 7);
        ctx.fillRect(ix, iy + 3, 7, 1);
        ctx.fillRect(ix + 2, iy + 2, 3, 3);
        break;
      case 'bath':
        ctx.fillStyle = '#4ea8de';
        ctx.fillRect(ix + 3, iy + 1, 1, 2);
        ctx.fillRect(ix + 2, iy + 3, 3, 3);
        ctx.fillStyle = '#caf0f8';
        ctx.fillRect(ix + 2, iy + 3, 1, 1);
        break;
      case 'chat':
        ctx.fillStyle = '#4a4e69';
        ctx.fillRect(ix + 1, iy + 3, 1, 1);
        ctx.fillRect(ix + 3, iy + 3, 1, 1);
        ctx.fillRect(ix + 5, iy + 3, 1, 1);
        break;
      case 'coin':
        ctx.fillStyle = '#f4a261';
        ctx.fillRect(ix + 1, iy + 1, 5, 5);
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(ix + 2, iy + 1, 3, 5);
        ctx.fillStyle = '#b5651d';
        ctx.fillRect(ix + 3, iy + 2, 1, 3);
        break;
      case 'heart':
        ctx.fillStyle = '#ef476f';
        ctx.fillRect(ix + 1, iy + 1, 2, 2);
        ctx.fillRect(ix + 4, iy + 1, 2, 2);
        ctx.fillRect(ix + 1, iy + 2, 5, 2);
        ctx.fillRect(ix + 2, iy + 4, 3, 1);
        ctx.fillRect(ix + 3, iy + 5, 1, 1);
        break;
      case 'music':
        ctx.fillStyle = '#9b5de5';
        ctx.fillRect(ix + 2, iy + 1, 4, 1);
        ctx.fillRect(ix + 2, iy + 2, 1, 4);
        ctx.fillRect(ix + 5, iy + 2, 1, 3);
        ctx.fillRect(ix + 1, iy + 5, 2, 2);
        ctx.fillRect(ix + 4, iy + 4, 2, 2);
        break;
      case 'question':
        ctx.fillStyle = '#e76f51';
        ctx.fillRect(ix + 2, iy + 1, 3, 1);
        ctx.fillRect(ix + 4, iy + 2, 1, 2);
        ctx.fillRect(ix + 3, iy + 3, 1, 1);
        ctx.fillRect(ix + 3, iy + 5, 1, 1);
        break;
      case 'work':
        ctx.fillStyle = '#3a86ff';
        ctx.fillRect(ix + 1, iy + 1, 5, 4);
        ctx.fillStyle = '#8ecae6';
        ctx.fillRect(ix + 2, iy + 2, 3, 2);
        ctx.fillStyle = '#495057';
        ctx.fillRect(ix, iy + 5, 7, 1);
        break;
      case 'paint':
        ctx.fillStyle = '#d4a373';
        ctx.fillRect(ix + 1, iy + 1, 5, 5);
        ctx.fillStyle = '#ef476f'; ctx.fillRect(ix + 2, iy + 2, 1, 1);
        ctx.fillStyle = '#ffd166'; ctx.fillRect(ix + 4, iy + 2, 1, 1);
        ctx.fillStyle = '#06d6a0'; ctx.fillRect(ix + 2, iy + 4, 1, 1);
        break;
      case 'water':
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(ix + 3, iy + 0, 1, 2);
        ctx.fillRect(ix + 2, iy + 2, 3, 2);
        ctx.fillRect(ix + 1, iy + 3, 5, 3);
        ctx.fillRect(ix + 2, iy + 6, 3, 1);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(ix + 2, iy + 3, 3, 3);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(ix + 2, iy + 3, 1, 2);
        break;
      case 'build':
        ctx.fillStyle = '#6b3e26';
        ctx.fillRect(ix + 3, iy + 2, 1, 5);
        ctx.fillStyle = '#475569';
        ctx.fillRect(ix + 1, iy + 1, 5, 2);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(ix + 1, iy + 1, 3, 1);
        break;
      case 'hunt':
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(ix + 1, iy + 1, 5, 1);
        ctx.fillRect(ix + 1, iy + 5, 5, 1);
        ctx.fillRect(ix + 1, iy + 1, 1, 5);
        ctx.fillRect(ix + 5, iy + 1, 1, 5);
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(ix + 3, iy + 0, 1, 7);
        ctx.fillRect(ix + 0, iy + 3, 7, 1);
        break;
      default:
        ctx.fillStyle = '#4a4e69';
        ctx.fillRect(ix + 2, iy + 2, 3, 3);
        break;
    }
  }

  // --- Wildlife ('rabbit' | 'deer' | 'boar') ---
  function drawWildlife(ctx, animal, animFrame) {
    if (!animal) return;
    var kind = animal.kind || 'rabbit';
    var cx = Math.round(animal.px || 0);
    var cy = Math.round(animal.py || 0);
    var dir = animal.dir || 'down';
    var hit = (animal.hitFlash || 0) > 0;
    var O = '#241a18';
    var phase = animal.walkPhase || ((animFrame || 0) * 0.14);
    var hop = Math.abs(Math.sin(phase)) > 0.6 ? -1 : 0;
    var step = Math.sin(phase) > 0.3 ? 1 : (Math.sin(phase) < -0.3 ? -1 : 0);

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(cx - 5, cy + 2, 10, 2);

    if (kind === 'rabbit') {
      var rx = cx - 5;
      var ry = cy - 9 + hop;
      // Ears
      ctx.fillStyle = O;
      ctx.fillRect(rx + 2, ry, 2, 4);
      ctx.fillRect(rx + 6, ry, 2, 4);
      ctx.fillStyle = '#f8f5f0';
      ctx.fillRect(rx + 3, ry + 1, 1, 3);
      ctx.fillRect(rx + 6, ry + 1, 1, 3);
      // Plump body & head
      ctx.fillStyle = O;
      ctx.fillRect(rx + 1, ry + 3, 8, 7);
      ctx.fillStyle = '#f8f5f0';
      ctx.fillRect(rx + 2, ry + 4, 6, 5);
      ctx.fillStyle = '#e5ddd0';
      ctx.fillRect(rx + 2, ry + 7, 6, 2);
      // Tail
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(dir === 'left' ? rx + 8 : rx + 1, ry + 6, 2, 2);
      // Eye & pink nose
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(dir === 'left' ? rx + 3 : rx + 6, ry + 5, 1, 1);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(dir === 'left' ? rx + 2 : rx + 7, ry + 6, 1, 1);
      if (hit) {
        ctx.fillStyle = 'rgba(255,255,255,0.78)';
        ctx.fillRect(rx + 1, ry + 3, 8, 7);
      }
      if (animal.hp !== undefined && animal.maxHp && animal.hp < animal.maxHp) {
        drawPixelHpBar(ctx, cx, ry - 4, animal.hp, animal.maxHp, 12, true, false);
      }
    } else if (kind === 'deer') {
      var dx = cx - 7;
      var dy = cy - 16 + (hop ? -1 : 0);
      var flipL = dir === 'left';
      // Slender legs
      ctx.fillStyle = O;
      ctx.fillRect(dx + 3, dy + 11 + step, 2, 5);
      ctx.fillRect(dx + 9, dy + 11 - step, 2, 5);
      ctx.fillStyle = '#8c5835';
      ctx.fillRect(dx + 3, dy + 12 + step, 1, 3);
      ctx.fillRect(dx + 10, dy + 12 - step, 1, 3);
      // Warm fawn body
      ctx.fillStyle = O;
      ctx.fillRect(dx + 2, dy + 6, 10, 6);
      ctx.fillStyle = '#c68b59';
      ctx.fillRect(dx + 3, dy + 7, 8, 4);
      ctx.fillStyle = '#e6ccb2';
      ctx.fillRect(dx + 4, dy + 8, 2, 1);
      ctx.fillRect(dx + 8, dy + 9, 2, 1); // fawn spots
      // Neck & head
      var hx = flipL ? dx + 1 : dx + 9;
      ctx.fillStyle = O;
      ctx.fillRect(hx, dy + 1, 5, 7);
      ctx.fillStyle = '#d49a6a';
      ctx.fillRect(hx + 1, dy + 2, 3, 5);
      // Antlers
      ctx.fillStyle = '#7a4b29';
      ctx.fillRect(hx, dy - 1, 1, 2);
      ctx.fillRect(hx + 4, dy - 1, 1, 2);
      ctx.fillStyle = '#e6ccb2';
      ctx.fillRect(hx + 1, dy - 1, 1, 1);
      ctx.fillRect(hx + 3, dy - 1, 1, 1);
      // Eye
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(flipL ? hx + 1 : hx + 3, dy + 3, 1, 1);
      // White tail
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(flipL ? dx + 11 : dx + 2, dy + 7, 2, 2);
      if (hit) {
        ctx.fillStyle = 'rgba(255,255,255,0.78)';
        ctx.fillRect(dx + 2, dy + 6, 10, 6);
        ctx.fillRect(hx, dy + 1, 5, 6);
      }
      if (animal.hp !== undefined && animal.maxHp && animal.hp < animal.maxHp) {
        drawPixelHpBar(ctx, cx, dy - 4, animal.hp, animal.maxHp, 14, true, false);
      }
    } else {
      // 'boar'
      var bx = cx - 7;
      var by = cy - 12 + (hop ? -1 : 0);
      var bLeft = dir === 'left';
      // Short legs
      ctx.fillStyle = O;
      ctx.fillRect(bx + 3, by + 9 + step, 2, 3);
      ctx.fillRect(bx + 9, by + 9 - step, 2, 3);
      // Stocky dark brown body
      ctx.fillStyle = O;
      ctx.fillRect(bx + 1, by + 3, 12, 7);
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(bx + 2, by + 4, 10, 5);
      ctx.fillStyle = '#3b2416';
      ctx.fillRect(bx + 3, by + 3, 8, 2); // bristled ridge mane
      // Snout & ivory tusks
      var sx = bLeft ? bx : bx + 11;
      ctx.fillStyle = '#a66d5b';
      ctx.fillRect(sx, by + 6, 3, 3);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(bLeft ? bx + 1 : bx + 12, by + 8, 2, 1); // tusk
      // Angry little eye
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(bLeft ? bx + 3 : bx + 10, by + 5, 1, 1);
      if (hit) {
        ctx.fillStyle = 'rgba(255,255,255,0.78)';
        ctx.fillRect(bx + 1, by + 3, 12, 7);
      }
      if (animal.hp !== undefined && animal.maxHp && animal.hp < animal.maxHp) {
        drawPixelHpBar(ctx, cx, by - 4, animal.hp, animal.maxHp, 14, true, false);
      }
    }
  }

  // --- Tombstone Grave (16x16 at gx*16, gy*16) ---
  function drawGrave(ctx, grave) {
    if (!grave) return;
    var x = ((grave.gx | 0) * TILE);
    var y = ((grave.gy | 0) * TILE);
    var O = '#1f2937';

    // Earth mound
    ctx.fillStyle = '#4a3525';
    ctx.fillRect(x + 2, y + 12, 12, 3);
    ctx.fillStyle = '#6b4f3a';
    ctx.fillRect(x + 3, y + 11, 10, 2);

    // Rounded granite headstone
    ctx.fillStyle = O;
    ctx.fillRect(x + 4, y + 2, 8, 10);
    ctx.fillRect(x + 3, y + 4, 10, 8);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x + 5, y + 3, 6, 8);
    ctx.fillRect(x + 4, y + 5, 8, 6);
    // Stone bevel highlight
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x + 5, y + 3, 5, 1);
    ctx.fillRect(x + 4, y + 5, 1, 5);
    // Carved cross/emblem
    ctx.fillStyle = '#475569';
    ctx.fillRect(x + 7, y + 5, 2, 4);
    ctx.fillRect(x + 6, y + 6, 4, 1);

    // Memorial flowers & ribbon at base
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(x + 4, y + 11, 8, 1);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(x + 5, y + 10, 2, 2);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(x + 9, y + 10, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 7, y + 11, 2, 1);
  }

  // --- Crisp 48x48 Nearest-Neighbor DataURL Thumbnails ---
  function getThumbnailDataURL(kind, id) {
    var key = 'thumb:' + kind + ':' + id;
    if (cache[key]) return cache[key];

    var thumb = makeCanvas(48, 48);
    var tg = thumb.ctx;
    var src = null;

    if (kind === 'floor') {
      src = getFloorCanvas(id, 0, 0, 0);
    } else if (kind === 'wall') {
      src = getWallCanvas(id, false);
    } else if (kind === 'furniture') {
      src = getFurnitureSprite(id, 0, 0, false, false).canvas;
    }

    if (src) {
      var scale = Math.max(1, Math.floor(48 / Math.max(src.width, src.height)));
      var dw = src.width * scale;
      var dh = src.height * scale;
      var dx = Math.floor((48 - dw) / 2);
      var dy = Math.floor((48 - dh) / 2);
      tg.imageSmoothingEnabled = false;
      tg.drawImage(src, 0, 0, src.width, src.height, dx, dy, dw, dh);
    }

    var url = thumb.canvas.toDataURL('image/png');
    cache[key] = url;
    return url;
  }

  function getCharacterPortraitDataURL(appearance, dir, walkPhase) {
    var d = (dir === 'left' || dir === 'up' || dir === 'right') ? dir : 'down';
    var wp = (typeof walkPhase === 'number' && !isNaN(walkPhase)) ? walkPhase : 0;
    var appKey = JSON.stringify(appearance || {});
    var key = 'portrait:' + appKey + ':' + d + ':' + wp;
    if (cache[key]) return cache[key];

    var phaseRad = (wp >= 0 && wp <= 3 && wp === (wp | 0)) ? (wp * Math.PI / 2) : wp;
    var mini = makeCanvas(32, 32);
    drawCharacter(mini.ctx, {
      px: 16,
      py: 25,
      dir: d,
      pose: wp ? 'walk' : 'idle',
      walkPhase: phaseRad,
      blinkTimer: 1,
      appearance: appearance || {}
    }, 0);

    var out = makeCanvas(64, 64);
    out.ctx.imageSmoothingEnabled = false;
    out.ctx.drawImage(mini.canvas, 0, 0, 32, 32, 0, 0, 64, 64);
    var url = out.canvas.toDataURL('image/png');
    cache[key] = url;
    return url;
  }

  var PixelAssets = {
    TILE: TILE,
    GRID_W: GRID_W,
    GRID_H: GRID_H,
    WORLD_W: WORLD_W,
    WORLD_H: WORLD_H,
    FLOORS: FLOORS,
    WALLS: WALLS,
    CATEGORIES: CATEGORIES,
    FURNITURE_CATALOG: FURNITURE_CATALOG,
    FURNITURE_MAP: FURNITURE_MAP,
    CRAFT_RECIPES: CRAFT_RECIPES,
    CRAFT_RECIPE_MAP: CRAFT_RECIPE_MAP,
    APPEARANCE_OPTIONS: APPEARANCE_OPTIONS,
    drawFloor: drawFloor,
    drawWall: drawWall,
    drawFurniture: drawFurniture,
    drawCharacter: drawCharacter,
    drawRaider: drawRaider,
    drawPolice: drawPolice,
    drawWildlife: drawWildlife,
    drawGrave: drawGrave,
    drawProjectile: drawProjectile,
    drawPlumbob: drawPlumbob,
    drawBubble: drawBubble,
    getThumbnailDataURL: getThumbnailDataURL,
    getRecipeIconDataURL: getRecipeIconDataURL,
    getCharacterPortraitDataURL: getCharacterPortraitDataURL
  };

  if (typeof global !== 'undefined') {
    global.PixelAssets = PixelAssets;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PixelAssets;
  }
})(typeof window !== 'undefined' ? window : globalThis);
