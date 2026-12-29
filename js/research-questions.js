(function () {
  'use strict';

  const section = document.querySelector('.research-offerings');
  if (!section) return;
  const cards = Array.from(section.querySelectorAll('.research-field'));
  const refreshBtns = Array.from(section.querySelectorAll('#research-refresh, [data-research-refresh]'));
  const refresh = refreshBtns[0] || null;
  const status = section.querySelector('#research-refresh-status');
  const bank = section.querySelector('#research-question-bank');
  const board = section.querySelector('.research-board');
  const total = section.querySelector('#research-total');
  if (!cards.length || !refresh || !status) return;

  const SUBJECTS = ['生态学', '植物学', '生物与医药'];
  // 方案 2 双层底图体系（全走静态 image/ 配套，网站群零额外建库）：
  // 1) 纯场域日常轮换池（每专业 4 张，均无单物种特写，换任意题目绝不张冠李戴）；
  // 2) 精准关键词彩蛋池（8 张，仅当抽中题面明确点名该词时自动亮出专属原片）。
  const PHOTO_POOL = {
    '生态学': [
      { src: 'image/bk-island-aerial.jpg', w: 1200, h: 800, pos: 'center 55%' },
      { src: 'image/mosaic-eco-canopy.jpg', w: 1200, h: 900, pos: 'center 50%' },
      { src: 'image/mosaic-eco-sunrise.jpg', w: 1200, h: 675, pos: 'center 42%' },
      { src: 'image/mosaic-eco-forestroad.jpg', w: 1200, h: 800, pos: 'center 50%' },
    ],
    '植物学': [
      { src: 'image/mosaic-bot-ravine.jpg', w: 1200, h: 800, pos: 'center 46%' },
      { src: 'image/mosaic-bot-shademist.jpg', w: 1200, h: 777, pos: 'center 54%' },
      { src: 'image/mosaic-bot-garden.jpg', w: 1200, h: 675, pos: 'center 50%' },
      { src: 'image/mosaic-eco-waterfall.jpg', w: 1200, h: 800, pos: 'center 42%' },
    ],
    '生物与医药': [
      { src: 'image/env-research-light.jpg', w: 1200, h: 800, pos: 'center 50%' },
      { src: 'image/mosaic-bio-center.jpg', w: 880, h: 569, pos: 'center 48%' },
      { src: 'image/mosaic-bio-campus.jpg', w: 880, h: 660, pos: 'center 56%' },
    ],
  };

  // 双轨精准配图体系（89 组 100% 物种/实景原片 + 报道 ID 直连，覆盖 135/150 道题；其余走 12 张纯场域雨林池，零拼图零水印）：
  const KEYWORD_EGGS = [
    {"key": "ailao", "keywords": ["哀牢山"], "photo": {"src": "image/mosaic-eco-ailao.jpg", "w": 880, "h": 660, "pos": "center 52%"}},
    {"key": "parashorea", "keywords": ["望天树"], "photo": {"src": "image/mosaic-egg-parashorea.jpg", "w": 880, "h": 587, "pos": "center 46%"}},
    {"key": "fig", "keywords": ["绞杀榕", "榕树", "榕小蜂"], "photo": {"src": "image/mosaic-egg-fig.jpg", "w": 880, "h": 566, "pos": "center 45%"}},
    {"key": "mantis", "keywords": ["兰花螳螂"], "photo": {"src": "image/mosaic-egg-mantis.jpg", "w": 880, "h": 557, "pos": "center 46%"}},
    {"key": "spider", "keywords": ["大蚁蛛"], "photo": {"src": "image/mosaic-egg-spider.jpg", "w": 600, "h": 400, "pos": "center 38%"}},
    {"key": "mistletoe", "keywords": ["桑寄生"], "photo": {"src": "image/mosaic-egg-mistletoe.jpg", "w": 880, "h": 697, "pos": "center 42%"}},
    {"key": "agarwood", "keywords": ["土沉香"], "photo": {"src": "image/mosaic-egg-agarwood.jpg", "w": 600, "h": 369, "pos": "center 45%"}},
    {"key": "balsa", "keywords": ["轻木"], "photo": {"src": "image/mosaic-egg-balsa.jpg", "w": 880, "h": 834, "pos": "center 42%"}},
    {"key": "pine", "keywords": ["南亚松", "松树的年轮"], "photo": {"src": "image/mosaic-egg-pine.jpg", "w": 880, "h": 660, "pos": "center 58%"}},
    {"key": "amaranth", "keywords": ["籽粒苋"], "photo": {"src": "image/mosaic-egg-amaranth.jpg", "w": 880, "h": 794, "pos": "center 46%"}},
    {"key": "stahlianthus", "keywords": ["姜三七"], "photo": {"src": "image/mosaic-egg-stahlianthus.jpg", "w": 600, "h": 400, "pos": "center 52%"}},
    {"key": "birdsound", "keywords": ["两片森林听起来", "发声物种"], "photo": {"src": "image/mosaic-egg-birdsound.jpg", "w": 600, "h": 473, "pos": "center 36%"}},
    {"key": "pedicularis", "keywords": ["马先蒿"], "photo": {"src": "image/mosaic-egg-pedicularis.jpg", "w": 800, "h": 533, "pos": "center 45%"}},
    {"key": "phoebe", "keywords": ["楠木"], "photo": {"src": "image/mosaic-egg-phoebe.jpg", "w": 801, "h": 534, "pos": "center 46%"}},
    {"key": "pyrrosia", "keywords": ["裸叶石韦"], "photo": {"src": "image/mosaic-egg-pyrrosia.jpg", "w": 880, "h": 587, "pos": "center 48%"}},
    {"key": "dendrobium", "keywords": ["鼓槌石斛"], "photo": {"src": "image/mosaic-egg-dendrobium.jpg", "w": 880, "h": 587, "pos": "center 54%"}},
    {"key": "ylang", "keywords": ["依兰"], "photo": {"src": "image/mosaic-egg-ylang.jpg", "w": 880, "h": 587, "pos": "center 45%"}},
    {"key": "cocoa", "keywords": ["可可"], "photo": {"src": "image/mosaic-bio-cocoa.jpg", "w": 880, "h": 587, "pos": "center 45%"}},
    {"key": "beedance", "keywords": ["摇摆舞"], "photo": {"src": "image/mosaic-egg-beedance.jpg", "w": 880, "h": 495, "pos": "center 48%"}},
    {"key": "beeflower", "keywords": ["东方蜜蜂", "西方蜜蜂", "传粉的昆虫"], "photo": {"src": "image/mosaic-egg-beeflower.jpg", "w": 880, "h": 660, "pos": "center 44%"}},
    {"key": "stingless", "keywords": ["无刺蜂", "猎蝽"], "photo": {"src": "image/mosaic-egg-stingless.jpg", "w": 600, "h": 400, "pos": "center 48%"}},
    {"key": "elephant", "keywords": ["亚洲象", "野生象群"], "photo": {"src": "image/mosaic-egg-elephant.jpg", "w": 600, "h": 400, "pos": "center 46%"}},
    {"key": "termite", "keywords": ["白蚁"], "photo": {"src": "image/mosaic-egg-termite.jpg", "w": 880, "h": 660, "pos": "center 50%"}},
    {"key": "frugivore", "keywords": ["食果动物", "鸟类帮植物传粉"], "photo": {"src": "image/mosaic-egg-frugivore.jpg", "w": 880, "h": 660, "pos": "center 38%"}},
    {"key": "fungi", "keywords": ["地下土壤真菌群落"], "photo": {"src": "image/mosaic-egg-fungi.jpg", "w": 880, "h": 600, "pos": "center 52%"}},
    {"key": "moss", "keywords": ["苔藓植物", "借用苔藓"], "photo": {"src": "image/mosaic-egg-moss.jpg", "w": 880, "h": 587, "pos": "center 46%"}},
    {"key": "epimoss", "keywords": ["附生苔藓", "附生维管植物", "附生植物", "长在树上的植物"], "photo": {"src": "image/mosaic-egg-epimoss.jpg", "w": 880, "h": 587, "pos": "center 50%"}},
    {"key": "bamboo", "keywords": ["竹子"], "photo": {"src": "image/mosaic-egg-bamboo.jpg", "w": 880, "h": 660, "pos": "center 50%"}},
    {"key": "spruce", "keywords": ["云杉"], "photo": {"src": "image/mosaic-egg-spruce.jpg", "w": 880, "h": 660, "pos": "center 48%"}},
    {"key": "engelhardia", "keywords": ["黄杞属"], "photo": {"src": "image/mosaic-egg-engelhardia.jpg", "w": 880, "h": 707, "pos": "center 48%"}},
    {"key": "macaranga", "keywords": ["血桐属"], "photo": {"src": "image/mosaic-egg-macaranga.jpg", "w": 880, "h": 660, "pos": "center 48%"}},
    {"key": "sachainchi", "keywords": ["星油藤"], "photo": {"src": "image/mosaic-egg-sachainchi.jpg", "w": 880, "h": 587, "pos": "center 48%"}},
    {"key": "karstlamiaceae", "keywords": ["欧洲黑山"], "photo": {"src": "image/mosaic-egg-karstlamiaceae.jpg", "w": 880, "h": 596, "pos": "center 50%"}},
    {"key": "zaifua", "keywords": ["再富藤属"], "photo": {"src": "image/mosaic-egg-zaifua.jpg", "w": 600, "h": 400, "pos": "center 48%"}},
    {"key": "hodgsonia", "keywords": ["野生油瓜"], "photo": {"src": "image/mosaic-egg-hodgsonia.jpg", "w": 600, "h": 400, "pos": "center 46%"}},
    {"key": "savanna", "keywords": ["稀树灌草丛", "干热河谷里，围栏封育"], "photo": {"src": "image/mosaic-egg-savanna.jpg", "w": 880, "h": 660, "pos": "center 52%"}},
    {"key": "gaoligong", "keywords": ["高黎贡山", "常绿阔叶林"], "photo": {"src": "image/mosaic-egg-gaoligong.jpg", "w": 880, "h": 585, "pos": "center 50%"}},
    {"key": "spiny", "keywords": ["尖刺"], "photo": {"src": "image/mosaic-egg-spiny.jpg", "w": 880, "h": 587, "pos": "center 48%"}},
    {"key": "alpine", "keywords": ["高山植物", "寒带植物群落"], "photo": {"src": "image/mosaic-egg-alpine.jpg", "w": 600, "h": 398, "pos": "center 50%"}},
    {"key": "banana", "keywords": ["香蕉叶"], "photo": {"src": "image/mosaic-egg-banana.jpg", "w": 880, "h": 660, "pos": "center 48%"}},
    {"key": "bauhinia", "keywords": ["广义羊蹄甲"], "photo": {"src": "image/mosaic-egg-bauhinia.jpg", "w": 880, "h": 660, "pos": "center 46%"}},
    {"key": "flemingia", "keywords": ["大叶千斤拔"], "photo": {"src": "image/mosaic-egg-flemingia.jpg", "w": 880, "h": 660, "pos": "center 46%"}},
    {"key": "teaflower", "keywords": ["春茶"], "photo": {"src": "image/mosaic-egg-teaflower.jpg", "w": 880, "h": 660, "pos": "center 48%"}},
    {"key": "rice", "keywords": ["野生稻", "水稻", "稻米"], "photo": {"src": "image/mosaic-egg-rice.jpg", "w": 880, "h": 660, "pos": "center 46%"}},
    {"key": "soybean", "keywords": ["大豆"], "photo": {"src": "image/mosaic-egg-soybean.jpg", "w": 880, "h": 660, "pos": "center 44%"}},
    {"key": "pea", "keywords": ["豌豆"], "photo": {"src": "image/mosaic-egg-pea.jpg", "w": 880, "h": 659, "pos": "center 48%"}},
    {"key": "mimosa", "keywords": ["豆科植物", "叶枕"], "photo": {"src": "image/mosaic-egg-mimosa.jpg", "w": 880, "h": 660, "pos": "center 46%"}},
    {"key": "tomato", "keywords": ["番茄"], "photo": {"src": "image/mosaic-egg-tomato.jpg", "w": 880, "h": 660, "pos": "center 46%"}},
    {"key": "jatropha", "keywords": ["小桐子", "麻风树"], "photo": {"src": "image/mosaic-egg-jatropha.jpg", "w": 880, "h": 660, "pos": "center 48%"}},
    {"key": "cyperus", "keywords": ["香附子", "油莎豆"], "photo": {"src": "image/mosaic-egg-cyperus.jpg", "w": 880, "h": 660, "pos": "center 46%"}},
    {"key": "avocado", "keywords": ["牛油果"], "photo": {"src": "image/mosaic-egg-avocado.jpg", "w": 880, "h": 660, "pos": "center 48%"}},
    {"key": "aglaia", "keywords": ["米仔兰"], "photo": {"src": "image/mosaic-egg-aglaia.jpg", "w": 880, "h": 660, "pos": "center 48%"}},
    {"key": "plum", "keywords": ["李树"], "photo": {"src": "image/mosaic-egg-plum.jpg", "w": 880, "h": 660, "pos": "center 46%"}},
    {"key": "pistacia", "keywords": ["清香木"], "photo": {"src": "image/mosaic-egg-pistacia.jpg", "w": 880, "h": 660, "pos": "center 48%"}},
    {"key": "melastoma", "keywords": ["蔓性野牡丹"], "photo": {"src": "image/mosaic-egg-melastoma.jpg", "w": 880, "h": 660, "pos": "center 46%"}},
    {"key": "rorippa", "keywords": ["蔊菜"], "photo": {"src": "image/mosaic-egg-rorippa.jpg", "w": 880, "h": 660, "pos": "center 48%"}},
    {"key": "cuscuta", "keywords": ["菟丝子"], "photo": {"src": "image/mosaic-egg-cuscuta.jpg", "w": 880, "h": 544, "pos": "center 48%"}},
    {"key": "cassytha", "keywords": ["无根藤"], "photo": {"src": "image/mosaic-egg-cassytha.jpg", "w": 880, "h": 660, "pos": "center 48%"}},
    {"key": "quercus", "keywords": ["青冈", "硬叶栎", "濒危栎树"], "photo": {"src": "image/mosaic-egg-quercus.jpg", "w": 880, "h": 660, "pos": "center 48%"}},
    {"key": "loquat", "keywords": ["枇杷"], "photo": {"src": "image/mosaic-egg-loquat.jpg", "w": 880, "h": 934, "pos": "center 26%"}},
    {"key": "euphorbia", "keywords": ["续随子"], "photo": {"src": "image/mosaic-egg-euphorbia.jpg", "w": 880, "h": 544, "pos": "center 48%"}},
    {"key": "canopycrane", "keywords": ["净吸收的碳"], "photo": {"src": "image/env-canopy-crane.jpg", "w": 1200, "h": 800, "pos": "center 46%"}},
    {"key": "rubber", "keywords": ["橡胶树", "橡胶林", "胶园", "热带胶林"], "photo": {"src": "image/mosaic-egg-rubber.jpg", "w": 880, "h": 660, "pos": "center 48%"}},
    {"key": "orchid", "keywords": ["附生兰", "兰花", "兰属"], "photo": {"src": "image/mosaic-egg-orchid.jpg", "w": 880, "h": 587, "pos": "center 48%"}},
    {"key": "rhino", "keywords": ["独角犀牛", "犀牛"], "photo": {"src": "image/mosaic-egg-rhino.jpg", "w": 727, "h": 356, "pos": "center 42%"}},
    {"key": "timber", "keywords": ["贸易木材", "非法采伐"], "photo": {"src": "image/mosaic-egg-timber.jpg", "w": 600, "h": 400, "pos": "center 48%"}},
    {"key": "cycad", "keywords": ["苏铁"], "photo": {"src": "image/mosaic-egg-cycad.jpg", "w": 880, "h": 660, "pos": "center 48%"}},
    {"key": "cedrus", "keywords": ["雪松"], "photo": {"src": "image/mosaic-egg-cedrus.jpg", "w": 880, "h": 660, "pos": "center 46%"}},
    {"key": "sequoia", "keywords": ["北美红杉"], "photo": {"src": "image/mosaic-egg-sequoia.jpg", "w": 880, "h": 420, "pos": "center 48%"}},
    {"key": "dungbeetle", "keywords": ["蜣螂"], "photo": {"src": "image/mosaic-egg-dungbeetle.jpg", "w": 837, "h": 693, "pos": "center 46%"}},
    {"key": "perilla", "keywords": ["紫苏", "香薷"], "photo": {"src": "image/mosaic-egg-perilla.jpg", "w": 880, "h": 660, "pos": "center 46%"}},
    {"key": "clerodendrum", "keywords": ["马鞭草科", "一朵花能开多久", "有花植物崛起"], "photo": {"src": "image/mosaic-egg-clerodendrum.jpg", "w": 880, "h": 587, "pos": "center 46%"}},
    {"key": "polygonatum", "keywords": ["多花黄精", "黄精"], "photo": {"src": "image/mosaic-egg-polygonatum.jpg", "w": 880, "h": 660, "pos": "center 46%"}},
    {"key": "alpinia", "keywords": ["海南山姜", "山姜"], "photo": {"src": "image/mosaic-egg-alpinia.jpg", "w": 880, "h": 586, "pos": "center 48%"}},
    {"key": "endiandra", "keywords": ["大果土楠"], "photo": {"src": "image/mosaic-egg-endiandra.jpg", "w": 880, "h": 704, "pos": "center 48%"}},
    {"key": "alfalfa", "keywords": ["豆科牧草"], "photo": {"src": "image/mosaic-egg-alfalfa.jpg", "w": 880, "h": 660, "pos": "center 50%"}},
    {"key": "tobacco", "keywords": ["重金属镉"], "photo": {"src": "image/mosaic-egg-tobacco.jpg", "w": 880, "h": 663, "pos": "center 46%"}},
    {"key": "abies", "keywords": ["百年冷杉", "苍山的百年冷杉"], "photo": {"src": "image/mosaic-egg-abies.jpg", "w": 880, "h": 587, "pos": "center 45%"}},
    {"key": "mangrove", "keywords": ["红树植物", "红树"], "photo": {"src": "image/mosaic-egg-mangrove.jpg", "w": 880, "h": 587, "pos": "center 48%"}},
    {"key": "turnip", "keywords": ["蔓菁"], "photo": {"src": "image/mosaic-egg-turnip.jpg", "w": 880, "h": 587, "pos": "center 46%"}},
    {"key": "arabidopsis", "keywords": ["吸铁速度", "缺铁与铁过量", "褪黑素"], "photo": {"src": "image/mosaic-egg-arabidopsis.jpg", "w": 880, "h": 660, "pos": "center 48%"}},
    {"key": "arabidopsisdark", "keywords": ["一粒种子何时萌发", "决定种子的大小"], "photo": {"src": "image/mosaic-egg-arabidopsis-dark.jpg", "w": 880, "h": 587, "pos": "center 46%"}},
    {"key": "litter", "keywords": ["一片落叶", "延长叶片衰老期"], "photo": {"src": "image/mosaic-egg-litter.jpg", "w": 880, "h": 660, "pos": "center 48%"}},
    {"key": "leafheat", "keywords": ["中暑极限", "树叶就越能耐高温"], "photo": {"src": "image/mosaic-egg-leafheat.jpg", "w": 880, "h": 660, "pos": "center 48%"}},
    {"key": "leafchem", "keywords": ["叶片合成的化学物质", "防御化学物质"], "photo": {"src": "image/mosaic-egg-leafchem.jpg", "w": 880, "h": 660, "pos": "center 50%"}},
    {"key": "veggie", "keywords": ["微纳塑料"], "photo": {"src": "image/mosaic-egg-veggie.jpg", "w": 880, "h": 660, "pos": "center 50%"}},
    {"key": "schoolgarden", "keywords": ["校园里的一座花园", "家乡的山水草木"], "photo": {"src": "image/mosaic-egg-schoolgarden.jpg", "w": 880, "h": 587, "pos": "center 52%"}},
    {"key": "riparian", "keywords": ["河岸上种下"], "photo": {"src": "image/mosaic-egg-riparian.jpg", "w": 880, "h": 493, "pos": "center 48%"}},
    {"key": "oakleaf", "keywords": ["三棱栎"], "photo": {"src": "image/mosaic-egg-oakleaf.jpg", "w": 880, "h": 589, "pos": "center 48%"}},
    {"key": "rainforestedu", "keywords": ["看奇观", "解说系统"], "photo": {"src": "image/mosaic-egg-rainforestedu.jpg", "w": 880, "h": 580, "pos": "center 45%"}},
    {"key": "tropicalspice", "keywords": ["热带香料植物", "香料植物"], "photo": {"src": "image/mosaic-egg-tropicalspice.jpg", "w": 880, "h": 660, "pos": "center 46%"}},
    {"key": "mussaenda", "keywords": ["玉叶金花"], "photo": {"src": "image/mosaic-egg-mussaenda.jpg", "w": 880, "h": 660, "pos": "center 42%"}}
  ];
  const EGG_BY_KEY = Object.fromEntries(KEYWORD_EGGS.map(r => [r.key, r]));
  const REPORT_PHOTOS = {"t20250226_7535454":"birdsound","t20230310_6692609":"beedance","t20260324_8168903":"beedance","t20230509_6750989":"beeflower","t20250205_7524880":"beeflower","t20250514_7652767":"stingless","t20250320_7561582":"elephant","t20221028_6541364":"elephant","t20260708_8244164":"elephant","t20251011_7986543":"frugivore","t20251014_7988210":"frugivore","t20240815_7273422":"fungi","t20260311_8158330":"moss","t20260323_8168642":"moss","t20221025_6539093":"epimoss","t20251015_7990450":"epimoss","t20250321_7563120":"epimoss","t20231013_6901985":"epimoss","t20250904_7959968":"bamboo","t20261110_8307589":"spruce","t20250926_7981165":"engelhardia","t20260407_8182543":"macaranga","t20260130_8121084":"sachainchi","t20250303_7545309":"karstlamiaceae","t20260916_8283722":"zaifua","t20260204_8123829":"savanna","t20251211_8025740":"savanna","t20250826_7915446":"gaoligong","t20250214_7527667":"gaoligong","t20240408_7083341":"spiny","t20251220_8030592":"alpine","t20260728_8256133":"alpine","t20260727_8255697":"rubber","t20231016_6902701":"rubber","t20251231_8094103":"rubber","t20260701_8236623":"rubber","t20220614_6460708":"rubber","t20230314_6697148":"rubber","t20260318_8161053":"bauhinia","t20240509_7156348":"flemingia","t20250731_7899794":"teaflower","t20220715_6481459":"rice","t20220713_6476910":"rice","t20220713_6476897":"rice","t20250205_7524876":"soybean","t20260417_8187123":"soybean","t20240428_7138683":"pea","t20220428_6440265":"mimosa","t20250507_7642940":"tomato","t20260320_8167121":"tomato","t20250410_7592470":"jatropha","t20240829_7327039":"cyperus","t20240509_7156312":"avocado","t20260409_8183397":"aglaia","t20260902_8276694":"plum","t20260228_8146576":"pistacia","t20230422_6742994":"melastoma","t20251028_7998644":"rorippa","t20240426_7133204":"cuscuta","t20260831_8274731":"quercus","t20260706_8242392":"quercus","t20261127_8317264":"loquat","t20260402_8180869":"euphorbia","t20260409_8183486":"rorippa","t20251205_8022704":"canopycrane","t20260708_8244142":"pine","t20211116_1185919":"timber","t20240516_1186338":"rhino","t20230112_6598691":"engelhardia","t20240617_1186353":"rorippa","t20230130_6602949":"savanna","P020150213536434121567":"cycad","t20220722_6489730":"cedrus","t20260104_8094925":"sequoia","t20250312_1186485":"dungbeetle","t20251105_8006488":"perilla","t20260318_8161026":"clerodendrum","t20260416_8186542":"clerodendrum","t20250531_7794822":"clerodendrum","t20220310_6387555":"polygonatum","t20220325_6406952":"alpinia","t20230517_6755677":"endiandra","t20231024_1186242":"alfalfa","t20220628_6467498":"tobacco","t20211216_6309453":"abies","t20260427_8191759":"mangrove","t20260115_8108531":"turnip","t20260917_8284355":"turnip","t20260615_8228815":"arabidopsis","t20260119_8110540":"arabidopsis","t20250323_7563481":"arabidopsis","t20250803_7900645":"arabidopsisdark","t20250803_7900647":"arabidopsisdark","t20250616_7870162":"litter","P020130521347711220900":"litter","t20211217_6310369":"leafheat","t20250620_7873050":"leafheat","t20250418_7604394":"leafchem","t20240627_7197992":"leafchem","t20241104_7417825":"veggie","t20240218_6963008":"schoolgarden","t20260120_8111269":"schoolgarden","t20260604_8215543":"riparian","t20220822_6502295":"oakleaf","t20260831_8274126":"rainforestedu","biods.2025041":"tropicalspice","t20260402_8181005":"mussaenda"};

  function matchKeywordEgg(questionText, reportPath) {
    const docKey = String(reportPath || '').split('/').pop().replace(/\.(?:html|pdf)$/i, '');
    if (docKey && REPORT_PHOTOS[docKey] && EGG_BY_KEY[REPORT_PHOTOS[docKey]]) {
      return EGG_BY_KEY[REPORT_PHOTOS[docKey]];
    }
    const q = String(questionText || '');
    for (const rule of KEYWORD_EGGS) {
      if (rule.keywords.some(kw => q.includes(kw))) return rule;
    }
    return null;
  }

  const firstBg = section.querySelector('.research-tile-bg');
  const firstSrcAttr = firstBg ? (firstBg.getAttribute('src') || '') : '';
  const imgPrefixIdx = firstSrcAttr.indexOf('image/');
  const assetPrefix = imgPrefixIdx >= 0 ? firstSrcAttr.slice(0, imgPrefixIdx) : '';
  for (const card of cards) {
    const subj = card.dataset.researchSubject;
    const bg = card.querySelector('.research-tile-bg');
    const photos = PHOTO_POOL[subj];
    if (bg && photos && photos[0]) bg.dataset.photoSrc = photos[0].src;
  }
  // 核准的 75 题默认底库（[专业索引, 问题, 园方科研进展固定路径]）：
  // 后台题库稿件未配置、为空或某专业缺题时自动无缝兜底，确保永远保持动态随机组合。
  const DEFAULT_BANK = [[2,"从雨林的空气里，能找到哪些食果动物的踪迹？","202510/t20251011_7986543"],[0,"干旱时，菌根真菌还能帮助望天树幼苗生长吗？","202607/t20260716_8250663"],[0,"西双版纳的雨林，雨季和干季哪个季节净吸收的碳更多？","202512/t20251205_8022704"],[0,"极端热浪袭来时，不同气候带的植物叶片离“中暑极限”还剩几度安全余量？","202112/t20211217_6310369"],[0,"兰花螳螂腿上像花瓣的部分，能帮它在空中滑翔吗？","202311/t20231130_6938845"],[0,"不用满山架红外相机，靠分析蜣螂肚子里的残留 DNA 就能查清雨林里的动物和真菌吗？","https://en.xtbg.ac.cn/rh/rp/202503/t20250312_1186485.html"],[2,"气候变暖，亚洲象去哪里寻找合适的栖息地？","202503/t20250320_7561582"],[0,"从南亚松的年轮里，能读出老挝南部一百多年的旱涝变化吗？","202411/t20241119_7442386"],[0,"一片落叶，留在原来的林子里就分解得更快吗？","202506/t20250616_7870162"],[0,"两片森林听起来不同，发出这些声音的物种也一定不同吗？","202502/t20250226_7535454"],[2,"绞杀榕在城里更容易安家，为什么却不容易长大？","202606/t20260623_8232111"],[2,"热带森林恢复时，微生物的残体怎样帮土壤留住碳？","202608/t20260828_8266423"],[2,"高黎贡山最需要保护的地方，都在保护区里吗？","202508/t20250826_7915446"],[0,"哀牢山一场大雪过后，为什么有的树恢复得更快？","202512/t20251219_8030390"],[0,"隔着大洋，哪些因素共同决定一公顷雨林里有多少种树？","202511/t20251103_8005384"],[0,"让大蚁蛛照几天镜子，它对同伴的攻击会减少吗？","202204/t20220419_6431617"],[0,"到了干季，哀牢山的茶园、草地和常绿林哪里最能留住水？","202512/t20251208_8023721"],[0,"一种植物分化成两个物种，为它传粉的昆虫也会跟着分化吗？","202502/t20250205_7524880"],[2,"在西双版纳有限的土地里，怎样科学划出最值得优先守住的生物多样性保护区？","https://en.xtbg.ac.cn/rh/rp/202402/t20240228_1186301.html"],[0,"桑寄生能熬过多严重的干旱，和它寄生在哪种树上有关吗？","202607/t20260710_8246345"],[0,"重引入尼泊尔的独角犀牛留下的“公共粪堆”，怎样帮森林播撒种子并重启生态功能？","https://en.xtbg.ac.cn/rh/rp/202405/t20240516_1186338.html"],[0,"长在橡胶树上的裸叶石韦，断开相连的根茎后还能长好吗？","202407/t20240702_7206399"],[0,"遭遇百年罕见极端干旱时，元江干热河谷的植物靠什么挺过来并在雨季快速恢复光合？","202301/t20230130_6602949"],[0,"从第四纪冰期到未来气候变暖，喜马拉雅与地中海的雪松分布区会退缩到哪里？","202207/t20220722_6489730"],[0,"给榕树传粉和不传粉的榕小蜂，携带的微生物有什么不同？","202211/t20221121_6551662"],[1,"土沉香的果实，怎样靠气味引来胡蜂传播种子？","202207/t20220701_6470322"],[1,"云南三千万年前的叶片化石，能告诉我们枇杷从哪里来吗？","202611/t20261127_8317264"],[1,"为什么有的兰花长在地上，有的却长在树上？","202603/t20260323_8168301"],[1,"鼓槌石斛小小的种子里，哪部分将来会长成芽？","202304/t20230428_6747562"],[1,"历经上亿年演化的“活化石”苏铁，它的叶片也遵循现代植物的叶片经济设计法则吗？","https://xtbg.cas.cn/sourcedb/zw/lw/201502/P020150213536434121567.pdf"],[1,"一朵花能开多久，和它的对称方式有关吗？","202604/t20260416_8186542"],[1,"蔓性野牡丹气生根上的黏液里，谁在帮它固定氮？","202304/t20230422_6742994"],[1,"两种近缘的榕树，会共用同一种榕小蜂传粉吗？","202310/t20231020_6904344"],[1,"干热河谷里的清香木，怎样靠叶面的一层蜡减少失水？","202602/t20260228_8146576"],[1,"两株马先蒿长得几乎一样，怎样判断它们是不是同一种？","202603/t20260312_8158673"],[0,"缅甸维多利亚山上，哪段海拔的附生兰种类最多？","202303/t20230314_6697091"],[1,"旱季开花，藤本和树木怎样让花朵不缺水？","202603/t20260318_8161053"],[1,"在泰国北部发现青冈化石，能推断那里曾长着怎样的森林吗？","202608/t20260831_8274731"],[1,"成片种植的人工经济林，为什么正在悄悄制造植物标本采集记录里的“盲区”？","202301/t20230112_6598691"],[1,"光照越强，树叶就越能耐高温吗？","202506/t20250620_7873050"],[1,"保护三棱栎，哪些野生种群最值得优先保留？","202208/t20220822_6502295"],[1,"为什么许多兰属植物的叶绿体里，有些基因逐渐失去了功能？","202601/t20260105_8095758"],[1,"长在树上的植物，能在老叶凋落前收回多少养分？","202503/t20250321_7563120"],[1,"同一种蔊菜，为什么热带种群的基因组通常更大？","202510/t20251028_7998644"],[1,"菟丝子靠寄主生活后，哪些叶绿体基因逐渐丢失了？","202404/t20240426_7133204"],[0,"古地中海一步步退出欧亚大陆时，植物化石大数据怎样还原它对周边气候的重塑？","202505/t20250522_7790046"],[1,"根扎不到地里的附生植物，从哪里获得氮？","202310/t20231013_6901985"],[0,"冬天不急着落叶的亚热带树木，延长叶片衰老期能多攒多少碳、多收回多少养分？","https://xtbg.cas.cn/sourcedb/zw/lw/201305/P020130521347711220900.pdf"],[1,"怎样从今天的楠木身上，读出整套基因组曾经翻倍的历史？","202512/t20251222_8031339"],[1,"在滇西南密林里发现果实格外硕大的樟科新树种「大果土楠」，分类学家凭什么认出它？","202305/t20230517_6755677"],[2,"借助元江野生稻，能让水稻收获后的茎节再长出新苗吗？","202207/t20220715_6481459"],[2,"观察幼苗的叶片，能提前选出长得快的轻木株系吗？","202608/t20260831_8274730"],[2,"校园里的一座花园，怎样让孩子对自然产生兴趣？","202402/t20240218_6963008"],[2,"河岸上种下几片小树林，二十年后能恢复成什么样？","202606/t20260604_8215543"],[2,"除了橡胶树，续随子乳白色的汁液里也有天然橡胶吗？","202604/t20260402_8180869"],[0,"在茶树间种上大叶千斤拔，能把茶蚜引开吗？","202405/t20240509_7156348"],[2,"姜三七里，哪些成分能在细胞实验中抑制脂肪生成？","202512/t20251225_8032739"],[2,"怎样提高稻米的含铁量，又不让水稻减产？","202207/t20220713_6476910"],[2,"依兰花和依兰精油的香气，主要来自哪些物质？","202407/t20240724_7235243"],[2,"用机器学习给非编码 RNA 设计 CRISPR 基因编辑“剪刀”，怎么让它切得更准？","https://en.xtbg.ac.cn/rh/rp/202403/t20240306_1186303.html"],[2,"土里盐多和碱性强，对籽粒苋幼苗的影响一样吗？","202609/t20260929_8287762"],[2,"橡胶树长出木材时，哪些基因在调控细胞壁的加厚？","202607/t20260727_8255697"],[2,"从孩子画的画里，能看出他们怎样理解自然吗？","202312/t20231226_6947593"],[2,"轻木越长越高，吸水的位置也会越来越深吗？","202606/t20260604_8215514"],[2,"牛油果为什么富含油脂，基因组里有哪些线索？","202405/t20240509_7156312"],[2,"李树下种哪种药用植物，会影响果树吸收养分吗？","202609/t20260902_8276694"],[2,"带游客逛热带雨林，解说系统怎样从“看奇观”升级成“读懂生态关系”？","https://xtbg.cas.cn/2022/kpjy01/kpbd_1/202608/t20260831_8274126.html"],[2,"茶园上方留多少树荫、茶树种多密，会影响春茶的品质吗？","202507/t20250731_7899794"],[2,"落在菜叶上的微纳塑料会钻进蔬菜体内吗，对植物生理和食品安全有多大影响？","202411/t20241104_7417825"],[2,"干热河谷里，围栏封育和人工造林哪种更利于草本植物恢复？","202512/t20251211_8025740"],[2,"同属楝科，米仔兰和它的近亲为什么闻起来不一样？","202604/t20260409_8183397"],[2,"橡胶林里套种茶树或可可，落叶能给土壤送回多少养分？","202403/t20240327_7054379"],[1,"想让豆科牧草和作物的叶片与种子长得更大，分子设计育种该动哪个基因开关？","https://en.xtbg.ac.cn/rh/rp/202310/t20231024_1186242.html"],[1,"调控大豆叶片发育的基因，也能影响花的形成吗？","202502/t20250205_7524876"],[2,"橡胶林里保留林下植被，土壤能多留住碳和氮吗？","202310/t20231016_6902701"],[0,"蜜蜂指示蜜源方位的摇摆舞，是天生就会还是向同伴学来的？","202303/t20230310_6692609"],[0,"蜜蜂跳摇摆舞传递蜜源位置时，周围观众的多少会影响动作的精确度吗？","202603/t20260324_8168903"],[0,"猎蝽怎样利用蜂巢口的树脂当工具，把无刺蜂引过来捕食？","202505/t20250514_7652767"],[0,"面对大型食草动物的啃食，植物是先演化出密枝还是先长出尖刺？","202404/t20240408_7083341"],[0,"北半球不同高山上的寒带植物群落，是在同一时期兴起的吗？","202512/t20251220_8030592"],[0,"远隔重洋的安第斯山脉与横断山系，高山植物快速分化的规律相同吗？","202607/t20260728_8256133"],[0,"守护全球受威胁的物种，每个国家都需要按同样比例划出三成陆地吗？","202610/t20261008_8289866"],[0,"一场大旱过后，西南干热河谷的稀树灌草丛还会维持原有的碳水平衡吗？","202602/t20260204_8123829"],[0,"储存了全球近三成土壤碳的苔藓植物，为什么常被自然保护规划忽略？","202603/t20260311_8158330"],[0,"同一片热带雨林里的同种树木，为什么每棵树叶片合成的化学物质各不相同？","202504/t20250418_7604394"],[0,"如果用杀菌剂抑制土壤里的真菌，野生植物群落的多样性会发生什么变化？","202509/t20250910_7964845"],[0,"越靠近赤道的热带森林，树叶里的防御化学物质越丰富、虫食也越频繁吗？","202406/t20240627_7197992"],[0,"悬在雨林树冠上的三万多种附生维管植物，究竟有多缺氮？","202510/t20251015_7990450"],[0,"从树干基部到几十米高的树冠顶层，微气候的差异怎样决定附生苔藓的分布？","202210/t20221025_6539093"],[0,"为什么许多野生亚洲象更喜欢在自然保护区的边缘和外围活动？","202210/t20221028_6541364"],[0,"在密林上空飞行的红外无人机，怎样在不惊扰野生象群的前提下记录它们的行为？","202607/t20260708_8244164"],[0,"森林里鸟类帮植物传粉和传播种子这两张关系网，哪一张更受亲缘关系左右？","202510/t20251014_7988210"],[0,"面对本土胡蜂的围攻，引入的西方蜜蜂为什么比本土东方蜜蜂更容易崩溃？","202305/t20230509_6750989"],[0,"五千六百万年前那场剧烈的地球升温，曾让陆地碳库发生过怎样的动荡？","202606/t20260604_8215528"],[0,"地层里微小的古代花粉，能测算出青藏高原冈底斯山脉当年抬升了多高吗？","202608/t20260812_8260169"],[0,"泡在高盐海水里又遭遇干旱，海岸边的红树植物靠怎样的导管结构安全输水？","202604/t20260427_8191759"],[0,"极端干旱过去之后，东南亚哪类松树的年轮生长能更快恢复过来？","202607/t20260708_8244142"],[0,"相隔越远的两片森林，地下土壤真菌群落的差异和地上树种的差异遵循同一规律吗？","202408/t20240815_7273422"],[0,"原本偏爱碱性环境的磷酸酶基因，为什么在强酸性的森林土壤里也广泛存在？","202610/t20261019_8293391"],[0,"滇西北苍山的百年冷杉年轮里，藏着气候干暖化让高山林衰退的哪些证据？","202112/t20211216_6309453"],[1,"植物体内的生物钟，怎样感知昼夜节律来决定一粒种子何时萌发？","202508/t20250803_7900645"],[1,"植物应对环境压力的茉莉酸信号，为什么也会参与决定种子的大小？","202508/t20250803_7900647"],[1,"土壤里的铁元素忽多忽少，植物靠哪把分子开关精准控制根系的吸铁速度？","202606/t20260615_8228815"],[1,"植物在缺铁与铁过量之间切换时，体内的多组蛋白怎样协同稳住全局铁平衡？","202601/t20260119_8110540"],[1,"大豆的一片复叶，怎样在生长素信号引导下精准长出三枚小叶？","202604/t20260417_8187123"],[1,"番茄植株里的哪组蛋白搭档，在幕后同时调控着叶片和果实能长多大？","202505/t20250507_7642940"],[1,"既要大量蒸腾水分又要防止导管气栓堵塞，桑寄生怎样兼顾这两件矛盾的事？","202411/t20241114_7439828"],[1,"桑寄生叶片里的矿质养分含量，主要取决于它寄生在哪棵树上吗？","202301/t20230128_6602650"],[1,"远在青藏高原、日本列岛和北美的云杉，为什么在演化树上反而成了近亲？","202611/t20261110_8307589"],[1,"欧洲黑山喀斯特山地里一株身份成谜的野草，怎样被确认为唇形科的新属植物？","202503/t20250303_7545309"],[1,"紫苏和香薷所在的唇形科香薷族，八个近缘属之间的界限是怎样重新厘清的？","202511/t20251105_8006488"],[1,"东亚山地里外形极易混淆的几种硬叶栎树，怎样结合基因组与叶形划清物种边界？","202607/t20260706_8242392"],[1,"长在横断山高海拔草甸的特有植物，怎样调整株型和叶片来扛住高寒？","https://en.xtbg.ac.cn/rh/rp/202406/t20240617_1186353.html"],[1,"为什么传统分类里马鞭草科近三分之二的属，后来都被重新划归到了唇形科？","202603/t20260318_8161026"],[1,"有花植物崛起之后，经历了哪五个阶段才一步步主导今天的陆地生态系统？","202505/t20250531_7794822"],[1,"馆藏植物标本遇上机器学习，能帮分类学家认清频繁杂交的多倍体蔊菜吗？","202604/t20260409_8183486"],[1,"旱季来临时，高大的竹子怎样靠叶片上的泡状细胞快速卷叶来锁住水分？","202509/t20250904_7959968"],[1,"如今只原生于美国西海岸的北美红杉，三千多万年前为什么曾长在云南建水？","202601/t20260104_8094925"],[1,"与撒哈拉沙漠同纬度的东亚，是在什么时候突破干旱带孕育出常绿阔叶林的？","202502/t20250214_7527667"],[1,"东亚夏季风的一次次增强，在黄杞属树木的基因组里留下了怎样的适应印记？","202509/t20250926_7981165"],[1,"同样是豆科植物的复叶，为什么有的长出三片小叶、有的能长出五片？","202402/t20240207_6962809"],[1,"啄花鸟和绣眼鸟在不同树冠间觅食，会怎样塑造桑寄生植物的空间遗传格局？","202210/t20221009_6520699"],[1,"豆科植物的叶片昼开夜合，驱动叶枕像关节一样运动的基因网络是什么？","202204/t20220428_6440265"],[1,"豌豆叶片前端用来攀爬的卷须，是由哪些关键基因调控长出来的？","202404/t20240428_7138683"],[1,"两种共享传粉小蜂的近缘榕树，为什么在分布区的气候边缘地带更容易发生杂交？","202309/t20230908_6876736"],[2,"植物根系向土壤分泌的化合物，怎样筛选并留住对自身有益的功能微生物？","202411/t20241105_7422657"],[2,"健康的多花黄精根系，能招募哪类有益链霉菌来抵御棘手的根茎腐病？","202203/t20220310_6387555"],[2,"野生血桐属植物的种仁里，为什么能大量合成并积累有益大脑的神经酸？","202604/t20260407_8182543"],[0,"番茄缺钾时叶片光合效率下降，主要是受解剖结构还是基因调控的限制？","202603/t20260320_8167121"],[2,"水稻根系在缺铁环境中吸收铁元素时，体内哪把分子刹车能防止铁中毒？","202207/t20220713_6476897"],[0,"借用苔藓体内的光保护蛋白基因，能帮作物在忽明忽暗的光照和低温下增产吗？","202603/t20260323_8168642"],[2,"药食两用的传统傣药海南山姜里，藏着哪些具有抗炎活性的天然化合物？","202203/t20220325_6406952"],[2,"种植前用生石灰处理土穴，为什么能让油料作物星油藤的根腐病减半并大幅增产？","202601/t20260130_8121084"],[2,"同样长在地下，为什么油莎豆的块茎能攒下近三成油脂，近亲香附子却主要攒淀粉？","202408/t20240829_7327039"],[2,"靠杂交与多倍体育种，怎样把野生的玉叶金花和羊蹄甲培育成花大色艳的新优园艺品种？","https://xtbg.cas.cn/2022/xinwen/zhxw/202604/t20260402_8181005.html"],[2,"把种间杂交与基因技术结合起来，能同时提高木本油料植物麻风树的产量和抗病力吗？","202504/t20250410_7592470"],[2,"世居高原的人们常种的蔓菁，靠怎样的基因变异适应了青藏高原的高寒环境？","202601/t20260115_8108531"],[2,"不同地方种植的蔓菁开花早晚不一，是哪个基因的自然变异在拨动开花时钟？","202609/t20260917_8284355"],[2,"在动物体内调节睡眠节律的褪黑素，在植物体内怎样帮植株抵御干旱与盐碱胁迫？","202503/t20250323_7563481"],[2,"微量的铁锌氧化物纳米颗粒，怎样帮植物减轻土壤重金属镉带来的毒害？","202206/t20220628_6467498"],[2,"横跨中缅老三国的 414 种热带香料植物，在当地人的餐桌、药箱和茶杯里各有怎样的妙用？","https://www.biodiversity-science.net/CN/10.17520/biods.2025041"],[2,"红河干热河谷里新发现的攀援藤本，凭什么特征被确立为夹竹桃科新属「再富藤属」？","202609/t20260916_8283722"],[2,"植物基因组里大量不编码蛋白的长非编码 RNA，怎样靠新数据平台破解它们的表观调控密码？","https://en.xtbg.ac.cn/rh/rp/202512/t20251201_1186620.html"],[2,"在喀斯特山地的果树与药材间作园里，哪类稀有土壤细菌在帮作物活化磷养分？","202508/t20250821_7908619"],[2,"单一橡胶林逐步向近自然生态恢复时，土壤微生物怎样一步步帮土地找回肥力？","202512/t20251231_8094103"],[2,"雨季落进胶园土壤里的充沛雨水，怎样留存下来变成旱季树木可用的有效水？","202607/t20260701_8236623"],[2,"西双版纳旱季清晨弥漫的浓雾，能帮热带胶林提高水分利用效率吗？","202206/t20220614_6460708"],[2,"设计怎样的生态补偿机制，才能让胶农愿意把低效橡胶林逐步恢复成热带雨林？","202303/t20230314_6697148"],[2,"从小熟悉并依恋家乡的山水草木，会让青少年在长大后更主动地参与自然保护吗？","202601/t20260120_8111269"],[1,"面对切好的木料，怎样靠 1550 种贸易木材的 DNA 条形码库识别非法采伐树种？","https://en.xtbg.ac.cn/rh/rp/202111/t20211116_1185919.html"]];
  const REPORT_ADVISORS = {"t20251011_7986543":["杨洁"],"t20260716_8250663":["杨洁"],"t20251205_8022704":["宋清海","Palingamoorthy Gnanamoorthy"],"t20211217_6310369":["林华"],"t20231130_6938845":["陈占起"],"t20250312_1186485":["Akihiro Nakamura"],"t20250320_7561582":["白杨"],"t20241119_7442386":["范泽鑫"],"t20250616_7870162":["Gbadamassi Gouvide Olawole DOSSA","夏尚文"],"t20250226_7535454":["和雪莲"],"t20260623_8232111":["宋亮"],"t20260828_8266423":["陈春峰","刘文杰"],"t20250826_7915446":["白杨"],"t20251219_8030390":["范泽鑫"],"t20251103_8005384":["李树峰"],"t20220419_6431617":["陈占起","权锐昌"],"t20251208_8023721":["范泽鑫","张教林"],"t20250205_7524880":["王刚"],"t20240228_1186301":["白杨"],"t20260710_8246345":["章永江","张教林","张云冰"],"t20240516_1186338":["陈进"],"t20240702_7206399":["卢华正"],"t20230130_6602949":["章永江","张教林"],"t20220722_6489730":["李树峰"],"t20221121_6551662":["彭艳琼"],"t20220701_6470322":["陈进","王刚","文平"],"t20261127_8317264":["黄健"],"t20260323_8168301":["王刚"],"t20230428_6747562":["邵士成","罗艳"],"P020150213536434121567":["章永江"],"t20260416_8186542":["张教林","张云冰"],"t20230422_6742994":["庞志强","徐鹏"],"t20231020_6904344":["黄建峰","王波"],"t20260228_8146576":["金艳强","田波"],"t20260312_8158673":["郁文彬"],"t20230314_6697091":["宋亮"],"t20260318_8161053":["张教林","张云冰"],"t20260831_8274731":["黄健"],"t20230112_6598691":["孟宏虎"],"t20250620_7873050":["林华"],"t20220822_6502295":["孟宏虎"],"t20260105_8095758":["郁文彬"],"t20250321_7563120":["李苏"],"t20251028_7998644":["韩廷申","星耀武"],"t20240426_7133204":["郁文彬"],"t20250522_7790046":["李树峰"],"t20231013_6901985":["李苏"],"P020130521347711220900":["章永江"],"t20251222_8031339":["李捷","李朗"],"t20230517_6755677":["李朗"],"t20220715_6481459":["徐鹏"],"t20260831_8274730":["陈亚军","张树斌"],"t20240218_6963008":["陈进"],"t20260604_8215543":["宋亮"],"t20260402_8180869":["潘金晶","孙桂玲"],"t20240509_7156348":[],"t20251225_8032739":["纪开龙","梁岗"],"t20220713_6476910":["路承凯","梁岗"],"t20240724_7235243":["孔祥翔","杨永平","杨云强"],"t20240306_1186303":["刘长宁"],"t20260929_8287762":["万金鹏","徐鹏"],"t20260727_8255697":["潘金晶","孙桂玲"],"t20231226_6947593":["陈进"],"t20260604_8215514":["朱习爱"],"t20240509_7156312":["杨永平","杨云强"],"t20260902_8276694":["刘成刚"],"t20260831_8274126":["刘光裕"],"t20250731_7899794":["宋亮"],"t20241104_7417825":["杨洁","徐国瑞"],"t20251211_8025740":["金艳强"],"t20260409_8183397":["杨永平","杨云强"],"t20240327_7054379":["杨斌"],"t20231024_1186242":["陈江华"],"t20250205_7524876":["陈江华","贺亮亮"],"t20231016_6902701":["刘成刚"],"t20230310_6692609":["董诗浩"],"t20260324_8168903":["董诗浩"],"t20250514_7652767":["汪正威"],"t20240408_7083341":["Kyle Warwick Tomlinson"],"t20251220_8030592":["星耀武"],"t20260728_8256133":["星耀武"],"t20261008_8289866":["白杨","方舟"],"t20260204_8123829":["宋清海","Palingamoorthy Gnanamoorthy"],"t20260311_8158330":["尹相博"],"t20250418_7604394":["徐国瑞","杨洁"],"t20250910_7964845":["宋晓阳","杨洁"],"t20240627_7197992":["杨洁"],"t20251015_7990450":["李苏"],"t20221025_6539093":["宋亮"],"t20221028_6541364":["Jose Ahimsa Campos Arceiz"],"t20260708_8244164":["罗康","Jose Ahimsa Campos Arceiz"],"t20251014_7988210":["和雪莲","林露湘"],"t20230509_6750989":["董诗浩"],"t20260604_8215528":["李树峰","Kenji IZUMI"],"t20260812_8260169":["李树峰"],"t20260427_8191759":["陈亚军"],"t20260708_8244142":["范泽鑫"],"t20240815_7273422":["胡跃华"],"t20261019_8293391":["Sandhya Mishra"],"t20211216_6309453":["范泽鑫"],"t20250803_7900645":["韩笑"],"t20250803_7900647":["韩笑"],"t20260615_8228815":["蔡月荣","梁岗"],"t20260119_8110540":["梁岗"],"t20260417_8187123":["陈江华","贺亮亮"],"t20250507_7642940":["陈江华","杨丽玲"],"t20241114_7439828":["章永江","张教林","张云冰"],"t20230128_6602650":["张教林","张云冰"],"t20261110_8307589":["孙永帅"],"t20250303_7545309":["李波"],"t20251105_8006488":["李波"],"t20260706_8242392":["黄健"],"t20240617_1186353":["星耀武","韩廷申"],"t20260318_8161026":["李波"],"t20250531_7794822":["星耀武"],"t20260409_8183486":["韩廷申","星耀武"],"t20250904_7959968":["陈亚军","ARITSARA AMY NY AINA"],"t20260104_8094925":["李树峰"],"t20250214_7527667":["星耀武"],"t20250926_7981165":["孟宏虎","李捷"],"t20240207_6962809":["陈江华","贺亮亮"],"t20221009_6520699":["张玲"],"t20220428_6440265":["陈江华","刘长宁"],"t20240428_7138683":["贺亮亮"],"t20230908_6876736":["黄建峰","彭艳琼"],"t20241105_7422657":["庞志强","徐鹏"],"t20220310_6387555":["刘贵周","徐鹏"],"t20260407_8182543":["田波"],"t20260320_8167121":["黄伟"],"t20220713_6476897":["梁岗"],"t20260323_8168642":["黄伟"],"t20220325_6406952":["纪开龙"],"t20260130_8121084":["付乾堂","刘长安"],"t20240829_7327039":["唐明勇"],"t20260402_8181005":["吴福川"],"t20250410_7592470":["唐明勇"],"t20260115_8108531":["孔祥翔","杨永平","杨云强","郑艳"],"t20260917_8284355":["孔祥翔","杨永平","郑艳"],"t20250323_7563481":["陈奇"],"t20220628_6467498":["万金鹏"],"biods.2025041":["李仁"],"t20260916_8283722":["申健勇"],"t20251201_1186620":["刘长宁"],"t20250821_7908619":["刘成刚"],"t20251231_8094103":["陈春峰","刘文杰"],"t20260701_8236623":["蒋小金"],"t20220614_6460708":["宋清海","Palingamoorthy Gnanamoorthy"],"t20230314_6697148":["宋亮"],"t20260120_8111269":["陈进"],"t20211116_1185919":["李捷"]};

  const isXTBGHost = /(?:^|\.)xtbg\.(?:ac|cas)\.cn$/i.test(location.hostname);
  const DEFAULT_ORIGIN = 'https://xtbg.cas.cn';
  const reportUrlRe = /^(?:https:\/\/(?:www\.)?xtbg\.(?:ac|cas)\.cn)?(\/2022\/(?:kxyj01\/kydt_1|kpjy01\/kpbd_1|xinwen\/zhxw)\/\d{6}\/t\d{8}_\d+\.html)$/;
  const enReportUrlRe = /^https:\/\/(?:en\.xtbg\.ac\.cn|english\.xtbg\.cas\.cn)(\/rh\/rp\/\d{6}\/t\d{8}_\d+\.html)$/;
  const pdfReportUrlRe = /^(?:https:\/\/(?:www\.)?xtbg\.(?:ac|cas)\.cn)?(\/sourcedb\/zw\/lw\/\d{6}\/P\d+\.pdf)$/i;
  const journalReportUrlRe = /^https:\/\/www\.biodiversity-science\.net(\/CN\/10\.17520\/biods\.\d+)$/i;

  function clean(value) {
    return String(value || '').replace(/[\s\u200b-\u200d\ufeff]+/g, ' ').trim();
  }

  function normalizeSource(rawUrl) {
    const cleaned = clean(rawUrl);
    const m = reportUrlRe.exec(cleaned);
    if (m) {
      const path = m[1];
      // 园网线上生产域（xtbg.cas.cn / xtbg.ac.cn）统一转为同源根相对路径，消除跨域并启用同源 404 预检；
      // 本地预览或离线环境保留完整外链，点击直接打开园方报道。
      return {
        path,
        href: isXTBGHost ? path : (DEFAULT_ORIGIN + path),
      };
    }
    const em = enReportUrlRe.exec(cleaned);
    if (em) {
      return {
        path: em[1],
        href: 'https://en.xtbg.ac.cn' + em[1],
      };
    }
    const pm = pdfReportUrlRe.exec(cleaned);
    if (pm) {
      return {
        path: pm[1],
        href: isXTBGHost ? pm[1] : (DEFAULT_ORIGIN + pm[1]),
      };
    }
    const jm = journalReportUrlRe.exec(cleaned);
    if (jm) {
      return {
        path: jm[1],
        href: 'https://www.biodiversity-science.net' + jm[1],
      };
    }
    return null;
  }

  const recentKey = 'xtbg:research-questions:recent:v1';
  const cooldownKey = 'xtbg:research-questions:cooldown:v1';
  const currentKey = 'xtbg:research-questions:current:v1';
  const brokenKey = 'xtbg:research-questions:broken:v1';
  const featureKey = 'xtbg:research-questions:feature:v1';
  const photoRecentKey = 'xtbg:research-questions:photo-recent:v1';
  const photoCurrentKey = 'xtbg:research-questions:photo-current:v1';
  const COOLDOWN_ROUNDS = 4;
  const restRows = Array.from(section.querySelectorAll('[data-rest-subject]'));
  // 植物学花冠对称映射：生态学 3 瓣 / 植物学 5 瓣 / 生物与医药 4 瓣（平时静止 0 CPU，点击换一组 520ms 弧长连续形变）
  const SUBJECT_PETALS = [3, 5, 4];
  let roseMark = null;
  const drawerKicker = section.querySelector('.research-drawer-kicker');
  if (drawerKicker && drawerKicker.parentNode && window.XTBGRoseMark) {
    const topBar = document.createElement('div');
    topBar.className = 'research-drawer-top';
    drawerKicker.parentNode.insertBefore(topBar, drawerKicker);
    topBar.appendChild(drawerKicker);
    const canvas = document.createElement('canvas');
    canvas.className = 'research-rose-mark';
    canvas.setAttribute('aria-hidden', 'true');
    topBar.appendChild(canvas);
    roseMark = window.XTBGRoseMark.create(canvas, {
      size: 36,
      bg: '#00783c',
      ink: '#e2c675',
      petals: SUBJECT_PETALS[0],
      mode: 'idle',
      idleTone: 0.44,
    });
  }

  let featureIdx = 0;
  try {
    const savedF = Number(sessionStorage.getItem(featureKey));
    if (Number.isInteger(savedF) && savedF >= 0 && savedF < cards.length) featureIdx = savedF;
    else featureIdx = Math.floor(Math.random() * cards.length);
  } catch (_) {
    featureIdx = Math.floor(Math.random() * cards.length);
  }
  function applyFeature(idx, animateMark) {
    featureIdx = ((idx % cards.length) + cards.length) % cards.length;
    cards.forEach((c, i) => c.classList.toggle('is-feature', i === featureIdx));
    const activeSubj = cards[featureIdx] ? cards[featureIdx].dataset.researchSubject : '';
    restRows.forEach(r => r.classList.toggle('is-active-subject', r.dataset.restSubject === activeSubj));
    if (roseMark) {
      roseMark.setPetals(SUBJECT_PETALS[featureIdx] || 3, { animate: Boolean(animateMark), pulse: Boolean(animateMark) });
    }
    save(featureKey, featureIdx);
  }

  let recentBySubject = {};
  let cooldownHistory = []; // 最近 COOLDOWN_ROUNDS 组的 { photos: string[], advisors: string[] }
  let currentBySubject = {};
  let brokenPaths = [];
  let photoRecentBySubject = {};
  let photoCurrentBySubject = {};

  function readPersistent(key) {
    for (const storeName of ['localStorage', 'sessionStorage']) {
      try {
        const raw = window[storeName] && window[storeName].getItem(key);
        if (raw) return JSON.parse(raw);
      } catch (_) {}
    }
    return null;
  }

  function savePersistent(key, value) {
    const raw = JSON.stringify(value);
    try {
      localStorage.setItem(key, raw);
      if (localStorage.getItem(key) === raw) return;
    } catch (_) {}
    try { sessionStorage.setItem(key, raw); } catch (_) {}
  }

  // 跨访问记忆（已看题池 + 跨轮次防撞脸冷却）优先存 localStorage，关掉重开接着推新题
  const storedRecent = readPersistent(recentKey);
  if (storedRecent && typeof storedRecent === 'object' && !Array.isArray(storedRecent)) {
    recentBySubject = storedRecent;
  }
  const storedCooldown = readPersistent(cooldownKey);
  if (Array.isArray(storedCooldown)) {
    cooldownHistory = storedCooldown
      .filter(r => r && Array.isArray(r.photos) && Array.isArray(r.advisors))
      .slice(-COOLDOWN_ROUNDS);
  }

  for (const [key, assign, isArr] of [
    [currentKey, v => { currentBySubject = v; }, false],
    [brokenKey, v => { brokenPaths = v; }, true],
    [photoRecentKey, v => { photoRecentBySubject = v; }, false],
    [photoCurrentKey, v => { photoCurrentBySubject = v; }, false],
  ]) {
    try {
      const stored = JSON.parse(sessionStorage.getItem(key));
      if (isArr ? Array.isArray(stored) : (stored && typeof stored === 'object' && !Array.isArray(stored))) assign(stored);
    } catch (_) {}
  }
  const brokenSet = new Set(brokenPaths);

  function save(key, value) {
    if (key === recentKey || key === cooldownKey) {
      savePersistent(key, value);
      return;
    }
    try { sessionStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
  }

  function flattenCooldown(historyArr) {
    const photos = new Set();
    const advisors = new Set();
    for (const r of (historyArr || []).slice(-COOLDOWN_ROUNDS)) {
      for (const pk of (r.photos || [])) photos.add(pk);
      for (const adv of (r.advisors || [])) advisors.add(adv);
    }
    return { photos, advisors };
  }

  function pushCooldown(historyArr, usedPhotoKeys, usedAdvisors) {
    const specificPhotos = Array.from(usedPhotoKeys).filter(pk => pk && !pk.startsWith('ambient:'));
    const next = historyArr.concat([{ photos: specificPhotos, advisors: Array.from(usedAdvisors) }]);
    return next.slice(-COOLDOWN_ROUNDS);
  }

  const pool = new Map(cards.map(card => [card.dataset.researchSubject, []]));
  const seenPaths = new Set();
  const seenQuestions = new Set();

  function addEntry(subject, questionRaw, urlRaw, advisorsRaw, photoRaw) {
    if (!pool.has(subject)) return false;
    const question = clean(questionRaw).replace(/\s*\?\s*$/, '？');
    const src = normalizeSource(urlRaw);
    if (!question.endsWith('？') || !src) return false;
    if (brokenSet.has(src.path) || seenPaths.has(src.path) || seenQuestions.has(question)) return false;
    seenPaths.add(src.path);
    seenQuestions.add(question);
    const advisors = clean(advisorsRaw || '')
      ? clean(advisorsRaw).split(/[、,，;/；·]+/).map(s => s.trim()).filter(Boolean)
      : null;
    const rawPhoto = clean(photoRaw || '');
    const customPhoto = rawPhoto && /^(?:https?:\/\/|\/|image\/)/i.test(rawPhoto)
      ? { src: rawPhoto, w: 1200, h: 800, pos: 'center 48%', direct: /^(?:https?:\/\/|\/)/i.test(rawPhoto) }
      : null;
    pool.get(subject).push({ question, source: src.href, path: src.path, advisors, customPhoto });
    return true;
  }

  if (bank) {
    for (const row of (bank.content || bank).querySelectorAll('tr')) {
      const cells = Array.from(row.querySelectorAll('td'));
      if (cells.length < 3) continue;
      const advCell = cells[3] ? cells[3].textContent : '';
      let photoCell = '';
      if (cells[4]) {
        const img = cells[4].querySelector('img[src]');
        photoCell = img ? (img.getAttribute('src') || '') : cells[4].textContent;
      }
      addEntry(clean(cells[0].textContent), cells[1].textContent, cells[2].textContent, advCell, photoCell);
    }
  }

  // 双轨兜底与显式撤稿区分：
  // 若模板显式声明 data-bank-mode="explicit"（后台主动维护或清空），严格尊重后台稿件意图，不静默复活已撤旧题；
  // 否则仅在未配置或某专业为空时按专业补入权威 150 题底库。
  const isExplicitBank = Boolean(bank && bank.dataset && bank.dataset.bankMode === 'explicit');
  const emptySubjects = new Set(Array.from(pool.entries()).filter(([, arr]) => arr.length === 0).map(([k]) => k));
  if (!isExplicitBank && emptySubjects.size > 0) {
    const REPORT_PREFIX = '/2022/kxyj01/kydt_1/';
    for (const [subjIdx, question, slug] of DEFAULT_BANK) {
      const subject = SUBJECTS[subjIdx];
      if (!emptySubjects.has(subject)) continue;
      addEntry(subject, question, /^https?:\/\//i.test(slug) ? slug : (REPORT_PREFIX + slug + '.' + 'html'));
    }
  }

  if (total) total.textContent = String([...pool.values()].reduce((sum, items) => sum + items.length, 0));

  function getAdvisorRosterBase() {
    if (typeof window.XTBGResolveSitePath === 'function') {
      return window.XTBGResolveSitePath('yjs_dsdw.html');
    }
    const siteRoot = document.body && document.body.dataset ? document.body.dataset.siteRoot : '';
    return siteRoot ? (siteRoot.replace(/\/+$/, '') + '/dsdw/') : 'yjs_dsdw.html';
  }

  function getChoiceDocKey(choice) {
    return String(choice && choice.path || '').split('/').pop().replace(/\.(?:html|pdf)$/i, '');
  }

  function getChoiceAdvisors(choice) {
    if (choice && choice.advisors && choice.advisors.length) return choice.advisors;
    return REPORT_ADVISORS[getChoiceDocKey(choice)] || [];
  }

  function getChoicePhotoKey(subject, choice) {
    if (choice && choice.customPhoto && choice.customPhoto.src) return 'custom:' + choice.customPhoto.src;
    const egg = matchKeywordEgg(choice.question, choice.path);
    if (egg && egg.photo && egg.photo.src) return egg.photo.src;
    return 'ambient:' + subject;
  }

  function pickNonCollidingChoice(subject, options, usedPhotoKeys, usedAdvisors, cooldown) {
    if (!options || !options.length) return null;
    const coolPhotos = cooldown ? cooldown.photos : new Set();
    const coolAdvisors = cooldown ? cooldown.advisors : new Set();
    const isFreshPhoto = opt => {
      const pk = getChoicePhotoKey(subject, opt);
      return pk.startsWith('ambient:') || !coolPhotos.has(pk);
    };
    const isFreshAdvisor = opt => {
      const advs = getChoiceAdvisors(opt);
      return !advs.length || advs.every(a => !usedAdvisors.has(a) && !coolAdvisors.has(a));
    };
    const isDiffScreenAdvisor = opt => {
      const advs = getChoiceAdvisors(opt);
      return !advs.length || advs.every(a => !usedAdvisors.has(a));
    };

    // L1（硬约束）：同屏 3 卡绝不共用同一底图
    const l1 = options.filter(opt => !usedPhotoKeys.has(getChoicePhotoKey(subject, opt)));
    const s1 = l1.length ? l1 : options;
    // L2（跨轮视觉冷却）：避开最近 4 组刚用过的同一张物种/实景底图
    const l2 = s1.filter(isFreshPhoto);
    const s2 = l2.length ? l2 : s1;
    // L3（跨轮导师冷却 + 同屏不同导师）：把高频导师均匀打散到 50 轮里
    const l3 = s2.filter(isFreshAdvisor);
    if (l3.length) return l3[Math.floor(Math.random() * l3.length)];
    // L4（兜底）：至少满足同屏不同导师
    const l4 = s2.filter(isDiffScreenAdvisor);
    const finalPool = l4.length ? l4 : s2;
    return finalPool[Math.floor(Math.random() * finalPool.length)];
  }

  function renderQuestion(card, choice) {
    const link = card.querySelector('.research-question-link');
    link.href = choice.source;
    link.dataset.researchPath = choice.path;
    card.dataset.researchQuestion = choice.question;
    if (choice.customPhoto) card._customPhoto = choice.customPhoto;
    else delete card._customPhoto;

    const oldNotice = card.querySelector('.research-tile-notice');
    if (oldNotice) oldNotice.remove();

    const isPdf = /\.pdf$/i.test(choice.source || '');
    const isEn = /en\.xtbg\.ac\.cn/i.test(choice.source || '');
    const isJournal = /biodiversity-science\.net/i.test(choice.source || '');
    const readText = isPdf ? '阅读论文 PDF' : (isEn ? '阅读英文报道' : (isJournal ? '阅读论文原文' : '阅读这项研究'));
    const readEl = card.querySelector('.research-read');
    if (readEl) {
      const arrow = readEl.querySelector('.research-read-arrow');
      readEl.textContent = readText + ' ';
      if (arrow) readEl.appendChild(arrow);
      else {
        const sp = document.createElement('span');
        sp.className = 'research-read-arrow';
        sp.setAttribute('aria-hidden', 'true');
        sp.textContent = '↗';
        readEl.appendChild(sp);
      }
    }
    link.setAttribute('aria-label', choice.question + '，' + readText);
    const text = document.createElement('span');
    text.className = 'research-question-text';
    for (const phrase of choice.question.split(/(?<=，)/)) {
      const part = document.createElement('span');
      if (typeof window.XTBGAppendSemanticText === 'function') {
        window.XTBGAppendSemanticText(part, phrase);
      } else {
        part.textContent = phrase;
      }
      text.append(part);
    }
    card.querySelector('.research-question').replaceChildren(text);
    card.classList.add('has-research-question');

    const ADVISOR_DISPLAY = {"Kyle Warwick Tomlinson":"Kyle Tomlinson","Jose Ahimsa Campos Arceiz":"Ahimsa Campos-Arceiz","Akihiro Nakamura":"Akihiro Nakamura","Gbadamassi Gouvide Olawole DOSSA":"Gbadamassi G.O. Dossa","Palingamoorthy Gnanamoorthy":"Palingamoorthy Gnanamoorthy","Kenji IZUMI":"Kenji Izumi","Sandhya Mishra":"Sandhya Mishra","ARITSARA AMY NY AINA":"Amy Ny Aina Aritsara","Masatoshi KATABUCHI":"Masatoshi Katabuchi","Nadine Brigitte Ruppert":"Nadine Ruppert","Ashutosh Kumar Singh":"Ashutosh Kumar Singh","Charles Cannon":"Charles Cannon","Christos Mammides":"Christos Mammides"};
    const oldAdv = card.querySelector('.research-advisor-link');
    if (oldAdv) oldAdv.remove();
    card.classList.remove('has-long-advisor');
    const docKey = getChoiceDocKey(choice);
    const advs = getChoiceAdvisors(choice);
    if (advs && advs.length) {
      const advLink = document.createElement('a');
      advLink.className = 'research-advisor-link';
      const displayAll = advs.map(n => ADVISOR_DISPLAY[n] || n);
      const shownNames = displayAll.slice(0, 2);
      let label = shownNames.join(' · ') + (displayAll.length > 2 ? ' 等' : '');
      if (displayAll.length > 1 && label.length > 18) label = displayAll[0] + ' 等';
      if (label.length > 18) card.classList.add('has-long-advisor');
      advLink.textContent = '导师 · ' + label + ' →';
      advLink.setAttribute('aria-label', `查看相关导师（${displayAll.length} 位）：${displayAll.join('、')}`);
      // 使用稳定来源键 ?report=<docKey> 直达导师名录上下文卡，告别脆弱题面片段匹配与同名串案
      advLink.href = docKey
        ? (getAdvisorRosterBase() + '?report=' + encodeURIComponent(docKey) + '#advisor-results')
        : (getAdvisorRosterBase() + '?name=' + encodeURIComponent(displayAll.join('、')) + '#advisor-results');
      card.appendChild(advLink);
    }
  }

  function enter(restore) {
    const previousHistory = history.state && typeof history.state === 'object' ? history.state.researchQuestions : null;
    const restored = restore ? Object.assign({}, currentBySubject, previousHistory && typeof previousHistory === 'object' ? previousHistory : {}) : {};
    const selected = {};
    const usedPhotoKeys = new Set();
    const usedAdvisors = new Set();
    const cool = flattenCooldown(cooldownHistory);
    let changed = 0;

    for (const card of cards) {
      const subject = card.dataset.researchSubject;
      const items = pool.get(subject);
      if (!items || !items.length) continue;
      const allowed = new Set(items.map(item => item.path));
      let recent = Array.isArray(recentBySubject[subject]) ? recentBySubject[subject].filter(p => allowed.has(p)) : [];
      const previous = items.find(item => item.path === restored[subject] || item.source === restored[subject]);
      let choice = previous;
      if (!choice) {
        let options = items.filter(item => !recent.includes(item.path));
        if (!options.length) {
          options = items.length === 1 ? items : items.filter(item => item.path !== recent[recent.length - 1]);
          recent = [];
        }
        choice = pickNonCollidingChoice(subject, options, usedPhotoKeys, usedAdvisors, cool);
      }
      if (!choice) continue;
      usedPhotoKeys.add(getChoicePhotoKey(subject, choice));
      getChoiceAdvisors(choice).forEach(a => usedAdvisors.add(a));
      selected[subject] = choice.path;
      renderQuestion(card, choice);
      if (!previous) {
        recentBySubject[subject] = [...recent, choice.path];
        changed++;
      } else if (choice.path !== restored[subject]) {
        changed++;
      }
    }

    currentBySubject = selected;
    if (changed) {
      cooldownHistory = pushCooldown(cooldownHistory, usedPhotoKeys, usedAdvisors);
      save(cooldownKey, cooldownHistory);
    }
    save(recentKey, recentBySubject);
    save(currentKey, selected);
    if (changed) {
      try {
        const state = history.state && typeof history.state === 'object' ? history.state : {};
        history.replaceState(Object.assign({}, state, { researchQuestions: selected }), '');
      } catch (_) {}
    }
    return changed;
  }

  // 同源 404/410 预检（A3）：仅明确确认 404/410 时原地温和提示“原文暂时打不开”，绝不粗暴跳回首页，也不让超时额外拦截正常跳转
  let checkingLink = false;
  for (const card of cards) {
    const link = card.querySelector('.research-question-link');
    if (!link) continue;
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const rawHref = link.getAttribute('href');
      if (!rawHref) return;
      if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
      let targetUrl;
      try { targetUrl = new URL(rawHref, location.href); } catch (_) { return; }
      if (targetUrl.origin !== location.origin) return;

      event.preventDefault();
      if (checkingLink) return;
      checkingLink = true;

      const wantBlank = link.target === '_blank';
      let pendingWin = null;
      if (wantBlank) {
        try {
          pendingWin = window.open('about:blank', '_blank');
          if (pendingWin) {
            try { pendingWin.opener = null; } catch (_) {}
          }
        } catch (_) {
          pendingWin = null;
        }
      }

      const navigateTo = href => {
        checkingLink = false;
        if (pendingWin && !pendingWin.closed) {
          try { pendingWin.location.replace(href); return; } catch (_) {}
        }
        location.assign(href);
      };

      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 500) : null;

      fetch(targetUrl.href, { method: 'HEAD', cache: 'no-store', credentials: 'same-origin', signal: controller ? controller.signal : undefined })
        .then(res => {
          if (timer) clearTimeout(timer);
          if (res.status === 404 || res.status === 410) {
            checkingLink = false;
            if (pendingWin && !pendingWin.closed) { try { pendingWin.close(); } catch (_) {} }
            const badPath = link.dataset.researchPath || targetUrl.pathname;
            brokenSet.add(badPath);
            save(brokenKey, Array.from(brokenSet));
            let notice = card.querySelector('.research-tile-notice');
            if (!notice) {
              notice = document.createElement('div');
              notice.className = 'research-tile-notice';
              notice.setAttribute('role', 'status');
              card.querySelector('.research-tile-copy')?.appendChild(notice);
            }
            notice.textContent = '原文暂时打不开，可查看相关导师或点「换一组」看其他研究问题。';
            return;
          }
          navigateTo(targetUrl.href);
        })
        .catch(() => {
          if (timer) clearTimeout(timer);
          navigateTo(targetUrl.href);
        });
    });
  }

  // C2 零竞态独立图像所有权模型：
  // 1) preloadedPool 仅存放未挂载的预解码 <img>，消费时立即移交所有权（take & delete），彻底消除跨卡共享节点导致的清理误删竞态；
  // 2) 退场清理回调只移除自己创建的 leavingBg 节点且绝不误触新代次节点；
  // 3) 首次打开先让首图 #heroMainImg 到达，再拉当前 3 张真实题图，省流模式下禁止后台偷跑未来组图片。
  let photoSwapSeq = 0;
  const preloadedPool = new Map(); // url -> standalone unmounted HTMLImageElement (single ownership)
  const inflightPhotoMap = new Map(); // url -> Promise<HTMLImageElement | null>
  const MAX_PRELOAD_POOL = 24;

  function resolvePhotoUrl(photo) {
    return photo.direct ? photo.src : (assetPrefix + photo.src);
  }

  function isSaveDataOrSlowNet() {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (!conn) return false;
    return Boolean(conn.saveData || conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g');
  }

  function stashPreloaded(url, imgEl) {
    if (imgEl.isConnected) return;
    if (preloadedPool.size >= MAX_PRELOAD_POOL && !preloadedPool.has(url)) {
      const oldest = preloadedPool.keys().next().value;
      if (oldest) preloadedPool.delete(oldest);
    }
    preloadedPool.set(url, imgEl);
  }

  function takePreloaded(url) {
    const img = preloadedPool.get(url);
    if (img) {
      preloadedPool.delete(url);
      if (!img.isConnected && img.complete && img.naturalWidth > 0) return img;
    }
    return null;
  }

  function loadStandaloneImage(url, lowPriority) {
    const existing = takePreloaded(url);
    if (existing) return Promise.resolve(existing);
    return new Promise(resolve => {
      const img = new Image();
      img.decoding = 'async';
      if (lowPriority) {
        try { img.fetchPriority = 'low'; } catch (_) {}
      }
      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {}).finally(() => resolve(img));
        } else {
          resolve(img);
        }
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  function preloadPhoto(photo) {
    if (!photo || !photo.src) return Promise.resolve(null);
    const url = resolvePhotoUrl(photo);
    if (preloadedPool.has(url)) return Promise.resolve(preloadedPool.get(url));
    if (inflightPhotoMap.has(url)) return inflightPhotoMap.get(url);
    const p = loadStandaloneImage(url, true).then(img => {
      inflightPhotoMap.delete(url);
      if (img && !img.isConnected) stashPreloaded(url, img);
      return img;
    });
    inflightPhotoMap.set(url, p);
    return p;
  }

  function swapTilePhoto(card, photo, animate) {
    const curBg = card.querySelector('.research-tile-bg:not(.is-photo-leaving)');
    if (!curBg || !photo) return Promise.resolve(true);
    if (curBg.dataset.photoSrc === photo.src && curBg.complete && curBg.naturalWidth > 0) {
      card.classList.remove('is-photo-loading');
      return Promise.resolve(true);
    }
    const targetUrl = resolvePhotoUrl(photo);
    const token = String(++photoSwapSeq);
    card.dataset.swapToken = token;

    const commitOwnedImg = ownedImg => {
      if (card.dataset.swapToken !== token) return false;
      const activeBg = card.querySelector('.research-tile-bg:not(.is-photo-leaving)');
      if (!activeBg) return false;
      // 若此时该节点恰好已在别处挂载（极罕见竞态），创建安全隔离节点，绝对保持每卡独占
      const nextNode = ownedImg.isConnected ? ownedImg.cloneNode(false) : ownedImg;
      nextNode.className = 'research-tile-bg' + (animate ? ' is-photo-entering' : '');
      nextNode.alt = '';
      nextNode.setAttribute('aria-hidden', 'true');
      nextNode.width = photo.w;
      nextNode.height = photo.h;
      nextNode.style.objectPosition = photo.pos;
      nextNode.dataset.photoSrc = photo.src;
      nextNode.dataset.ownerToken = token;

      // 立即移除所有更老的退场残留，保证单卡最多 1 底层 + 1 新层
      card.querySelectorAll('.research-tile-bg.is-photo-leaving').forEach(el => {
        if (el !== activeBg && el !== nextNode) el.remove();
      });

      if (animate && activeBg !== nextNode) {
        const leavingBg = activeBg;
        leavingBg.classList.remove('is-photo-entering');
        leavingBg.classList.add('is-photo-leaving');
        leavingBg.after(nextNode);
        let done = false;
        const cleanupLeaving = () => {
          if (done) return;
          done = true;
          // 只删除自己拥有的 leavingBg，且绝不触碰任何非退场节点
          if (leavingBg.classList.contains('is-photo-leaving') && leavingBg.parentNode === card) {
            leavingBg.remove();
          }
          if (nextNode.dataset.ownerToken === card.dataset.swapToken) {
            nextNode.classList.remove('is-photo-entering');
          }
        };
        nextNode.addEventListener('animationend', cleanupLeaving, { once: true });
        setTimeout(cleanupLeaving, 340);
      } else {
        activeBg.replaceWith(nextNode);
      }
      card.classList.remove('is-photo-loading');
      return true;
    };

    const instantImg = takePreloaded(targetUrl);
    if (instantImg) {
      commitOwnedImg(instantImg);
      return Promise.resolve(true);
    }

    if (animate) card.classList.add('is-photo-loading');
    const pending = inflightPhotoMap.has(targetUrl)
      ? inflightPhotoMap.get(targetUrl).then(img => {
          // 若是从预加载 inflight 借用，立即收回唯一所有权，避免留给下一卡复用
          if (preloadedPool.get(targetUrl) === img) preloadedPool.delete(targetUrl);
          return img;
        })
      : loadStandaloneImage(targetUrl, false);

    return pending.then(img => {
      if (card.dataset.swapToken !== token) return false;
      if (img) {
        return commitOwnedImg(img);
      }
      card.classList.remove('is-photo-loading');
      const subj = card.dataset.researchSubject;
      const fallback = PHOTO_POOL[subj] && PHOTO_POOL[subj][0];
      if (fallback && fallback.src !== photo.src) {
        return swapTilePhoto(card, fallback, false);
      }
      return false;
    });
  }

  function resolveChoicePhoto(subject, choice, mode, photoRecentState, photoCurrentState) {
    const photos = PHOTO_POOL[subject];
    if (!photos || !photos.length) return null;
    if (choice.customPhoto) {
      const keepIdx = Number.isInteger(photoCurrentState[subject]) ? photoCurrentState[subject] : 0;
      return { photo: choice.customPhoto, mode: 'custom', idx: keepIdx, recent: photoRecentState[subject] || [] };
    }
    const egg = matchKeywordEgg(choice.question, choice.path);
    if (egg) {
      const keepIdx = Number.isInteger(photoCurrentState[subject]) ? photoCurrentState[subject] : 0;
      return { photo: egg.photo, mode: 'egg:' + egg.key, idx: keepIdx, recent: photoRecentState[subject] || [] };
    }
    let recent = Array.isArray(photoRecentState[subject])
      ? photoRecentState[subject].filter(i => Number.isInteger(i) && i >= 0 && i < photos.length)
      : [];
    let idx = 0;
    if (mode === 'restore') {
      const saved = photoCurrentState[subject];
      if (Number.isInteger(saved) && saved >= 0 && saved < photos.length) idx = saved;
      if (!recent.length) recent = [idx];
    } else if (mode === 'initial') {
      idx = 0;
      recent = [0];
    } else {
      const currentIdx = Number.isInteger(photoCurrentState[subject]) ? photoCurrentState[subject] : 0;
      if (!recent.includes(currentIdx)) recent.push(currentIdx);
      let options = photos.map((_, i) => i).filter(i => !recent.includes(i));
      if (!options.length) {
        options = photos.length === 1 ? [0] : photos.map((_, i) => i).filter(i => i !== currentIdx);
        recent = [];
      }
      idx = options[Math.floor(Math.random() * options.length)];
      recent.push(idx);
    }
    return { photo: photos[idx], mode: 'ambient', idx, recent };
  }

  function updatePhotos(mode) {
    const nextCurrent = {};
    const tasks = [];
    for (const card of cards) {
      const subject = card.dataset.researchSubject;
      const qLink = card.querySelector('.research-question-link');
      const choiceLike = {
        question: card.dataset.researchQuestion,
        path: qLink ? qLink.dataset.researchPath : '',
        customPhoto: card._customPhoto || null,
      };
      const resolved = resolveChoicePhoto(subject, choiceLike, mode, photoRecentBySubject, photoCurrentBySubject);
      if (!resolved) continue;
      card.dataset.photoMode = resolved.mode;
      nextCurrent[subject] = resolved.idx;
      photoRecentBySubject[subject] = resolved.recent;
      tasks.push(swapTilePhoto(card, resolved.photo, mode === 'rotate'));
    }
    photoCurrentBySubject = nextCurrent;
    save(photoRecentKey, photoRecentBySubject);
    save(photoCurrentKey, photoCurrentBySubject);
    return Promise.all(tasks);
  }

  // C2 拆分「预生题组数据」与「按需预取未来图片」：
  // 1) 首屏只抽数据、绝不抢首图带宽；
  // 2) 省流模式只预生题组数据、严禁预取未来图片（用户点击后才立即拉取当前可见图）；
  // 3) 正常网络在首图与当前 3 张题图均就绪后，或指针靠近「换一组」按钮时，才低优预热紧接着的 1 组图片。
  const prefetchedRounds = [];
  const PREFETCH_DATA_DEPTH = 2;

  function buildFutureRound(simRecent, simPhotoRecent, simPhotoCurrent, simCooldownRef) {
    const round = [];
    const usedPhotoKeys = new Set();
    const usedAdvisors = new Set();
    const cool = flattenCooldown(simCooldownRef.list);
    for (const card of cards) {
      const subject = card.dataset.researchSubject;
      const items = pool.get(subject);
      if (!items || !items.length) continue;
      const allowed = new Set(items.map(item => item.path));
      let recent = Array.isArray(simRecent[subject]) ? simRecent[subject].filter(p => allowed.has(p)) : [];
      let options = items.filter(item => !recent.includes(item.path));
      if (!options.length) {
        options = items.length === 1 ? items : items.filter(item => item.path !== recent[recent.length - 1]);
        recent = [];
      }
      const choice = pickNonCollidingChoice(subject, options, usedPhotoKeys, usedAdvisors, cool);
      if (!choice) continue;
      usedPhotoKeys.add(getChoicePhotoKey(subject, choice));
      getChoiceAdvisors(choice).forEach(a => usedAdvisors.add(a));
      simRecent[subject] = [...recent, choice.path];
      const resolved = resolveChoicePhoto(subject, choice, 'rotate', simPhotoRecent, simPhotoCurrent);
      if (resolved) {
        simPhotoCurrent[subject] = resolved.idx;
        simPhotoRecent[subject] = resolved.recent;
      }
      round.push({ card, subject, choice, resolved });
    }
    if (round.length) {
      simCooldownRef.list = pushCooldown(simCooldownRef.list, usedPhotoKeys, usedAdvisors);
    }
    return round;
  }

  function ensureFutureData() {
    if (!cards.some(card => (pool.get(card.dataset.researchSubject) || []).length > 1)) return;
    const simRecent = {};
    const simPhotoRecent = {};
    const simPhotoCurrent = Object.assign({}, photoCurrentBySubject);
    const simCooldownRef = { list: cooldownHistory.slice() };
    for (const s of SUBJECTS) {
      simRecent[s] = Array.isArray(recentBySubject[s]) ? recentBySubject[s].slice() : [];
      simPhotoRecent[s] = Array.isArray(photoRecentBySubject[s]) ? photoRecentBySubject[s].slice() : [];
    }
    for (const queued of prefetchedRounds) {
      const qPhotos = new Set();
      const qAdvs = new Set();
      for (const item of queued) {
        simRecent[item.subject].push(item.choice.path);
        qPhotos.add(getChoicePhotoKey(item.subject, item.choice));
        getChoiceAdvisors(item.choice).forEach(a => qAdvs.add(a));
        if (item.resolved) {
          simPhotoCurrent[item.subject] = item.resolved.idx;
          simPhotoRecent[item.subject] = item.resolved.recent.slice();
        }
      }
      simCooldownRef.list = pushCooldown(simCooldownRef.list, qPhotos, qAdvs);
    }
    while (prefetchedRounds.length < PREFETCH_DATA_DEPTH) {
      const round = buildFutureRound(simRecent, simPhotoRecent, simPhotoCurrent, simCooldownRef);
      if (!round.length) break;
      prefetchedRounds.push(round);
    }
  }

  function warmNextRoundPhotos(forceByIntent) {
    ensureFutureData();
    if (!forceByIntent && isSaveDataOrSlowNet()) return;
    const nextRound = prefetchedRounds[0];
    if (!nextRound) return;
    // 只预热紧接着的下一组（最多 3 张），避免一次性并发 6 张图拖累页面
    for (const item of nextRound) {
      if (item.resolved && item.resolved.photo) preloadPhoto(item.resolved.photo);
    }
  }

  function applyPrefetchedRound(round) {
    const selected = {};
    const nextPhotoCurrent = {};
    const usedPhotoKeys = new Set();
    const usedAdvisors = new Set();
    let changed = 0;
    for (const item of round) {
      const { card, subject, choice, resolved } = item;
      const prevPath = currentBySubject[subject];
      renderQuestion(card, choice);
      usedPhotoKeys.add(getChoicePhotoKey(subject, choice));
      getChoiceAdvisors(choice).forEach(a => usedAdvisors.add(a));
      selected[subject] = choice.path;
      const prevRecent = Array.isArray(recentBySubject[subject]) ? recentBySubject[subject] : [];
      const items = pool.get(subject) || [];
      if (prevRecent.length >= items.length) recentBySubject[subject] = [choice.path];
      else recentBySubject[subject] = [...prevRecent, choice.path];
      if (choice.path !== prevPath) changed++;
      if (resolved) {
        card.dataset.photoMode = resolved.mode;
        nextPhotoCurrent[subject] = resolved.idx;
        photoRecentBySubject[subject] = resolved.recent;
        swapTilePhoto(card, resolved.photo, true);
      }
    }
    currentBySubject = selected;
    photoCurrentBySubject = nextPhotoCurrent;
    if (changed) {
      cooldownHistory = pushCooldown(cooldownHistory, usedPhotoKeys, usedAdvisors);
      save(cooldownKey, cooldownHistory);
    }
    save(recentKey, recentBySubject);
    save(currentKey, selected);
    save(photoRecentKey, photoRecentBySubject);
    save(photoCurrentKey, photoCurrentBySubject);
    try {
      const state = history.state && typeof history.state === 'object' ? history.state : {};
      history.replaceState(Object.assign({}, state, { researchQuestions: selected }), '');
    } catch (_) {}
    return changed;
  }

  function waitHeroReady(callback) {
    const hero = document.getElementById('heroMainImg');
    if (!hero || (hero.complete && hero.naturalWidth > 0)) {
      callback();
      return;
    }
    let fired = false;
    const done = () => {
      if (fired) return;
      fired = true;
      callback();
    };
    hero.addEventListener('load', done, { once: true });
    hero.addEventListener('error', done, { once: true });
    setTimeout(done, 2400);
  }

  const navigation = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  const isBackForward = Boolean(navigation && navigation.type === 'back_forward');
  applyFeature(featureIdx);
  // 1) 首帧只同步抽题与渲染文字/导师链接，零图片争抢
  enter(isBackForward);
  ensureFutureData();
  const canRotate = cards.some(card => (pool.get(card.dataset.researchSubject) || []).length > 1);
  refreshBtns.forEach(btn => { btn.hidden = !canRotate; });

  // 2) 首图就绪后再加载当前 3 张关联题图；3 张到位后（且非省流/慢网）再空闲预热下 1 组
  let initialPhotosStarted = false;
  function startInitialPhotos() {
    if (initialPhotosStarted) return;
    initialPhotosStarted = true;
    updatePhotos(isBackForward ? 'restore' : 'initial').then(() => {
      if (isSaveDataOrSlowNet()) return;
      const runWarm = () => warmNextRoundPhotos(false);
      if (typeof requestIdleCallback === 'function') requestIdleCallback(runWarm, { timeout: 1200 });
      else setTimeout(runWarm, 450);
    });
  }
  waitHeroReady(startInitialPhotos);

  let spinTimer;
  let contentTimer;
  let warmTimer;
  const triggerRefresh = sourceBtn => {
    initialPhotosStarted = true;
    applyFeature(featureIdx + 1, true);
    let changed = 0;
    if (prefetchedRounds.length) {
      changed = applyPrefetchedRound(prefetchedRounds.shift());
    } else {
      changed = enter(false);
      updatePhotos('rotate');
    }
    ensureFutureData();
    clearTimeout(warmTimer);
    if (!isSaveDataOrSlowNet()) {
      warmTimer = setTimeout(() => warmNextRoundPhotos(false), 380);
    }
    refreshBtns.forEach(btn => {
      btn.classList.remove('is-turning');
      void btn.offsetWidth;
      btn.classList.add('is-turning');
    });
    clearTimeout(spinTimer);
    spinTimer = setTimeout(() => refreshBtns.forEach(btn => btn.classList.remove('is-turning')), 520);
    if (board) {
      board.classList.remove('is-refreshing');
      void board.offsetWidth;
      board.classList.add('is-refreshing');
      clearTimeout(contentTimer);
      contentTimer = setTimeout(() => board.classList.remove('is-refreshing'), 650);
    }
    // D2：从题板底部点击「换一组」时，温和把第一道新题带回视野上沿，不突兀跳顶
    if (sourceBtn && sourceBtn.classList.contains('research-refresh-bottom') && cards[0]) {
      const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      cards[0].scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
    status.textContent = '';
    requestAnimationFrame(() => {
      status.textContent = changed ? `已换一组，更新了${changed}道题。` : '每组只有一道题，暂时没有新题可换。';
    });
  };

  refreshBtns.forEach(btn => {
    btn.addEventListener('pointerenter', () => { if (!isSaveDataOrSlowNet()) warmNextRoundPhotos(false); }, { passive: true });
    btn.addEventListener('focus', () => { if (!isSaveDataOrSlowNet()) warmNextRoundPhotos(false); }, { passive: true });
    btn.addEventListener('click', () => triggerRefresh(btn));
  });
}());
