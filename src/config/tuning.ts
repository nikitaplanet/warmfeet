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
      broodPouchBlizzard: -1, // 暴風雪中，家長一個人擋不住風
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
  // 擠擠團：玩家周圍 neighbourFactor × (兩者半徑和) 內的育幼團小企鵝算鄰居
  huddle: {
    neighbourFactor: 1.8,
    centreMin: 4, // 鄰居數 ≥ 此值 = 團中心，1 ~ 此值-1 = 外圍
  },
  // 天氣：平靜 → 預警 → 暴風雪 → 平靜
  weather: {
    warningSeconds: 8,
    blizzardMin: 30,
    blizzardMax: 40,
    firstCalmMin: 45, // 開局後第一次平靜期
    firstCalmMax: 70,
    calmMin: 50, // 之後的平靜期
    calmMax: 110,
    easeOutSeconds: 4, // 暴風雪結束後強度緩降
    // 視覺（全強度時）
    stormSky: 0xdde4ea, // 天空/霧顏色往灰白
    stormFogNear: 3,
    stormFogFar: 22, // 必須 ≥ 20，才看得到遠處育幼團
    stormHemiScale: 0.75,
    stormSunScale: 0.5,
    snow: {
      count: 1400,
      boxSize: 16, // 跟著鏡頭的方盒邊長（公尺）
      boxHeight: 6,
      windSpeed: 7, // 公尺/秒
      fallSpeed: 1.3,
      size: 7, // 像素（不隨距離縮放）
      opacity: 0.9,
    },
  },
  // 育幼團行為
  creche: {
    wanderRadius: 3.2, // 平常在育幼團中心這個半徑內閒逛
    wanderSpeed: 0.3,
    wanderSpeedVariance: 0.25, // ±比例
    pauseMin: 1,
    pauseMax: 4,
    arriveDistance: 0.12,
    packSpeed: 1, // 暴風雪前後往中心擠的最大速度
    packRamp: 2, // 距中心小於此值時吸引力線性變弱
    velocityTau: 0.35, // 速度平滑時間常數（秒）
    turnRate: 6,
    faceSpeed: 0.15, // 實際速度高於此才朝行進方向
    headingJitter: 0.35, // 擠在一起時各自朝向順風偏差（弧度）
    shiverAngle: 0.06, // 發抖：朝向來回擺動幅度（弧度）
    shiverFrequency: 28,
    separationIterations: 8,
    pushSpeed: 0.8, // 玩家擠進來時，每隻小企鵝被推開的速度上限
    squeezeSpeedFactor: 0.5, // 玩家貼著小企鵝時的移動速度倍率
    squeezeGap: 0.25, // 距離 < 半徑和 + 此值 × 玩家半徑 算貼著
  },
  // 螢幕邊緣箭頭（像素）：育幼團與家長共用
  edgeArrow: {
    size: 44,
    edgeMargin: 40,
    topMargin: 115,
    topMarginNarrow: 200, // 直式手機：讓出血量條與橫幅
    bottomMargin: 72,
    minGap: 88, // 兩個箭頭中心至少相隔
    nudgeStep: 0.1, // 太近時沿邊緣錯開的角度步長（弧度）
    nudgeMaxSteps: 14,
    keepOutGap: 8, // 與「叫」按鈕保持的距離
  },
  crecheArrow: { color: '#4f9bd9', label: '同伴' },
  parentArrow: { color: '#d9473f', label: '爸媽' },
  // 呼叫與回應
  call: {
    cooldown: 1.5, // 秒
    noteCount: 4,
    pitchLevels: 8,
    minDifferentNotes: 2, // 其他成年企鵝的叫聲至少有幾個音與家長不同
    nearbyRange: 10, // 公尺內的成年企鵝才可能回應
    maxOthers: 2,
    answerDelayBase: 0.5, // 回應延遲 = base + 距離 × perMetre
    answerDelayPerMetre: 0.03,
    otherStagger: 0.25, // 其他成年企鵝依距離排序，每位再晚一點
    answerSeconds: 2.5, // 符號與光暈持續
    fadeIn: 0.15,
    fadeOut: 0.5,
    glowStrength: 0.18,
    glowColor: 0xff6a4d,
    headLift: 0.25, // 符號在成年企鵝頭頂上方（公尺）
    pulseSeconds: 0.9, // 小企鵝呼叫圈
    pulseSize: 150, // 像素直徑
    glyph: {
      minY: 120, // 頭頂高出畫面時，符號底部最高貼到這裡（像素）
      barMin: 5,
      barStep: 4,
      barWidth: 6,
      coral: '#d9473f',
      grey: '#8a929b',
    },
    button: { size: 72, right: 16, bottom: 56 }, // 「叫」按鈕（像素）
    audio: {
      master: 0.35,
      chickGain: 0.2,
      parentGain: 0.3,
      otherGain: 0.18,
      rolloffMetres: 8, // 距離增益 = 1 / (1 + 距離 / 此值)
      minDistanceGain: 0.12,
      chickFreqFrom: 1700,
      chickFreqTo: 2700,
      chickSeconds: 0.16,
      adultBaseFreq: 200,
      adultSemitonesPerLevel: 2,
      noteSeconds: 0.2,
      noteGap: 0.07,
      nasalFreq: 1100, // 帶通濾波中心（鼻音感）
      nasalQ: 4,
    },
  },
  // 存檔（localStorage）
  save: {
    key: 'warmfeet.save',
    intervalSeconds: 5, // 自動存檔間隔
    maxElapsed: 1e7, // 合法遊玩秒數上限（超過視為壞檔）
  },
  // 重新開始按鈕（左下角）
  restart: {
    size: 48, // 按鈕直徑（px），觸控最小 44
    margin: 12, // 離螢幕邊緣（px）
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
    startOffset: 0.55, // 開場站在家長前方這個距離（+z 側），在取暖圈內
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
    fogNear: 14,
    fogFar: 70,
    moundCount: 120,
    adultRadius: 0.3,
    adultHeight: 1.15,
    // 冰島：邊緣半徑 = radius * (1 + Σ amp·sin(k·角度 + 隨機相位))
    island: {
      radius: 24, // 平均半徑（公尺）
      harmonics: [
        { k: 2, amp: 0.08 },
        { k: 3, amp: 0.06 },
        { k: 5, amp: 0.04 },
      ], // 振幅上限合計 18%，實際每個隨機取 60–100%
      rimSegments: 192, // 邊緣取樣數
      height: 0.25, // 冰面高出海面
      depth: 1.5, // 側面往下延伸
      edgeMargin: 0.25, // 玩家停在邊緣內側這麼遠
      seaSize: 1200,
      iceTile: 8, // 冰面紋理每張貼圖涵蓋的公尺
    },
    // 企鵝群
    colony: {
      edgeClearance: 1, // 所有企鵝（含半徑）離島緣至少這麼遠
      parentMaxFromCentre: 8,
      adultCount: 13, // 家長以外的成年企鵝
      adultSpacing: 2.5,
      adultParentGap: 3,
      adultChickGap: 1.8, // 成年企鵝離育幼團小企鵝的最小距離
      chickCount: 18,
      chickSpacingMin: 0.7,
      chickSpacingMax: 1.5, // 每隻至少有一隻鄰居在這距離內（鬆散成團）
      crecheRadius: 2.5, // 起始散布半徑，放不下時自動加大
      crecheMinFromParent: 9,
      crecheRange: 5, // 離家長 9–14 公尺
      crecheEdgeInset: 4, // 育幼團中心離島緣至少
    },
  },
} as const;
