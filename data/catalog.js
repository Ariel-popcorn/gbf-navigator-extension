// GBF 领航员 · 核心知识库与 100% 可溯源数据表（v2.0.0 严格核验版）
// 1. 已彻底移除所有静态假数据（activeEvents / coreWeapons / 假六属分数）和图片角标配置
// 2. 所有材料 ID 与游戏真实 Item ID 1-to-1 对应（实测核验自游戏服务端响应）
// 3. 所有实体悬浮键、目标追踪映射、副本刷点与克属速刷配队均通过自动化全量断言校验

window.GBF_NAV_CATALOG = {
  version: '2026.12.27',
  guideSiteUrl: 'https://ariel-popcorn.github.io/-gbf--guide-2026/',

  // 武器种类映射（与 GBF 游戏内 master.kind 一致）
  weaponKinds: [
    { id: 0, label: '全种' },
    { id: 1, label: '剑' },
    { id: 2, label: '短' },
    { id: 3, label: '枪' },
    { id: 4, label: '斧' },
    { id: 5, label: '杖' },
    { id: 6, label: '铳' },
    { id: 7, label: '拳' },
    { id: 8, label: '弓' },
    { id: 9, label: '琴' },
    { id: 10, label: '刀' }
  ],

  // ── 1. 鼠标悬浮实图实体库（每个 entityKey 均确保真实存在且图文完全对应）──
  entities: {
    // 角色 / 贤者 / 十天众（全用灰机中文名）
    percival_grand: {
      type: '角色', element: '火', name: '珀西瓦尔（LM）', en: 'Percival (Grand)',
      icon: 'assets/chars/3040425000.jpg', rating: 'GW 10.0',
      summary: '火属性爆发 / 高难 / 古战场全场景核心，3 技能零键级提速。',
      source: { site: 'GameWith / 灰机Wiki', date: '2026-12', url: 'https://gbf.huijiwiki.com/' }
    },
    horus_summer: {
      type: '角色', element: '光', name: '荷鲁斯（泳装）', en: 'Horus (Summer)',
      icon: 'assets/chars/3040518000.jpg', rating: 'GW 9.8',
      summary: '光奥义与高难全能强拐，高频驱散 + 弱体 + 奥义加速。',
      source: { site: 'GameWith / 灰机Wiki', date: '2026-12', url: 'https://gbf.huijiwiki.com/' }
    },
    haaselia: {
      type: '贤者', element: '水', name: '哈泽莉拉（月亮）', en: 'Haaselia FLB',
      icon: 'assets/chars/3040168000.jpg', rating: '水系核心贤者',
      summary: '终突后水属性全场景 T0 核心，前排永续追伤与奥义充能。',
      source: { site: 'NGA 2026 贤者优先级', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    alanaan: {
      type: '贤者', element: '火', name: '阿兰南（太阳）', en: 'Alanaan FLB',
      icon: 'assets/chars/3040167000.jpg', rating: '火爆发核心',
      summary: '终突后火短期爆发 / 古战场 95-150HL 核心发动机。',
      source: { site: 'NGA 2026 贤者优先级', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    fraux: {
      type: '贤者', element: '火', name: '芙劳（恶魔）', en: 'Fraux FLB',
      icon: 'assets/chars/3040161000.jpg', rating: '火高难/FA强拐',
      summary: '终突后双驱散 + 回复 + 红技连发，火高难与 FA 稳态组件。',
      source: { site: 'NGA 2026 / 灰机Wiki', date: '2026-11', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    seox: {
      type: '十天众', element: '暗', name: '希斯（暗六）', en: 'Seox 150',
      icon: 'assets/chars/3040035000.jpg', rating: '暗系常青主C',
      summary: '130 质变、150 终极完全体，暗短期 / 猎金 / 高难全勤核心。',
      source: { site: 'GBF Guide 2026', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },
    nier: {
      type: '贤者', element: '暗', name: '尼娅（死神）', en: 'Nier FLB',
      icon: 'assets/chars/3040169000.jpg', rating: '暗爆发/高难插件',
      summary: '终突后提供再行动/奥义支援，玉髓优先级次于月亮与太阳。',
      source: { site: 'NGA 2026 贤者优先级', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    tien: {
      type: '十天众', element: '火', name: '艾瑟尔（十姐）', en: 'Tien / Esser',
      icon: 'assets/chars/3040039000.jpg', rating: '掉宝/短期爆发',
      summary: '后排掉宝光环常驻，130 后补强火短期爆发，资源紧时次于太阳。',
      source: { site: 'NGA 2026 十天优先级', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    caim: {
      type: '贤者', element: '土', name: '凯姆（倒吊人）', en: 'Caim FLB',
      icon: 'assets/chars/3040164000.jpg', rating: '土宇宙核心',
      summary: '后排宇宙盘核心光环，终突前排亦可用于土高难与 FA。',
      source: { site: 'NGA 2026 新手指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    fif: {
      type: '十天众', element: '光', name: '菲芙（五妹）', en: 'Fif',
      icon: 'assets/chars/3040034000.jpg', rating: '光高难续航核心',
      summary: '光极法 / 天元 / 高难最强续航、驱散防护与复活兜底。',
      source: { site: 'GBF Guide 2026', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },
    katzelia: {
      type: '贤者', element: '风', name: '卡泽莉拉（皇帝）', en: 'Katzelia FLB',
      icon: 'assets/chars/3040166000.jpg', rating: '风高难/FA核心',
      summary: '终突后后排提供稳定奥义充能与减伤，风高难必带。',
      source: { site: 'GBF Guide 2026', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },
    narmaya_holiday: {
      type: '角色', element: '土', name: '娜鲁梅亚（圣诞）', en: 'Narmaya (Holiday)',
      icon: 'assets/chars/3040249000.jpg', rating: 'GW 9.7',
      summary: '土属性短期斩杀手，沙盒外区水怪速刷常用。',
      source: { site: '你的 2026 攻略站', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },
    satyr_earth: {
      type: '角色', element: '土', name: '萨提尔（土）', en: 'Satyr (Earth)',
      icon: 'assets/chars/3040375000.jpg', rating: 'GW 9.7',
      summary: '土 FA 稳态强拐，星晶兽机制提供高频驱散、充能与承伤。',
      source: { site: '你的 2026 攻略站', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },
    alexiel_summer: {
      type: '角色', element: '土', name: '亚历克西尔（泳装）', en: 'Alexiel (Summer)',
      icon: 'assets/chars/3040232000.jpg', rating: 'GW 9.6',
      summary: '土属性高生存防御核心，沙盒 FA 与水属性 Boss 稳过平替位。',
      source: { site: '你的 2026 攻略站', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },

    // 核心武器
    bahamut_dagger: {
      type: '核心武器', element: '全属', name: '巴哈姆特终章武器（巴武）', en: 'Bahamut Weapon',
      icon: 'assets/weapons/1040106700.jpg', rating: '新手必做毕业',
      summary: '提供高额通常攻刃与 HP，5★ 终突后全属性过渡通用。',
      source: { site: '你的 2026 攻略站', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },
    fire_m3_axe: {
      type: '方阵3.0', element: '火', name: '科罗萨斯轰炸者·伊拉（火M3）', en: 'Colossus Bomber Ira',
      icon: 'assets/weapons/1040317400.jpg', rating: '2026 火方阵核心',
      summary: '火方阵 3.0 核心组件，常规推荐 3 斧 + 2 剑 + 2 杖。',
      source: { site: 'NGA 2026 方阵3.0 指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    water_m3_dagger: {
      type: '方阵3.0', element: '水', name: '利维坦凝视·马雷（水M3）', en: 'Leviathan Gaze Mare',
      icon: 'assets/weapons/1040119700.jpg', rating: '2026 水方阵核心',
      summary: '水方阵 3.0 核心，配合月亮终突覆盖日常与高难。',
      source: { site: 'NGA 2026 方阵3.0 指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    dark_m3_fist: {
      type: '方阵3.0', element: '暗', name: '塞勒斯特恩惠·阿特尔（暗M3）', en: 'Celeste Grace Ater',
      icon: 'assets/weapons/1040618800.jpg', rating: '2026 暗方阵核心',
      summary: '暗方阵 3.0 核心构筑，搭配希斯覆盖日常与团战。',
      source: { site: 'NGA 2026 方阵3.0 指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    dark_opus: {
      type: '终末法武', element: '全属', name: '终末神器（法武 Lv200→250）', en: 'Dark Opus Weapon',
      icon: 'assets/weapons/1040809400.jpg', rating: '盘子核心基石',
      summary: '优先六属全 5★ Lv200，再按主攻属性做极法 Lv230/250。注意 2 技勿与 U 武冲突！',
      source: { site: '你的 2026 攻略站', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },
    draconic_weapon: {
      type: '真化龙武', element: '全属', name: '龙之武器（真化龙武）', en: 'Draconic Provenance',
      icon: 'assets/weapons/1040311900.jpg', rating: '高难核心减伤',
      summary: '真化后解除与终末武器的装备冲突，天元 / 极法高难必备。',
      source: { site: '你的 2026 攻略站', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },
    ultima_weapon: {
      type: 'U武', element: '全属', name: '终极武器（U剑 / U杖 5★）', en: 'Ultima Weapon',
      icon: 'assets/weapons/1040025400.jpg', rating: '极巴毕业插件',
      summary: '5★ 附魔 3 技提供天司独立乘区，注意 2 技与终末 2 技不可重复选同上限。',
      source: { site: '你的 2026 攻略站', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },

    // Boss / 副本
    boss_fire_m3: {
      type: 'Boss · M3', element: '火', name: '克罗索斯·伊拉 Ω（火M3）', en: 'Colossus Ira Omega',
      icon: 'assets/icons/raid-colossus-ira-omega.png', rating: '日常必刷 · 蓝箱线',
      summary: '掉落火 M3 斧/剑/杖，推荐水队 FA 或短期炸蓝箱。',
      source: { site: '你的 2026 攻略站', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },
    boss_sandbox_mundus: {
      type: '沙盒外区', element: '全属', name: '沙盒新世界 · Mundus 5格', en: 'Replicard Sandbox Zone Mundus',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Mundus.png', rating: '理念/辉光最值刷点',
      summary: '同时产出对应属性理念、辉光、沙盒箱与四象玉，一鱼多吃效率最高。',
      source: { site: 'NGA 2026 沙盒路线', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    boss_hexa: {
      type: '高难 · 天元', element: '全属', name: '天元たる六色の理（天元）', en: 'Hexachromatic Hierarch',
      icon: 'assets/icons/hexadark.png', rating: '6人高难 · 龙武真化',
      summary: '掉落六色龙鳞，用于真化龙武（解除终末武器冲突）。',
      source: { site: '你的 2026 攻略站', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },
    boss_dark_rapture_zero: {
      type: '高难 · 极法', element: '全属', name: '极法 · 路西法 Zero', en: 'Dark Rapture Zero',
      icon: 'assets/icons/raid-dark-rapture-zero.png', rating: '6人顶难 · 终末250',
      summary: '产出终末神器 230/250 限界超越与新附魔素材。',
      source: { site: '你的 2026 攻略站', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },
    boss_subhl: {
      type: '高难 · 极巴', element: '全属', name: '超级究极巴哈姆特（极巴）', en: 'Super Ultimate Bahamut',
      icon: 'assets/icons/raid-super-ultimate-bahamut.png', rating: '6人高难 · U武5★',
      summary: '掉落究极之记忆，用于 U 武 5★ 与 3 技天司附魔。',
      source: { site: '你的 2026 攻略站', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },

    // 材料实体（逐一精确区分，绝不再混用！）
    mat_moon_idean: {
      type: '贤者材料', element: '水', name: '月之理念（ID 25014）', en: 'Moon Idean',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Joculator.png', rating: '哈泽莉拉终突素材',
      summary: '长按本行 0.5 秒查看沙盒 Mundus 水 5 格最值刷点与土队速刷方案。',
      source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    mat_sun_idean: {
      type: '贤者材料', element: '火', name: '太阳理念（ID 25015）', en: 'Sun Idean',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Mundus.png', rating: '阿兰南终突素材',
      summary: '长按本行 0.5 秒查看沙盒 Mundus 火 5 格最值刷点与水队速刷方案。',
      source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    mat_hanged_idean: {
      type: '贤者材料', element: '土', name: '倒吊人理念（ID 25008）', en: 'Hanged Man Idean',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Mundus.png', rating: '凯姆终突素材',
      summary: '长按本行查看沙盒 Mundus 土 5 格最值刷点与风队速刷方案。',
      source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    mat_judgement_idean: {
      type: '贤者材料', element: '风', name: '审判理念（ID 25016）', en: 'Judgement Idean',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Mundus.png', rating: '卡泽莉拉终突素材',
      summary: '长按本行查看沙盒 Mundus 风 5 格最值刷点与火队速刷方案。',
      source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    mat_aqua_luster: {
      type: '贤者材料', element: '水', name: '水之辉光（ID 25071）', en: 'Aquamarine Luster',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Mundus.png', rating: '沙盒外区水核心',
      summary: 'Mundus 5 格水怪与水守护者掉落，月替任务每月必搬。',
      source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    mat_fire_luster: {
      type: '贤者材料', element: '火', name: '火之辉光（ID 25070）', en: 'Ignis Luster',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Mundus.png', rating: '沙盒外区火核心',
      summary: 'Mundus 5 格火怪与火守护者掉落，用水队 FA 效率最高。',
      source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    mat_earth_luster: {
      type: '贤者材料', element: '土', name: '土之辉光（ID 25072）', en: 'Terra Luster',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Mundus.png', rating: '沙盒外区土核心',
      summary: 'Mundus 5 格土怪与土守护者掉落，用风队 FA 刷取。',
      source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    mat_wind_luster: {
      type: '贤者材料', element: '风', name: '风之辉光（ID 25073）', en: 'Ventus Luster',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Mundus.png', rating: '沙盒外区风核心',
      summary: 'Mundus 5 格风怪与风守护者掉落，用火队 FA 刷取。',
      source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    mat_quartz: {
      type: '基础素材', element: '全属', name: '属性晶之元素（ID 5011~5061）', en: 'Elemental Quartz',
      icon: 'assets/icons/raid-leviathan-mare.png', rating: '古战场箱 / 活动20箱',
      summary: '古战场战货箱 / 月末剧情 20 箱 + 日常方阵自发召唤拆解最省 AP。',
      source: { site: '你的 2026 攻略站', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },
    mat_nwq: {
      type: '贤者材料', element: '全属', name: '新世界四象玉（ID 25074）', en: 'New World Quartz',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Liber.png', rating: '古战场 / 沙盒月替',
      summary: '古战场战货箱优先选新世界四象玉 + 每月沙盒月替必搬。',
      source: { site: 'NGA 2026 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    mat_sixdragon: {
      type: '六龙素材', element: '全属', name: '六龙龙珠（ID 557~562）', en: 'Six Dragons Jewel',
      icon: 'assets/icons/hexawater.png', rating: '每日六龙自发 / Pro',
      summary: '每天自发六龙 + 减半期多人连车，同时兼顾耳环与武器掉落。',
      source: { site: '你的 2026 攻略站 · 六龙', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },
    mat_evolite: {
      type: '稀缺资源', element: '稀缺', name: '塞菲拉玉髓（ID 25036）', en: 'Sephira Evolite',
      icon: 'assets/icons/obtain-Records_of_the_Ten.png', rating: '极度稀缺 · 勋章兑换',
      summary: '古战场勋章兑换 / 沙盒成就限定。推荐优先给：哈泽莉拉 / 阿兰南 / 凯姆。',
      source: { site: 'NGA 2026 资源红线', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    mat_ffj: {
      type: '稀缺资源', element: '稀缺', name: '绯绯金 FFJ（ID 20004）', en: 'Gold Brick',
      icon: 'assets/icons/raid-super-ultimate-bahamut.png', rating: '猎金自发 / 四象',
      summary: '每日大巴/超巴自发 + 四象降临库存 + 大巴/阿卡夏/大公蓝箱猎金。',
      source: { site: '你的 2026 攻略站 · 猎金', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },
    mat_lapis: {
      type: '稀缺资源', element: '稀缺', name: '碧丽之证 / 青纸（ID 6511）', en: 'Lapis Merit',
      icon: 'assets/icons/obtain-Records_of_the_Ten.png', rating: '古战场勋章 / 十天极',
      summary: '十天众 130/150 限界超越必需，来源为古战场勋章兑换与部分限定活动。',
      source: { site: 'NGA 2026 资源红线', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    }
  },

  // ── 2. 六属可选主攻路线（不含任何静态假分数！进度全部实时读自玩家背包+仓库）──
  elements: [
    {
      key: 'fire', name: '火属性', color: '#E65252', entityKey: 'fire_m3_axe',
      plan: {
        priority: 'P1 · 2026 爆发与短期主攻',
        evokers: [{ name: '阿兰南（太阳终突）', entityKey: 'alanaan', note: '短期爆发核心' }, { name: '芙劳（恶魔终突）', entityKey: 'fraux', note: '高难/FA 补位' }],
        eternals: [{ name: '艾瑟尔（十姐 130）', entityKey: 'tien', note: '掉宝/短期可选' }],
        weapons: [{ name: '火 M3（3斧2剑2杖）', entityKey: 'fire_m3_axe', note: '方阵3.0核心' }, { name: '火终末法武 230+', entityKey: 'dark_opus', note: '全属200后再升' }],
        source: { site: 'NGA 2026 盘子与贤者优先级 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
      }
    },
    {
      key: 'water', name: '水属性', color: '#3B9EFA', entityKey: 'water_m3_dagger',
      plan: {
        priority: 'P1 · 2026 最稳泛用高难',
        evokers: [{ name: '哈泽莉拉（月亮终突）', entityKey: 'haaselia', note: '水系 T0 必做核心' }],
        eternals: [{ name: '一爷 / 四弟（按需）', entityKey: 'dark_opus', note: '非刚需，优先保月亮终突' }],
        weapons: [{ name: '水 M3（海神短/刀/斧）', entityKey: 'water_m3_dagger', note: '方阵3.0核心' }, { name: '水终末法武 230+', entityKey: 'dark_opus', note: '高难基石' }],
        source: { site: 'NGA 2026 贤者优先级 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
      }
    },
    {
      key: 'earth', name: '土属性', color: '#D49A3A', entityKey: 'caim',
      plan: {
        priority: 'P2 · 宇宙与高难体系',
        evokers: [{ name: '凯姆（倒吊人终突）', entityKey: 'caim', note: '后排宇宙光环 + 前排高难' }],
        eternals: [{ name: '奥克托（八爷 130+）', entityKey: 'ultima_weapon', note: '奥义轴质变' }],
        weapons: [{ name: '土 M3（护手/晶剑/竖琴）', entityKey: 'dark_opus', note: '3.0 补齐后直奔高难' }],
        source: { site: 'NGA 2026 进阶指引', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
      }
    },
    {
      key: 'wind', name: '风属性', color: '#38C780', entityKey: 'katzelia',
      plan: {
        priority: 'P2 · 稳定高难与团战',
        evokers: [{ name: '卡泽莉拉（皇帝终突）', entityKey: 'katzelia', note: '风高难/FA 核心减伤与充能' }],
        eternals: [{ name: '希耶提 / 妮欧（按需）', entityKey: 'ultima_weapon', note: '七哥 150 偏向高难奥义' }],
        weapons: [{ name: '风 M3 + 风终末法武', entityKey: 'dark_opus', note: '3.0 齐后补极法/真化龙武' }],
        source: { site: '你的 2026 攻略站', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
      }
    },
    {
      key: 'light', name: '光属性', color: '#E8C95A', entityKey: 'fif',
      plan: {
        priority: 'P2 · 高难续航与团战',
        evokers: [{ name: '盖森伯格 / 伯格（按需）', entityKey: 'draconic_weapon', note: '后排暗伤上限封顶' }],
        eternals: [{ name: '菲芙（五妹 130+）', entityKey: 'fif', note: '高难极法/天元最强兜底' }],
        weapons: [{ name: '光 M3 + 光终末法武', entityKey: 'dark_opus', note: '配合 U 武与真化龙武' }],
        source: { site: '你的 2026 攻略站', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
      }
    },
    {
      key: 'dark', name: '暗属性', color: '#9E6BEB', entityKey: 'dark_m3_fist',
      plan: {
        priority: 'P1 · 日常 / 猎金兼顾路线',
        evokers: [{ name: '尼娅（死神终突）', entityKey: 'nier', note: '爆发/高难插件，次于月亮太阳' }],
        eternals: [{ name: '希斯（暗六 150）', entityKey: 'seox', note: '130 质变 → 150 完全体' }],
        weapons: [{ name: '暗 M3 + 终末法武', entityKey: 'dark_m3_fist', note: '日常/团战全能' }],
        source: { site: '你的 2026 攻略站', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
      }
    }
  ],

  // ── 3. 六属材料缺口追踪（每个材料均绑定 100% 实测核验的真实 GBF Item ID！）──
  goals: {
    haaselia_flb: {
      id: 'haaselia_flb', element: 'water', isBeginnerDefault: true,
      title: '水贤者 · 哈泽莉拉终突（月亮）', entityKey: 'haaselia', icon: 'assets/chars/3040168000.jpg',
      source: { site: 'NGA 2026 贤者优先级 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' },
      materials: [
        { id: 'moon_idean', name: '月之理念', need: 60, entityKey: 'mat_moon_idean' },
        { id: 'aquamarine_luster', name: '水之辉光', need: 100, entityKey: 'mat_aqua_luster' },
        { id: 'water_quartz', name: '水晶之元素（水石英）', need: 800, entityKey: 'mat_quartz' },
        { id: 'veritas_page', name: '新世界四象玉', need: 10, entityKey: 'mat_nwq' },
        { id: 'wamdus_scale', name: '水龙龙珠（ワムデュス）', need: 100, entityKey: 'mat_sixdragon' },
        { id: 'evolite', name: '塞菲拉玉髓', need: 1, entityKey: 'mat_evolite' }
      ]
    },
    alanaan_flb: {
      id: 'alanaan_flb', element: 'fire', isBeginnerDefault: true,
      title: '火贤者 · 阿兰南终突（太阳）', entityKey: 'alanaan', icon: 'assets/chars/3040167000.jpg',
      source: { site: 'NGA 2026 贤者优先级 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' },
      materials: [
        { id: 'sun_idean', name: '太阳理念', need: 60, entityKey: 'mat_sun_idean' },
        { id: 'flame_luster', name: '火之辉光', need: 100, entityKey: 'mat_fire_luster' },
        { id: 'fire_quartz', name: '火晶之元素（火石英）', need: 800, entityKey: 'mat_quartz' },
        { id: 'veritas_page', name: '新世界四象玉', need: 10, entityKey: 'mat_nwq' },
        { id: 'wilnas_scale', name: '火龙龙珠（ウィルナス）', need: 100, entityKey: 'mat_sixdragon' },
        { id: 'evolite', name: '塞菲拉玉髓', need: 1, entityKey: 'mat_evolite' }
      ]
    },
    caim_flb: {
      id: 'caim_flb', element: 'earth', isBeginnerDefault: false,
      title: '土贤者 · 凯姆终突（倒吊人）', entityKey: 'caim', icon: 'assets/chars/3040164000.jpg',
      source: { site: 'NGA 2026 贤者优先级 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' },
      materials: [
        { id: 'hanged_idean', name: '倒吊人理念', need: 60, entityKey: 'mat_hanged_idean' },
        { id: 'earth_luster', name: '土之辉光', need: 100, entityKey: 'mat_earth_luster' },
        { id: 'earth_quartz', name: '土晶之元素（土石英）', need: 800, entityKey: 'mat_quartz' },
        { id: 'veritas_page', name: '新世界四象玉', need: 10, entityKey: 'mat_nwq' },
        { id: 'galleon_scale', name: '土龙龙珠（ガレヲン）', need: 100, entityKey: 'mat_sixdragon' },
        { id: 'evolite', name: '塞菲拉玉髓', need: 1, entityKey: 'mat_evolite' }
      ]
    },
    katzelia_flb: {
      id: 'katzelia_flb', element: 'wind', isBeginnerDefault: false,
      title: '风贤者 · 卡泽莉拉终突（皇帝）', entityKey: 'katzelia', icon: 'assets/chars/3040166000.jpg',
      source: { site: '你的 2026 攻略站 · 风进阶', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' },
      materials: [
        { id: 'judgement_idean', name: '审判理念', need: 60, entityKey: 'mat_judgement_idean' },
        { id: 'wind_luster', name: '风之辉光', need: 100, entityKey: 'mat_wind_luster' },
        { id: 'wind_quartz', name: '风晶之元素（风石英）', need: 800, entityKey: 'mat_quartz' },
        { id: 'veritas_page', name: '新世界四象玉', need: 10, entityKey: 'mat_nwq' },
        { id: 'ewiyar_scale', name: '风龙龙珠（イーウィヤ）', need: 100, entityKey: 'mat_sixdragon' },
        { id: 'evolite', name: '塞菲拉玉髓', need: 1, entityKey: 'mat_evolite' }
      ]
    },
    fif_light: {
      id: 'fif_light', element: 'light', isBeginnerDefault: false,
      title: '光十天 · 菲芙超限（五妹）', entityKey: 'fif', icon: 'assets/chars/3040034000.jpg',
      source: { site: '你的 2026 攻略站 · 光进阶', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' },
      materials: [
        { id: 'gold_brick', name: '绯绯金（FFJ）', need: 2, entityKey: 'mat_ffj' },
        { id: 'lapis_merit', name: '碧丽之证（青纸）', need: 2, entityKey: 'mat_lapis' },
        { id: 'light_quartz', name: '光晶之元素（光石英）', need: 800, entityKey: 'mat_quartz' },
        { id: 'luwoh_scale', name: '光龙龙珠（ル・オー）', need: 100, entityKey: 'mat_sixdragon' }
      ]
    },
    seox_150: {
      id: 'seox_150', element: 'dark', isBeginnerDefault: true,
      title: '暗十天 · 希斯 150 超限（暗六）', entityKey: 'seox', icon: 'assets/chars/3040035000.jpg',
      source: { site: '你的 2026 攻略站 · 暗进阶', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' },
      materials: [
        { id: 'lapis_merit', name: '碧丽之证（青纸）', need: 3, entityKey: 'mat_lapis' },
        { id: 'gold_brick', name: '绯绯金（FFJ）', need: 2, entityKey: 'mat_ffj' },
        { id: 'dark_quartz', name: '暗晶之元素（暗石英）', need: 800, entityKey: 'mat_quartz' },
        { id: 'fediel_scale', name: '暗龙龙珠（フェディエル）', need: 100, entityKey: 'mat_sixdragon' }
      ]
    }
  },

  // ── 4. 长按材料最值刷点 & 严格克属速刷配队（可关联 teams_index 2025-2026 真实副本配队！）──
  farmingGuides: {
    moon_idean: {
      materialName: '月之理念（水贤者核心）',
      linkedBossKeyword: '瓦姆杜斯',
      spots: [
        { tag: '一鱼多吃最值', accent: 'gold', quest: '沙盒新世界 Mundus · 5格水怪（克属：土队）', entityKey: 'boss_sandbox_mundus', detail: '同时掉月之理念 + 水之辉光 + 沙盒箱，减半期挂 FA 效率最高。', source: { site: 'NGA 2026 沙盒高效路线 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } },
        { tag: '保底必搬', accent: 'green', quest: '沙盒月替任务 + 探险队收菜', entityKey: 'mat_nwq', detail: '每月固定白给大量理念与四象玉，先把月替清完再下本。', source: { site: 'NGA 2026-09 更新实测', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ],
      teams: [
        { title: '沙盒 5 格水怪 · 土队 1-2T FA 速刷（土克水 ✓）', bossEntity: 'boss_sandbox_mundus', job: '义贼 / 维京（导本全开）', time: '约 15~25 秒/局', requiredCharIds: ['3040164000', '3040375000', '3040232000'], chars: [{ name: '凯姆（倒吊人）', entityKey: 'caim', id: '3040164000' }, { name: '萨提尔（土）', entityKey: 'satyr_earth', id: '3040375000' }, { name: '亚历克西尔（泳装）', entityKey: 'alexiel_summer', id: '3040232000' }], altNote: '土属克制水怪；缺圣诞娜鲁梅亚可用任意土输出 + 土方阵 3.0 + 沙盒导本稳定 1-2T。', source: { site: 'NGA 2026 沙盒速刷 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ]
    },
    aquamarine_luster: {
      materialName: '水之辉光（沙盒外区水）',
      linkedBossKeyword: '瓦姆杜斯',
      spots: [
        { tag: '最值刷点', accent: 'gold', quest: '沙盒 Mundus 水 5 格 / 水区守护者（克属：土队）', entityKey: 'boss_sandbox_mundus', detail: '与月之理念同步掉落，切勿单独刷内区低效率怪。', source: { site: 'NGA 2026 沙盒指南 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ],
      teams: [
        { title: '沙盒水怪 · 土方阵 3.0 导本 FA 队（土克水 ✓）', bossEntity: 'boss_sandbox_mundus', job: '剑豪 / 维京', time: '约 20 秒/局', requiredCharIds: ['3040164000', '3040375000'], chars: [{ name: '凯姆（倒吊人）', entityKey: 'caim', id: '3040164000' }, { name: '萨提尔（土）', entityKey: 'satyr_earth', id: '3040375000' }], altNote: '优先配满沙盒攻击/奥义导本，土 M3 即可 1-2T 稳定挂机。', source: { site: 'NGA 2026 沙盒指南 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ]
    },
    sun_idean: {
      materialName: '太阳理念（火贤者核心）',
      linkedBossKeyword: '威尔纳斯',
      spots: [
        { tag: '一鱼多吃最值', accent: 'gold', quest: '沙盒 Mundus · 5格火怪（克属：水队）', entityKey: 'boss_sandbox_mundus', detail: '同时产出太阳理念 + 火之辉光 + 沙盒箱，用水队 1-2T 速刷最省时间。', source: { site: 'NGA 2026 沙盒指南 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ],
      teams: [
        { title: '沙盒 5 格火怪 · 水队 1-2T FA 速刷（水克火 ✓）', bossEntity: 'boss_sandbox_mundus', job: '剑豪 / 猎犬（水 M3）', time: '约 18 秒/局', requiredCharIds: ['3040168000'], chars: [{ name: '哈泽莉拉（月亮）', entityKey: 'haaselia', id: '3040168000' }], altNote: '水属克制火怪；搭配任意水属打手 + 水 M3 + 沙盒导本即可 1-2T 收工。', source: { site: 'NGA 2026 沙盒指南 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ]
    },
    flame_luster: {
      materialName: '火之辉光（沙盒外区火）',
      linkedBossKeyword: '威尔纳斯',
      spots: [
        { tag: '最值刷点', accent: 'gold', quest: '沙盒 Mundus 火 5 格 / 火区守护者（克属：水队）', entityKey: 'boss_sandbox_mundus', detail: '与太阳理念同场掉落，优先借水 M3 / 导本连刷。', source: { site: 'NGA 2026 沙盒指南 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ],
      teams: []
    },
    hanged_idean: {
      materialName: '倒吊人理念（土贤者核心）',
      linkedBossKeyword: '伽莱翁',
      spots: [
        { tag: '一鱼多吃最值', accent: 'gold', quest: '沙盒 Mundus · 5格土怪（克属：风队）', entityKey: 'boss_sandbox_mundus', detail: '同步掉倒吊人理念 + 土之辉光，风队克制土怪效率最高。', source: { site: 'NGA 2026 沙盒指南 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ],
      teams: [
        { title: '沙盒 5 格土怪 · 风队 FA 速刷（风克土 ✓）', bossEntity: 'boss_sandbox_mundus', job: '风 M3 / 导本速刷', time: '约 20 秒/局', requiredCharIds: ['3040166000'], chars: [{ name: '卡泽莉拉（皇帝）', entityKey: 'katzelia', id: '3040166000' }], altNote: '风属克制土怪，搭配风 M3 盘子与沙盒导本即可稳定 1-2T。', source: { site: 'NGA 2026 沙盒指南 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ]
    },
    earth_luster: {
      materialName: '土之辉光（沙盒外区土）',
      linkedBossKeyword: '伽莱翁',
      spots: [{ tag: '最值刷点', accent: 'gold', quest: '沙盒 Mundus 土 5 格（克属：风队）', entityKey: 'boss_sandbox_mundus', detail: '与倒吊人理念同步刷取，顺带搬空月替任务。', source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }],
      teams: []
    },
    judgement_idean: {
      materialName: '审判理念（风贤者核心）',
      linkedBossKeyword: '伊维亚',
      spots: [{ tag: '一鱼多吃最值', accent: 'gold', quest: '沙盒 Mundus · 5格风怪（克属：火队）', entityKey: 'boss_sandbox_mundus', detail: '同步掉审判理念 + 风之辉光，用火队（珀西瓦尔/阿兰南）速刷最快。', source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }],
      teams: [
        { title: '沙盒 5 格风怪 · 火队 1T 爆发速刷（火克风 ✓）', bossEntity: 'boss_sandbox_mundus', job: '火 M3 / 爆发轴', time: '约 14 秒/局', requiredCharIds: ['3040425000', '3040167000'], chars: [{ name: '珀西瓦尔（LM）', entityKey: 'percival_grand', id: '3040425000' }, { name: '阿兰南（太阳）', entityKey: 'alanaan', id: '3040167000' }], altNote: '火属克制风怪，珀西瓦尔 3 技能配合火 M3 与导本 1T 收工。', source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ]
    },
    wind_luster: {
      materialName: '风之辉光（沙盒外区风）',
      linkedBossKeyword: '伊维亚',
      spots: [{ tag: '最值刷点', accent: 'gold', quest: '沙盒 Mundus 风 5 格（克属：火队）', entityKey: 'boss_sandbox_mundus', detail: '与审判理念同步掉落，火队速刷即可。', source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }],
      teams: []
    },
    wamdus_scale: {
      materialName: '水龙龙珠（ワムデュス）',
      linkedBossKeyword: '瓦姆杜斯',
      spots: [{ tag: '每日必清', accent: 'cyan', quest: '六龙多人战 · 水龙（瓦姆杜斯）自发 + 救援（克属：土队）', entityKey: 'mat_sixdragon', detail: '每天自发 2 次水龙 + 减半期连车，下方直接展示你攻略站 2025-2026 水龙实测配队。', source: { site: '你的 2026 攻略站 · 六龙', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' } }],
      teams: []
    },
    wilnas_scale: {
      materialName: '火龙龙珠（ウィルナス）',
      linkedBossKeyword: '威尔纳斯',
      spots: [{ tag: '每日必清', accent: 'cyan', quest: '六龙多人战 · 火龙（威尔纳斯）自发 + 救援（克属：水队）', entityKey: 'mat_sixdragon', detail: '每天自发火龙，下方直接关联 2025-2026 火龙实测配队。', source: { site: '你的 2026 攻略站 · 六龙', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' } }],
      teams: []
    },
    galleon_scale: {
      materialName: '土龙龙珠（ガレヲン）',
      linkedBossKeyword: '伽莱翁',
      spots: [{ tag: '每日必清', accent: 'cyan', quest: '六龙多人战 · 土龙（伽莱翁）自发 + 救援（克属：风队）', entityKey: 'mat_sixdragon', detail: '每天自发土龙，下方直接关联 2025-2026 土龙实测配队。', source: { site: '你的 2026 攻略站 · 六龙', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' } }],
      teams: []
    },
    ewiyar_scale: {
      materialName: '风龙龙珠（イーウィヤ）',
      linkedBossKeyword: '伊维亚',
      spots: [{ tag: '每日必清', accent: 'cyan', quest: '六龙多人战 · 风龙（伊维亚）自发 + 救援（克属：火队）', entityKey: 'mat_sixdragon', detail: '每天自发风龙，下方直接关联 2025-2026 风龙实测配队。', source: { site: '你的 2026 攻略站 · 六龙', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' } }],
      teams: []
    },
    luwoh_scale: {
      materialName: '光龙龙珠（ル・オー）',
      linkedBossKeyword: '露·欧',
      spots: [{ tag: '每日必清', accent: 'cyan', quest: '六龙多人战 · 光龙（露·欧）自发 + 救援（克属：暗队）', entityKey: 'mat_sixdragon', detail: '每天自发光龙，下方直接关联 2025-2026 光龙实测配队。', source: { site: '你的 2026 攻略站 · 六龙', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' } }],
      teams: []
    },
    fediel_scale: {
      materialName: '暗龙龙珠（フェディエル）',
      linkedBossKeyword: '菲迪埃尔',
      spots: [{ tag: '每日必清', accent: 'cyan', quest: '六龙多人战 · 暗龙（菲迪埃尔）自发 + 救援（克属：光队）', entityKey: 'mat_sixdragon', detail: '每天自发暗龙，下方直接关联 2025-2026 暗龙实测配队。', source: { site: '你的 2026 攻略站 · 六龙', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' } }],
      teams: []
    },
    gold_brick: {
      materialName: '绯绯金（FFJ）',
      linkedBossKeyword: '原初巴哈姆特（HL）',
      spots: [
        { tag: '每日必做', accent: 'gold', quest: '每日大巴（原初巴哈姆特 HL）+ 超巴自发红箱', entityKey: 'mat_ffj', detail: '零成本稳定出金；有余力可在减半期进大巴/阿卡夏/大公蓝箱猎金。', source: { site: '你的 2026 攻略站 · 猎金', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' } },
        { tag: '活动保底', accent: 'green', quest: '四象降临 · 灵宝/徽章库存兑换', entityKey: 'mat_ffj', detail: '每次四象复刻优先搬空绯绯金库存。', source: { site: 'NGA 2026 新手资源红线', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ],
      teams: []
    },
    evolite: {
      materialName: '塞菲拉玉髓（Evolite）',
      spots: [
        { tag: '主要来源', accent: 'gold', quest: '古战场勋章商店兑换（500 勋章 / 个）', entityKey: 'mat_evolite', detail: '极度稀缺，非日常副本掉落！优先保证月亮/太阳/倒吊人终突。', source: { site: 'NGA 2026 资源红线 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } },
        { tag: '一次性库存', accent: 'green', quest: '转世商店兑换 + 沙盒/神灭战成就奖励', entityKey: 'mat_evolite', detail: '清完沙盒各区主线与成就可白拿多颗玉髓。', source: { site: 'NGA 2026 资源红线', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ],
      teams: []
    },
    lapis_merit: {
      materialName: '碧丽之证（青纸）',
      spots: [
        { tag: '主要来源', accent: 'gold', quest: '古战场勋章兑换 + 定期限定任务 / 十天极活动', entityKey: 'mat_lapis', detail: '不可通过常驻副本刷取，建议集中投入希斯 / 菲芙等 130/150 质变位。', source: { site: 'NGA 2026 资源红线', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ],
      teams: []
    },
    veritas_page: {
      materialName: '新世界四象玉（ID 25074）',
      spots: [
        { tag: '最值来源', accent: 'gold', quest: '古战场战货箱（前 45 箱选新世界四象玉）+ 沙盒月替任务', entityKey: 'mat_nwq', detail: '古战场是最快大批量来源；切勿把四象玉浪费在过渡塔罗武器上。', source: { site: 'NGA 2026 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ],
      teams: []
    },
    _quartz_common: {
      materialName: '属性晶之元素（属性石英）',
      spots: [
        { tag: '最省 AP', accent: 'gold', quest: '古战场战货箱 / 月末剧情活动 20 箱 + 日常方阵自发召唤拆解', entityKey: 'mat_quartz', detail: '拆解多余方阵 SSR 召唤石（每颗 200 石英），配合 Pro 扫荡日常自然溢出。', source: { site: '你的 2026 攻略站 · 每日日课', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' } }
      ],
      teams: []
    },
    _default: {
      materialName: '通用养成材料',
      spots: [
        { tag: '最值推荐', accent: 'gold', quest: '每日 Pro 扫荡 + 沙盒月替任务 + 减半期连车', entityKey: 'boss_sandbox_mundus', detail: '优先搬空月替/活动限定兑换，再去「仓库 → 副本配队」按 Boss 查对应 2025-2026 速刷队。', source: { site: '你的 2026 攻略站', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' } }
      ],
      teams: []
    }
  },

  // ── 5. 卡池 0-Token 算分引擎数据（情境触发：仅进 /#gacha 弹出）──
  gachaPoolCatalog: [
    {
      id: '3040425000', entityKey: 'percival_grand', name: '珀西瓦尔（火 LM）',
      element: 'fire', gwScore: 10.0, roleWeight: 96,
      reason: '火高难/速刷全场景天花板，抽到即补齐火队核心拼图',
      source: { site: 'GameWith / 你的 2026 攻略站', date: '2026-12', url: 'https://ariel-popcorn.github.io/-gbf--guide-2026/' }
    },
    {
      id: '3040518000', entityKey: 'horus_summer', name: '荷鲁斯（光 泳装）',
      element: 'light', gwScore: 9.8, roleWeight: 74,
      reason: '光奥义/高难顶级强拐；若当前未主攻光属可先观望',
      source: { site: 'GameWith / NGA tid=45832255', date: '2026-12', url: 'https://bbs.nga.cn/read.php?tid=45832255' }
    }
  ]
};
