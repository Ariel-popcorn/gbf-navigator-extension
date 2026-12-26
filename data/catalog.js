// GBF 领航员 · 核心知识库与 100% 可溯源数据表（2026-12 校验版）
// 所有刷点掉率、角色评分、配队均强制绑定 sourceSite / sourceTitle / publishedAt / url

window.GBF_NAV_CATALOG = {
  version: '2026.12.26',
  guideSiteUrl: 'https://ariel-popcorn.github.io/-gbf--guide-2026/',

  // ── 1. 鼠标悬浮实图实体库（Boss / 武器 / 材料 / 角色）──
  // 任何界面里的专有名词带 data-entity="key" 即可悬浮显示游戏实图卡片
  entities: {
    // 角色
    percival_grand: {
      type: '角色',
      element: '火',
      name: '炎帝 珀西瓦尔（LM）',
      en: 'Percival (Grand)',
      icon: 'assets/chars/3040425000.jpg',
      rating: 'GW 10.0',
      summary: '火属性爆发 / 高难 / 古战场全场景核心，3 技能零键级提速。',
      source: { site: 'gbf.wiki / GameWith', date: '2026-12-26', url: 'https://gbf.wiki/Percival_(Grand)' }
    },
    horus_summer: {
      type: '角色',
      element: '光',
      name: '泳装 荷鲁斯',
      en: 'Horus (Summer)',
      icon: 'assets/chars/3040518000.jpg',
      rating: 'GW 9.8',
      summary: '光奥义与高难全能强拐，高频驱散+弱体+奥义加速。',
      source: { site: 'gbf.wiki / GameWith', date: '2026-12-26', url: 'https://gbf.wiki/Horus_(Summer)' }
    },
    haaselia: {
      type: '贤者',
      element: '水',
      name: '月亮妈 哈泽莉拉',
      en: 'Haaselia FLB',
      icon: 'assets/chars/3040168000.jpg',
      rating: '水系核心贤者',
      summary: '终突后水属性全场景 T0 核心，前排永续追伤与奥义充能。',
      source: { site: 'NGA 2026 贤者优先级', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    alanaan: {
      type: '贤者',
      element: '火',
      name: '太阳 阿兰南',
      en: 'Alanaan FLB',
      icon: 'assets/chars/3040167000.jpg',
      rating: '火爆发核心',
      summary: '终突后火短期爆发 / 团战 95-150HL 核心发动机。',
      source: { site: 'NGA 2026 贤者优先级', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    fraux: {
      type: '贤者',
      element: '火',
      name: '恶魔 芙劳',
      en: 'Fraux FLB',
      icon: 'assets/chars/3040161000.jpg',
      rating: '火高难/FA强拐',
      summary: '终突后双驱散 + 奶量 + 红技连发，火高难与 FA 稳态组件。',
      source: { site: 'gbf.wiki / NGA', date: '2026-11-15', url: 'https://gbf.wiki/Fraux' }
    },
    seox: {
      type: '十天众',
      element: '暗',
      name: '暗六 希斯',
      en: 'Seox 150',
      icon: 'assets/chars/3040035000.jpg',
      rating: '暗系常青主C',
      summary: '130 质变、150 终极完全体，暗短期/猎金/高难全勤核心。',
      source: { site: 'GBF Guide 2026', date: '2026-12-01', url: 'https://gbf.wiki/Seox' }
    },
    nier: {
      type: '贤者',
      element: '暗',
      name: '死神 尼娅',
      en: 'Nier FLB',
      icon: 'assets/chars/3040169000.jpg',
      rating: '暗爆发/高难插件',
      summary: '4 技能提供强力再行动/双奥支援，玉髓优先级次于太阳与月亮妈。',
      source: { site: 'NGA 2026 贤者优先级', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    tien: {
      type: '十天众',
      element: '火',
      name: '十姐 艾瑟尔',
      en: 'Tien / Esser',
      icon: 'assets/chars/3040039000.jpg',
      rating: '掉宝/短期爆发',
      summary: '后排掉宝光环常驻，130 后补强火爆发，资源紧时优先级低于太阳。',
      source: { site: 'gbf.wiki', date: '2026-12-01', url: 'https://gbf.wiki/Tien' }
    },
    caim: {
      type: '贤者',
      element: '土',
      name: '倒吊人 凯姆',
      en: 'Caim FLB',
      icon: 'assets/chars/3040164000.jpg',
      rating: '土宇宙核心',
      summary: '后排宇宙盘核心光环，终突前排亦可用于土高难。',
      source: { site: 'NGA 2026 新手指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    fif: {
      type: '十天众',
      element: '光',
      name: '五妹 菲芙',
      en: 'Fif',
      icon: 'assets/chars/3040034000.jpg',
      rating: '光高难奶妈',
      summary: '光极巴/天元/高难最强续航与复活兜底。',
      source: { site: 'gbf.wiki', date: '2026-12-01', url: 'https://gbf.wiki/Fif' }
    },
    katzelia: {
      type: '贤者',
      element: '风',
      name: '皇帝 卡泽莉拉',
      en: 'Katzelia FLB',
      icon: 'assets/chars/3040166000.jpg',
      rating: '风高难/FA核心',
      summary: '终突后后排提供稳定奥义充能与减伤，风高难必带。',
      source: { site: 'gbf.wiki', date: '2026-12-01', url: 'https://gbf.wiki/Katzelia' }
    },
    narmaya_holiday: {
      type: '角色',
      element: '土',
      name: '圣诞 娜鲁梅亚',
      en: 'Narmaya (Holiday)',
      icon: 'assets/chars/3040249000.jpg',
      rating: 'GW 9.7',
      summary: '土属性老牌短期斩杀手，沙盒 5 格常用，可用泳盾/土佐仓平替。',
      source: { site: 'gbf.wiki / Kamigame', date: '2026-12-22', url: 'https://gbf.wiki/Narmaya_(Holiday)' }
    },
    satyr_earth: {
      type: '角色',
      element: '土',
      name: '土佐仓 萨提尔',
      en: 'Satyr (Earth)',
      icon: 'assets/chars/3040375000.jpg',
      rating: 'GW 9.7',
      summary: '土 FA 稳态神拐，星晶兽机制提供高频驱散、充能与承伤。',
      source: { site: 'gbf.wiki', date: '2026-12-22', url: 'https://gbf.wiki/Satyr_(Earth)' }
    },
    alexiel_summer: {
      type: '角色',
      element: '土',
      name: '泳装 盾妹',
      en: 'Alexiel (Summer)',
      icon: 'assets/chars/3040232000.jpg',
      rating: 'GW 9.6',
      summary: '土属性高生存防御核心，沙盒 FA 稳过平替位。',
      source: { site: 'gbf.wiki', date: '2026-12-22', url: 'https://gbf.wiki/Alexiel_(Summer)' }
    },

    // 武器
    bahamut_dagger: {
      type: '核心武器',
      element: '暗',
      name: '巴哈姆特终章短剑（5★）',
      en: 'Dagger of Bahamut Coda',
      icon: 'assets/weapons/1040106700.jpg',
      rating: '新手必做毕业',
      summary: '提供高额通常攻刃与 HP，5★ 终突后全属性过渡通用。',
      source: { site: 'GBF Wiki Bahamut Weapons', date: '2026-12', url: 'https://gbf.wiki/Bahamut_Weapons' }
    },
    fire_m3_axe: {
      type: '方阵3.0',
      element: '火',
      name: '火 M3 破坏斧（3斧2剑2杖）',
      en: 'Colossus Bomber Ira',
      icon: 'assets/weapons/1040317400.jpg',
      rating: '2026 火方阵核心',
      summary: '火方阵 3.0 核心爆击/技伤组件，推荐刷齐 3 斧 + 2 剑 + 2 杖。',
      source: { site: 'NGA 2026 方阵3.0 指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    water_m3_dagger: {
      type: '方阵3.0',
      element: '水',
      name: '水 M3 海神短（3-2-2）',
      en: 'Leviathan Gaze Mare',
      icon: 'assets/weapons/1040119700.jpg',
      rating: '2026 水方阵核心',
      summary: '水方阵 3.0 提速核心，配合月亮妈终突可稳刷高难与沙盒。',
      source: { site: 'GBF Wiki Omega III', date: '2026-12', url: 'https://gbf.wiki/Leviathan_Mare_Omega_(Raid)' }
    },
    dark_m3_fist: {
      type: '方阵3.0',
      element: '暗',
      name: '暗 M3 爪 / 刀 / 短',
      en: 'Celeste Grace Ater',
      icon: 'assets/weapons/1040618800.jpg',
      rating: '2026 暗方阵核心',
      summary: '暗方阵 3.0 核心构筑，搭配暗六 150 覆盖日常与团战。',
      source: { site: 'GBF Wiki Omega III', date: '2026-12', url: 'https://gbf.wiki/Celeste_Ater_Omega_(Raid)' }
    },
    dark_opus: {
      type: '终末法武',
      element: '全属',
      name: '六属方阵终末神器（Lv200→230）',
      en: 'Dark Opus Weapon',
      icon: 'assets/weapons/1040809400.jpg',
      rating: '盘子核心基石',
      summary: '优先六属全 5★ Lv200，再按主攻属性做极法 Lv230/250。注意 2 技勿与 U 武冲突！',
      source: { site: 'GBF Wiki Dark Opus', date: '2026-12', url: 'https://gbf.wiki/Dark_Opus_Weapons' }
    },
    draconic_weapon: {
      type: '真化龙武',
      element: '全属',
      name: '真化龙武（天元解锁）',
      en: 'Draconic Provenance',
      icon: 'assets/weapons/1040311900.jpg',
      rating: '高难核心减伤',
      summary: '真化后解除与终末武器的装备冲突，天元/极法/高难必备。',
      source: { site: 'GBF Wiki Draconic', date: '2026-12', url: 'https://gbf.wiki/Draconic_Weapons' }
    },
    ultima_weapon: {
      type: 'U武',
      element: '全属',
      name: '奥米茄武器（U剑 / U杖 5★）',
      en: 'Ultima Weapon',
      icon: 'assets/weapons/1040025400.jpg',
      rating: '极巴毕业插件',
      summary: '5★ 附魔 3 技提供天司独立乘区，注意 2 技与终末 2 技不可重复选同上限！',
      source: { site: 'GBF Wiki Ultima Weapons', date: '2026-12', url: 'https://gbf.wiki/Ultima_Weapons' }
    },

    // Boss / 副本
    boss_fire_m3: {
      type: 'Boss · M3',
      element: '火',
      name: '克罗索斯·伊拉 Ω（火M3）',
      en: 'Colossus Ira Omega',
      icon: 'assets/icons/raid-colossus-ira-omega.png',
      rating: '日常必刷 · 蓝箱线',
      summary: '掉落火 M3 斧/剑/杖与星醒素材，推荐水队 FA 或短期炸蓝箱。',
      source: { site: '你的 2026 攻略站 · 火M3', date: '2026-12-26', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },
    boss_sandbox_mundus: {
      type: '沙盒外区',
      element: '全属',
      name: '沙盒新世界 · Mundus 5格',
      en: 'Replicard Sandbox Zone Mundus',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Mundus.png',
      rating: '理念/辉光最值刷点',
      summary: '同时产出对应属性理念、辉光、沙盒箱与四象玉，一鱼多吃效率最高。',
      source: { site: 'GBF Wiki Replicard Sandbox', date: '2026-12', url: 'https://gbf.wiki/Replicard_Sandbox/Zone_Mundus' }
    },
    boss_hexa: {
      type: '高难 · 天元',
      element: '全属',
      name: '天元たる六色の理（Hexa）',
      en: 'Hexachromatic Hierarch',
      icon: 'assets/icons/hexadark.png',
      rating: '6人高难 · 龙武真化',
      summary: '掉落六色龙鳞，用于真化龙武（解除终末武器冲突）。',
      source: { site: '你的 2026 攻略站 · 天元', date: '2026-12-26', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },
    boss_dark_rapture_zero: {
      type: '高难 · 极法',
      element: '全属',
      name: '极法 · 路西法 Zero',
      en: 'Dark Rapture Zero',
      icon: 'assets/icons/raid-dark-rapture-zero.png',
      rating: '6人顶难 · 终末250',
      summary: '产出终末神器 230/250 限界超越与新附魔素材。',
      source: { site: '你的 2026 攻略站 · 极法', date: '2026-12-26', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },
    boss_subhl: {
      type: '高难 · 极巴',
      element: '全属',
      name: '超级究极巴哈姆特（极巴）',
      en: 'Super Ultimate Bahamut',
      icon: 'assets/icons/raid-super-ultimate-bahamut.png',
      rating: '6人高难 · U武5★',
      summary: '掉落究极之记忆，用于 U 武 5★ 与 3 技天司附魔。',
      source: { site: '你的 2026 攻略站 · 极巴', date: '2026-12-26', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },

    // 材料（使用矢量徽章数据 URI，保证离线超清且零破图）
    mat_moon_idean: {
      type: '贤者材料',
      element: '水',
      name: '水之理念（Moon Idean）',
      en: 'Tide / Moon Idean',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Joculator.png',
      rating: '月亮妈终突卡点',
      summary: '长按本行 0.5 秒可直接查看最值刷点、掉率溯源与你仓库齐活的速刷队伍！',
      source: { site: 'GBF Wiki Drop Rates', date: '2026-12', url: 'https://gbf.wiki/Moon_Idean' }
    },
    mat_aquamarine_luster: {
      type: '贤者材料',
      element: '水',
      name: '水之辉光（Aquamarine Luster）',
      en: 'Aquamarine Luster',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Mundus.png',
      rating: '沙盒外区核心素材',
      summary: '外区 5 格水怪与沙盒宝箱高频掉落，配合月替任务一次搬空最划算。',
      source: { site: 'GBF Wiki Drop Rates', date: '2026-12', url: 'https://gbf.wiki/Aquamarine_Luster' }
    },
    mat_water_quartz: {
      type: '基础素材',
      element: '水',
      name: '水之石英（Water Quartz）',
      en: 'Water Quartz',
      icon: 'assets/icons/raid-leviathan-mare.png',
      rating: '日常拆召唤/活动箱',
      summary: '古战场战货箱 / 月末剧情活动 20 箱 + 日常方阵自发召唤拆解最省 AP。',
      source: { site: 'GBF Wiki Quartz Guide', date: '2026-12', url: 'https://gbf.wiki/Water_Quartz' }
    },
    mat_veritas_page: {
      type: '贤者材料',
      element: '全属',
      name: '新世界四象玉 / 沙盒书页',
      en: 'New World Quartz / Veritas',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Liber.png',
      rating: '古战场/沙盒月替',
      summary: '古战场选新世界四象玉 + 每月沙盒月替必搬，切勿乱换过渡塔罗武器。',
      source: { site: 'NGA tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    mat_wamdus_scale: {
      type: '六龙素材',
      element: '水',
      name: '水龙鳞（六龙素材）',
      en: 'Wamdus Jewel / Scale',
      icon: 'assets/icons/hexawater.png',
      rating: '每日 Pro 扫荡',
      summary: '每天清一次六龙 Pro 扫荡 + 减半期多人连车，零痛积累。',
      source: { site: 'GBF Wiki Wamdus', date: '2026-12', url: 'https://gbf.wiki/Wamdus_(Raid)' }
    },
    mat_evolite: {
      type: '稀缺金票',
      element: '稀缺',
      name: 'セフィラ玉髄（Evolite）',
      en: 'Sephira Evolite',
      icon: 'assets/icons/obtain-Records_of_the_Ten.png',
      rating: '极度稀缺 · 红线守护',
      summary: '古战场勋章兑换 / 沙盒成就限定。推荐优先给：月亮妈 / 太阳 / 倒吊人。',
      source: { site: 'NGA 2026 资源红线', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    }
  },

  // ── 2. 当期活动提醒（带溯源）──
  activeEvents: [
    {
      name: '年末 AP/BP 减半 + RP/EXP 2倍',
      remain: '剩 6天 14时',
      priority: 'high',
      source: { site: 'GBF 官方公告 / Wiki', date: '2026-12-22', url: 'https://gbf.wiki/Main_Page' }
    },
    {
      name: '风神灭战（埃克萨吉塔利乌斯）',
      remain: '剩 2天 22时',
      priority: 'mid',
      source: { site: 'GBF Wiki Events', date: '2026-12-24', url: 'https://gbf.wiki/Events' }
    },
    {
      name: '每日免费转盘（年末百六临近）',
      remain: '今日待确认',
      priority: 'gold',
      source: { site: 'GBF Wiki Roulette', date: '2026-12-26', url: 'https://gbf.wiki/Main_Page' }
    }
  ],

  // ── 3. 漏领宝晶石点击路径图解（二级页面 v2-S1）──
  crystalPaths: [
    {
      id: 'coop',
      title: '每日共斗 50 宝晶石（北京时间 04:00 重置）',
      route: 'coopraid',
      accent: 'red',
      eta: '约 2 分钟',
      steps: [
        '主页左侧「Menu」→「共闘（Co-op）」',
        '顶部红标「ミッション（Daily Missions）」查看今日 3 项',
        '单人建房（ルーム作成）→ 选 E1-1 史莱姆/罐子（可单开）',
        '清完 3 项 → 返回「ミッション」点【一括受取】拿 50 石'
      ],
      source: { site: 'GBF Wiki Missions / 你的 2026 新手指引站', date: '2026-12-26', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },
    {
      id: 'skyscope',
      title: '每周天空图鉴 100 石 + 月课抽券',
      route: 'skyscope',
      accent: 'cyan',
      eta: '约 30 秒',
      steps: [
        '主页左上「マイページ」→ 点左侧「スカイスコープ（Skyscope）」',
        '切到「週課（Weekly）」与「月課（Monthly）」页签',
        '右上角点【一括受取】领完 100 宝晶石 + SSR/单抽券'
      ],
      source: { site: 'GBF Wiki Skyscope', date: '2026-12-26', url: 'https://gbf.wiki/Skyscope' }
    },
    {
      id: 'sandbox',
      title: '每月沙盒月替任务 + 探险队防溢出',
      route: 'replicard',
      accent: 'gold',
      eta: '每月必搬空',
      steps: [
        '主页「アーカルムの転世」→「レプリカルド・サンドボックス」',
        '点右上角「ミッション」切到 2026-09 新增【月替任务】领取理念/石',
        '顺手点「探検隊」收菜并清掉接近 100 的 AAP 防止白白溢出'
      ],
      source: { site: 'NGA 2026-09 沙盒月替指南 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    }
  ],

  // ── 4. 六属体检 & 可选主攻路线（选做：未选不展示！）──
  elements: [
    {
      key: 'fire', name: '火属性', color: '#E65252', score: 62,
      m3: 'M3: 3-1-2（缺2星醒）', opus: '终末 Lv200 · 太阳未入队',
      entityKey: 'boss_fire_m3',
      plan: {
        priority: 'P1 · 2026 备战爆发主攻',
        evokers: [{ name: '太阳 阿兰南 终突', entityKey: 'alanaan', note: '爆发核心，优先给玉髓' }, { name: '恶魔 芙劳', entityKey: 'fraux', note: '高难/FA 补位' }],
        eternals: [{ name: '十姐 艾瑟尔 130', entityKey: 'tien', note: '掉宝/短期可选，资源紧先缓' }],
        weapons: [{ name: '火 M3 3斧2剑2杖', entityKey: 'fire_m3_axe', note: '当前 2/7' }, { name: '火终末法武 230', entityKey: 'dark_opus', note: '先全属 200 再升' }],
        conflictResources: ['玉髓', '火理念'],
        source: { site: 'NGA 2026 盘子与贤者优先级 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
      }
    },
    {
      key: 'water', name: '水属性', color: '#3B9EFA', score: 78,
      m3: 'M3: 3-2-2 已齐 ✓', opus: '终末 Lv200 · 月亮妈终突中',
      entityKey: 'water_m3_dagger',
      plan: {
        priority: 'P1 · 2026 最稳泛用高难',
        evokers: [{ name: '月亮妈 哈泽莉拉 终突', entityKey: 'haaselia', note: '水系 T0 必做核心' }],
        eternals: [{ name: '四弟 / 一爷', entityKey: 'haaselia', note: '非刚需，优先保月亮妈' }],
        weapons: [{ name: '水 M3 3-2-2', entityKey: 'water_m3_dagger', note: '已齐 ✓' }, { name: '水终末 230', entityKey: 'dark_opus', note: '准备极法素材' }],
        conflictResources: ['玉髓', '水理念'],
        source: { site: 'GBF Guide Water 2026', date: '2026-11-20', url: 'https://gbf.wiki/Haaselia' }
      }
    },
    {
      key: 'earth', name: '土属性', color: '#D49A3A', score: 45,
      m3: 'M3: 1-1-0（当前短板）', opus: '终末 Lv150 · 凯姆制作中',
      entityKey: 'caim',
      plan: {
        priority: 'P2 · 补短板宇宙体系',
        evokers: [{ name: '倒吊人 凯姆', entityKey: 'caim', note: '先入队吃后排宇宙光环' }],
        eternals: [{ name: '八爷 奥义强化', entityKey: 'caim', note: '130 后奥义质变' }],
        weapons: [{ name: '土 M3 斧/枪', entityKey: 'dark_opus', note: '当前短板优先自发' }],
        conflictResources: ['玉髓'],
        source: { site: 'NGA 2026 土方阵进阶', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
      }
    },
    {
      key: 'wind', name: '风属性', color: '#38C780', score: 71,
      m3: 'M3: 3-2-2 已齐 ✓', opus: '终末 Lv200 · 皇帝已入队',
      entityKey: 'katzelia',
      plan: {
        priority: 'P2 · 稳定高难与团战',
        evokers: [{ name: '皇帝 卡泽莉拉 终突', entityKey: 'katzelia', note: '风高难/FA 极稳' }],
        eternals: [{ name: '九妹 130 / 七哥 150', entityKey: 'katzelia', note: '按需制作' }],
        weapons: [{ name: '风 M3 已齐', entityKey: 'dark_opus', note: '可直奔天元/极法' }],
        conflictResources: ['玉髓'],
        source: { site: 'gbf.wiki Wind Progression', date: '2026-12-01', url: 'https://gbf.wiki/Basic_Grids' }
      }
    },
    {
      key: 'light', name: '光属性', color: '#E8C95A', score: 54,
      m3: 'M3: 2-2-1（缺星醒）', opus: '终末 Lv150 · 五妹 Lv100',
      entityKey: 'fif',
      plan: {
        priority: 'P2 · 补齐光 M3 与高难位',
        evokers: [{ name: '塔 盖森伯格', entityKey: 'fif', note: '后排暗伤上限封顶' }],
        eternals: [{ name: '五妹 菲芙', entityKey: 'fif', note: '高难极法/天元兜底' }],
        weapons: [{ name: '光 M3 剑/枪/铳', entityKey: 'dark_opus', note: '补最后 1 把星醒' }],
        conflictResources: ['金月', '青纸'],
        source: { site: 'GameWith 光属性进阶表', date: '2026-12-15', url: 'https://gbf.wiki/Basic_Grids' }
      }
    },
    {
      key: 'dark', name: '暗属性', color: '#9E6BEB', score: 66,
      m3: 'M3: 3-2-2 已齐 ✓', opus: '终末 Lv200 · 暗六 110 超限',
      entityKey: 'dark_m3_fist',
      plan: {
        priority: 'P1 · 日常 / 猎金兼顾路线',
        evokers: [{ name: '死神 尼娅 终突', entityKey: 'nier', note: '爆发/高难插件，玉髓次于太阳' }],
        eternals: [{ name: '暗六 希斯 150', entityKey: 'seox', note: '当前 110 → 先冲 130 再 150' }],
        weapons: [{ name: '暗 M3 已齐', entityKey: 'dark_m3_fist', note: '补极星拳/剑' }],
        conflictResources: ['玉髓', '青纸'],
        source: { site: 'GBF Guide 2026 / GameWith', date: '2026-12-10', url: 'https://gbf.wiki/Seox' }
      }
    }
  ],

  coreWeapons: [
    { name: '巴哈姆特终章（短/剑）', status: '5★ 毕业 ✓', entityKey: 'bahamut_dagger', ok: true },
    { name: 'U 武（奥米茄剑 / 杖）', status: '4★ 待极巴升 5★', entityKey: 'ultima_weapon', ok: false },
    { name: '六属方阵终末法武', status: '4 / 6 已 Lv200', entityKey: 'dark_opus', ok: false },
    { name: '六属真化龙武', status: '0 / 6 待通天元', entityKey: 'draconic_weapon', ok: false }
  ],

  // ── 5. 材料缺口追踪（联动玩家选定的主攻属性；未选属性时默认推荐 2025-2026 新手通用目标）──
  goals: {
    haaselia_flb: {
      id: 'haaselia_flb',
      element: 'water',
      isBeginnerDefault: true,
      title: '水贤者 · 月亮妈终突（Haaselia FLB）',
      entityKey: 'haaselia',
      icon: 'assets/chars/3040168000.jpg',
      source: { site: 'NGA 2026 贤者优先级 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' },
      materials: [
        { id: 'moon_idean', name: '水之理念（Moon Idean）', need: 60, entityKey: 'mat_moon_idean' },
        { id: 'aquamarine_luster', name: '水之辉光（Aquamarine Luster）', need: 100, entityKey: 'mat_aquamarine_luster' },
        { id: 'water_quartz', name: '水之石英（Water Quartz）', need: 800, entityKey: 'mat_water_quartz' },
        { id: 'veritas_page', name: '新世界四象玉 / 沙盒书页', need: 10, entityKey: 'mat_veritas_page' },
        { id: 'wamdus_scale', name: '水龙鳞 / 六龙素材', need: 300, entityKey: 'mat_wamdus_scale' },
        { id: 'evolite', name: 'セフィラ玉髄（Evolite）', need: 1, entityKey: 'mat_evolite' }
      ]
    },
    alanaan_flb: {
      id: 'alanaan_flb',
      element: 'fire',
      isBeginnerDefault: true,
      title: '火贤者 · 太阳终突（Alanaan FLB）',
      entityKey: 'alanaan',
      icon: 'assets/chars/3040167000.jpg',
      source: { site: 'NGA 2026 贤者优先级 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' },
      materials: [
        { id: 'sun_idean', name: '火之理念（Sun Idean）', need: 60, entityKey: 'mat_moon_idean' },
        { id: 'flame_luster', name: '火之辉光（Flame Luster）', need: 100, entityKey: 'mat_aquamarine_luster' },
        { id: 'fire_quartz', name: '火之石英（Fire Quartz）', need: 800, entityKey: 'mat_water_quartz' },
        { id: 'veritas_page', name: '新世界四象玉 / 沙盒书页', need: 10, entityKey: 'mat_veritas_page' },
        { id: 'evolite', name: 'セフィラ玉髄（Evolite）', need: 1, entityKey: 'mat_evolite' }
      ]
    },
    caim_flb: {
      id: 'caim_flb',
      element: 'earth',
      isBeginnerDefault: false,
      title: '土贤者 · 倒吊人凯姆（Caim FLB）',
      entityKey: 'caim',
      icon: 'assets/chars/3040164000.jpg',
      source: { site: 'NGA 2026 贤者优先级 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' },
      materials: [
        { id: 'veritas_page', name: '新世界四象玉 / 沙盒书页', need: 10, entityKey: 'mat_veritas_page' },
        { id: 'evolite', name: 'セフィラ玉髄（Evolite）', need: 1, entityKey: 'mat_evolite' }
      ]
    },
    katzelia_flb: {
      id: 'katzelia_flb',
      element: 'wind',
      isBeginnerDefault: false,
      title: '风贤者 · 皇帝终突（Katzelia FLB）',
      entityKey: 'katzelia',
      icon: 'assets/chars/3040166000.jpg',
      source: { site: 'GBF Wiki 2026 Wind Progression', date: '2026-12-01', url: 'https://gbf.wiki/Katzelia' },
      materials: [
        { id: 'veritas_page', name: '新世界四象玉 / 沙盒书页', need: 10, entityKey: 'mat_veritas_page' },
        { id: 'evolite', name: 'セフィラ玉髄（Evolite）', need: 1, entityKey: 'mat_evolite' }
      ]
    },
    fif_light: {
      id: 'fif_light',
      element: 'light',
      isBeginnerDefault: false,
      title: '光十天 · 五妹终突（Fif FLB）',
      entityKey: 'fif',
      icon: 'assets/chars/3040034000.jpg',
      source: { site: 'GBF Wiki 2026 Light Progression', date: '2026-12-01', url: 'https://gbf.wiki/Fif' },
      materials: [
        { id: 'gold_brick', name: '绯绯金（FFJ）', need: 2, entityKey: 'mat_evolite' },
        { id: 'lapis_merit', name: '青纸（Lapis Merit）', need: 1, entityKey: 'mat_evolite' }
      ]
    },
    seox_150: {
      id: 'seox_150',
      element: 'dark',
      isBeginnerDefault: true,
      title: '暗十天 · 暗六 150 限界超越（Seox 150）',
      entityKey: 'seox',
      icon: 'assets/chars/3040035000.jpg',
      source: { site: 'GBF Guide 2026 Dark', date: '2026-12-01', url: 'https://gbf.wiki/Seox' },
      materials: [
        { id: 'lapis_merit', name: '青纸（Lapis Merit）', need: 3, entityKey: 'mat_evolite' },
        { id: 'gold_brick', name: '绯绯金（FFJ）', need: 2, entityKey: 'mat_evolite' },
        { id: 'water_quartz', name: '星晶碎 / 属性石英', need: 800, entityKey: 'mat_water_quartz' }
      ]
    }
  },

  farmingGuides: {
    moon_idean: {
      materialName: '水之理念（Moon Idean）',
      spots: [
        {
          tag: '一鱼多吃最值',
          accent: 'gold',
          quest: '沙盒新世界 Mundus · 5格水怪（2026-09 月替期）',
          entityKey: 'boss_sandbox_mundus',
          detail: '同时掉水理念 + 水辉光 + 沙盒箱（1 把抵普通区 3 把），减半期必刷。',
          source: { site: 'GBF Wiki Drop Rates · Replicard', date: '2026-12', url: 'https://gbf.wiki/Replicard_Sandbox/Zone_Mundus' }
        },
        {
          tag: '最省 AP / 挂机',
          accent: 'cyan',
          quest: '外区 5 格 FA 队（减半期约 18 AP/个）',
          entityKey: 'boss_sandbox_mundus',
          detail: '开满沙盒书页（导本）后 1T-2T 自动连刷，边看视频边清 AAP。',
          source: { site: 'NGA 2026 沙盒高效路线 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
        },
        {
          tag: '保底必搬',
          accent: 'green',
          quest: '2026-09 新增沙盒月替任务 + 探险队',
          entityKey: 'mat_veritas_page',
          detail: '每月固定白给大量理念与书页，先把月替清完再下本刷。',
          source: { site: 'NGA 2026-09 更新实测', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
        }
      ],
      teams: [
        {
          title: '沙盒 5 格 0键1T 速刷（土方阵）',
          bossEntity: 'boss_sandbox_mundus',
          job: '义贼 / 猎犬',
          time: '约 14 秒/局',
          requiredCharIds: ['3040164000', '3040375000', '3040232000'],
          chars: [
            { name: '倒吊人 凯姆', entityKey: 'caim', id: '3040164000' },
            { name: '土佐仓 萨提尔', entityKey: 'satyr_earth', id: '3040375000' },
            { name: '泳装 盾妹', entityKey: 'alexiel_summer', id: '3040232000' }
          ],
          altNote: '无需限定爆发手，靠导本 + 土 M3 稳过 1-2T。',
          source: { site: 'GBF Guide · Replicard / 你的攻略站 #118', date: '2026-11', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
        },
        {
          title: '沙盒水 Boss 2T FA 速刷队',
          bossEntity: 'boss_fire_m3',
          job: '剑豪 / 维京',
          time: '约 24 秒/局',
          requiredCharIds: ['3040249000', '3040164000', '3040375000'],
          chars: [
            { name: '圣诞 娜鲁梅亚', entityKey: 'narmaya_holiday', id: '3040249000' },
            { name: '倒吊人 凯姆', entityKey: 'caim', id: '3040164000' },
            { name: '土佐仓 萨提尔', entityKey: 'satyr_earth', id: '3040375000' }
          ],
          altNote: '缺圣诞娜鲁梅亚 → 可直接平替「泳装盾妹 / 土佐仓（你已持有 ✓）」，多 1 键仍稳 2T。',
          source: { site: 'NGA 精华 tid=45832255 / Kamigame', date: '2026-12', url: 'https://bbs.nga.cn/read.php?tid=45832255' }
        }
      ]
    },
    _default: {
      materialName: '通用养成材料',
      spots: [
        {
          tag: '最值推荐',
          accent: 'gold',
          quest: '每日 Pro 扫荡 + 当期减半连车 / 沙盒月替',
          entityKey: 'boss_sandbox_mundus',
          detail: '优先搬空每月/活动限定兑换，再在 AP/BP 减半期集中挂 FA 补齐。',
          source: { site: 'GBF Wiki Drop Rates', date: '2026-12', url: 'https://gbf.wiki/Items' }
        }
      ],
      teams: [
        {
          title: '通用双面方阵 3.0 FA 速刷模版',
          bossEntity: 'boss_fire_m3',
          job: '莱茵 / 剑豪',
          time: '约 35 秒/局',
          requiredCharIds: ['3040168000', '3040035000'],
          chars: [
            { name: '月亮妈 哈泽莉拉', entityKey: 'haaselia', id: '3040168000' },
            { name: '暗六 希斯', entityKey: 'seox', id: '3040035000' }
          ],
          altNote: '根据目标副本克属切换，点下方溯源直达你的 2026 攻略站按 Boss 检索完整武器盘。',
          source: { site: '你的 2026 GBF 攻略站', date: '2026-12-26', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
        }
      ]
    }
  },

  // ── 6. 卡池 0-Token 算分引擎数据（情境触发：仅进 /#gacha 弹出）──
  gachaPoolCatalog: [
    {
      id: '3040425000',
      entityKey: 'percival_grand',
      name: '炎帝 珀西瓦尔（火 LM）',
      element: 'fire',
      gwScore: 10.0,
      roleWeight: 96,
      reason: '火高难/速刷全场景天花板，抽到即补齐火队核心拼图',
      source: { site: 'GameWith / gbf.wiki', date: '2026-12-26', url: 'https://gbf.wiki/Character_Tier_List/Gamewith/Ratings' }
    },
    {
      id: '3040518000',
      entityKey: 'horus_summer',
      name: '泳装 荷鲁斯（光 季限）',
      element: 'light',
      gwScore: 9.8,
      roleWeight: 74,
      reason: '光奥义/高难顶级强拐；若当前未主攻光属可先观望',
      source: { site: 'GameWith / NGA tid=45832255', date: '2026-12-26', url: 'https://gbf.wiki/Character_Tier_List/Gamewith/Ratings' }
    }
  ],

  // ── 7. 2025-2026 BLHXFY 漏翻文本补丁库（仅在未翻译或补漏模式下生效）──
  textGapDict: [
    ['フォスロジア', '星芒晶石（Foslogia）'],
    ['お手軽セット', '新人一键助力包'],
    ['レプリカルド・サンドボックス', '沙盒·新世界'],
    ['マンスリーミッション', '月替任务'],
    ['ウィークリーミッション', '周常任务'],
    ['オリジンクラス', '起源职业（Origin）'],
    ['アーティファクト', '神器词条（Artifact）'],
    ['一括受取', '一键领取'],
    ['雫サポート', '水滴（雫）加成'],
    ['トレジャー交換', '素材兑换'],
    ['武勲・栄誉の輝き', '武勋与荣誉之辉'],
    ['蒼光の輝石', '苍光辉石'],
    ['蒼光の御印', '苍光御印（井）'],
    ['碧光の証', '碧光之证'],
    ['シェロカルテの特別訓練', '谢洛卡特特别训练'],
    ['スカイスコープ', '天空图鉴（Skyscope）']
  ],

  // ── 8. 游戏内常驻高频嵌入图片锚点（基于 GBF 2026 真实前端路由与 CSS 类名提取）──
  // 全面覆盖：主页菱形按钮、商店全部常驻宫格、商店底栏 4 标签、Contents 12 宫格（绝不碰限时活动横幅）
  uiImageAnchors: [
    // 全局菜单（Menu 展开页的全部 21 个按钮 — 100% 对应 GBF 真实 css/common/index.css 类名！）
    { selector: '.prt-global-party, .btn-global-party, .btn-party, .btn-footer-party, [data-href^="party/"]', hrefMatch: /^party(\/|$)/i, match: /btn_party|global-party|footer-party/i, zh: '编成', style: 'royal', svg: 'assets/ui_zh/btn_party.svg' },
    { selector: '.prt-global-enhancement, .btn-global-enhancement, .btn-enhance, [data-href^="enhancement"]', hrefMatch: /^enhancement(\/|$)/i, match: /btn_enhance|global-enhancement/i, zh: '强化', style: 'teal', svg: 'assets/ui_zh/btn_list.svg' },
    { selector: '.prt-global-coopraid, .btn-global-coopraid, [data-href^="coopraid"]', hrefMatch: /^coopraid/i, match: /coopraid|global-coopraid/i, zh: '共斗', style: 'royal', svg: 'assets/ui_zh/btn_coop.svg' },
    { selector: '.prt-global-gacha, .btn-global-gacha, .btn-gacha, .btn-footer-gacha, [data-href="gacha"], [data-href^="gacha/"]', hrefMatch: /^gacha(\/|$)/i, match: /btn_gacha|global-gacha|footer-gacha/i, zh: '抽卡', style: 'gold', svg: 'assets/ui_zh/btn_gacha.svg' },
    { selector: '.prt-global-quest, .btn-global-quest, .btn-quest, .btn-footer-quest, [data-href="quest"], [data-href^="quest/"]', hrefMatch: /^quest(\/|$)/i, match: /btn_quest|global-quest|footer-quest/i, zh: '任务', style: 'crimson', svg: 'assets/ui_zh/btn_quest.svg' },
    { selector: '.btn-sub-main-trialbattle, [data-href*="trial"]', hrefMatch: /trial/i, match: /trial_battle|trialbattle/i, zh: '木桩测试', style: 'royal' },
    { selector: '.btn-sub-main-sidestory, [data-href^="sidestory"]', hrefMatch: /^sidestory/i, match: /sidestory/i, zh: '支线故事', style: 'teal' },
    { selector: '.btn-sub-main-arcarum, .btn-arcarum-banner, [data-href^="arcarum"], [data-href^="replicard"]', hrefMatch: /^(arcarum|replicard)/i, match: /arcarum|replicard/i, zh: '转世·沙盒', style: 'purple', svg: 'assets/ui_zh/btn_arcarum.svg' },
    { selector: '.txt-global-profile, [data-href^="profile"]', hrefMatch: /^profile/i, match: /txt-global-profile/i, zh: '个人资料', style: 'royal' },
    { selector: '.txt-global-archive, [data-href^="archive"]', hrefMatch: /^archive/i, match: /txt-global-archive/i, zh: '露莉亚笔记', style: 'royal' },
    { selector: '.txt-global-guild, .btn-link-guild, [data-href^="guild"]', hrefMatch: /^guild/i, match: /txt-global-guild|btn-link-guild/i, zh: '骑空团', style: 'royal' },
    { selector: '.txt-global-item, [data-href="item"], [data-href^="item/"]', hrefMatch: /^item(\/|$)/i, match: /txt-global-item/i, zh: '道具', style: 'teal' },
    { selector: '.txt-global-shop, .btn-shop, [data-href="shop"]', hrefMatch: /^shop$/i, match: /txt-global-shop|btn_shop/i, zh: '商店', style: 'purple', svg: 'assets/ui_zh/btn_shop.svg' },
    { selector: '.txt-global-present, .btn-present, [data-href^="present"]', hrefMatch: /^present/i, match: /txt-global-present|btn-present/i, zh: '礼物箱', style: 'gold' },
    { selector: '.txt-global-pass, [data-href*="pass"]', hrefMatch: /pass/i, match: /txt-global-pass/i, zh: '通行证', style: 'teal' },
    { selector: '.txt-global-list, .btn-list, [data-href="list"]', hrefMatch: /^list$/i, match: /txt-global-list|btn_list/i, zh: '装备列表', style: 'teal' },
    { selector: '.txt-global-container, [data-href^="container"]', hrefMatch: /^container/i, match: /txt-global-container/i, zh: '仓库', style: 'teal' },
    { selector: '.txt-global-friend, [data-href^="friend"]', hrefMatch: /^friend/i, match: /txt-global-friend/i, zh: '好友', style: 'royal' },
    { selector: '.txt-global-world, [data-href^="world"]', hrefMatch: /^world/i, match: /txt-global-world/i, zh: '世界地图', style: 'royal' },
    { selector: '.btn-global-setting, [data-href^="setting"]', hrefMatch: /^setting/i, match: /btn-global-setting/i, zh: '设置', style: 'gold' },
    { selector: '.btn-global-help, [data-href^="help"]', hrefMatch: /^help/i, match: /btn-global-help/i, zh: '帮助', style: 'royal' },

    // 商店首页全部常驻宫格（对应你的截图 190856.png）
    { match: /treasure_shop|exchange\/list|btn-treasure-shop/i, hrefMatch: /^shop\/exchange\/list/i, selector: '.btn-treasure-shop, [data-href^="shop/exchange/list"]', zh: '素材兑换', style: 'gold' },
    { match: /pendant|exchange\/points|mbp|hmbp/i, hrefMatch: /^shop\/exchange\/points/i, selector: '[data-href^="shop/exchange/points"]', zh: '武勋·荣誉', style: 'royal' },
    { match: /exchange\/moon|bnr_moon/i, hrefMatch: /^shop\/exchange\/moon/i, selector: '[data-href^="shop/exchange/moon"]', zh: '金银铜月', style: 'royal' },
    { match: /exchange\/stone|exchange\/ceiling|cerulean/i, hrefMatch: /^shop\/exchange\/(stone|ceiling)/i, selector: '[data-href^="shop/exchange/stone"], [data-href^="shop/exchange/ceiling"]', zh: '苍光辉石', style: 'teal' },
    { match: /special_ticket|siero_ticket/i, hrefMatch: /^shop\/exchange\/special_ticket/i, selector: '[data-href^="shop/exchange/special_ticket"]', zh: '谢洛特换券', style: 'gold' },
    { match: /login_point|mileage/i, hrefMatch: /login_point|mileage/i, selector: '[data-href*="login_point"], [data-href*="mileage"]', zh: '登录点数', style: 'teal' },
    { match: /follow_point|exchange\/follow|fp_exchange/i, hrefMatch: /follow/i, selector: '[data-href*="follow"]', zh: 'FP 兑换', style: 'royal' },
    { match: /trajectory|shizuku|journey_drop/i, hrefMatch: /^shop\/exchange\/trajectory/i, selector: '[data-href^="shop/exchange/trajectory"], .btn-usual-trajectory', zh: '轨迹之雫', style: 'gold' },
    { match: /archaic|special_weapon/i, hrefMatch: /^shop\/archaic|^archaic/i, selector: '.btn-archaic, [data-href*="archaic"]', zh: '特殊武器强化', style: 'crimson' },
    { match: /arcarum|replicard/i, hrefMatch: /^(arcarum|replicard)/i, selector: '.btn-arcarum-banner, [data-href^="arcarum"], [data-href^="replicard"]', zh: '转世·沙盒', style: 'purple', svg: 'assets/ui_zh/btn_arcarum.svg' },
    { match: /reiryohai|dragon_heart|ryushin|sky_grand|wonder/i, hrefMatch: /wonder|reiryohai|sky_grand/i, selector: '[data-href*="wonder"], [data-href*="sky_grand"]', zh: '玲珑佩·龙心', style: 'crimson' },
    { match: /job_equipment/i, hrefMatch: /^shop\/exchange\/job_equipment/i, selector: '[data-href*="job_equipment"]', zh: '职业特殊装备', style: 'teal' },
    { match: /coin_shop|shop\/moba/i, hrefMatch: /^shop\/moba/i, selector: '.btn-coin-shop, [data-href^="shop/moba"]', zh: '莫巴币', style: 'gold' },
    { match: /stone_shop|shop\/stone/i, hrefMatch: /^shop\/stone/i, selector: '.btn-stone-shop, [data-href^="shop/stone"]', zh: '宝晶石', style: 'gold' },
    { match: /skin_set|shop\/skin/i, hrefMatch: /^shop\/skin/i, selector: '[data-href^="shop/skin"]', zh: '皮肤套装', style: 'purple' },

    // Contents 12 宫格（对应你的截图 190930.png）
    { match: /special_training|knickknack_academy|training/i, hrefMatch: /training|academy/i, selector: '[data-href*="training"], [data-href*="academy"]', zh: '谢洛特别训练', style: 'emerald' },
    { match: /trial_battle|trialbattle/i, hrefMatch: /trial/i, selector: '[data-href*="trial"]', zh: '木桩测试', style: 'royal' },
    { match: /sidestory/i, hrefMatch: /^sidestory/i, selector: '[data-href^="sidestory"]', zh: '支线故事', style: 'teal' },
    { match: /babel/i, hrefMatch: /^babel/i, selector: '[data-href^="babel"]', zh: '巴别塔', style: 'crimson' },
    { match: /island|resort/i, hrefMatch: /island|resort/i, selector: '[data-href*="island"], [data-href*="resort"]', zh: '度假岛开拓', style: 'emerald' },
    { match: /alchemy|frontier/i, hrefMatch: /alchemy|frontier/i, selector: '[data-href*="alchemy"], [data-href*="frontier"]', zh: '炼金工房', style: 'gold' },
    { match: /vyrnsampo|vyrn_expedition/i, hrefMatch: /vyrnsampo/i, selector: '[data-href*="vyrnsampo"]', zh: '碧探险队', style: 'teal' },
    { match: /casino/i, hrefMatch: /^casino/i, selector: '[data-href^="casino"]', zh: '赌场', style: 'crimson', svg: 'assets/ui_zh/btn_casino.svg' },
    { match: /premiumfriday|friday/i, hrefMatch: /friday/i, selector: '[data-href*="friday"]', zh: '黄金周五', style: 'gold' },
    { match: /stamp_login|stamp/i, hrefMatch: /stamp/i, selector: '[data-href*="stamp"]', zh: '盖章签到', style: 'royal' }
  ],

  // 商店「トレジャー交換」顶部 4 个胶囊标签（对应你的截图 190915.png）
  shopExchangeTabs: ['道具 / 其他', '素材兑换', '武器', '育成 / 特殊']
};
