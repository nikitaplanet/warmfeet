// 遊戲可調數值（初始值）
export const TUNING = {
  // 體溫
  bodyTemp: {
    min: 0,
    max: 100,
    // 0.1 版：離家長中心超過 safeRadius（公尺）後依距離失溫
    safeRadius: 4,
    baseDrain: 1, // 剛過安全半徑時每秒掉的體溫
    drainPerMetre: 0.25, // 每多一公尺，每秒多掉的體溫
    maxDrain: 8, // 每秒掉溫上限
    // 每秒體溫變化
    perSecond: {
      broodPouch: 12, // 在育兒袋內
      huddleCentre: 6, // 擠擠團中心
      huddleEdge: -0.5, // 擠擠團邊緣
      stillAirIce: -2, // 無風冰面（0.1 版不用，改用下方距離規則）
      strongWind: -4, // 強風
    },
  },
  // 生命值
  hp: {
    min: 0,
    max: 100,
    start: 100,
    drainAtZeroTemp: 4, // 體溫 0 時每秒扣 HP
    recoverInZone: 6, // 取暖圈內每秒回 HP
  },
  // 取暖、發抖、白茫茫
  warmth: {
    // 取暖圈半徑 = 家長半徑 + 小企鵝半徑 + zoneReach，隨小企鵝長大而變大，確保碰到家長仍進得去
    zoneReach: 0.36,
    shiverBelow: 40, // 低於此體溫開始發抖
    shiverMaxOffset: 0.012, // 體溫 0 時的最大抖動位移（公尺）
    shiverFrequency: 38, // 抖動頻率（弧度/秒）
    restoreHp: 60, // 白茫茫醒來後的 HP
    restoreTemp: 30, // 白茫茫醒來後的體溫
    coldHintBelow: 60, // 第一次低於此值顯示提示
    frostStartBelow: 70, // 低於此值霜開始出現
    frostCurve: 0.8, // 霜強度曲線指數
    whiteoutFadeIn: 0.9, // 淡入白（秒）
    whiteoutHold: 0.5, // 全白停留（秒）
    whiteoutFadeOut: 1.3, // 淡出白（秒），此時已可移動
    wakeGap: 0.11, // 醒來時與家長碰撞邊緣的間隙（距離 = 兩半徑 + 此值）
    hintSeconds: 6, // 提示顯示時間
  },
  // 飽足度
  satiety: {
    min: 0,
    max: 100,
    decayPerSecond: 0.2, // 每秒下降
    perFeeding: 35, // 每次餵食增加
    lowThreshold: 30, // 低於此值視為飢餓
    lowHeatLossMultiplier: 1.5, // 飢餓時失溫倍率
  },
  // 玩家（小企鵝）
  player: {
    walkSpeed: 1.2, // 公尺/秒（第 1 天）
    walkSpeedMax: 1.6, // 公尺/秒（長到最大時）
    accelTime: 0.15, // 加速時間常數（秒）
    decelTime: 0.12, // 減速時間常數（秒）
    turnRate: 12, // 轉向平滑係數（越大越快）
    radius: 0.14, // 碰撞半徑（scale 1 時）
    height: 0.3,
    waddleFrequency: 9, // 搖擺相位速度（弧度/秒，滿速時）
    waddleRoll: 0.18, // 左右傾角（弧度）
    waddleBob: 0.012, // 上下起伏（公尺）
    startX: 0,
    startZ: -1.95, // 開場就站在家長腳邊的取暖圈內
  },
  // 時間與成長
  clock: {
    secondsPerDay: 12, // 一天 = 12 秒遊玩時間（150 天約 30 分鐘）
  },
  growth: {
    fullGrownDay: 150, // 第 1 天 scale 1，到這天長到最大
    maxScale: 2.67, // 約 0.8 公尺高
    easeSeconds: 1, // 跨天時長大的緩動時間
  },
  // 鏡頭（distance、targetHeight、minHeight 為 scale 1 的值，會隨 scale 放大）
  camera: {
    fov: 60,
    distance: 1.4, // 與小企鵝的距離
    targetHeight: 0.22, // 注視點離地高度
    initialPitch: 0.28,
    minPitch: 0.1, // 弧度，避免進入冰面
    maxPitch: 1.1, // 避免正上方
    minHeight: 0.08, // 鏡頭離地下限
    followSharpness: 10, // 跟隨平滑係數
    lookSensitivity: 0.005, // 弧度/像素
  },
  // 輸入
  input: {
    joystickRadius: 56, // 像素
    joystickDeadzone: 0.12,
  },
  // 世界
  world: {
    walkRadius: 60,
    groundSize: 400,
    fogNear: 14,
    fogFar: 75,
    moundCount: 220,
    moundExtent: 80, // 雪堆散布半徑
    parentX: 0,
    parentZ: -2.5,
    adultRadius: 0.3,
    adultHeight: 1.15,
  },
} as const;
