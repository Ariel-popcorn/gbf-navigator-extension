// GBF 领航员 · 权威可溯源知识库与 2025-2026 五阶段养成阶梯（v2.1.0）
// 1. 0 条自家网站循环引用！全部数值与养成建议均溯源至：灰机中文 Wiki / GameWith / GBF Wiki / NGA 2025-2026 原帖
// 2. 所有缺口素材直接绑定实测验证的真实 GBF Item ID，与「仓库·材料」「今日·稀有资源」共享唯一数据源（SSOT）
// 3. 彻底移除写死的假卡池 UP 列表（改为进 /#gacha 实时读取游戏当期真实 UP 角色/武器/召唤石）

window.GBF_NAV_CATALOG = {
  version: '2026.12.27-v2.1',

  // 权威外部站点快捷入口（非自引出处，仅作设置页参考链接）
  externalRefs: {
    huijiWiki: 'https://gbf.huijiwiki.com/wiki/%E9%A6%96%E9%A1%B5',
    ngaForum: 'https://bbs.nga.cn/thread.php?fid=560',
    gamewith: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/20722'
  },

  // 武器种类映射（与 GBF 游戏内 master.kind 1~10 严格一致）
  weaponKinds: [
    { id: 0, label: '全种' },
    { id: 1, label: '剑' },
    { id: 2, label: '短剑' },
    { id: 3, label: '枪' },
    { id: 4, label: '斧' },
    { id: 5, label: '杖' },
    { id: 6, label: '铳' },
    { id: 7, label: '格斗' },
    { id: 8, label: '弓' },
    { id: 9, label: '乐器' },
    { id: 10, label: '刀' }
  ],

  // 1:1 对齐游戏内 12 张筛选截图的官方多维筛选定义（与 Cygames filter_config.typed.js DATA_ID 严格一致）
  // 系列优先读取游戏动态抓取的 liveSeriesCatalog（100% 官方真实 series_id），下方作为离线/兜底标准目录
  inGameFilters: {
    elements: [
      { idx: 0, key: 'fire', label: '火', color: '#E65252' },
      { idx: 1, key: 'water', label: '水', color: '#3B9EFA' },
      { idx: 2, key: 'earth', label: '土', color: '#D49A3A' },
      { idx: 3, key: 'wind', label: '风', color: '#38C780' },
      { idx: 4, key: 'light', label: '光', color: '#E8C95A' },
      { idx: 5, key: 'dark', label: '暗', color: '#9E6BEB' }
    ],
    rarities: {
      npc: [{ idx: 1, val: 2, label: 'R' }, { idx: 2, val: 3, label: 'SR' }, { idx: 3, val: 4, label: 'SSR' }],
      weapon: [{ idx: 0, val: 1, label: 'N' }, { idx: 1, val: 2, label: 'R' }, { idx: 2, val: 3, label: 'SR' }, { idx: 3, val: 4, label: 'SSR' }],
      summon: [{ idx: 0, val: 1, label: 'N' }, { idx: 1, val: 2, label: 'R' }, { idx: 2, val: 3, label: 'SR' }, { idx: 3, val: 4, label: 'SSR' }]
    },
    battleStyles: [
      { idx: 0, label: '平衡' }, { idx: 1, label: '攻击' }, { idx: 2, label: '防御' }, { idx: 3, label: '恢复' }, { idx: 4, label: '特殊' }
    ],
    races: [
      { idx: 0, label: '人族' }, { idx: 1, label: '艾鲁恩' }, { idx: 2, label: '多拉夫' }, { idx: 3, label: '哈文' }, { idx: 4, label: '星晶兽' },
      { idx: 5, label: '泽诺伊德' }, { idx: 6, label: '雷夫里斯' }, { idx: 7, label: '格拉克尔' }, { idx: 8, label: '沃尔维尔' }, { idx: 9, label: '其他' }
    ],
    genders: [
      { idx: 0, label: '男' }, { idx: 1, label: '女' }, { idx: 2, label: '不详' }
    ],
    fallbackSeries: {
      npc: [
        { id: 1, label: '泳装' }, { id: 10, label: '浴衣' }, { id: 2, label: '情人节' }, { id: 3, label: '万圣节' },
        { id: 4, label: '圣诞节' }, { id: 14, label: '礼服(ドレスアップ)' }, { id: 5, label: '十二神将' }, { id: 15, label: '十三仏' },
        { id: 6, label: '六限(LM)' }, { id: 13, label: '异版' }, { id: 7, label: '联动' }, { id: 8, label: '十天众' },
        { id: 9, label: '十贤者' }, { id: 12, label: '四圣' }
      ],
      weapon: [
        // 分类 1（19 项）
        { id: 1, cat: 1, label: '天司武' }, { id: 2, cat: 1, label: '六限武器' }, { id: 3, cat: 1, label: '终末神器(法武)' },
        { id: 40, cat: 1, label: '破坏之标' }, { id: 4, cat: 1, label: '单人六龙武器' }, { id: 39, cat: 1, label: '单人六龙·起源' },
        { id: 5, cat: 1, label: '新世界基石' }, { id: 6, cat: 1, label: '星幽武' }, { id: 7, cat: 1, label: 'U武' },
        { id: 8, cat: 1, label: '巴武' }, { id: 9, cat: 1, label: '岛主系列' }, { id: 10, cat: 1, label: '2.0武器' },
        { id: 41, cat: 1, label: 'M3(マグナ・リバース)' }, { id: 42, cat: 1, label: '禁祸武器' }, { id: 11, cat: 1, label: '玛丽斯系列' },
        { id: 12, cat: 1, label: '危恐系列' }, { id: 13, cat: 1, label: '九柱神' }, { id: 14, cat: 1, label: '多人六龙武器' },
        { id: 34, cat: 1, label: 'Revans武器' },
        // 分类 2（19 项）
        { id: 15, cat: 2, label: '天星器' }, { id: 38, cat: 2, label: '极星器' }, { id: 16, cat: 2, label: '六道武器' },
        { id: 35, cat: 2, label: '六道神器' }, { id: 17, cat: 2, label: '四象武器' }, { id: 18, cat: 2, label: '勇武武器' },
        { id: 19, cat: 2, label: '石油武' }, { id: 36, cat: 2, label: '金月光辉(ルミナス)' }, { id: 20, cat: 2, label: '30金月武' },
        { id: 21, cat: 2, label: '英雄武器' }, { id: 22, cat: 2, label: '萝赛塔武器' }, { id: 23, cat: 2, label: '大公武器' },
        { id: 24, cat: 2, label: '虚空神器' }, { id: 25, cat: 2, label: '1.5老王武器' }, { id: 26, cat: 2, label: '1.5方阵武器' },
        { id: 27, cat: 2, label: '大马武器' }, { id: 28, cat: 2, label: '星士系列(沙盒)' }, { id: 29, cat: 2, label: '转世武器' },
        { id: 37, cat: 2, label: '世界系列' },
        // 分类 3（7 项）
        { id: 30, cat: 3, label: '强化素材' }, { id: 31, cat: 3, label: '复制品' }, { id: 32, cat: 3, label: '朽武' },
        { id: 33, cat: 3, label: '依代' }, { id: 43, cat: 3, label: '十天光辉' }, { id: 44, cat: 3, label: '碧武' },
        { id: 45, cat: 3, label: '联动' }
      ],
      summon: [
        { id: 1, label: '路巴贝巴布' }, { id: 2, label: '属贵' }, { id: 3, label: '岛主系列' }, { id: 4, label: '老王' },
        { id: 5, label: '假老王' }, { id: 20, label: '禁祸系列' }, { id: 6, label: '天司系列' }, { id: 7, label: '塔罗' },
        { id: 8, label: '大马' }, { id: 9, label: '小马' }, { id: 10, label: '其他贵族' }, { id: 11, label: '强化素材' },
        { id: 12, label: 'UMA系列' }, { id: 13, label: '六龙系列' }, { id: 14, label: 'ベルム系列' }, { id: 15, label: '刻印(クレスト)系列' },
        { id: 16, label: 'ロブル系列' }, { id: 17, label: 'アキエス系列' }, { id: 18, label: '泳装' }, { id: 19, label: '浴衣' },
        { id: 21, label: '圣诞节' }, { id: 22, label: '联动' }
      ]
    }
  },

  // ── 1. 鼠标悬浮实图实体库（100% 外部权威出处，0 自引！）──
  entities: {
    // 贤者 & 十天众 & 核心角色
    percival_grand: {
      type: '角色', element: '火', name: '珀西瓦尔（LM）', en: 'Percival (Grand)',
      icon: 'assets/chars/3040425000.jpg', rating: 'GW 10.0',
      summary: '火属性爆发 / 高难 / 古战场全场景核心，3 技能零键级提速。',
      source: { site: 'GameWith 角色评价', date: '2026-12', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/20722' }
    },
    haaselia: {
      type: '贤者', element: '水', name: '哈泽莉拉（月亮）', en: 'Haaselia FLB',
      icon: 'assets/chars/3040168000.jpg', rating: '水系 T0 核心贤者',
      summary: '终突后水属性全场景 T0 核心，前排永续追伤与奥义充能。',
      source: { site: 'NGA 2026 贤者优先级', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    alanaan: {
      type: '贤者', element: '火', name: '阿兰南（太阳）', en: 'Alanaan FLB',
      icon: 'assets/chars/3040167000.jpg', rating: '火短期爆发核心',
      summary: '终突后火短期爆发 / 古战场 95-150HL 核心发动机。',
      source: { site: 'NGA 2026 贤者优先级', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    fraux: {
      type: '贤者', element: '火', name: '芙劳（恶魔）', en: 'Fraux FLB',
      icon: 'assets/chars/3040161000.jpg', rating: '火高难/FA强拐',
      summary: '终突后双驱散 + 回复 + 红技连发，火高难与 FA 稳态组件。',
      source: { site: '灰机中文 Wiki · 十贤者', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E5%8D%81%E8%B4%A4%E8%80%85' }
    },
    caim: {
      type: '贤者', element: '土', name: '凯姆（倒吊人）', en: 'Caim FLB',
      icon: 'assets/chars/3040164000.jpg', rating: '土宇宙/高难核心',
      summary: '后排宇宙盘核心光环，终突前排亦可用于土高难与 FA。',
      source: { site: 'NGA 2026 贤者优先级', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    katzelia: {
      type: '贤者', element: '风', name: '卡泽莉拉（皇帝）', en: 'Katzelia FLB',
      icon: 'assets/chars/3040166000.jpg', rating: '风高难/FA核心',
      summary: '终突后后排提供稳定奥义充能与减伤，风高难/团战必带。',
      source: { site: '灰机中文 Wiki · 十贤者', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E5%8D%81%E8%B4%A4%E8%80%85' }
    },
    geisenborger: {
      type: '贤者', element: '光', name: '盖森伯格（星星）', en: 'Geisenborger FLB',
      icon: 'assets/chars/3040162000.jpg', rating: '光后排防上限/高难',
      summary: '后排暗伤单次上限封顶 + 终突光高难兜底位。',
      source: { site: '灰机中文 Wiki · 十贤者', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E5%8D%81%E8%B4%A4%E8%80%85' }
    },
    nier: {
      type: '贤者', element: '暗', name: '尼娅（死神）', en: 'Nier FLB',
      icon: 'assets/chars/3040169000.jpg', rating: '暗爆发/高难插件',
      summary: '终突后提供再行动/奥义支援，玉髓优先级次于月亮与太阳。',
      source: { site: 'NGA 2026 贤者优先级', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    seox: {
      type: '十天众', element: '暗', name: '希斯（暗六）', en: 'Seox',
      icon: 'assets/chars/3040035000.jpg', rating: '暗系常青主C',
      summary: '130 质变、150 完全体，暗短期 / 猎金 / 高难全勤核心。',
      source: { site: '灰机中文 Wiki · 十天众', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E5%8D%81%E5%A4%A9%E4%BC%97' }
    },
    fif: {
      type: '十天众', element: '光', name: '菲芙（五妹）', en: 'Fif',
      icon: 'assets/chars/3040034000.jpg', rating: '光高难续航核心',
      summary: '光极法 / 天元高难最强续航、驱散防护与复活兜底。',
      source: { site: '灰机中文 Wiki · 十天众', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E5%8D%81%E5%A4%A9%E4%BC%97' }
    },
    tien: {
      type: '十天众', element: '火', name: '艾瑟尔（十姐）', en: 'Tien / Esser',
      icon: 'assets/chars/3040039000.jpg', rating: '掉宝/火短期',
      summary: '后排掉宝光环常驻，130+ 补强火短期爆发，资源紧时次于太阳。',
      source: { site: 'NGA 2026 养成优先级', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    okto: {
      type: '十天众', element: '土', name: '奥克托（八爷）', en: 'Eahta / Okto',
      icon: 'assets/chars/3040037000.jpg', rating: '土奥义核心',
      summary: '土奥义轴与极法/天元试炼核心，130 抗驱散与奥义加速质变。',
      source: { site: '灰机中文 Wiki · 十天众', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E5%8D%81%E5%A4%A9%E4%BC%97' }
    },
    seofon: {
      type: '十天众', element: '风', name: '希耶提（七哥）', en: 'Seofon / Siete',
      icon: 'assets/chars/3040036000.jpg', rating: '风奥义/解试炼核心',
      summary: '150 提供 FC 强制解除特动，风高难解试炼强力插件。',
      source: { site: '灰机中文 Wiki · 十天众', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E5%8D%81%E5%A4%A9%E4%BC%97' }
    },
    satyr_earth: {
      type: '角色', element: '土', name: '萨提尔（土）', en: 'Satyr (Earth)',
      icon: 'assets/chars/3040375000.jpg', rating: 'GW 9.7',
      summary: '土 FA 稳态强拐，星晶兽机制提供高频驱散、充能与承伤。',
      source: { site: 'GameWith 角色评价', date: '2026-12', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/20722' }
    },
    alexiel_summer: {
      type: '角色', element: '土', name: '亚历克西尔（泳装）', en: 'Alexiel (Summer)',
      icon: 'assets/chars/3040232000.jpg', rating: 'GW 9.6',
      summary: '土属性高生存防御核心，沙盒 FA 与水属性 Boss 稳过位。',
      source: { site: 'GameWith 角色评价', date: '2026-12', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/20722' }
    },

    // 核心武器
    bahamut_dagger: {
      type: '核心武器', element: '全属', name: '巴哈姆特终章武器（巴武）', en: 'Bahamut Weapon',
      icon: 'assets/weapons/1040106700.jpg', rating: '前期过渡',
      summary: '前期跨属撑攻刃与血量，2025-2026 环境在 M3/U武 成型后逐步退役。',
      source: { site: 'NGA 2026 新手武器顺序', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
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
    light_m3_staff: {
      type: '方阵3.0', element: '光', name: '修瓦利耶·克雷多（光M3）', en: 'Luminiera Credo',
      icon: 'assets/weapons/1040516900.jpg', rating: '2026 光方阵核心',
      summary: '光方阵 3.0 核心构筑，搭配终末与 U武 应对团战与高难。',
      source: { site: 'NGA 2026 方阵3.0 指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    dark_m3_fist: {
      type: '方阵3.0', element: '暗', name: '塞勒斯特恩惠·阿特尔（暗M3）', en: 'Celeste Grace Ater',
      icon: 'assets/weapons/1040618800.jpg', rating: '2026 暗方阵核心',
      summary: '暗方阵 3.0 核心构筑，搭配希斯覆盖日常与团战。',
      source: { site: 'NGA 2026 方阵3.0 指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    dark_opus: {
      type: '终末法武', element: '全属', name: '终末神器（法武 5★→250）', en: 'Dark Opus Weapon',
      icon: 'assets/weapons/1040809400.jpg', rating: '全盘绝对核心',
      summary: '先全属 5★ Lv200，再按主攻属性做 Lv230/250 限界超越。注意 2 技勿与 U 武冲突。',
      source: { site: 'GameWith 终末神器限界超越', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/428027' }
    },
    draconic_weapon: {
      type: '真化龙武', element: '全属', name: '龙之武器·起源（真化龙武）', en: 'Draconic Weapon Provenance',
      icon: 'assets/weapons/1040311900.jpg', rating: '天元/极法高难必备',
      summary: '天元极理结晶真化后解除与终末武器的装备冲突，提供巨额属性减伤与血量。',
      source: { site: 'GameWith 龙武起源真化', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/422894' }
    },
    ultima_weapon: {
      type: 'U武', element: '全属', name: '终极武器（U武 5★）', en: 'Ultima Weapon 5★',
      icon: 'assets/weapons/1040025400.jpg', rating: '极巴毕业插件',
      summary: '5★ 附魔 3 技提供天司独立乘区（替代传统天司武器），优先做剑/杖/拳/刀。',
      source: { site: 'GameWith 终极武器5凸', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/307500' }
    },
    celestial_weapon: {
      type: '极星器', element: '全属', name: '极星器（4★ / 5★ / 觉醒）', en: 'Celestial Weapon',
      icon: 'assets/weapons/1040023700.jpg', rating: '古战场顶级免费插件',
      summary: '古战场掉落/兑换，提供同武器种高额攻刃、上限与特殊词条，5★+满觉醒共需 250 晶核。',
      source: { site: 'GameWith 极星器强化', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/434330' }
    },

    // 副本 / 刷点
    boss_sandbox_mundus: {
      type: '沙盒外区', element: '全属', name: '沙盒新世界 · Mundus 5格', en: 'Replicard Sandbox Zone Mundus',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Mundus.png', rating: '理念/辉光/ウェリタス最值刷点',
      summary: '同时产出对应属性理念、アストラ、ウェリタス、辉光与沙盒箱，一鱼多吃效率最高。',
      source: { site: 'NGA 2026 沙盒高效路线', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    boss_hexa: {
      type: '高难 · 天元', element: '全属', name: '天元六色之理（天元）', en: 'Hexachromatic Hierarch',
      icon: 'assets/icons/hexadark.png', rating: '6人高难 · 极理结晶',
      summary: '掉落极理结晶，用于龙武真化（20个）与终末神器 Lv250（15个）。',
      source: { site: 'GameWith 天元攻略', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/422894' }
    },
    boss_dark_rapture_zero: {
      type: '高难 · 极法', element: '全属', name: '极法 · 暗黑被提 Zero', en: 'Dark Rapture Zero',
      icon: 'assets/icons/raid-dark-rapture-zero.png', rating: '6人顶难 · 终末黑羽',
      summary: '掉落终末黑羽，用于终末神器 Lv230/240/250（共 40 个）与新附魔。',
      source: { site: 'GameWith 终末神器限界超越', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/428027' }
    },
    boss_subhl: {
      type: '高难 · 极巴', element: '全属', name: '神击·苍蓝究极之龙（极巴）', en: 'Super Ultimate Bahamut',
      icon: 'assets/icons/raid-super-ultimate-bahamut.png', rating: '6人高难 · 究极记忆',
      summary: '掉落究极记忆（アルテマメモリ），用于 U 武 5★（20个）与终末 Lv250（15个）。',
      source: { site: 'GameWith 极巴与U武5凸', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/307500' }
    },

    // 材料实体（与真实 GBF Item ID 一一对应）
    mat_idean: {
      type: '沙盒素材', element: '全属', name: '塔罗理念（イデア）', en: 'Arcarum Idean',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Mundus.png', rating: '长按查克属刷点',
      summary: '基石武 5★ 需 130、贤者 5★ 需 100；在沙盒 Mundus 对应 5 格一鱼多吃刷取。',
      source: { site: '灰机中文 Wiki · 转世沙盒', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E5%8D%81%E8%B4%A4%E8%80%85' }
    },
    mat_astra: {
      type: '沙盒素材', element: '全属', name: '属性精粹（アストラ）', en: 'Arcarum Astra',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Joculator.png', rating: '长按查克属刷点',
      summary: '基石武 5★ 需 140、贤者 5★ 需 200；沙盒 Mundus 5 格与星宝箱稳定大量产出。',
      source: { site: '灰机中文 Wiki · 十贤者', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E5%8D%81%E8%B4%A4%E8%80%85' }
    },
    mat_veritas: {
      type: '沙盒素材', element: '全属', name: '塔罗真谛（ウェリタス）', en: 'Arcarum Veritas',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Mundus.png', rating: '长按查克属刷点',
      summary: '基石武 5★ 需 170、贤者 5★ 需 100；优先刷沙盒 Mundus 5 格顺带刷理念和箱子。',
      source: { site: 'GameWith 新世界基石武5凸', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/244179' }
    },
    mat_luster: {
      type: '沙盒素材', element: '全属', name: '沙盒辉光（ブライト）', en: 'Arcarum Luster',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Mundus.png', rating: 'Mundus 5格/守护者',
      summary: '基石武 5★ 需 70、贤者 5★ 需 50、法武 230 需 20、十天 140 需 30。',
      source: { site: 'GameWith 十贤者终突素材', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/392900' }
    },
    mat_world_idean: {
      type: '沙盒素材', element: '全属', name: '世界之理念（ID 25017）', en: 'World Idean',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Mundus.png', rating: '贤者4技必需 ×100',
      summary: '刷取沙盒 Mundus「ザ・ワールド」或多人「世界 HL」获取，每名贤者 4 技需 100 个。',
      source: { site: 'GameWith 十贤者4技素材', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/392900' }
    },
    mat_nwq: {
      type: '稀缺沙盒', element: '全属', name: '新世界四象玉（ID 25074）', en: 'New World Quartz',
      icon: 'assets/icons/obtain-Replicard_Sandbox_Zone_Liber.png', rating: '古战场箱 / 月替必搬',
      summary: '基石武 0★→5★ 合计 90 个、贤者 4 技 30 个、法武 220 需 20 个。古战场前 45 箱首选。',
      source: { site: 'GameWith 新世界四象玉用途', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/244179' }
    },
    mat_quartz: {
      type: '基础素材', element: '全属', name: '属性晶之元素（ID 5011~5061）', en: 'Elemental Quartz',
      icon: 'assets/icons/raid-leviathan-mare.png', rating: '古战场/剧情20箱/拆召唤',
      summary: '拆解多余方阵 SSR 召唤石（每颗 200）+ 古战场箱 + 剧情 20 箱获取。',
      source: { site: '灰机中文 Wiki · 素材获取', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E9%A6%96%E9%A1%B5' }
    },
    mat_weapon_stone: {
      type: '基础素材', element: '全属', name: '武器精粹 / 武器碎（ID 4011~4101）', en: 'Weapon Stone',
      icon: 'assets/weapons/1040025400.jpg', rating: '拆解多余SSR武器',
      summary: 'U 武 5★ 需 2000、龙武真化需 1000、法武 220/240 各需 1200、十天 140 需 2000。',
      source: { site: '灰机中文 Wiki · 武器强化', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E9%A6%96%E9%A1%B5' }
    },
    mat_sixdragon: {
      type: '六龙素材', element: '全属', name: '六龙龙珠（ID 557~562）', en: 'Six Dragons Jewel',
      icon: 'assets/icons/hexawater.png', rating: '每日六龙自发/多人连车',
      summary: '法武 220 需 240、十天 140 需 300；每日自发六龙 + 减半连车兼顾耳环与武器。',
      source: { site: '灰机中文 Wiki · 六龙多人战', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E9%A6%96%E9%A1%B5' }
    },
    mat_evolite: {
      type: '极度稀缺', element: '稀缺', name: '塞菲拉玉髓（ID 25036）', en: 'Sephira Evolite',
      icon: 'assets/icons/obtain-Records_of_the_Ten.png', rating: '古战场勋章 / 沙盒成就',
      summary: '贤者加入 & 贤者 5★ 终突各需 1 颗，不可刷取，优先给月亮/太阳/倒吊人。',
      source: { site: 'NGA 2026 资源红线', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    mat_ffj: {
      type: '极度稀缺', element: '稀缺', name: '绯绯金 FFJ（ID 20004）', en: 'Gold Brick',
      icon: 'assets/icons/raid-super-ultimate-bahamut.png', rating: '猎金自发 / 四象库存',
      summary: '法武 5★ / 法武 250 / 十天 110 各需 1 块；每日大巴/超巴自发 + 四象降临库存。',
      source: { site: 'GameWith 绯绯金获取', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/24024' }
    },
    mat_jgj: {
      type: '极度稀缺', element: '稀缺', name: '金刚晶 JGJ（ID 20014）', en: 'Sunlight Stone',
      icon: 'assets/icons/obtain-Records_of_the_Ten.png', rating: '古战场勋章 / 活动限定',
      summary: '贤者 4 技解锁需 1 颗，亦用于老王/贵族召唤终突，严禁浪费在普池召唤上。',
      source: { site: 'NGA 2026 资源红线', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' }
    },
    mat_lapis: {
      type: '极度稀缺', element: '稀缺', name: '碧丽之证 / 青纸（ID 6511）', en: 'Lapis Merit',
      icon: 'assets/icons/obtain-Records_of_the_Ten.png', rating: '古战场勋章 / 十天极',
      summary: '十天 130/150 各需 1 张、法武 240 需 1 张，来源为古战场勋章与十天极活动。',
      source: { site: '灰机中文 Wiki · 十天众限界超越', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E5%8D%81%E5%A4%A9%E4%BC%97' }
    },
    mat_sand: {
      type: '极度稀缺', element: '稀缺', name: '刻之流砂（ID 215）', en: 'Eternity Sand',
      icon: 'assets/icons/hexadark.png', rating: '高难/六龙/Revans掉落',
      summary: '基石武 5★ 需 3 个、龙武真化需 1 个、法武 250 需 1 个；优先留给核心基石武/真化龙武/法武250。',
      source: { site: 'GameWith 刻之流砂用途', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/384950' }
    },
    mat_celestial_core: {
      type: '古战场素材', element: '全属', name: '极星晶核（ID 10517）', en: 'Celestial Core',
      icon: 'assets/weapons/1040023700.jpg', rating: '古战场掉落/兑换',
      summary: '极星器 4★ 需 45、5★ 需 80、满觉醒 Lv5 再需 170（单把满配共 250+45）。',
      source: { site: 'GameWith 极星器素材', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/434330' }
    },
    mat_high_raid: {
      type: '高难素材', element: '全属', name: '高难核心掉落（极巴/天元/极法/法桑）', en: 'Endgame Raid Treasure',
      icon: 'assets/icons/raid-dark-rapture-zero.png', rating: '6人高难专属',
      summary: '含终末暗晶(538)、漆黑棘翅(555)、狡知魔角(570)、究极记忆(572)、极理结晶(592)、终末黑羽(593)。',
      source: { site: 'GameWith 终末神器限界超越', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/428027' }
    },
    mat_common_raid: {
      type: '常驻素材', element: '全属', name: '常驻多人素材（M3/M2/银片/光轮/骸晶）', en: 'Regular Raid Treasure',
      icon: 'assets/icons/raid-colossus-ira-omega.png', rating: '日常自发/共斗/剧情20箱',
      summary: '含黑钢骸晶(203)、究竟之证(2003)、紫电角(79)、欧米茄单元(138)、银片(5411~5501)、天司光轮(5211~5241)等。',
      source: { site: '灰机中文 Wiki · 武器强化', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E9%A6%96%E9%A1%B5' }
    }
  },

  // ── 2. 六属 2025-2026 完整四阶段养成路线（全权威外部溯源 + 与你真实仓库自动对账打勾！）──
  elements: [
    {
      key: 'fire', name: '火属性', color: '#E65252', entityKey: 'fire_m3_axe', defaultGoalId: 'evoker_fire',
      plan: {
        priority: 'P1 · 2026 爆发与短期主力',
        source: { site: 'NGA 2026 新手与六属进阶 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' },
        milestones: [
          { stage: '阶段1 · 方阵3.0', text: '火 M3 毕业（3斧 + 2剑 + 2杖，至少 4 把 4★ 满突）', entityKey: 'fire_m3_axe', check: { type: 'm3', minFull: 4 } },
          { stage: '阶段2 · 贤者/天人', text: '优先阿兰南（太阳终突，短期爆发核心），次选芙劳（高难/FA）；十姐 130 可选', entityKey: 'alanaan', check: { type: 'char', ids: ['3040167000', '3040161000'] } },
          { stage: '阶段3 · 终末/插件', text: '火终末法武 5★ Lv200 → 极法 Lv230+；补 U 剑/U 斧 5★ 与火极星器', entityKey: 'dark_opus', check: { type: 'opus', minLv: 200 } },
          { stage: '阶段4 · 顶难门票', text: '真化火龙武（天元极理结晶×20）后进军天元/极法与古战场 200HL', entityKey: 'draconic_weapon', check: { type: 'drac', minCount: 1 } }
        ]
      }
    },
    {
      key: 'water', name: '水属性', color: '#3B9EFA', entityKey: 'water_m3_dagger', defaultGoalId: 'evoker_water',
      plan: {
        priority: 'P1 · 2026 最稳泛用高难',
        source: { site: 'NGA 2026 贤者与高难优先级 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' },
        milestones: [
          { stage: '阶段1 · 方阵3.0', text: '水 M3 毕业（海神短/刀/斧，至少 4 把 4★ 满突）', entityKey: 'water_m3_dagger', check: { type: 'm3', minFull: 4 } },
          { stage: '阶段2 · 贤者/天人', text: '绝对核心：哈泽莉拉（月亮 5★ 终突 + 4 技）；十天一爷/四弟按需非刚需', entityKey: 'haaselia', check: { type: 'char', ids: ['3040168000'] } },
          { stage: '阶段3 · 终末/插件', text: '水终末法武 5★ Lv200 → Lv230+；搭配 U 杖/U 刀 5★ 覆盖奥义与高难', entityKey: 'dark_opus', check: { type: 'opus', minLv: 200 } },
          { stage: '阶段4 · 顶难门票', text: '真化水龙武后配合月亮/加百列稳定攻略天元、极法与大巴水猎金', entityKey: 'draconic_weapon', check: { type: 'drac', minCount: 1 } }
        ]
      }
    },
    {
      key: 'earth', name: '土属性', color: '#D49A3A', entityKey: 'caim', defaultGoalId: 'evoker_earth',
      plan: {
        priority: 'P2 · 宇宙盘与高难体系',
        source: { site: 'NGA 2026 进阶指引 / 灰机Wiki', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' },
        milestones: [
          { stage: '阶段1 · 方阵3.0', text: '土 M3 毕业（护手/晶剑/竖琴，至少 4 把 4★ 满突）', entityKey: 'caim', check: { type: 'm3', minFull: 4 } },
          { stage: '阶段2 · 贤者/天人', text: '凯姆（倒吊人终突，后排宇宙光环/前排高难）+ 奥克托（八爷 130+ 奥义质变）', entityKey: 'okto', check: { type: 'char', ids: ['3040164000', '3040037000'] } },
          { stage: '阶段3 · 终末/插件', text: '土终末法武 Lv200 → Lv230+；配 U 刀/U 拳 5★ 提速沙盒与奥义轴', entityKey: 'dark_opus', check: { type: 'opus', minLv: 200 } },
          { stage: '阶段4 · 顶难门票', text: '真化土龙武进入极巴/天元/极法，稳定解土属高难试炼', entityKey: 'draconic_weapon', check: { type: 'drac', minCount: 1 } }
        ]
      }
    },
    {
      key: 'wind', name: '风属性', color: '#38C780', entityKey: 'katzelia', defaultGoalId: 'evoker_wind',
      plan: {
        priority: 'P2 · 稳态高难与奥义体系',
        source: { site: '灰机中文 Wiki · 十贤者 / GameWith', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E5%8D%81%E8%B4%A4%E8%80%85' },
        milestones: [
          { stage: '阶段1 · 方阵3.0', text: '风 M3 毕业（提亚马特奥拉武器，至少 4 把 4★ 满突）', entityKey: 'katzelia', check: { type: 'm3', minFull: 4 } },
          { stage: '阶段2 · 贤者/天人', text: '卡泽莉拉（皇帝终突，后排永续奥义与减伤）+ 希耶提（七哥 150 解试炼）', entityKey: 'seofon', check: { type: 'char', ids: ['3040166000', '3040036000'] } },
          { stage: '阶段3 · 终末/插件', text: '风终末法武 Lv200 → Lv230+；补 U 剑/U 枪 5★ 与极星剑', entityKey: 'dark_opus', check: { type: 'opus', minLv: 200 } },
          { stage: '阶段4 · 顶难门票', text: '真化风龙武后配合皇帝/七哥稳过天元与极法', entityKey: 'draconic_weapon', check: { type: 'drac', minCount: 1 } }
        ]
      }
    },
    {
      key: 'light', name: '光属性', color: '#E8C95A', entityKey: 'light_m3_staff', defaultGoalId: 'eternal_fif',
      plan: {
        priority: 'P1 · 高难续航与古战场',
        source: { site: '灰机中文 Wiki · 十天众 / GameWith', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E5%8D%81%E5%A4%A9%E4%BC%97' },
        milestones: [
          { stage: '阶段1 · 方阵3.0', text: '光 M3 毕业（克雷多杖/枪/琴，至少 4 把 4★ 满突）', entityKey: 'light_m3_staff', check: { type: 'm3', minFull: 4 } },
          { stage: '阶段2 · 贤者/天人', text: '菲芙（五妹 130+ 高难极法最强兜底）+ 盖森伯格（后排防暗伤上限）', entityKey: 'fif', check: { type: 'char', ids: ['3040034000', '3040162000'] } },
          { stage: '阶段3 · 终末/插件', text: '光终末法武 Lv200 → Lv230+；配 U 杖/U 拳 5★ 与光极星器', entityKey: 'dark_opus', check: { type: 'opus', minLv: 200 } },
          { stage: '阶段4 · 顶难门票', text: '真化光龙武后配合泳装荷鲁斯/五妹通吃天元与极法', entityKey: 'draconic_weapon', check: { type: 'drac', minCount: 1 } }
        ]
      }
    },
    {
      key: 'dark', name: '暗属性', color: '#9E6BEB', entityKey: 'dark_m3_fist', defaultGoalId: 'eternal_seox',
      plan: {
        priority: 'P1 · 日常 / 猎金 / 团战全能',
        source: { site: 'NGA 2026 进阶指引 / 灰机Wiki', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' },
        milestones: [
          { stage: '阶段1 · 方阵3.0', text: '暗 M3 毕业（阿特尔拳/短/琴，至少 4 把 4★ 满突）', entityKey: 'dark_m3_fist', check: { type: 'm3', minFull: 4 } },
          { stage: '阶段2 · 贤者/天人', text: '希斯（暗六 130 质变 → 150 完全体）+ 尼娅（死神终突，次于月亮太阳）', entityKey: 'seox', check: { type: 'char', ids: ['3040035000', '3040169000'] } },
          { stage: '阶段3 · 终末/插件', text: '暗终末法武 Lv200 → Lv230+；补 U 拳/U 斧 5★ 支撑短期爆发', entityKey: 'dark_opus', check: { type: 'opus', minLv: 200 } },
          { stage: '阶段4 · 顶难门票', text: '真化暗龙武后覆盖极巴、天元、极法与阿卡夏蓝箱猎金', entityKey: 'draconic_weapon', check: { type: 'drac', minCount: 1 } }
        ]
      }
    }
  ],

  // ── 3. 2025-2026 新手 → 终局五阶段缺口阶梯（全权威 Wiki 精确素材 + 真实 ItemID 直读！）──
  progressionStages: [
    { id: 'stage1', short: 'S1 开荒成型', title: 'Stage 1 · 方阵3.0毕业 + 终末5★(Lv200)', desc: 'Rank 150+ 起步必做，成型后可稳刷六龙与日常团战' },
    { id: 'stage2', short: 'S2 中期插件', title: 'Stage 2 · U武5★（极巴）+ 极星器（古战场）', desc: '全盘独立乘区与武器种补强，替换旧巴武/天司位' },
    { id: 'stage3', short: 'S3 核心贤者', title: 'Stage 3 · 六属 T0 贤者终突（基石武→本体→4技）', desc: '优先月亮(水) / 太阳(火) / 倒吊人(土)，分 3 阶段精确核算' },
    { id: 'stage4', short: 'S4 顶难毕业', title: 'Stage 4 · 龙武真化（天元）+ 终末超越(210~250)', desc: '解除龙武法武冲突并突破 Lv230/250，跨入顶难毕业线' },
    { id: 'stage5', short: 'S5 终局超限', title: 'Stage 5 · 十天众限界超越（Lv110 ~ Lv150）', desc: '按 110 / 120 / 130 / 140 / 150 五阶段精准核对青纸与素材' }
  ],

  goals: {
    // ── Stage 1: 方阵3.0 + 终末5★ (Lv200) ──
    m3_uncap: {
      id: 'm3_uncap', stage: 'stage1', element: 'all',
      title: '方阵 3.0 武器 4★ 终突（六属可选）', entityKey: 'fire_m3_axe', icon: 'assets/weapons/1040317400.jpg',
      source: { site: 'NGA 2026 方阵3.0指南 / 灰机Wiki', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' },
      phases: [
        {
          id: 'fire', label: '火 M3',
          prereqs: ['建议优先刷齐 3 斧 + 2 剑 + 2 杖，蓝箱线稳定掉落'],
          materials: [
            { itemId: '603', guideKey: 'm3_fire', name: '伊拉·玛格纳アニマ（火M3金球）', need: 10, entityKey: 'mat_common_raid' },
            { itemId: '602', guideKey: 'm3_fire', name: '伊拉·アニマ（火M3普通球）', need: 100, entityKey: 'mat_common_raid' },
            { itemId: '5011', guideKey: '_quartz_common', name: '火晶之元素（火石英）', need: 200, entityKey: 'mat_quartz' },
            { itemId: '4041', guideKey: '_weapon_stone', name: '斧之精粹（武器碎）', need: 200, entityKey: 'mat_weapon_stone' }
          ]
        },
        {
          id: 'water', label: '水 M3',
          prereqs: ['海神短/刀/斧为 2026 水方阵主力'],
          materials: [
            { itemId: '605', guideKey: 'm3_water', name: '马雷·玛格纳アニマ（水M3金球）', need: 10, entityKey: 'mat_common_raid' },
            { itemId: '604', guideKey: 'm3_water', name: '马雷·アニマ（水M3普通球）', need: 100, entityKey: 'mat_common_raid' },
            { itemId: '5021', guideKey: '_quartz_common', name: '水晶之元素（水石英）', need: 200, entityKey: 'mat_quartz' },
            { itemId: '4021', guideKey: '_weapon_stone', name: '短剑之精粹（武器碎）', need: 200, entityKey: 'mat_weapon_stone' }
          ]
        },
        {
          id: 'earth', label: '土 M3',
          prereqs: ['阿尔博斯护手/晶剑/竖琴，配合凯姆宇宙盘'],
          materials: [
            { itemId: '607', guideKey: 'm3_earth', name: '阿尔博斯·玛格纳アニマ（土M3金球）', need: 10, entityKey: 'mat_common_raid' },
            { itemId: '606', guideKey: 'm3_earth', name: '阿尔博斯·アニマ（土M3普通球）', need: 100, entityKey: 'mat_common_raid' },
            { itemId: '5031', guideKey: '_quartz_common', name: '土晶之元素（土石英）', need: 200, entityKey: 'mat_quartz' },
            { itemId: '4071', guideKey: '_weapon_stone', name: '格斗之精粹（武器碎）', need: 200, entityKey: 'mat_weapon_stone' }
          ]
        },
        {
          id: 'wind', label: '风 M3',
          prereqs: ['提亚马特奥拉武器，风方阵日常与高难基石'],
          materials: [
            { itemId: '601', guideKey: 'm3_wind', name: '奥拉·玛格纳アニマ（风M3金球）', need: 10, entityKey: 'mat_common_raid' },
            { itemId: '600', guideKey: 'm3_wind', name: '奥拉·アニマ（风M3普通球）', need: 100, entityKey: 'mat_common_raid' },
            { itemId: '5041', guideKey: '_quartz_common', name: '风晶之元素（风石英）', need: 200, entityKey: 'mat_quartz' },
            { itemId: '4061', guideKey: '_weapon_stone', name: '铳之精粹（武器碎）', need: 200, entityKey: 'mat_weapon_stone' }
          ]
        },
        {
          id: 'light', label: '光 M3',
          prereqs: ['克雷多杖/枪/琴，光方阵暴击/高难核心'],
          materials: [
            { itemId: '609', guideKey: 'm3_light', name: '克雷多·玛格纳アニマ（光M3金球）', need: 10, entityKey: 'mat_common_raid' },
            { itemId: '608', guideKey: 'm3_light', name: '克雷多·アニマ（光M3普通球）', need: 100, entityKey: 'mat_common_raid' },
            { itemId: '5051', guideKey: '_quartz_common', name: '光晶之元素（光石英）', need: 200, entityKey: 'mat_quartz' },
            { itemId: '4051', guideKey: '_weapon_stone', name: '杖之精粹（武器碎）', need: 200, entityKey: 'mat_weapon_stone' }
          ]
        },
        {
          id: 'dark', label: '暗 M3',
          prereqs: ['阿特尔拳/短/琴，暗方阵日常与古战场核心'],
          materials: [
            { itemId: '611', guideKey: 'm3_dark', name: '阿特尔·玛格纳アニマ（暗M3金球）', need: 10, entityKey: 'mat_common_raid' },
            { itemId: '610', guideKey: 'm3_dark', name: '阿特尔·アニマ（暗M3普通球）', need: 100, entityKey: 'mat_common_raid' },
            { itemId: '5061', guideKey: '_quartz_common', name: '暗晶之元素（暗石英）', need: 200, entityKey: 'mat_quartz' },
            { itemId: '4071', guideKey: '_weapon_stone', name: '格斗之精粹（武器碎）', need: 200, entityKey: 'mat_weapon_stone' }
          ]
        }
      ]
    },
    opus_flb200: {
      id: 'opus_flb200', stage: 'stage1', element: 'all',
      title: '终末神器 5★ 终突（Lv200 · 优先全属）', entityKey: 'dark_opus', icon: 'assets/weapons/1040809400.jpg',
      source: { site: 'GameWith 终末神器 5凸素材', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/146722' },
      phases: [
        {
          id: 'flb5', label: '5★ 终突 (Lv200)',
          prereqs: ['通关法桑 HL 获取对应属性福音恩宠（或使用外传/成就赠送的 5★ 救济套件）', '另需对应属性福音恩宠 ×1、虚空之键 ×50、阿斯塔洛特アニマ ×30'],
          materials: [
            { itemId: '20004', guideKey: 'gold_brick', name: '绯绯金（FFJ）', need: 1, entityKey: 'mat_ffj' },
            { itemId: '538', guideKey: 'opus_tears', name: '终末之暗晶（法桑HL）', need: 5, entityKey: 'mat_high_raid' },
            { itemId: '79', guideKey: 'gold_brick', name: '巴哈姆特紫电角', need: 50, entityKey: 'mat_common_raid' },
            { itemId: '138', guideKey: 'ultima_5', name: '欧米茄单元（超巴HL）', need: 50, entityKey: 'mat_common_raid' },
            { itemId: '2003', guideKey: '_common_raid', name: '究竟之证', need: 30, entityKey: 'mat_common_raid' }
          ]
        }
      ]
    },

    // ── Stage 2: U武 5★ + 极星器 ──
    ultima_5: {
      id: 'ultima_5', stage: 'stage2', element: 'all',
      title: '终极武器 U 武 5★（极巴毕业插件）', entityKey: 'ultima_weapon', icon: 'assets/weapons/1040025400.jpg',
      source: { site: 'GameWith 终极武器 5凸素材', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/307500' },
      phases: [
        {
          id: 'u_sword', label: 'U剑 5★',
          prereqs: ['5★ 后 3 技附魔天司独立乘区（+25% 伤害上限），注意 2 技勿与法武 2 技重复'],
          materials: [
            { itemId: '572', guideKey: 'ultima_5', name: '究极记忆（极巴掉落）', need: 20, entityKey: 'mat_high_raid' },
            { itemId: '138', guideKey: 'ultima_5', name: '欧米茄单元（超巴HL）', need: 30, entityKey: 'mat_common_raid' },
            { itemId: '2003', guideKey: '_common_raid', name: '究竟之证', need: 30, entityKey: 'mat_common_raid' },
            { itemId: '5411', guideKey: '_silver_relic', name: '剑之银片', need: 30, entityKey: 'mat_common_raid' },
            { itemId: '4011', guideKey: '_weapon_stone', name: '剑之精粹（武器碎）', need: 2000, entityKey: 'mat_weapon_stone' }
          ]
        },
        {
          id: 'u_staff', label: 'U杖 5★',
          prereqs: ['高难/奥义队高频使用，与 U 剑同为最优先 5★ 武器种'],
          materials: [
            { itemId: '572', guideKey: 'ultima_5', name: '究极记忆（极巴掉落）', need: 20, entityKey: 'mat_high_raid' },
            { itemId: '138', guideKey: 'ultima_5', name: '欧米茄单元（超巴HL）', need: 30, entityKey: 'mat_common_raid' },
            { itemId: '2003', guideKey: '_common_raid', name: '究竟之证', need: 30, entityKey: 'mat_common_raid' },
            { itemId: '5451', guideKey: '_silver_relic', name: '杖之银片', need: 30, entityKey: 'mat_common_raid' },
            { itemId: '4051', guideKey: '_weapon_stone', name: '杖之精粹（武器碎）', need: 2000, entityKey: 'mat_weapon_stone' }
          ]
        },
        {
          id: 'u_fist', label: 'U拳 5★',
          prereqs: ['暗六/火拳/短期普攻爆发队核心插件'],
          materials: [
            { itemId: '572', guideKey: 'ultima_5', name: '究极记忆（极巴掉落）', need: 20, entityKey: 'mat_high_raid' },
            { itemId: '138', guideKey: 'ultima_5', name: '欧米茄单元（超巴HL）', need: 30, entityKey: 'mat_common_raid' },
            { itemId: '2003', guideKey: '_common_raid', name: '究竟之证', need: 30, entityKey: 'mat_common_raid' },
            { itemId: '5471', guideKey: '_silver_relic', name: '手甲之银片', need: 30, entityKey: 'mat_common_raid' },
            { itemId: '4071', guideKey: '_weapon_stone', name: '格斗之精粹（武器碎）', need: 2000, entityKey: 'mat_weapon_stone' }
          ]
        }
      ]
    },
    celestial_goal: {
      id: 'celestial_goal', stage: 'stage2', element: 'all',
      title: '极星器（4★ → 5★ → 满觉醒 Lv5）', entityKey: 'celestial_weapon', icon: 'assets/weapons/1040023700.jpg',
      source: { site: 'GameWith 极星器强化素材', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/434330' },
      phases: [
        {
          id: 'flb4', label: '4★ 终突',
          prereqs: ['另需对应天星器碎片 ×20（拆解古战场对应天星器获得）'],
          materials: [
            { itemId: '10517', guideKey: 'celestial_core', name: '极星之晶核（古战场）', need: 45, entityKey: 'mat_celestial_core' }
          ]
        },
        {
          id: 'ulb5', label: '5★ 终突',
          prereqs: ['另需对应天星器碎片 ×20、对应职业之证 ×50、不朽碎片(イモータルフラグメント) ×30'],
          materials: [
            { itemId: '10517', guideKey: 'celestial_core', name: '极星之晶核（古战场）', need: 80, entityKey: 'mat_celestial_core' },
            { itemId: '5411', guideKey: '_silver_relic', name: '对应武器银片（以剑为例）', need: 20, entityKey: 'mat_common_raid' }
          ]
        },
        {
          id: 'awake5', label: '武器觉醒 Lv5',
          prereqs: ['5★ Lv200 后解锁攻击/奥义/技伤觉醒，升满 Lv5 累计再需 170 晶核'],
          materials: [
            { itemId: '10517', guideKey: 'celestial_core', name: '极星之晶核（古战场）', need: 170, entityKey: 'mat_celestial_core' }
          ]
        }
      ]
    },

    // ── Stage 3: 六属代表贤者终突（精确 3 阶段：基石武5★ / 贤者本体5★ / 4技解锁）──
    evoker_water: {
      id: 'evoker_water', stage: 'stage3', element: 'water',
      title: '水贤者 · 哈泽莉拉终突（月亮）', entityKey: 'haaselia', icon: 'assets/chars/3040168000.jpg',
      source: { site: 'GameWith 十贤者终突 / NGA 2026', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/392900' },
      phases: [
        {
          id: 'nwf5', label: '① 基石武 5★',
          prereqs: ['前置：新世界基石武已 4★，另需对应ヴェルム文书与沙盒碎片'],
          materials: [
            { itemId: '25074', guideKey: 'veritas_page', name: '新世界四象玉', need: 30, entityKey: 'mat_nwq' },
            { itemId: '25014', guideKey: 'moon_idean', name: '月之理念', need: 130, entityKey: 'mat_idean' },
            { itemId: '25002', guideKey: 'moon_idean', name: '水精アストラ', need: 140, entityKey: 'mat_astra' },
            { itemId: '25054', guideKey: 'moon_idean', name: '月之ウェリタス', need: 170, entityKey: 'mat_veritas' },
            { itemId: '25071', guideKey: 'aquamarine_luster', name: '水之辉光（アクア・ブライト）', need: 70, entityKey: 'mat_luster' },
            { itemId: '215', guideKey: 'sand', name: '刻之流砂', need: 3, entityKey: 'mat_sand' }
          ]
        },
        {
          id: 'flb5', label: '② 贤者本体 5★',
          prereqs: ['前置：基石武 5★ + 至贤领域全开 + 沙盒 Mundus 全守护者首通'],
          materials: [
            { itemId: '25036', guideKey: 'evolite', name: '塞菲拉玉髓', need: 1, entityKey: 'mat_evolite' },
            { itemId: '25071', guideKey: 'aquamarine_luster', name: '水之辉光', need: 50, entityKey: 'mat_luster' },
            { itemId: '25014', guideKey: 'moon_idean', name: '月之理念', need: 100, entityKey: 'mat_idean' },
            { itemId: '25002', guideKey: 'moon_idean', name: '水精アストラ', need: 200, entityKey: 'mat_astra' },
            { itemId: '25054', guideKey: 'moon_idean', name: '月之ウェリタス', need: 100, entityKey: 'mat_veritas' },
            { itemId: '5021', guideKey: '_quartz_common', name: '水晶之元素（水石英）', need: 500, entityKey: 'mat_quartz' }
          ]
        },
        {
          id: 's4', label: '③ 4 技解锁',
          prereqs: ['前置：贤者 5★ 升至 Lv100 并完成 4 技剧情战'],
          materials: [
            { itemId: '25074', guideKey: 'veritas_page', name: '新世界四象玉', need: 30, entityKey: 'mat_nwq' },
            { itemId: '25017', guideKey: 'world_idean', name: '世界之理念', need: 100, entityKey: 'mat_world_idean' },
            { itemId: '20014', guideKey: 'jgj', name: '金刚晶（JGJ）', need: 1, entityKey: 'mat_jgj' }
          ]
        }
      ]
    },
    evoker_fire: {
      id: 'evoker_fire', stage: 'stage3', element: 'fire',
      title: '火贤者 · 阿兰南终突（太阳）', entityKey: 'alanaan', icon: 'assets/chars/3040167000.jpg',
      source: { site: 'GameWith 十贤者终突 / NGA 2026', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/392900' },
      phases: [
        {
          id: 'nwf5', label: '① 基石武 5★',
          prereqs: ['前置：太阳基石刀已 4★，另需火ヴェルム文书与沙盒碎片'],
          materials: [
            { itemId: '25074', guideKey: 'veritas_page', name: '新世界四象玉', need: 30, entityKey: 'mat_nwq' },
            { itemId: '25015', guideKey: 'sun_idean', name: '太阳理念', need: 130, entityKey: 'mat_idean' },
            { itemId: '25001', guideKey: 'sun_idean', name: '火精アストラ', need: 140, entityKey: 'mat_astra' },
            { itemId: '25055', guideKey: 'sun_idean', name: '太阳ウェリタス', need: 170, entityKey: 'mat_veritas' },
            { itemId: '25070', guideKey: 'flame_luster', name: '火之辉光（イグニス・ブライト）', need: 70, entityKey: 'mat_luster' },
            { itemId: '215', guideKey: 'sand', name: '刻之流砂', need: 3, entityKey: 'mat_sand' }
          ]
        },
        {
          id: 'flb5', label: '② 贤者本体 5★',
          prereqs: ['前置：基石武 5★ + 至贤领域全开 + Mundus 全守护者首通'],
          materials: [
            { itemId: '25036', guideKey: 'evolite', name: '塞菲拉玉髓', need: 1, entityKey: 'mat_evolite' },
            { itemId: '25070', guideKey: 'flame_luster', name: '火之辉光', need: 50, entityKey: 'mat_luster' },
            { itemId: '25015', guideKey: 'sun_idean', name: '太阳理念', need: 100, entityKey: 'mat_idean' },
            { itemId: '25001', guideKey: 'sun_idean', name: '火精アストラ', need: 200, entityKey: 'mat_astra' },
            { itemId: '25055', guideKey: 'sun_idean', name: '太阳ウェリタス', need: 100, entityKey: 'mat_veritas' },
            { itemId: '5011', guideKey: '_quartz_common', name: '火晶之元素（火石英）', need: 500, entityKey: 'mat_quartz' }
          ]
        },
        {
          id: 's4', label: '③ 4 技解锁',
          prereqs: ['前置：阿兰南 Lv100 + 完成 4 技剧情战'],
          materials: [
            { itemId: '25074', guideKey: 'veritas_page', name: '新世界四象玉', need: 30, entityKey: 'mat_nwq' },
            { itemId: '25017', guideKey: 'world_idean', name: '世界之理念', need: 100, entityKey: 'mat_world_idean' },
            { itemId: '20014', guideKey: 'jgj', name: '金刚晶（JGJ）', need: 1, entityKey: 'mat_jgj' }
          ]
        }
      ]
    },
    evoker_earth: {
      id: 'evoker_earth', stage: 'stage3', element: 'earth',
      title: '土贤者 · 凯姆终突（倒吊人）', entityKey: 'caim', icon: 'assets/chars/3040164000.jpg',
      source: { site: 'GameWith 十贤者终突 / 灰机Wiki', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/392900' },
      phases: [
        {
          id: 'nwf5', label: '① 基石武 5★',
          prereqs: ['前置：倒吊人基石枪已 4★，另需土ヴェルム文书与沙盒碎片'],
          materials: [
            { itemId: '25074', guideKey: 'veritas_page', name: '新世界四象玉', need: 30, entityKey: 'mat_nwq' },
            { itemId: '25008', guideKey: 'hanged_idean', name: '倒吊人理念', need: 130, entityKey: 'mat_idean' },
            { itemId: '25003', guideKey: 'hanged_idean', name: '土精アストラ', need: 140, entityKey: 'mat_astra' },
            { itemId: '25048', guideKey: 'hanged_idean', name: '倒吊人ウェリタス', need: 170, entityKey: 'mat_veritas' },
            { itemId: '25072', guideKey: 'earth_luster', name: '土之辉光（テラ・ブライト）', need: 70, entityKey: 'mat_luster' },
            { itemId: '215', guideKey: 'sand', name: '刻之流砂', need: 3, entityKey: 'mat_sand' }
          ]
        },
        {
          id: 'flb5', label: '② 贤者本体 5★',
          prereqs: ['前置：基石武 5★ + 至贤领域全开 + Mundus 全守护者首通'],
          materials: [
            { itemId: '25036', guideKey: 'evolite', name: '塞菲拉玉髓', need: 1, entityKey: 'mat_evolite' },
            { itemId: '25072', guideKey: 'earth_luster', name: '土之辉光', need: 50, entityKey: 'mat_luster' },
            { itemId: '25008', guideKey: 'hanged_idean', name: '倒吊人理念', need: 100, entityKey: 'mat_idean' },
            { itemId: '25003', guideKey: 'hanged_idean', name: '土精アストラ', need: 200, entityKey: 'mat_astra' },
            { itemId: '25048', guideKey: 'hanged_idean', name: '倒吊人ウェリタス', need: 100, entityKey: 'mat_veritas' },
            { itemId: '5031', guideKey: '_quartz_common', name: '土晶之元素（土石英）', need: 500, entityKey: 'mat_quartz' }
          ]
        },
        {
          id: 's4', label: '③ 4 技解锁',
          prereqs: ['前置：凯姆 Lv100 + 完成 4 技剧情战'],
          materials: [
            { itemId: '25074', guideKey: 'veritas_page', name: '新世界四象玉', need: 30, entityKey: 'mat_nwq' },
            { itemId: '25017', guideKey: 'world_idean', name: '世界之理念', need: 100, entityKey: 'mat_world_idean' },
            { itemId: '20014', guideKey: 'jgj', name: '金刚晶（JGJ）', need: 1, entityKey: 'mat_jgj' }
          ]
        }
      ]
    },
    evoker_wind: {
      id: 'evoker_wind', stage: 'stage3', element: 'wind',
      title: '风贤者 · 卡泽莉拉终突（皇帝）', entityKey: 'katzelia', icon: 'assets/chars/3040166000.jpg',
      source: { site: 'GameWith 十贤者终突 / 灰机Wiki', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/392900' },
      phases: [
        {
          id: 'nwf5', label: '① 基石武 5★',
          prereqs: ['前置：皇帝基石琴已 4★，另需风ヴェルム文书与沙盒碎片'],
          materials: [
            { itemId: '25074', guideKey: 'veritas_page', name: '新世界四象玉', need: 30, entityKey: 'mat_nwq' },
            { itemId: '25016', guideKey: 'judgement_idean', name: '审判理念', need: 130, entityKey: 'mat_idean' },
            { itemId: '25004', guideKey: 'judgement_idean', name: '风精アストラ', need: 140, entityKey: 'mat_astra' },
            { itemId: '25056', guideKey: 'judgement_idean', name: '审判ウェリタス', need: 170, entityKey: 'mat_veritas' },
            { itemId: '25073', guideKey: 'wind_luster', name: '风之辉光（ウェントス・ブライト）', need: 70, entityKey: 'mat_luster' },
            { itemId: '215', guideKey: 'sand', name: '刻之流砂', need: 3, entityKey: 'mat_sand' }
          ]
        },
        {
          id: 'flb5', label: '② 贤者本体 5★',
          prereqs: ['前置：基石武 5★ + 至贤领域全开 + Mundus 全守护者首通'],
          materials: [
            { itemId: '25036', guideKey: 'evolite', name: '塞菲拉玉髓', need: 1, entityKey: 'mat_evolite' },
            { itemId: '25073', guideKey: 'wind_luster', name: '风之辉光', need: 50, entityKey: 'mat_luster' },
            { itemId: '25016', guideKey: 'judgement_idean', name: '审判理念', need: 100, entityKey: 'mat_idean' },
            { itemId: '25004', guideKey: 'judgement_idean', name: '风精アストラ', need: 200, entityKey: 'mat_astra' },
            { itemId: '25056', guideKey: 'judgement_idean', name: '审判ウェリタス', need: 100, entityKey: 'mat_veritas' },
            { itemId: '5041', guideKey: '_quartz_common', name: '风晶之元素（风石英）', need: 500, entityKey: 'mat_quartz' }
          ]
        },
        {
          id: 's4', label: '③ 4 技解锁',
          prereqs: ['前置：卡泽莉拉 Lv100 + 完成 4 技剧情战'],
          materials: [
            { itemId: '25074', guideKey: 'veritas_page', name: '新世界四象玉', need: 30, entityKey: 'mat_nwq' },
            { itemId: '25017', guideKey: 'world_idean', name: '世界之理念', need: 100, entityKey: 'mat_world_idean' },
            { itemId: '20014', guideKey: 'jgj', name: '金刚晶（JGJ）', need: 1, entityKey: 'mat_jgj' }
          ]
        }
      ]
    },
    evoker_light: {
      id: 'evoker_light', stage: 'stage3', element: 'light',
      title: '光贤者 · 盖森伯格终突（星星）', entityKey: 'geisenborger', icon: 'assets/chars/3040162000.jpg',
      source: { site: 'GameWith 十贤者终突 / 灰机Wiki', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/392900' },
      phases: [
        {
          id: 'nwf5', label: '① 基石武 5★',
          prereqs: ['光属基石武消耗火+风双属辉光各 35 个（共 70 个）'],
          materials: [
            { itemId: '25074', guideKey: 'veritas_page', name: '新世界四象玉', need: 30, entityKey: 'mat_nwq' },
            { itemId: '25013', guideKey: 'star_idean', name: '星星理念', need: 130, entityKey: 'mat_idean' },
            { itemId: '25005', guideKey: 'star_idean', name: '光精アストラ', need: 140, entityKey: 'mat_astra' },
            { itemId: '25053', guideKey: 'star_idean', name: '星星ウェリタス', need: 170, entityKey: 'mat_veritas' },
            { itemId: '25070', guideKey: 'flame_luster', name: '火之辉光（光属需火+风）', need: 35, entityKey: 'mat_luster' },
            { itemId: '25073', guideKey: 'wind_luster', name: '风之辉光（光属需火+风）', need: 35, entityKey: 'mat_luster' },
            { itemId: '215', guideKey: 'sand', name: '刻之流砂', need: 3, entityKey: 'mat_sand' }
          ]
        },
        {
          id: 'flb5', label: '② 贤者本体 5★',
          prereqs: ['光属本体终突消耗火+风辉光各 25 个（共 50 个）'],
          materials: [
            { itemId: '25036', guideKey: 'evolite', name: '塞菲拉玉髓', need: 1, entityKey: 'mat_evolite' },
            { itemId: '25070', guideKey: 'flame_luster', name: '火之辉光', need: 25, entityKey: 'mat_luster' },
            { itemId: '25073', guideKey: 'wind_luster', name: '风之辉光', need: 25, entityKey: 'mat_luster' },
            { itemId: '25013', guideKey: 'star_idean', name: '星星理念', need: 100, entityKey: 'mat_idean' },
            { itemId: '25005', guideKey: 'star_idean', name: '光精アストラ', need: 200, entityKey: 'mat_astra' },
            { itemId: '5051', guideKey: '_quartz_common', name: '光晶之元素（光石英）', need: 500, entityKey: 'mat_quartz' }
          ]
        },
        {
          id: 's4', label: '③ 4 技解锁',
          prereqs: ['前置：盖森伯格 Lv100 + 完成 4 技剧情战'],
          materials: [
            { itemId: '25074', guideKey: 'veritas_page', name: '新世界四象玉', need: 30, entityKey: 'mat_nwq' },
            { itemId: '25017', guideKey: 'world_idean', name: '世界之理念', need: 100, entityKey: 'mat_world_idean' },
            { itemId: '20014', guideKey: 'jgj', name: '金刚晶（JGJ）', need: 1, entityKey: 'mat_jgj' }
          ]
        }
      ]
    },
    evoker_dark: {
      id: 'evoker_dark', stage: 'stage3', element: 'dark',
      title: '暗贤者 · 尼娅终突（死神）', entityKey: 'nier', icon: 'assets/chars/3040169000.jpg',
      source: { site: 'GameWith 十贤者终突 / 灰机Wiki', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/392900' },
      phases: [
        {
          id: 'nwf5', label: '① 基石武 5★',
          prereqs: ['暗属基石武消耗水+土双属辉光各 35 个（共 70 个）'],
          materials: [
            { itemId: '25074', guideKey: 'veritas_page', name: '新世界四象玉', need: 30, entityKey: 'mat_nwq' },
            { itemId: '25009', guideKey: 'death_idean', name: '死神理念', need: 130, entityKey: 'mat_idean' },
            { itemId: '25006', guideKey: 'death_idean', name: '暗精アストラ', need: 140, entityKey: 'mat_astra' },
            { itemId: '25049', guideKey: 'death_idean', name: '死神ウェリタス', need: 170, entityKey: 'mat_veritas' },
            { itemId: '25071', guideKey: 'aquamarine_luster', name: '水之辉光（暗属需水+土）', need: 35, entityKey: 'mat_luster' },
            { itemId: '25072', guideKey: 'earth_luster', name: '土之辉光（暗属需水+土）', need: 35, entityKey: 'mat_luster' },
            { itemId: '215', guideKey: 'sand', name: '刻之流砂', need: 3, entityKey: 'mat_sand' }
          ]
        },
        {
          id: 'flb5', label: '② 贤者本体 5★',
          prereqs: ['暗属本体终突消耗水+土辉光各 25 个（共 50 个）'],
          materials: [
            { itemId: '25036', guideKey: 'evolite', name: '塞菲拉玉髓', need: 1, entityKey: 'mat_evolite' },
            { itemId: '25071', guideKey: 'aquamarine_luster', name: '水之辉光', need: 25, entityKey: 'mat_luster' },
            { itemId: '25072', guideKey: 'earth_luster', name: '土之辉光', need: 25, entityKey: 'mat_luster' },
            { itemId: '25009', guideKey: 'death_idean', name: '死神理念', need: 100, entityKey: 'mat_idean' },
            { itemId: '25006', guideKey: 'death_idean', name: '暗精アストラ', need: 200, entityKey: 'mat_astra' },
            { itemId: '5061', guideKey: '_quartz_common', name: '暗晶之元素（暗石英）', need: 500, entityKey: 'mat_quartz' }
          ]
        },
        {
          id: 's4', label: '③ 4 技解锁',
          prereqs: ['前置：尼娅 Lv100 + 完成 4 技剧情战'],
          materials: [
            { itemId: '25074', guideKey: 'veritas_page', name: '新世界四象玉', need: 30, entityKey: 'mat_nwq' },
            { itemId: '25017', guideKey: 'world_idean', name: '世界之理念', need: 100, entityKey: 'mat_world_idean' },
            { itemId: '20014', guideKey: 'jgj', name: '金刚晶（JGJ）', need: 1, entityKey: 'mat_jgj' }
          ]
        }
      ]
    },

    // ── Stage 4: 龙武真化 + 终末神器限界超越 (Lv210 ~ Lv250) ──
    draconic_origin: {
      id: 'draconic_origin', stage: 'stage4', element: 'all',
      title: '龙武真化 · ドラゴニック・オリジン（天元）', entityKey: 'draconic_weapon', icon: 'assets/weapons/1040311900.jpg',
      source: { site: 'GameWith 龙武真化素材', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/422894' },
      phases: [
        {
          id: 'origin', label: '真化通用素材',
          prereqs: ['前置：原龙武已 5★ Lv200；另需极致之证 ×10 + 对应属性六龙单人/讨伐固有素材 ×100（火/水/土/风/光/暗各异）'],
          materials: [
            { itemId: '592', guideKey: 'hexa_crystal', name: '极理之结晶（天元掉落）', need: 20, entityKey: 'mat_high_raid' },
            { itemId: '215', guideKey: 'sand', name: '刻之流砂', need: 1, entityKey: 'mat_sand' },
            { itemId: '203', guideKey: '_common_raid', name: '黑钢骸晶', need: 15, entityKey: 'mat_common_raid' },
            { itemId: '5011', guideKey: '_quartz_common', name: '对应属性石英（以火石英为例）', need: 1000, entityKey: 'mat_quartz' },
            { itemId: '4091', guideKey: '_weapon_stone', name: '对应武器精粹（以琴碎为例）', need: 1000, entityKey: 'mat_weapon_stone' }
          ]
        }
      ]
    },
    opus_transcend: {
      id: 'opus_transcend', stage: 'stage4', element: 'all',
      title: '终末神器限界超越（Lv210 ~ Lv250）', entityKey: 'dark_opus', icon: 'assets/weapons/1040809400.jpg',
      source: { site: 'GameWith 终末神器限界超越素材', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/428027' },
      phases: [
        {
          id: 'lv210', label: 'Lv210',
          prereqs: ['前置：终末神器 5★ Lv200（以下为全属性通用素材）'],
          materials: [
            { itemId: '538', guideKey: 'opus_tears', name: '终末之暗晶（法桑HL）', need: 60, entityKey: 'mat_high_raid' },
            { itemId: '555', guideKey: 'beelzebub', name: '漆黑之棘翅（别西卜）', need: 60, entityKey: 'mat_high_raid' },
            { itemId: '570', guideKey: 'belial', name: '狡知之魔角（贝利尔）', need: 60, entityKey: 'mat_high_raid' },
            { itemId: '203', guideKey: '_common_raid', name: '黑钢骸晶', need: 20, entityKey: 'mat_common_raid' },
            { itemId: '2003', guideKey: '_common_raid', name: '究竟之证', need: 80, entityKey: 'mat_common_raid' }
          ]
        },
        {
          id: 'lv220', label: 'Lv220',
          prereqs: ['注：以下属晶/武器碎/M2金球/六龙龙珠以火属为例，其他属性需求量完全相同'],
          materials: [
            { itemId: '25074', guideKey: 'veritas_page', name: '新世界四象玉', need: 20, entityKey: 'mat_nwq' },
            { itemId: '511', guideKey: '_m2_anima', name: '对应 M2 マグナアニマ（如湿婆）', need: 80, entityKey: 'mat_common_raid' },
            { itemId: '557', guideKey: 'wilnas_scale', name: '对应六龙龙珠（如火龙）', need: 240, entityKey: 'mat_sixdragon' },
            { itemId: '5011', guideKey: '_quartz_common', name: '对应属性石英', need: 1200, entityKey: 'mat_quartz' },
            { itemId: '4101', guideKey: '_weapon_stone', name: '对应武器碎（如刀碎）', need: 1200, entityKey: 'mat_weapon_stone' }
          ]
        },
        {
          id: 'lv230', label: 'Lv230',
          prereqs: ['关键质变节点！光/暗属性需双属辉光各 10 个'],
          materials: [
            { itemId: '593', guideKey: 'zero_feather', name: '终末造就之黑羽（极法Zero）', need: 10, entityKey: 'mat_high_raid' },
            { itemId: '586', guideKey: 'revans_fire', name: '对应 Revans 高难素材（如无限）', need: 60, entityKey: 'mat_high_raid' },
            { itemId: '25070', guideKey: 'flame_luster', name: '对应沙盒辉光（如火辉光）', need: 20, entityKey: 'mat_luster' }
          ]
        },
        {
          id: 'lv240', label: 'Lv240',
          prereqs: ['另需对应属性极法新恩宠 ×1'],
          materials: [
            { itemId: '593', guideKey: 'zero_feather', name: '终末造就之黑羽（极法Zero）', need: 15, entityKey: 'mat_high_raid' },
            { itemId: '6511', guideKey: 'lapis_merit', name: '碧丽之证（青纸）', need: 1, entityKey: 'mat_lapis' },
            { itemId: '5211', guideKey: '_common_raid', name: '对应天司光轮', need: 120, entityKey: 'mat_common_raid' },
            { itemId: '5011', guideKey: '_quartz_common', name: '对应属性石英', need: 1200, entityKey: 'mat_quartz' },
            { itemId: '4101', guideKey: '_weapon_stone', name: '对应武器碎', need: 1200, entityKey: 'mat_weapon_stone' }
          ]
        },
        {
          id: 'lv250', label: 'Lv250',
          prereqs: ['终末神器完全体毕业阶段'],
          materials: [
            { itemId: '593', guideKey: 'zero_feather', name: '终末造就之黑羽（极法Zero）', need: 15, entityKey: 'mat_high_raid' },
            { itemId: '592', guideKey: 'hexa_crystal', name: '极理之结晶（天元）', need: 15, entityKey: 'mat_high_raid' },
            { itemId: '572', guideKey: 'ultima_5', name: '究极记忆（极巴）', need: 15, entityKey: 'mat_high_raid' },
            { itemId: '215', guideKey: 'sand', name: '刻之流砂', need: 1, entityKey: 'mat_sand' },
            { itemId: '20004', guideKey: 'gold_brick', name: '绯绯金（FFJ）', need: 1, entityKey: 'mat_ffj' }
          ]
        }
      ]
    },

    // ── Stage 5: 十天众限界超越 (Lv110 ~ Lv150) ──
    eternal_seox: {
      id: 'eternal_seox', stage: 'stage5', element: 'dark',
      title: '暗十天 · 希斯限界超越（暗六 110~150）', entityKey: 'seox', icon: 'assets/chars/3040035000.jpg',
      source: { site: '灰机中文 Wiki · 十天众限界超越 / NGA', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E5%8D%81%E5%A4%A9%E4%BC%97' },
      phases: [
        {
          id: 'lv110', label: 'Lv110',
          prereqs: ['前置：Rank 150+、希斯终突且觉醒 Lv7；另需黄金依代(拳)材料、暗六龙单人素材 ×50、水+土光轮各 40'],
          materials: [
            { itemId: '20004', guideKey: 'gold_brick', name: '绯绯金（FFJ）', need: 1, entityKey: 'mat_ffj' },
            { itemId: '5471', guideKey: '_silver_relic', name: '手甲之银片', need: 200, entityKey: 'mat_common_raid' },
            { itemId: '203', guideKey: '_common_raid', name: '黑钢骸晶', need: 20, entityKey: 'mat_common_raid' },
            { itemId: '5221', guideKey: '_common_raid', name: '水之光轮（暗属需水+土各40）', need: 40, entityKey: 'mat_common_raid' },
            { itemId: '5231', guideKey: '_common_raid', name: '土之光轮（暗属需水+土各40）', need: 40, entityKey: 'mat_common_raid' }
          ]
        },
        {
          id: 'lv120', label: 'Lv120',
          prereqs: ['前置：全十天众已加入；另需六崩拳天星器碎片 ×50、苍天之魂 ×1（20000 JP）、红纸 ×100'],
          materials: [
            { itemId: '521', guideKey: '_m2_anima', name: '阿凡达·マグナアニマ（暗M2金球）', need: 50, entityKey: 'mat_common_raid' },
            { itemId: '79', guideKey: 'gold_brick', name: '巴哈姆特紫电角', need: 100, entityKey: 'mat_common_raid' }
          ]
        },
        {
          id: 'lv130', label: 'Lv130',
          prereqs: ['前置：希斯 Lv120 + 自发通关暗龙单人/多人本（130 为暗六核心质变点）'],
          materials: [
            { itemId: '6511', guideKey: 'lapis_merit', name: '碧丽之证（青纸）', need: 1, entityKey: 'mat_lapis' }
          ]
        },
        {
          id: 'lv140', label: 'Lv140',
          prereqs: ['前置：全十天众均已终突；另需林德沃姆龙鳞 ×50'],
          materials: [
            { itemId: '531', guideKey: '_common_raid', name: '黑麒麟·マグナアニマ', need: 30, entityKey: 'mat_common_raid' },
            { itemId: '562', guideKey: 'fediel_scale', name: '暗龙龙珠（菲迪埃尔）', need: 300, entityKey: 'mat_sixdragon' },
            { itemId: '25071', guideKey: 'aquamarine_luster', name: '水之辉光（暗属需水+土各15）', need: 15, entityKey: 'mat_luster' },
            { itemId: '25072', guideKey: 'earth_luster', name: '土之辉光（暗属需水+土各15）', need: 15, entityKey: 'mat_luster' },
            { itemId: '5061', guideKey: '_quartz_common', name: '暗晶之元素（暗石英）', need: 2000, entityKey: 'mat_quartz' },
            { itemId: '4071', guideKey: '_weapon_stone', name: '格斗之精粹（拳碎）', need: 2000, entityKey: 'mat_weapon_stone' }
          ]
        },
        {
          id: 'lv150', label: 'Lv150',
          prereqs: ['前置：希斯 Lv140（150 终极完全体，解锁最强奥义与被动上限）'],
          materials: [
            { itemId: '6511', guideKey: 'lapis_merit', name: '碧丽之证（青纸）', need: 1, entityKey: 'mat_lapis' }
          ]
        }
      ]
    },
    eternal_fif: {
      id: 'eternal_fif', stage: 'stage5', element: 'light',
      title: '光十天 · 菲芙限界超越（五妹 110~150）', entityKey: 'fif', icon: 'assets/chars/3040034000.jpg',
      source: { site: '灰机中文 Wiki · 十天众限界超越 / NGA', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E5%8D%81%E5%A4%A9%E4%BC%97' },
      phases: [
        {
          id: 'lv110', label: 'Lv110',
          prereqs: ['前置：Rank 150+、菲芙终突且觉醒 Lv7；另需黄金依代(杖)、光六龙单人素材 ×50、火+风光轮各 40'],
          materials: [
            { itemId: '20004', guideKey: 'gold_brick', name: '绯绯金（FFJ）', need: 1, entityKey: 'mat_ffj' },
            { itemId: '5451', guideKey: '_silver_relic', name: '杖之银片', need: 200, entityKey: 'mat_common_raid' },
            { itemId: '203', guideKey: '_common_raid', name: '黑钢骸晶', need: 20, entityKey: 'mat_common_raid' },
            { itemId: '5211', guideKey: '_common_raid', name: '火之光轮（光属需火+风各40）', need: 40, entityKey: 'mat_common_raid' },
            { itemId: '5241', guideKey: '_common_raid', name: '风之光轮（光属需火+风各40）', need: 40, entityKey: 'mat_common_raid' }
          ]
        },
        {
          id: 'lv120', label: 'Lv120',
          prereqs: ['前置：全十天众已加入；另需五神杖天星器碎片 ×50、苍天之魂 ×1（20000 JP）、红纸 ×100'],
          materials: [
            { itemId: '519', guideKey: '_m2_anima', name: '梅塔特隆·マグナアニマ（光M2金球）', need: 50, entityKey: 'mat_common_raid' },
            { itemId: '79', guideKey: 'gold_brick', name: '巴哈姆特紫电角', need: 100, entityKey: 'mat_common_raid' }
          ]
        },
        {
          id: 'lv130', label: 'Lv130',
          prereqs: ['前置：菲芙 Lv120 + 自发通关光龙单人/多人本（130 起高难续航大幅质变）'],
          materials: [
            { itemId: '6511', guideKey: 'lapis_merit', name: '碧丽之证（青纸）', need: 1, entityKey: 'mat_lapis' }
          ]
        },
        {
          id: 'lv140', label: 'Lv140',
          prereqs: ['前置：全十天众均已终突；另需林德沃姆龙鳞 ×50'],
          materials: [
            { itemId: '529', guideKey: '_common_raid', name: '黄龙·マグナアニマ', need: 30, entityKey: 'mat_common_raid' },
            { itemId: '561', guideKey: 'luwoh_scale', name: '光龙龙珠（露·欧）', need: 300, entityKey: 'mat_sixdragon' },
            { itemId: '25070', guideKey: 'flame_luster', name: '火之辉光（光属需火+风各15）', need: 15, entityKey: 'mat_luster' },
            { itemId: '25073', guideKey: 'wind_luster', name: '风之辉光（光属需火+风各15）', need: 15, entityKey: 'mat_luster' },
            { itemId: '5051', guideKey: '_quartz_common', name: '光晶之元素（光石英）', need: 2000, entityKey: 'mat_quartz' },
            { itemId: '4051', guideKey: '_weapon_stone', name: '杖之精粹（杖碎）', need: 2000, entityKey: 'mat_weapon_stone' }
          ]
        },
        {
          id: 'lv150', label: 'Lv150',
          prereqs: ['前置：菲芙 Lv140（光极法/天元顶难完全体）'],
          materials: [
            { itemId: '6511', guideKey: 'lapis_merit', name: '碧丽之证（青纸）', need: 1, entityKey: 'mat_lapis' }
          ]
        }
      ]
    }
  },

  // ── 4. 长按材料最值刷点 & 严格克属 2025-2026 副本配队联动（0 自引！）──
  farmingGuides: {
    moon_idean: {
      materialName: '水系沙盒素材（月之理念 / 水アストラ / ウェリタス）',
      linkedBossKeyword: '瓦姆杜斯',
      spots: [
        { tag: '一鱼多吃最值', accent: 'gold', quest: '沙盒新世界 Mundus · 5格水怪（克属：土队）', entityKey: 'boss_sandbox_mundus', detail: '同步产出月之理念 + 水アストラ + ウェリタス + 水辉光 + 沙盒箱，挂 FA 效率最高。', source: { site: 'NGA 2026 沙盒高效路线 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } },
        { tag: '保底必搬', accent: 'green', quest: '沙盒月替任务 + 探险队收菜', entityKey: 'mat_nwq', detail: '每月固定白给大量理念与四象玉，先把月替清完再下本。', source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ],
      teams: [
        { title: '沙盒 5 格水怪 · 土队 1-2T FA 速刷（土克水 ✓）', bossEntity: 'boss_sandbox_mundus', job: '义贼 / 维京（导本全开）', time: '约 15~25 秒/局', requiredCharIds: ['3040164000', '3040375000', '3040232000'], chars: [{ name: '凯姆（倒吊人）', entityKey: 'caim', id: '3040164000' }, { name: '萨提尔（土）', entityKey: 'satyr_earth', id: '3040375000' }, { name: '亚历克西尔（泳装）', entityKey: 'alexiel_summer', id: '3040232000' }], altNote: '土属克制水怪；搭配土方阵 3.0 + 沙盒攻击/奥义导本即可 1-2T 稳定挂机。', source: { site: 'NGA 2026 沙盒速刷 tid=46939195', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ]
    },
    aquamarine_luster: {
      materialName: '水之辉光（アクア・ブライト）',
      linkedBossKeyword: '瓦姆杜斯',
      spots: [{ tag: '最值刷点', accent: 'gold', quest: '沙盒 Mundus 水 5 格 / 水区守护者（克属：土队）', entityKey: 'boss_sandbox_mundus', detail: '与月之理念同步刷取，切勿单独刷低效内区。', source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }],
      teams: []
    },
    sun_idean: {
      materialName: '火系沙盒素材（太阳理念 / 火アストラ / ウェリタス）',
      linkedBossKeyword: '威尔纳斯',
      spots: [{ tag: '一鱼多吃最值', accent: 'gold', quest: '沙盒 Mundus · 5格火怪（克属：水队）', entityKey: 'boss_sandbox_mundus', detail: '同步产出太阳理念 + 火アストラ + ウェリタス + 火辉光，水队 1-2T FA 效率最高。', source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }],
      teams: [
        { title: '沙盒 5 格火怪 · 水队 1-2T FA 速刷（水克火 ✓）', bossEntity: 'boss_sandbox_mundus', job: '剑豪 / 猎犬（水 M3）', time: '约 18 秒/局', requiredCharIds: ['3040168000'], chars: [{ name: '哈泽莉拉（月亮）', entityKey: 'haaselia', id: '3040168000' }], altNote: '水属克制火怪；搭配任意水属打手 + 水 M3 + 沙盒导本即可 1-2T 收工。', source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ]
    },
    flame_luster: {
      materialName: '火之辉光（イグニス・ブライト）',
      linkedBossKeyword: '威尔纳斯',
      spots: [{ tag: '最值刷点', accent: 'gold', quest: '沙盒 Mundus 火 5 格 / 火区守护者（克属：水队）', entityKey: 'boss_sandbox_mundus', detail: '与太阳理念同步掉落，优先水 M3 + 导本挂机。', source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }],
      teams: []
    },
    hanged_idean: {
      materialName: '土系沙盒素材（倒吊人理念 / 土アストラ / ウェリタス）',
      linkedBossKeyword: '伽莱翁',
      spots: [{ tag: '一鱼多吃最值', accent: 'gold', quest: '沙盒 Mundus · 5格土怪（克属：风队）', entityKey: 'boss_sandbox_mundus', detail: '同步掉倒吊人理念 + 土アストラ + 土辉光，风队克制土怪效率最高。', source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }],
      teams: [
        { title: '沙盒 5 格土怪 · 风队 FA 速刷（风克土 ✓）', bossEntity: 'boss_sandbox_mundus', job: '风 M3 / 导本速刷', time: '约 20 秒/局', requiredCharIds: ['3040166000'], chars: [{ name: '卡泽莉拉（皇帝）', entityKey: 'katzelia', id: '3040166000' }], altNote: '风属克制土怪，搭配风 M3 盘子与沙盒导本即可稳定 1-2T。', source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ]
    },
    earth_luster: {
      materialName: '土之辉光（テラ・ブライト）',
      linkedBossKeyword: '伽莱翁',
      spots: [{ tag: '最值刷点', accent: 'gold', quest: '沙盒 Mundus 土 5 格（克属：风队）', entityKey: 'boss_sandbox_mundus', detail: '与倒吊人理念同步刷取，顺带搬空月替任务。', source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }],
      teams: []
    },
    judgement_idean: {
      materialName: '风系沙盒素材（审判理念 / 风アストラ / ウェリタス）',
      linkedBossKeyword: '伊维亚',
      spots: [{ tag: '一鱼多吃最值', accent: 'gold', quest: '沙盒 Mundus · 5格风怪（克属：火队）', entityKey: 'boss_sandbox_mundus', detail: '同步掉审判理念 + 风アストラ + 风辉光，火队速刷最快。', source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }],
      teams: [
        { title: '沙盒 5 格风怪 · 火队 1T 爆发速刷（火克风 ✓）', bossEntity: 'boss_sandbox_mundus', job: '火 M3 / 爆发轴', time: '约 14 秒/局', requiredCharIds: ['3040425000', '3040167000'], chars: [{ name: '珀西瓦尔（LM）', entityKey: 'percival_grand', id: '3040425000' }, { name: '阿兰南（太阳）', entityKey: 'alanaan', id: '3040167000' }], altNote: '火属克制风怪，珀西瓦尔 3 技能配合火 M3 与导本 1T 收工。', source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ]
    },
    wind_luster: {
      materialName: '风之辉光（ウェントス・ブライト）',
      linkedBossKeyword: '伊维亚',
      spots: [{ tag: '最值刷点', accent: 'gold', quest: '沙盒 Mundus 风 5 格（克属：火队）', entityKey: 'boss_sandbox_mundus', detail: '与审判理念同步掉落，火队速刷即可。', source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }],
      teams: []
    },
    star_idean: {
      materialName: '光系沙盒素材（星星理念 / 光アストラ / ウェリタス）',
      linkedBossKeyword: '露·欧',
      spots: [{ tag: '最值刷点', accent: 'gold', quest: '沙盒 Mundus 5格火/风区域（星星对应怪）+ 暗队刷光龙', entityKey: 'boss_sandbox_mundus', detail: '星星理念/ウェリタス与火/风辉光顺路产出，月替必换。', source: { site: 'GameWith 沙盒素材周回', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/392900' } }],
      teams: []
    },
    death_idean: {
      materialName: '暗系沙盒素材（死神理念 / 暗アストラ / ウェリタス）',
      linkedBossKeyword: '菲迪埃尔',
      spots: [{ tag: '最值刷点', accent: 'gold', quest: '沙盒 Mundus 5格水/土区域（死神对应怪）+ 光队刷暗龙', entityKey: 'boss_sandbox_mundus', detail: '死神理念/ウェリタス与水/土辉光顺路产出。', source: { site: 'GameWith 沙盒素材周回', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/392900' } }],
      teams: []
    },
    world_idean: {
      materialName: '世界之理念（ID 25017）',
      spots: [{ tag: '唯一主产', accent: 'gold', quest: '沙盒 Mundus 中央「ザ・ワールド」/ 多人战「世界 HL」', entityKey: 'boss_sandbox_mundus', detail: '每名贤者解锁 4 技需 100 个，优先刷 Mundus 攒召唤材料再挑战世界，或多人连车世界 HL。', source: { site: 'GameWith 世界之理念刷法', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/392900' } }],
      teams: []
    },
    m3_fire: {
      materialName: '火 M3 武器与金球（科罗萨斯·伊拉）',
      linkedBossKeyword: '科罗萨斯·烬怒玛格纳',
      spots: [{ tag: '蓝箱速刷', accent: 'cyan', quest: '方阵 3.0 · 火 M3 多人战（克属：水队）', entityKey: 'fire_m3_axe', detail: '水队打到蓝箱线即可，顺带产出火 M3 武器与金球。', source: { site: 'NGA 2026 方阵3.0指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }],
      teams: []
    },
    m3_water: {
      materialName: '水 M3 武器与金球（利维坦·马雷）',
      linkedBossKeyword: '利维坦·马雷玛格纳',
      spots: [{ tag: '蓝箱速刷', accent: 'cyan', quest: '方阵 3.0 · 水 M3 多人战（克属：土队）', entityKey: 'water_m3_dagger', detail: '土队打蓝箱线，同时刷海神短/刀/斧与金球。', source: { site: 'NGA 2026 方阵3.0指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }],
      teams: []
    },
    m3_earth: {
      materialName: '土 M3 武器与金球（尤格德拉希尔·阿尔博斯）',
      linkedBossKeyword: '伽莱翁',
      spots: [{ tag: '蓝箱速刷', accent: 'cyan', quest: '方阵 3.0 · 土 M3 多人战（克属：风队）', entityKey: 'caim', detail: '风队打蓝箱线，下方可参考风队爆发配队。', source: { site: 'NGA 2026 方阵3.0指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }],
      teams: []
    },
    m3_wind: {
      materialName: '风 M3 武器与金球（提亚马特·奥拉）',
      linkedBossKeyword: '提亚玛特·奥拉玛格纳',
      spots: [{ tag: '蓝箱速刷', accent: 'cyan', quest: '方阵 3.0 · 风 M3 多人战（克属：火队）', entityKey: 'katzelia', detail: '火队打蓝箱线，效率最高。', source: { site: 'NGA 2026 方阵3.0指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }],
      teams: []
    },
    m3_light: {
      materialName: '光 M3 武器与金球（修瓦利耶·克雷多）',
      linkedBossKeyword: '修瓦利耶·克雷多玛格纳',
      spots: [{ tag: '蓝箱速刷', accent: 'cyan', quest: '方阵 3.0 · 光 M3 多人战（克属：暗队）', entityKey: 'light_m3_staff', detail: '暗队打蓝箱线，产出光 M3 武器与金球。', source: { site: 'NGA 2026 方阵3.0指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }],
      teams: []
    },
    m3_dark: {
      materialName: '暗 M3 武器与金球（塞勒斯特·阿特尔）',
      linkedBossKeyword: '塞勒斯特·阿特尔玛格纳',
      spots: [{ tag: '蓝箱速刷', accent: 'cyan', quest: '方阵 3.0 · 暗 M3 多人战（克属：光队）', entityKey: 'dark_m3_fist', detail: '光队打蓝箱线，产出暗 M3 武器与金球。', source: { site: 'NGA 2026 方阵3.0指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }],
      teams: []
    },
    wilnas_scale: {
      materialName: '火龙龙珠（威尔纳斯）',
      linkedBossKeyword: '威尔纳斯',
      spots: [{ tag: '每日必清', accent: 'cyan', quest: '六龙多人战 · 火龙自发 + 救援（克属：水队）', entityKey: 'mat_sixdragon', detail: '每日自发 + 减半连车，下方展示 2025-2026 水队实测配队。', source: { site: '灰机中文 Wiki · 六龙多人战', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E9%A6%96%E9%A1%B5' } }],
      teams: []
    },
    luwoh_scale: {
      materialName: '光龙龙珠（露·欧）',
      linkedBossKeyword: '露·欧',
      spots: [{ tag: '每日必清', accent: 'cyan', quest: '六龙多人战 · 光龙自发 + 救援（克属：暗队）', entityKey: 'mat_sixdragon', detail: '每日自发光龙，下方关联 2025-2026 暗队实测配队。', source: { site: '灰机中文 Wiki · 六龙多人战', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E9%A6%96%E9%A1%B5' } }],
      teams: []
    },
    fediel_scale: {
      materialName: '暗龙龙珠（菲迪埃尔）',
      linkedBossKeyword: '菲迪埃尔',
      spots: [{ tag: '每日必清', accent: 'cyan', quest: '六龙多人战 · 暗龙自发 + 救援（克属：光队）', entityKey: 'mat_sixdragon', detail: '每日自发暗龙，下方关联 2025-2026 光队实测配队。', source: { site: '灰机中文 Wiki · 六龙多人战', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E9%A6%96%E9%A1%B5' } }],
      teams: []
    },
    ultima_5: {
      materialName: '究极记忆（极巴）与欧米茄单元（超巴HL）',
      linkedBossKeyword: '神击·苍蓝究极之龙',
      spots: [
        { tag: '6人高难', accent: 'gold', quest: '神击·苍蓝究极之龙（极巴）', entityKey: 'boss_subhl', detail: '每次通关产出究极记忆，共需 20 个用于 U 武 5★、15 个用于法武 Lv250。', source: { site: 'GameWith 极巴与U武5凸', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/307500' } }
      ],
      teams: []
    },
    hexa_crystal: {
      materialName: '极理之结晶（天元）',
      linkedBossKeyword: '天元六色之理',
      spots: [{ tag: '6人顶难', accent: 'gold', quest: '天元六色之理（6人高难共斗房）', entityKey: 'boss_hexa', detail: '龙武真化需 20 个、法武 Lv250 需 15 个；进房前务必确认对应属性解试炼配队。', source: { site: 'GameWith 天元攻略', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/422894' } }],
      teams: []
    },
    opus_tears: {
      materialName: '终末之暗晶（法桑 HARD）',
      linkedBossKeyword: '暗黑被提(HARD)',
      spots: [{ tag: '高难/荣誉', accent: 'gold', quest: '暗黑被提 HARD（法桑HL）自发/共斗 + 每周荣誉兑换', entityKey: 'dark_opus', detail: '5★ 需 5 个、Lv210 需 60 个，配合单人天破或多人速刷房极快攒齐。', source: { site: 'GameWith 终末神器限界超越', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/428027' } }],
      teams: []
    },
    beelzebub: {
      materialName: '漆黑之棘翅（别西卜）',
      linkedBossKeyword: '别西卜',
      spots: [{ tag: '高难速刷', accent: 'gold', quest: '别西卜 HL（支持天破单刷 / 多人连车）', entityKey: 'mat_high_raid', detail: '法武 Lv210 需 60 个，当前环境已可轻松 FA/速刷。', source: { site: 'GameWith 终末神器限界超越', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/428027' } }],
      teams: []
    },
    belial: {
      materialName: '狡知之魔角（贝利尔）',
      linkedBossKeyword: '贝利尔',
      spots: [{ tag: '高难速刷', accent: 'gold', quest: '贝利尔 HL（6人本 / 单人天破）', entityKey: 'mat_high_raid', detail: '法武 Lv210 需 60 个，建议借减半期多人连车。', source: { site: 'GameWith 终末神器限界超越', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/428027' } }],
      teams: []
    },
    zero_feather: {
      materialName: '终末造就之黑羽（极法 Zero）',
      spots: [{ tag: '6人顶难', accent: 'gold', quest: '暗黑被提 Zero（极法 6 人共斗房）', entityKey: 'boss_dark_rapture_zero', detail: 'Lv230/240/250 分别需 10/15/15 个（共 40 个），建议先完成天元真化龙武再挑战极法。', source: { site: 'GameWith 终末神器限界超越', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/428027' } }],
      teams: []
    },
    revans_fire: {
      materialName: 'Revans 高难素材（无限 / 迪亚斯波拉 / 齐格飞 / 希耶提 / 科斯莫斯 / 阿加斯提亚）',
      linkedBossKeyword: '科斯莫斯',
      spots: [{ tag: '6人高难蓝箱', accent: 'cyan', quest: '对应属性 Revans 6 人本（打满蓝箱线）', entityKey: 'mat_high_raid', detail: '法武 Lv230 需 60 个，同时顺带刷觉醒武器与刻之流砂。', source: { site: 'GameWith 终末神器限界超越', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/428027' } }],
      teams: []
    },
    celestial_core: {
      materialName: '极星之晶核（ID 10517）',
      spots: [{ tag: '古战场专属', accent: 'gold', quest: '决战！星之古战场（90HL ~ 200HL 掉落 + 战货箱/勋章兑换）', entityKey: 'mat_celestial_core', detail: '每次古战场优先刷齐 45 个做 4★、再攒 80 做 5★，满觉醒 Lv5 需再备 170 个。', source: { site: 'GameWith 极星器素材', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/434330' } }],
      teams: []
    },
    gold_brick: {
      materialName: '绯绯金 FFJ（ID 20004）',
      linkedBossKeyword: '原初巴哈姆特（HL）',
      spots: [
        { tag: '每日必做', accent: 'gold', quest: '每日大巴（原初巴哈姆特 HL）+ 超巴自发红箱', entityKey: 'mat_ffj', detail: '零成本稳定出金；有余力可在减半期进大巴/阿卡夏/大公蓝箱猎金。', source: { site: 'GameWith 绯绯金获取', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/24024' } },
        { tag: '活动保底', accent: 'green', quest: '四象降临 · 灵宝/徽章库存兑换', entityKey: 'mat_ffj', detail: '每次四象复刻优先搬空绯绯金库存。', source: { site: 'NGA 2026 资源红线', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ],
      teams: []
    },
    sand: {
      materialName: '刻之流砂（ID 215）',
      linkedBossKeyword: '阿卡夏',
      spots: [{ tag: '稀缺掉落', accent: 'gold', quest: '六龙 / Revans 蓝箱 / 极巴 / 天元 / 极法 + 称号成就奖励', entityKey: 'mat_sand', detail: '日常顺带在 Revans 与六龙积累，优先留给基石武 5★ / 真化龙武 / 法武 250 / 巴哈路西 250。', source: { site: 'GameWith 刻之流砂获取', date: '2026-11', url: 'https://xn--bck3aza1a2if6kra4ee0hf.gamewith.jp/article/show/384950' } }],
      teams: []
    },
    evolite: {
      materialName: '塞菲拉玉髓（ID 25036）',
      spots: [
        { tag: '主要来源', accent: 'gold', quest: '古战场勋章商店兑换（500 勋章 / 颗）', entityKey: 'mat_evolite', detail: '极度稀缺，非日常副本掉落！优先保证月亮/太阳/倒吊人终突。', source: { site: 'NGA 2026 资源红线', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } },
        { tag: '一次性库存', accent: 'green', quest: '转世商店兑换 + 沙盒/神灭战成就奖励', entityKey: 'mat_evolite', detail: '清完沙盒各区主线与成就可白拿多颗玉髓。', source: { site: 'NGA 2026 资源红线', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }
      ],
      teams: []
    },
    jgj: {
      materialName: '金刚晶 JGJ（ID 20014）',
      spots: [{ tag: '主要来源', accent: 'gold', quest: '古战场勋章兑换（275 勋章）+ 定期活动/转世库存', entityKey: 'mat_jgj', detail: '贤者 4 技需 1 颗，亦用于老王/贵族召唤终突，严禁浪费。', source: { site: 'NGA 2026 资源红线', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }],
      teams: []
    },
    lapis_merit: {
      materialName: '碧丽之证 / 青纸（ID 6511）',
      spots: [{ tag: '主要来源', accent: 'gold', quest: '古战场勋章兑换 + 十天极活动 / 限定任务', entityKey: 'mat_lapis', detail: '十天 130/150 与法武 240 必需，不可通过常驻本刷取。', source: { site: '灰机中文 Wiki · 十天众', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E5%8D%81%E5%A4%A9%E4%BC%97' } }],
      teams: []
    },
    veritas_page: {
      materialName: '新世界四象玉（ID 25074）',
      spots: [{ tag: '最值来源', accent: 'gold', quest: '古战场战货箱（前 45 箱必选）+ 沙盒月替任务', entityKey: 'mat_nwq', detail: '古战场是最快大批量来源；切勿浪费在过渡塔罗武器上。', source: { site: 'NGA 2026 沙盒指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }],
      teams: []
    },
    _m2_anima: {
      materialName: 'M2 方阵 2.0 マグナアニマ（金球）',
      linkedBossKeyword: '湿婆',
      spots: [{ tag: '每日自发/Pro', accent: 'cyan', quest: '每日方阵 2.0 自发 / Pro 扫荡 + 蓝箱连车', entityKey: 'mat_common_raid', detail: '法武 220 需 80、十天 120 需 50，日常 Pro 扫荡轻松积累。', source: { site: '灰机中文 Wiki · 方阵2.0', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E9%A6%96%E9%A1%B5' } }],
      teams: []
    },
    _silver_relic: {
      materialName: '十天众武器银片（ID 5411~5501）',
      spots: [{ tag: '最省时刷法', accent: 'gold', quest: '星本（Angel Halo Pro）+ 维度星本 + 十天极活动兑换', entityKey: 'mat_common_raid', detail: '带对应十天众进星本触发维度星本保底掉落，减半期效率翻倍。', source: { site: '灰机中文 Wiki · 十天众', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E5%8D%81%E5%A4%A9%E4%BC%97' } }],
      teams: []
    },
    _quartz_common: {
      materialName: '属性晶之元素（属性石英）',
      spots: [{ tag: '最省 AP', accent: 'gold', quest: '古战场战货箱 / 月末剧情 20 箱 + 拆解多余方阵 SSR 召唤', entityKey: 'mat_quartz', detail: '每颗方阵 SSR 召唤拆解得 200 石英，日常 Pro 扫荡自然溢出。', source: { site: '灰机中文 Wiki · 素材获取', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E9%A6%96%E9%A1%B5' } }],
      teams: []
    },
    _weapon_stone: {
      materialName: '武器精粹 / 武器碎（ID 4011~4101）',
      spots: [{ tag: '最省 AP', accent: 'gold', quest: '拆解多余方阵/活动 SSR 武器 + 古战场战货箱', entityKey: 'mat_weapon_stone', detail: '每把方阵/活动 SSR 武器拆解得 20 碎，切勿误拆卡池抽卡武器。', source: { site: '灰机中文 Wiki · 武器强化', date: '2026-11', url: 'https://gbf.huijiwiki.com/wiki/%E9%A6%96%E9%A1%B5' } }],
      teams: []
    },
    _common_raid: {
      materialName: '常驻多人战核心素材',
      spots: [{ tag: '日常积累', accent: 'gold', quest: '每日 Pro 扫荡 / 共斗商店 / 剧情活动 20 箱 / 黄龙黑麒麟连车', entityKey: 'mat_common_raid', detail: '黑钢骸晶优先从月末剧情 20 箱搬取，究竟之证可从荣誉/共斗兑换。', source: { site: 'NGA 2026 日常指南', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }],
      teams: []
    },
    _default: {
      materialName: '通用养成材料',
      spots: [{ tag: '最值推荐', accent: 'gold', quest: '每日 Pro 扫荡 + 沙盒月替任务 + 减半期连车', entityKey: 'boss_sandbox_mundus', detail: '优先搬空月替/活动限定兑换，再去「仓库 → 副本配队」按 Boss 查对应 2025-2026 速刷队。', source: { site: 'NGA 2026 新手进阶', date: '2026-09-02', url: 'https://bbs.nga.cn/read.php?tid=46939195' } }],
      teams: []
    }
  }
};
