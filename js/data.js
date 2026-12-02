/* 酒途 · 内容层
 * 唯一内容源：知识卡 / 盲品题 / 技能树 / 成就 / 任务模板 / 香气词表。
 * 纯数据，无副作用；浏览器挂到 window.SP.Data，Node 以 CommonJS 导出。
 */
(function (root, factory) {
  var mod = factory();
  if (typeof module === 'object' && module.exports) module.exports = mod;
  else {
    root.SP = root.SP || {};
    root.SP.Data = mod;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const CONFIG = {
    appName: '红酒师自我养成计划',
    shortName: '酒途',
    englishName: 'SOMMELIER PATH',
    version: 1,
    storageKey: 'sommelier-path.v1',
    levelCurve: { base: 80, exponent: 1.6, maxLevel: 99 },
    attrCurve: { base: 45, exponent: 1.5 },
    questSlots: 3,
    session: { reviewLimit: 10, newLimit: 4, blindLimit: 5 },
    xp: {
      review: 4,
      reviewAgain: 2,
      blindCorrect: 8,
      blindWrong: 3,
      note: 20,
      quest: 15,
      skill: 10,
      perfectBlind: 5
    },
    attributes: [
      { id: 'variety', name: '品种', glyph: '种', desc: '葡萄品种与典型香气' },
      { id: 'region', name: '产区', glyph: '土', desc: '风土、法规与酒标地理' },
      { id: 'tasting', name: '品鉴', glyph: '品', desc: '结构、香气与结论表达' },
      { id: 'service', name: '侍酒', glyph: '侍', desc: '温度、器皿、配餐与保存' },
      { id: 'theory', name: '理论', glyph: '理', desc: '酿造、陈年与风格成因' },
      { id: 'blind', name: '盲品', glyph: '盲', desc: '线索推理与排除法' }
    ],
    ranks: [
      { minLevel: 1, name: '闻香学徒', short: '学徒', motto: '先学会闻，再学会说。' },
      { minLevel: 3, name: '识标行者', short: '行者', motto: '酒标是地图，不是答案。' },
      { minLevel: 6, name: '风土旅人', short: '旅人', motto: '同一品种，换个山坡就换了口音。' },
      { minLevel: 10, name: '盲品术士', short: '术士', motto: '看不见标签，才看得见结构。' },
      { minLevel: 15, name: '侍酒大师', short: '大师', motto: '把酒放到对的人、对的菜、对的温度里。' },
      { minLevel: 20, name: '酒评宗师', short: '宗师', motto: '一句准话，胜过十句形容词。' }
    ]
  };

  const CARD_CATEGORIES = [
    { id: 'variety', name: '品种', glyph: '种' },
    { id: 'region', name: '产区', glyph: '土' },
    { id: 'tasting', name: '品鉴', glyph: '品' },
    { id: 'service', name: '侍酒', glyph: '侍' },
    { id: 'theory', name: '理论', glyph: '理' }
  ];

  const CARDS = [
    // ---------- 品种 ----------
    {
      id: 'v-cabernet-sauvignon', cat: 'variety', front: '赤霞珠 Cabernet Sauvignon',
      back: '厚皮、高单宁、高酸。典型香气是黑加仑、青椒、雪松与铅笔芯；晚熟，在温暖气候最稳定。',
      tip: '没熟的赤霞珠是青椒，熟透了才是黑加仑。'
    },
    {
      id: 'v-merlot', cat: 'variety', front: '梅洛 Merlot',
      back: '中单宁、质地柔顺，李子、黑樱桃、巧克力。波尔多右岸的主角，也常与赤霞珠混酿。',
      tip: '左岸刚，右岸柔；梅洛常是那个“柔”。'
    },
    {
      id: 'v-pinot-noir', cat: 'variety', front: '黑皮诺 Pinot Noir',
      back: '薄皮、低单宁、高酸。红樱桃、草莓、蘑菇、森林地表；颜色浅，结构却不寡淡。',
      tip: '勃艮第的难点：同一品种，一块地一个表情。'
    },
    {
      id: 'v-syrah', cat: 'variety', front: '西拉 Syrah / Shiraz',
      back: '中高单宁、高酸。黑莓、黑胡椒、烟熏、紫罗兰；北罗讷冷凉出胡椒，澳洲温暖出果酱。',
      tip: '同一品种，两种拼写，两种气候。'
    },
    {
      id: 'v-nebbiolo', cat: 'variety', front: '内比奥罗 Nebbiolo',
      back: '高酸、高单宁、颜色浅。玫瑰、焦油、酸樱桃；巴罗洛与巴巴莱斯科的灵魂。',
      tip: '颜色像薄酒，结构像铁。'
    },
    {
      id: 'v-sangiovese', cat: 'variety', front: '桑娇维塞 Sangiovese',
      back: '高酸、中高单宁。酸樱桃、番茄叶、皮革、干草；基安蒂与布鲁奈罗的骨架。',
      tip: '意大利中部的酸，是配餐的武器。'
    },
    {
      id: 'v-tempranillo', cat: 'variety', front: '丹魄 Tempranillo',
      back: '中高单宁、中酸。红李子、皮革、烟草；美国橡木桶带来香草与椰子。里奥哈的代表。',
      tip: '里奥哈的“熟成味”，一半来自桶。'
    },
    {
      id: 'v-grenache', cat: 'variety', front: '歌海娜 Grenache',
      back: '低单宁、中低酸、高酒精。草莓、红李子、白胡椒、干香草；教皇新堡的圆润主体。',
      tip: '怕它酒精高？配重口味的肉。'
    },
    {
      id: 'v-chardonnay', cat: 'variety', front: '霞多丽 Chardonnay',
      back: '中高酸、中酒体。苹果、柑橘、白花；橡木桶带来香草、黄油与烤面包。从夏布利到纳帕，跨度极大。',
      tip: '先问有没有过桶，再猜产区。'
    },
    {
      id: 'v-sauvignon-blanc', cat: 'variety', front: '长相思 Sauvignon Blanc',
      back: '高酸、轻酒体。青草、接骨木花、醋栗、百香果；卢瓦尔多矿物，马尔堡更奔放。',
      tip: '青草和百香果，是它的两个方向。'
    },
    {
      id: 'v-riesling', cat: 'variety', front: '雷司令 Riesling',
      back: '高酸、低酒精。青苹果、柠檬、白花，陈年后出现汽油味；甜度从干型到贵腐都有。',
      tip: '别用甜不甜判断雷司令，先看酸。'
    },
    {
      id: 'v-gewurztraminer', cat: 'variety', front: '琼瑶浆 Gewürztraminer',
      back: '低酸、香气浓烈。荔枝、玫瑰、姜、肉桂；阿尔萨斯的标志性芳香品种。',
      tip: '香气像香水，酸度却常常很低。'
    },
    {
      id: 'v-chenin-blanc', cat: 'variety', front: '白诗南 Chenin Blanc',
      back: '高酸、风格百变。蜂蜡、湿羊毛、苹果、蜂蜜；卢瓦尔从干型到甜型都能做。',
      tip: '闻到蜂蜡和湿羊毛，想想卢瓦尔。'
    },
    {
      id: 'v-pinot-grigio', cat: 'variety', front: '灰皮诺 Pinot Grigio / Gris',
      back: '意大利风格清淡、柑橘；阿尔萨斯风格更芳香、酒体更重。同名不同命。',
      tip: '先看酒标语言，再判断风格。'
    },
    {
      id: 'v-cabernet-franc', cat: 'variety', front: '品丽珠 Cabernet Franc',
      back: '中单宁、高酸。覆盆子、紫罗兰、青椒；卢瓦尔常单酿，波尔多多做混酿配角。',
      tip: '比赤霞珠轻，比黑皮诺野。'
    },
    {
      id: 'v-malbec', cat: 'variety', front: '马尔贝克 Malbec',
      back: '中高单宁、深色。紫罗兰、黑莓、李子、可可；门多萨高海拔让它既有成熟度又有酸。',
      tip: '阿根廷的招牌，原籍却是法国西南。'
    },

    // ---------- 产区 ----------
    {
      id: 'r-bordeaux-left', cat: 'region', front: '波尔多左岸',
      back: '赤霞珠为主，砾石土壤排水好，酒体结构强。1855 分级里的拉菲、玛歌都在左岸。',
      tip: '左岸赤霞珠，右岸梅洛。'
    },
    {
      id: 'r-bordeaux-right', cat: 'region', front: '波尔多右岸',
      back: '梅洛为主，黏土与石灰岩，风格更柔顺。圣埃美隆与波美侯是核心，柏图斯在波美侯。',
      tip: '右岸的柔，不是没有结构。'
    },
    {
      id: 'r-burgundy', cat: 'region', front: '勃艮第 Burgundy',
      back: '黑皮诺与霞多丽；夜丘多红、伯恩丘多白。强调“气候”（climat）与特级园，一块地一个味道。',
      tip: '勃艮第卖的是地块，不是品牌。'
    },
    {
      id: 'r-champagne', cat: 'region', front: '香槟 Champagne',
      back: '法国香槟区、传统法瓶中二次发酵、白垩土、高酸。无年份香槟靠多年混酿稳定风格。',
      tip: '只有香槟区的传统法起泡，才能叫 Champagne。'
    },
    {
      id: 'r-rhone-north', cat: 'region', front: '北罗讷 Northern Rhône',
      back: '西拉单酿，陡坡花岗岩。罗第丘（Côte-Rôtie）与埃米塔日（Hermitage）是代表，黑胡椒与烟熏明显。',
      tip: '北罗讷的西拉，线条比澳洲紧。'
    },
    {
      id: 'r-rhone-south', cat: 'region', front: '南罗讷 Southern Rhône',
      back: 'GSM 混酿（歌海娜、西拉、慕合怀特），鹅卵石储热，气候温暖。教皇新堡是最著名的特级村。',
      tip: '歌海娜给酒精和红果，西拉给颜色和胡椒。'
    },
    {
      id: 'r-rioja', cat: 'region', front: '里奥哈 Rioja',
      back: '丹魄为主，美国橡木桶带来香草与椰子。Crianza / Reserva / Gran Reserva 按法定陈年时间递增。',
      tip: '看到 Reserva，先想“更久的桶与瓶”。'
    },
    {
      id: 'r-barolo', cat: 'region', front: '巴罗洛 Barolo',
      back: '皮埃蒙特，内比奥罗单酿。法定至少 38 个月陈年，其中 18 个月在橡木桶；年轻时高酸高单宁。',
      tip: '酒王不是一上来就好喝，它需要时间。'
    },
    {
      id: 'r-chianti', cat: 'region', front: '基安蒂 Chianti',
      back: '托斯卡纳，桑娇维塞为主。Classico 是核心老区；黑公鸡（Gallo Nero）是经典标志。',
      tip: '酸樱桃和番茄叶，是基安蒂的签名。'
    },
    {
      id: 'r-mosel', cat: 'region', front: '摩泽尔 Mosel',
      back: '德国板岩陡坡，雷司令高酸低酒精，常带残糖。板岩给酒矿物感与轻盈骨架。',
      tip: '酒精度低，不代表风味弱。'
    },
    {
      id: 'r-napa', cat: 'region', front: '纳帕谷 Napa Valley',
      back: '加州温暖气候，赤霞珠饱满成熟，果酱感与高酒精常见；山谷雾与海拔带来局部差异。',
      tip: '纳帕的赤霞珠，果味通常走在结构前面。'
    },
    {
      id: 'r-marlborough', cat: 'region', front: '马尔堡 Marlborough',
      back: '新西兰海洋性气候，长相思的招牌产区。百香果、醋栗、青草，酸度高，香气奔放。',
      tip: '新西兰长相思，香气不打折。'
    },
    {
      id: 'r-alsace', cat: 'region', front: '阿尔萨斯 Alsace',
      back: '法国东北部，干燥少雨，芳香品种为主：雷司令、琼瑶浆、灰皮诺。酒标通常标品种。',
      tip: '阿尔萨斯的酒标，比勃艮第好读。'
    },
    {
      id: 'r-piedmont', cat: 'region', front: '皮埃蒙特 Piedmont',
      back: '意大利西北，内比奥罗、巴贝拉、莫斯卡托；白松露与慢食。巴罗洛与巴巴莱斯科是“双王”。',
      tip: '皮埃蒙特的关键词：内比奥罗、松露、山。'
    },
    {
      id: 'r-loire', cat: 'region', front: '卢瓦尔河谷 Loire Valley',
      back: '法国最长河流沿线：Muscadet 的海洋感、安茹的白诗南、都兰的红、桑塞尔的长相思。',
      tip: '卢瓦尔的关键词：酸、矿物、清爽。'
    },
    {
      id: 'r-jerez', cat: 'region', front: '赫雷斯 Jerez',
      back: '西班牙雪莉产区，白垩土（albariza）。Fino 靠酒花生物陈年，Oloroso 走氧化陈年，风格从极干到甜。',
      tip: '雪莉不是都甜，Fino 干得像海风。'
    },

    // ---------- 侍酒 ----------
    {
      id: 's-temperature', cat: 'service', front: '侍酒温度',
      back: '起泡 6–8°C；白与桃红 8–12°C；轻酒体红 13–16°C；重酒体红 16–18°C；甜酒 6–8°C。',
      tip: '红葡萄酒太暖，酒精会抢戏。'
    },
    {
      id: 's-decant', cat: 'service', front: '醒酒的两件事',
      back: '年轻高单宁的酒：醒 1–2 小时，让结构舒展。老酒：只为滗掉沉淀，时间要短，避免过度氧化。',
      tip: '老酒醒酒是分离沉淀，不是“叫醒”。'
    },
    {
      id: 's-glassware', cat: 'service', front: '杯型怎么选',
      back: '波尔多杯杯身高、聚香；勃艮第杯肚宽，放大香气；白葡萄杯中小；香槟笛保泡但牺牲香气。',
      tip: '杯肚越宽，香气越散；杯口越收，香气越聚。'
    },
    {
      id: 's-storage', cat: 'service', front: '存酒条件',
      back: '12–14°C、湿度约 70%、避光、避震、平放让软木塞保持湿润。长期存放最怕温度波动。',
      tip: '恒定比“够冷”更重要。'
    },
    {
      id: 's-pairing', cat: 'service', front: '配餐四原则',
      back: '酸配酸、甜配甜、单宁配脂肪、辣配低单宁微甜。咸鲜与气泡能解腻，苦味与高单宁会互相放大。',
      tip: '单宁遇辣会更涩，辣菜别配重单宁。'
    },
    {
      id: 's-tca', cat: 'service', front: '软木塞污染 TCA',
      back: '湿纸板、霉味、发闷的果香；TCA 污染不可逆，换杯也没用，应换一瓶。',
      tip: '闻到湿纸板，先怀疑软木塞。'
    },
    {
      id: 's-oxidation', cat: 'service', front: '氧化味',
      back: '苹果褐变、坚果、焦糖、果香消失。老酒的氧化是风格，坏酒的氧化是缺陷，要结合酸度与结构判断。',
      tip: '老酒的坚果味可以迷人，坏酒的坚果味只有疲惫。'
    },
    {
      id: 's-reduction', cat: 'service', front: '还原味',
      back: '臭鸡蛋、火柴、卷心菜。通常来自缺氧或酵母代谢，醒酒或换大杯可散；持续不散则是缺陷。',
      tip: '还原味常会散，氧化味不会。'
    },
    {
      id: 's-old-wine', cat: 'service', front: '老酒服务',
      back: '提前直立静置，烛光下观察沉淀，滗酒时在瓶颈处停手；老酒不宜长时间醒酒。',
      tip: '老酒要轻，动作和温度都要轻。'
    },
    {
      id: 's-label-law', cat: 'service', front: '法国酒标等级',
      back: 'AOC/AOP 原产地命名，范围越细规则越严；IGP 地区餐酒；VdF 日常餐酒。新世界常标品种。',
      tip: '旧世界标“哪里”，新世界标“什么”。'
    },
    {
      id: 's-sparkling-open', cat: 'service', front: '起泡酒开瓶',
      back: '瓶身 45 度，毛巾包住瓶口，转瓶不转塞，让气压慢慢泄出；不要对着人和易碎物。',
      tip: '控制的是瓶，不是塞。'
    },

    // ---------- 理论 ----------
    {
      id: 't-fermentation', cat: 'theory', front: '酒精发酵',
      back: '糖 + 酵母 → 酒精 + 二氧化碳 + 热。温度影响香气与速度：低温更保香，高温萃取更强但易失控。',
      tip: '发酵不是“变酒精”，它同时决定香气。'
    },
    {
      id: 't-tannin', cat: 'theory', front: '单宁从哪来',
      back: '葡萄皮、籽、梗，以及橡木桶。单宁给结构、涩感与陈年潜力；成熟单宁颗粒细，生青单宁粗硬。',
      tip: '单宁不是越多越好，质感才是关键。'
    },
    {
      id: 't-mlf', cat: 'theory', front: '苹果酸乳酸发酵',
      back: '苹果酸转化为乳酸，降酸、增加圆润感，常带黄油、奶油气息。霞多丽与红葡萄酒都可能经历。',
      tip: '黄油味不全是橡木，也可能是苹乳发酵。'
    },
    {
      id: 't-lees', cat: 'theory', front: '酒泥陈酿',
      back: '酒液与酵母残渣接触，增加面包、饼干、奶油质地。香槟、白诗南、部分霞多丽常用。',
      tip: '酒泥给的是质地，不只是香气。'
    },
    {
      id: 't-botrytis', cat: 'theory', front: '贵腐菌 Botrytis',
      back: '晨雾提供湿度、午后阳光蒸发水分，菌丝穿孔让果实失水，糖与酸浓缩，产生蜂蜜、杏脯、藏红花。',
      tip: '贵腐需要“湿的早晨 + 干的下午”。'
    },
    {
      id: 't-icewine', cat: 'theory', front: '冰酒',
      back: '葡萄在 -8°C 以下采摘并压榨，水分结冰留下浓缩糖酸。德国、加拿大、奥地利是主要产区。',
      tip: '冰酒的关键是低温采摘，不是加糖。'
    },
    {
      id: 't-fortification', cat: 'theory', front: '加强酒',
      back: '发酵中加入白兰地中止发酵：波特保留残糖，通常甜；雪莉在基酒完成后加强，再走生物或氧化陈年。',
      tip: '波特甜，雪莉可以从极干到甜。'
    },
    {
      id: 't-sherry-aging', cat: 'theory', front: '雪莉的陈年方式',
      back: 'Fino / Manzanilla 靠酒花（flor）生物陈年，清爽带咸鲜；Oloroso 氧化陈年，坚果、焦糖、酒体更重。',
      tip: '酒花是那层“酵母盖子”。'
    },
    {
      id: 't-organic', cat: 'theory', front: '有机 / 生物动力 / 自然酒',
      back: '有机关注投入物；生物动力把葡萄园视为整体并遵循月相；自然酒无统一法定定义，通常低干预、少添加。',
      tip: '自然酒不是“无政府”，好酒仍靠干净与平衡。'
    },
    {
      id: 't-vintage', cat: 'theory', front: '年份差异',
      back: '气候影响成熟度、酸度、产量与病害。香槟无年份靠多年混酿稳定风格；单一年份只在好年景突出。',
      tip: '年份是天气的简历。'
    },
    {
      id: 't-soil', cat: 'theory', front: '土壤的作用',
      back: '排水、储热、根系深度与养分供给。板岩储热、石灰岩保水、砾石排水、黏土保水偏冷。',
      tip: '土壤先影响水与根，再影响风味。'
    },

    // ---------- 品鉴 ----------
    {
      id: 'g-sat', cat: 'tasting', front: '结构化品鉴四步',
      back: '外观（颜色、澄清度）→ 香气（浓度、类型、发展）→ 口感（甜、酸、单宁、酒精、酒体、风味、余味）→ 结论（质量、陈年潜力）。',
      tip: '先结构，后风味；先客观，后形容。'
    },
    {
      id: 'g-sweetness', cat: 'tasting', front: '甜度等级',
      back: '干、半干、半甜、甜、极甜。残糖不是唯一变量，酒精与甘油也会让口感显甜。',
      tip: '甜不甜，要结合酸度一起判断。'
    },
    {
      id: 'g-acidity', cat: 'tasting', front: '酸度怎么判断',
      back: '流涎、清爽、尖锐感；高酸让酒显得轻快，也会放大果香的清晰度。气候越冷，酸通常越高。',
      tip: '酸是骨架，不是缺点。'
    },
    {
      id: 'g-tannin-quality', cat: 'tasting', front: '单宁质感',
      back: '看颗粒感、干燥感、成熟度。成熟单宁细密、支撑酒体；生青单宁粗硬、发苦。高单宁不等于高质量。',
      tip: '问“什么样的涩”，而不是“涩不涩”。'
    },
    {
      id: 'g-body', cat: 'tasting', front: '酒体',
      back: '酒精、糖、甘油、单宁与风味浓度共同决定。颜色深浅与酒体没有必然关系，黑皮诺可以很轻，也可以很集中。',
      tip: '酒体是重量感，不是颜色。'
    },
    {
      id: 'g-finish', cat: 'tasting', front: '余味',
      back: '短（少于 5 秒）、中（5–10 秒）、长（10 秒以上）。长度之外还要看层次与变化。',
      tip: '余味比第一口更诚实。'
    },
    {
      id: 'g-aroma-classes', cat: 'tasting', front: '香气三类',
      back: '一类：葡萄本身的果香、花香、草本；二类：发酵与橡木（面包、黄油、香草）；三类：陈年（蘑菇、皮革、蜂蜜、汽油）。',
      tip: '先分“来自葡萄”还是“来自工艺/时间”。'
    },
    {
      id: 'g-blind-method', cat: 'tasting', front: '盲品方法',
      back: '先定甜度、酸度、单宁、酒精、酒体，再推品种与气候，最后猜产区与年份；用排除法缩小范围，不靠记忆硬猜。',
      tip: '盲品不是猜，是一步步排除。'
    },
    {
      id: 'g-balance', cat: 'tasting', front: '平衡',
      back: '酸、甜、酒精、单宁、果味相互支撑，没有突兀项。平衡不是“中庸”，而是在某个风格里各元素各就各位。',
      tip: '高酸高酒精也可以平衡，只要结构接得住。'
    },
    {
      id: 'g-alcohol', cat: 'tasting', front: '酒精度怎么判断',
      back: '口腔的灼热感、咽下后的热度、酒腿只能作参考。酒精给酒体重量，也会放大香气；过高会盖住果味与酸度。',
      tip: '酒腿多不代表酒精度一定高，糖与甘油也会挂杯。'
    },
    {
      id: 'g-clarity', cat: 'tasting', front: '外观能告诉我们什么',
      back: '颜色深浅、边缘色、澄清度、气泡。浅色不等于轻酒体，边缘偏橙提示陈年，浑浊可能是未过滤也可能是缺陷。',
      tip: '外观给线索，不下结论。'
    }
  ];

  const WINES = [
    {
      id: 'w-barolo', wine: '巴罗洛 Barolo', cat: 'variety', difficulty: 2,
      prompt: '这支酒最可能的葡萄品种是？',
      options: ['内比奥罗', '桑娇维塞', '黑皮诺', '丹魄'], answer: '内比奥罗',
      clues: ['颜色：浅石榴红，边缘偏橙', '香气：玫瑰、焦油、酸樱桃', '口感：高酸、高单宁、酒体中等'],
      explanation: '巴罗洛法定使用内比奥罗，至少 38 个月陈年（其中 18 个月在橡木桶）。浅色与高单宁的组合是它的签名。'
    },
    {
      id: 'w-chablis', wine: '夏布利 Chablis', cat: 'variety', difficulty: 1,
      prompt: '这支酒最可能的葡萄品种是？',
      options: ['霞多丽', '长相思', '雷司令', '白诗南'], answer: '霞多丽',
      clues: ['颜色：浅柠檬黄', '香气：青苹果、柑橘、湿石与燧石', '口感：高酸、轻中酒体、几乎无橡木'],
      explanation: '夏布利是勃艮第北部的霞多丽，冷凉气候与白垩土带来高酸和矿物感，通常不过桶或极少过桶。'
    },
    {
      id: 'w-sancerre', wine: '桑塞尔 Sancerre', cat: 'variety', difficulty: 1,
      prompt: '这支酒最可能的葡萄品种是？',
      options: ['长相思', '雷司令', '灰皮诺', '霞多丽'], answer: '长相思',
      clues: ['颜色：浅柠檬黄', '香气：醋栗、青草、接骨木花', '口感：高酸、轻酒体、收尾带矿物'],
      explanation: '桑塞尔位于卢瓦尔河谷，以长相思闻名。冷凉气候保留高酸，香气比马尔堡更收敛、更矿物。'
    },
    {
      id: 'w-rioja-reserva', wine: '里奥哈珍藏 Rioja Reserva', cat: 'region', difficulty: 2,
      prompt: '这支酒最可能的产区是？',
      options: ['里奥哈', '波尔多左岸', '巴罗洛', '纳帕谷'], answer: '里奥哈',
      clues: ['颜色：中等石榴红', '香气：红李子、皮革、烟草、香草', '口感：中高酸、中单宁、收尾有椰子感'],
      explanation: '丹魄 + 美国橡木桶的香草与椰子，是里奥哈的典型组合。Reserva 还要求更长的桶陈与瓶陈。'
    },
    {
      id: 'w-napa-cab', wine: '纳帕谷赤霞珠 Napa Cabernet', cat: 'variety', difficulty: 1,
      prompt: '这支酒最可能的葡萄品种是？',
      options: ['赤霞珠', '梅洛', '西拉', '马尔贝克'], answer: '赤霞珠',
      clues: ['颜色：深宝石红', '香气：黑加仑、薄荷、香草、雪松', '口感：高单宁、高酒精、饱满酒体'],
      explanation: '纳帕温暖气候让赤霞珠充分成熟，黑加仑与薄荷并存，橡木带来香草和雪松；单宁与酒精都偏高。'
    },
    {
      id: 'w-cdp', wine: '教皇新堡 Châteauneuf-du-Pape', cat: 'region', difficulty: 2,
      prompt: '这支酒最可能的产区是？',
      options: ['教皇新堡', '巴罗洛', '基安蒂', '里奥哈'], answer: '教皇新堡',
      clues: ['颜色：深宝石红', '香气：熟草莓、红李子、干香草、白胡椒', '口感：高酒精、中单宁、圆润饱满'],
      explanation: '南罗讷的教皇新堡以歌海娜为主的 GSM 混酿，鹅卵石储热、气候温暖，酒体圆润且酒精偏高。'
    },
    {
      id: 'w-barossa-shiraz', wine: '巴罗萨西拉 Barossa Shiraz', cat: 'variety', difficulty: 1,
      prompt: '这支酒最可能的葡萄品种是？',
      options: ['西拉', '马尔贝克', '梅洛', '赤霞珠'], answer: '西拉',
      clues: ['颜色：深紫红', '香气：黑莓、黑胡椒、巧克力、烟熏', '口感：饱满、高酒精、单宁中高'],
      explanation: '巴罗萨谷温暖气候下的西拉（Shiraz），果味成熟、酒体饱满，常带黑莓、巧克力与烟熏。'
    },
    {
      id: 'w-mosel-riesling', wine: '摩泽尔雷司令 Mosel Riesling', cat: 'variety', difficulty: 2,
      prompt: '这支酒最可能的葡萄品种是？',
      options: ['雷司令', '长相思', '白诗南', '琼瑶浆'], answer: '雷司令',
      clues: ['颜色：浅柠檬黄', '香气：青柠、青苹果、板岩、轻微汽油', '口感：高酸、低酒精、半干'],
      explanation: '摩泽尔板岩陡坡上的雷司令，高酸、低酒精，常保留残糖平衡酸度；陈年后出现汽油味。'
    },
    {
      id: 'w-marlborough-sb', wine: '马尔堡长相思 Marlborough Sauvignon Blanc', cat: 'region', difficulty: 2,
      prompt: '这支酒最可能的产区是？',
      options: ['马尔堡', '摩泽尔', '卢瓦尔', '阿尔萨斯'], answer: '马尔堡',
      clues: ['颜色：浅柠檬黄', '香气：百香果、醋栗、青草', '口感：高酸、中酒精、香气奔放'],
      explanation: '新西兰马尔堡的海洋性气候与充足日照，让长相思有奔放的百香果和青草香，酸度高。'
    },
    {
      id: 'w-chianti', wine: '基安蒂 Chianti', cat: 'variety', difficulty: 2,
      prompt: '这支酒最可能的葡萄品种是？',
      options: ['桑娇维塞', '内比奥罗', '丹魄', '歌海娜'], answer: '桑娇维塞',
      clues: ['颜色：中等宝石红', '香气：酸樱桃、番茄叶、皮革、干草', '口感：高酸、中高单宁、收尾偏干'],
      explanation: '基安蒂以桑娇维塞为主，酸樱桃与番茄叶是典型香气；高酸让它成为番茄与油脂类菜肴的好搭档。'
    },
    {
      id: 'w-burgundy-pinot', wine: '勃艮第黑皮诺 Bourgogne Pinot Noir', cat: 'region', difficulty: 2,
      prompt: '这支酒最可能的产区是？',
      options: ['勃艮第', '波尔多右岸', '巴罗洛', '罗讷北部'], answer: '勃艮第',
      clues: ['颜色：浅宝石红', '香气：红樱桃、草莓、蘑菇、森林地表', '口感：高酸、低单宁、轻中酒体'],
      explanation: '黑皮诺的浅色、高酸、低单宁，加上蘑菇与森林地表的陈年香气，指向勃艮第。'
    },
    {
      id: 'w-champagne', wine: '香槟 Champagne', cat: 'region', difficulty: 1,
      prompt: '这支酒最可能的产区是？',
      options: ['香槟', '夏布利', '摩泽尔', '马尔堡'], answer: '香槟',
      clues: ['颜色：浅金色，细密气泡', '香气：青苹果、柠檬、烤面包、杏仁', '口感：高酸、轻酒体、气泡绵密'],
      explanation: '香槟区传统法瓶中二次发酵，气泡细密，酒泥陈年带来烤面包与杏仁；高酸是它的骨架。'
    },
    {
      id: 'w-alsace-gewurz', wine: '阿尔萨斯琼瑶浆 Alsace Gewürztraminer', cat: 'variety', difficulty: 2,
      prompt: '这支酒最可能的葡萄品种是？',
      options: ['琼瑶浆', '雷司令', '灰皮诺', '白诗南'], answer: '琼瑶浆',
      clues: ['颜色：中等金黄', '香气：荔枝、玫瑰、姜、肉桂', '口感：低酸、饱满、半干'],
      explanation: '琼瑶浆以荔枝、玫瑰和姜的浓香著称，酸度低、酒体饱满；阿尔萨斯是最经典的产地之一。'
    },
    {
      id: 'w-mendoza-malbec', wine: '门多萨马尔贝克 Mendoza Malbec', cat: 'region', difficulty: 2,
      prompt: '这支酒最可能的产区是？',
      options: ['门多萨', '纳帕谷', '巴罗萨谷', '波尔多左岸'], answer: '门多萨',
      clues: ['颜色：深紫红', '香气：紫罗兰、黑莓、李子、可可', '口感：中高单宁、高酒精、果味浓'],
      explanation: '阿根廷门多萨高海拔让马尔贝克成熟又保留酸度，紫罗兰与黑莓是典型香气，酒体饱满。'
    },
    {
      id: 'w-port-lbv', wine: '波特 LBV Port', cat: 'tasting', difficulty: 2,
      prompt: '这支酒最可能的风格是？',
      options: ['波特', '雪莉', '冰酒', '贵腐甜酒'], answer: '波特',
      clues: ['颜色：深宝石红', '香气：黑莓、李子、巧克力、烈酒', '口感：甜、高单宁、高酒精'],
      explanation: '波特在发酵中加入白兰地中止发酵，保留残糖，因此甜、酒精度高、单宁也强。LBV 是晚装瓶年份波特。'
    },
    {
      id: 'w-fino', wine: '菲诺雪莉 Fino Sherry', cat: 'tasting', difficulty: 3,
      prompt: '这支酒最可能的风格是？',
      options: ['菲诺雪莉', '波特', '香槟', '干型雷司令'], answer: '菲诺雪莉',
      clues: ['颜色：浅金色', '香气：海盐、杏仁、面包面团、柑橘', '口感：干、高酸、轻酒体'],
      explanation: 'Fino 在酒花（flor）下生物陈年，极干、带海盐与杏仁气息，酒精度通常 15–17 度；与波特完全不同。'
    }
  ];

  const SKILL_BRANCHES = [
    {
      id: 'tasting', name: '品鉴', glyph: '品', desc: '把感受拆成结构，再把结构说成人话。',
      nodes: [
        {
          id: 'tasting-1', name: '结构四问', cost: 1, levelReq: 1, requires: [],
          desc: '品鉴笔记经验 +15%。',
          effects: [{ type: 'xp_kind', kind: 'note', pct: 15 }]
        },
        {
          id: 'tasting-2', name: '香气辞典', cost: 2, levelReq: 4, requires: ['tasting-1'],
          desc: '品鉴属性经验 +20%。',
          effects: [{ type: 'xp_attr', attr: 'tasting', pct: 20 }]
        },
        {
          id: 'tasting-3', name: '结论表达', cost: 2, levelReq: 8, requires: ['tasting-2'],
          desc: '每篇笔记额外 +10 经验；每日任务 +1 格。',
          effects: [{ type: 'note_flat', xp: 10 }, { type: 'extra_quest', n: 1 }]
        }
      ]
    },
    {
      id: 'variety', name: '品种', glyph: '种', desc: '从香气反推品种，从品种理解风格。',
      nodes: [
        {
          id: 'variety-1', name: '品种指纹', cost: 1, levelReq: 1, requires: [],
          desc: '知识卡复习经验 +10%。',
          effects: [{ type: 'xp_kind', kind: 'review', pct: 10 }]
        },
        {
          id: 'variety-2', name: '混酿思维', cost: 2, levelReq: 5, requires: ['variety-1'],
          desc: '品种属性经验 +25%。',
          effects: [{ type: 'xp_attr', attr: 'variety', pct: 25 }]
        },
        {
          id: 'variety-3', name: '新旧世界', cost: 2, levelReq: 9, requires: ['variety-2'],
          desc: '盲品经验 +10%。',
          effects: [{ type: 'xp_kind', kind: 'blind', pct: 10 }]
        }
      ]
    },
    {
      id: 'region', name: '产区', glyph: '土', desc: '酒标是地图，风土是口音。',
      nodes: [
        {
          id: 'region-1', name: '地图记忆', cost: 1, levelReq: 1, requires: [],
          desc: '产区类知识卡经验 +20%。',
          effects: [{ type: 'xp_card_cat', cat: 'region', pct: 20 }]
        },
        {
          id: 'region-2', name: '酒标解码', cost: 2, levelReq: 5, requires: ['region-1'],
          desc: '解锁训练页「酒标速查」。',
          effects: [{ type: 'unlock', what: 'label_guide' }]
        },
        {
          id: 'region-3', name: '风土推理', cost: 2, levelReq: 9, requires: ['region-2'],
          desc: '盲品产区题经验 +15%。',
          effects: [{ type: 'xp_blind_cat', cat: 'region', pct: 15 }]
        }
      ]
    },
    {
      id: 'service', name: '侍酒', glyph: '侍', desc: '温度、器皿、顺序，决定酒的另一半。',
      nodes: [
        {
          id: 'service-1', name: '温度手感', cost: 1, levelReq: 1, requires: [],
          desc: '侍酒类知识卡经验 +20%。',
          effects: [{ type: 'xp_card_cat', cat: 'service', pct: 20 }]
        },
        {
          id: 'service-2', name: '餐桌搭配', cost: 2, levelReq: 4, requires: ['service-1'],
          desc: '侍酒属性经验 +25%。',
          effects: [{ type: 'xp_attr', attr: 'service', pct: 25 }]
        },
        {
          id: 'service-3', name: '老酒仪式', cost: 2, levelReq: 8, requires: ['service-2'],
          desc: '品鉴笔记经验 +10%。',
          effects: [{ type: 'xp_kind', kind: 'note', pct: 10 }]
        }
      ]
    },
    {
      id: 'theory', name: '理论', glyph: '理', desc: '知道为什么，才能举一反三。',
      nodes: [
        {
          id: 'theory-1', name: '酿造底层', cost: 1, levelReq: 1, requires: [],
          desc: '理论类知识卡经验 +20%。',
          effects: [{ type: 'xp_card_cat', cat: 'theory', pct: 20 }]
        },
        {
          id: 'theory-2', name: '陈年逻辑', cost: 2, levelReq: 5, requires: ['theory-1'],
          desc: '理论属性经验 +25%。',
          effects: [{ type: 'xp_attr', attr: 'theory', pct: 25 }]
        },
        {
          id: 'theory-3', name: '缺陷诊断', cost: 2, levelReq: 9, requires: ['theory-2'],
          desc: '盲品答错也额外获得 2 点经验。',
          effects: [{ type: 'blind_wrong_flat', xp: 2 }]
        }
      ]
    },
    {
      id: 'blind', name: '盲品', glyph: '盲', desc: '看不见标签，才看得见结构。',
      nodes: [
        {
          id: 'blind-1', name: '盲品四步', cost: 1, levelReq: 1, requires: [],
          desc: '盲品经验 +10%。',
          effects: [{ type: 'xp_kind', kind: 'blind', pct: 10 }]
        },
        {
          id: 'blind-2', name: '排除法', cost: 2, levelReq: 5, requires: ['blind-1'],
          desc: '盲品每题多看一条线索。',
          effects: [{ type: 'extra_hint', n: 1 }]
        },
        {
          id: 'blind-3', name: '大师语感', cost: 3, levelReq: 10, requires: ['blind-2'],
          desc: '盲品经验 +20%；解锁称号「盲品术士」。',
          effects: [{ type: 'xp_kind', kind: 'blind', pct: 20 }, { type: 'title', name: '盲品术士' }]
        }
      ]
    }
  ];

  const SKILL_NODES = [];
  SKILL_BRANCHES.forEach(function (branch) {
    branch.nodes.forEach(function (node) {
      SKILL_NODES.push(Object.assign({}, node, { branch: branch.id, branchName: branch.name, glyph: branch.glyph }));
    });
  });
  const SKILL_BY_ID = {};
  SKILL_NODES.forEach(function (n) { SKILL_BY_ID[n.id] = n; });

  const ACHIEVEMENTS = [
    { id: 'a-first-note', name: '第一杯', glyph: '杯', desc: '写下第一篇品鉴笔记。', rewardXp: 10, rewardSp: 0, cond: { type: 'stat', key: 'notes', gte: 1 } },
    { id: 'a-first-blind', name: '第一眼', glyph: '眼', desc: '完成第一道盲品题。', rewardXp: 5, rewardSp: 0, cond: { type: 'stat', key: 'blindAnswered', gte: 1 } },
    { id: 'a-streak-7', name: '七日之约', glyph: '七', desc: '连续 7 天打开酒途。', rewardXp: 30, rewardSp: 1, cond: { type: 'bestStreak', gte: 7 } },
    { id: 'a-streak-30', name: '月下独酌', glyph: '月', desc: '连续 30 天打开酒途。', rewardXp: 120, rewardSp: 1, cond: { type: 'bestStreak', gte: 30 } },
    { id: 'a-level-5', name: '登堂', glyph: '阶', desc: '达到 5 级。', rewardXp: 20, rewardSp: 0, cond: { type: 'level', gte: 5 } },
    { id: 'a-level-10', name: '入室', glyph: '堂', desc: '达到 10 级。', rewardXp: 50, rewardSp: 1, cond: { type: 'level', gte: 10 } },
    { id: 'a-cards-50', name: '五十张卡片', glyph: '卡', desc: '累计复习 50 张知识卡。', rewardXp: 20, rewardSp: 0, cond: { type: 'stat', key: 'cardsReviewed', gte: 50 } },
    { id: 'a-notes-10', name: '十杯记', glyph: '记', desc: '累计写下 10 篇品鉴笔记。', rewardXp: 30, rewardSp: 0, cond: { type: 'stat', key: 'notes', gte: 10 } },
    { id: 'a-blind-20', name: '盲品二十', glyph: '中', desc: '累计盲品答对 20 题。', rewardXp: 30, rewardSp: 0, cond: { type: 'stat', key: 'blindCorrect', gte: 20 } },
    { id: 'a-blind-streak-5', name: '连中五元', glyph: '连', desc: '盲品连续答对 5 题。', rewardXp: 25, rewardSp: 0, cond: { type: 'stat', key: 'bestBlindStreak', gte: 5 } },
    { id: 'a-aromas-20', name: '香气猎人', glyph: '香', desc: '记录 20 种不同香气。', rewardXp: 20, rewardSp: 0, cond: { type: 'distinctAromas', gte: 20 } },
    { id: 'a-skills-6', name: '六艺', glyph: '艺', desc: '解锁 6 个技能节点。', rewardXp: 30, rewardSp: 1, cond: { type: 'skills', gte: 6 } },
    { id: 'a-perfect-drill', name: '满分一轮', glyph: '满', desc: '一轮盲品全部答对。', rewardXp: 25, rewardSp: 0, cond: { type: 'stat', key: 'perfectDrills', gte: 1 } },
    { id: 'a-all-attrs-3', name: '六边形', glyph: '六', desc: '六项属性都达到 3 级。', rewardXp: 40, rewardSp: 0, cond: { type: 'allAttrs', gte: 3 } }
  ];

  const QUEST_TEMPLATES = [
    { id: 'review', counter: 'reviewed', title: '复习 {n} 张知识卡', unit: '张', attr: 'theory', base: 8, per: 2, every: 5, xp: 15 },
    { id: 'blind', counter: 'blindAnswered', title: '完成 {n} 道盲品题', unit: '题', attr: 'blind', base: 3, per: 1, every: 8, xp: 15 },
    { id: 'note', counter: 'notes', title: '记录 {n} 篇品鉴笔记', unit: '篇', attr: 'tasting', base: 1, per: 0, every: 1, xp: 20 },
    { id: 'new', counter: 'newCards', title: '学习 {n} 张新卡片', unit: '张', attr: 'variety', base: 3, per: 0, every: 1, xp: 15 },
    { id: 'correct', counter: 'blindCorrect', title: '盲品答对 {n} 题', unit: '题', attr: 'blind', base: 2, per: 1, every: 8, xp: 18 }
  ];

  const AROMA_GROUPS = [
    { name: '果香', tags: ['黑加仑', '黑莓', '樱桃', '酸樱桃', '草莓', '李子', '柑橘', '苹果', '梨', '百香果', '荔枝', '无花果', '杏脯'] },
    { name: '花香', tags: ['玫瑰', '紫罗兰', '接骨木花', '橙花', '金银花'] },
    { name: '香料', tags: ['黑胡椒', '白胡椒', '肉桂', '丁香', '姜', '甘草'] },
    { name: '工艺', tags: ['香草', '可可', '咖啡', '烟熏', '黄油', '面包'] },
    { name: '陈年', tags: ['皮革', '烟草', '蘑菇', '森林地表', '蜂蜜', '汽油', '坚果'] },
    { name: '其他', tags: ['青椒', '番茄叶', '湿石', '焦油', '矿物', '干草'] }
  ];

  const AROMA_SET = {};
  AROMA_GROUPS.forEach(function (g) {
    g.tags.forEach(function (t) { AROMA_SET[t] = true; });
  });

  const LABEL_GUIDE = [
    { term: 'AOC / AOP', text: '法国原产地命名保护。范围越细、规则越严：大区级 < 村庄级 < 一级园 < 特级园。' },
    { term: 'IGP / VdF', text: 'IGP 是地区餐酒，VdF 是日常餐酒；法规限制依次放宽，但不等于质量一定更低。' },
    { term: '旧世界 vs 新世界', text: '旧世界常以产区命名（勃艮第、里奥哈），新世界常标品种（赤霞珠、霞多丽）。' },
    { term: '德国 Prädikat', text: '按采收时葡萄的糖度分级，从 Kabinett 到 Trockenbeerenauslese；分级不等于成酒甜度。' },
    { term: '里奥哈陈年', text: 'Crianza、Reserva、Gran Reserva 的法定桶陈与瓶陈时间依次增加，风味也更偏熟成。' }
  ];

  const TIPS = [
    '品一支酒，先问结构，再问风味。',
    '温度错了，香气会替你撒谎。',
    '单宁怕脂肪，酸度爱咸鲜。',
    '老酒要轻手，年轻酒要有耐心。',
    '香气是记忆的索引，不是考试答案。',
    '盲品不是猜，是用排除法逼近真相。',
    '酒标写的是法规，杯子里才是风土。',
    '醒酒不是仪式，是给酒一点时间。',
    '甜与酸要一起看，别被残糖骗了。',
    '余味比第一口更诚实。',
    '记录你讨厌的酒，和记录你喜欢的酒一样重要。',
    '喝得少一点，记得多一点。'
  ];

  const FOCUS_OPTIONS = [
    { id: 'tasting', name: '品鉴', desc: '先学会描述结构与香气' },
    { id: 'blind', name: '盲品', desc: '用线索推理品种与产区' },
    { id: 'region', name: '产区', desc: '把地图与酒标连起来' },
    { id: 'service', name: '侍酒', desc: '温度、器皿与餐桌搭配' },
    { id: 'variety', name: '品种', desc: '建立品种的香气指纹' },
    { id: 'theory', name: '理论', desc: '理解酿造与陈年的因果' }
  ];

  return {
    CONFIG: CONFIG,
    CARD_CATEGORIES: CARD_CATEGORIES,
    CARDS: CARDS,
    WINES: WINES,
    SKILL_BRANCHES: SKILL_BRANCHES,
    SKILL_NODES: SKILL_NODES,
    SKILL_BY_ID: SKILL_BY_ID,
    ACHIEVEMENTS: ACHIEVEMENTS,
    QUEST_TEMPLATES: QUEST_TEMPLATES,
    AROMA_GROUPS: AROMA_GROUPS,
    AROMA_SET: AROMA_SET,
    LABEL_GUIDE: LABEL_GUIDE,
    TIPS: TIPS,
    FOCUS_OPTIONS: FOCUS_OPTIONS
  };
});
