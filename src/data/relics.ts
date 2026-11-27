import type { RelicItem } from '../types/relic';

export const EXHIBITION_META = {
  title: '吉金 · 窑火 · 瑞兽',
  subtitle: '海外遗珍与东亚造物数字雅集',
  englishSubtitle: 'DIGITAL PAVILION OF EAST ASIAN ANTIQUITIES',
  curatorPreface:
    '器物本不会说话，但泥范的合缝、斜掠的刀口、笔尖一抖撇出的游鱼，都替三千年前的铸工与窑人留着体温。请拨转光线、推近细看，与五件散落四方的旧物静对片刻。'
};

export const RELICS: RelicItem[] = [
  {
    id: 'shang-yu',
    indexNumeral: '壹',
    shortName: '饕餮纹铜盂',
    title: '商代晚期 高浮雕饕餮纹青铜盂',
    originalTitle: 'Bronze Food Vessel (Yu / Gui) with Taotie Masks',
    categoryTag: '商周吉金 · 盛食礼器',
    sealText: '吉金宝尊',
    poeticLead:
      '敛口深腹盛黍稷，火光摇曳处，凸出器表的臣字巨目仍在凝望三千年前的祭坛。',
    curatorNotes: [
      '在商周礼制中，“盂”与“簋”同属宴飨祭祀时盛放温热黍稷稻粱的重器。这件青铜盂口沿微侈、腹壁深沉饱满，稳稳立于一圈高挑的圈足之上；两侧兽首双耳向外舒展撇开，恰到好处地留出双手托举的分寸。',
      '不妨把镜头推近到它的正腹：饕餮兽面的鼻梁与双目从器表猛地隆起近一厘米，棱角刚劲；可在这些高浮雕的间隙底下，铸工又耐着性子铺满了细如发丝的云雷纹。正是这“极粗犷”与“极绵密”的反差，让沉重的青铜在祭坛火光下有了吞吐明暗的呼吸感。'
    ],
    craftTags: ['块范合铸法', '高浮雕兽面纹', '云雷纹地', '兽首外撇双耳'],
    archive: {
      dynasty: '商代晚期（殷墟时期）',
      dateRange: '约公元前 12 — 前 11 世纪',
      origin: '中国黄河中游青铜礼器体系',
      material: '范铸青铜 · 自然绿锈包浆',
      dimensions: '通高约 25.4 cm · 双耳跨宽约 36.1 cm',
      collection: '美国明尼阿波利斯艺术博物馆（Mia · Pillsbury 遗赠）',
      accessionNo: 'Mia Object #833'
    },
    rawAsset: {
      objUrl: '18-bronze-gui-vessel/yu_chinese_food_vessel_obj.obj',
      rawSizeMb: 37.8,
      rawTriangles: 63936,
      textureResolution: '4096 × 4096 原图',
      scale: 0.028,
      rotateY: 0,
      pedestalLift: 0,
      baseColorUrl: '18-bronze-gui-vessel/tex/150625_mia337_000833_100_64Kfaces_OBJ3.jpeg',
      normalUrl: '18-bronze-gui-vessel/tex/150625_mia337_000833_100_64Kfaces_OBJ3_Nor.jpg',
      metalnessUrl: '18-bronze-gui-vessel/tex/150625_mia337_000833_100_64Kfaces_OBJ3_Spe.jpg',
      fallbackRoughness: 0.5,
      fallbackMetalness: 0.62
    },
    materialTuning: {
      envMapIntensity: 1.15,
      normalScale: 1.15,
      roughnessMultiplier: 0.96
    },
    defaultCamera: {
      azimuth: 0.35,
      polar: 1.28,
      distanceFactor: 2.35,
      targetHeightRatio: 0.48
    },
    presets: [
      { id: 'front', label: '正视全貌', azimuth: 0.0, polar: 1.32, distanceFactor: 2.3, targetHeightRatio: 0.48 },
      { id: 'quarter', label: '斜侧观耳', azimuth: 0.72, polar: 1.22, distanceFactor: 2.25, targetHeightRatio: 0.5 },
      { id: 'top', label: '俯视器口', azimuth: 0.15, polar: 0.42, distanceFactor: 2.2, targetHeightRatio: 0.55 },
      { id: 'base', label: '仰观圈足', azimuth: -0.45, polar: 1.72, distanceFactor: 2.15, targetHeightRatio: 0.32 }
    ],
    hotspots: [
      {
        id: 'yu-taotie-eyes',
        title: '高浮雕臣字巨目',
        subtitle: '主纹与地纹的三重层次',
        description:
          '兽面双目呈典型商代“臣”字形高高凸起，眉角卷曲如角；细看底纹却是毫厘不乱的细密雷纹，主次分明，丝毫不显拥挤。',
        cameraDistanceFactor: 1.35
      },
      {
        id: 'yu-flared-handles',
        title: '双立耳兽首装饰',
        subtitle: '兼具礼仪威仪与端拿手感',
        description:
          '双耳自口沿外侧斜向上张开，耳脊饰立体兽头与夔龙纹。外撇的弧度既避开了器口热气，又让双手端奉时重心格外稳当。',
        cameraDistanceFactor: 1.45
      },
      {
        id: 'yu-ring-foot',
        title: '高圈足夔龙弦纹带',
        subtitle: '托起全器气势的收束之笔',
        description:
          '高挑的圈足将深腹稳稳托离席面，足壁环绕一周顾首夔龙纹与弦纹，与口沿纹带上下呼应，令厚重器身显得挺拔利落。',
        cameraDistanceFactor: 1.45
      }
    ]
  },
  {
    id: 'lei-body',
    indexNumeral: '贰',
    shortName: '西周铜罍·身',
    title: '西周早期 兽面纹青铜罍（器身）',
    originalTitle: 'Vase rituel Lei en bronze (Corps) · M.C. 440',
    categoryTag: '商周吉金 · 盛酒重器',
    sealText: '器盖合璧',
    poeticLead:
      '曾被早年目录机翻误作“无盖花瓶”，实为《诗经》“我姑酌彼金罍”中的西周盛酒尊器。',
    curatorNotes: [
      '在巴黎赛努奇博物馆的法文旧档中，这件重器登记为 Vase Lei（M.C. 440），早年流转到数字图库时竟被生硬直译成“无盖花瓶”。其实“罍（léi）”是商末西周贵族宴饮祭祀时盛放美酒的尊贵礼器，高肩深腹、收敛圈足，气度沉穆内敛。',
      '古人造器从不只有威严，更藏着体贴的实用巧思：溜肩两侧各铸一只圆雕兽首衔住大圆环，供两人穿杠或执环抬运；再留心看下腹一侧，还单设了一枚小巧的穿系鼻钮——盛满酒浆的铜罍沉重难倾，只需用绳索穿过底钮轻轻往上一提，美酒便能稳稳倾注而不洒漏。点击下方「器盖合璧」，即可让失散在另一编号里的原配器盖重新落回子母口。'
    ],
    craftTags: ['巴黎赛努奇馆藏', '兽首衔环双耳', '腹底倾酒系钮', '支持器盖合璧'],
    archive: {
      dynasty: '西周早期',
      dateRange: '约公元前 1050 — 前 771 年',
      origin: '中国 · 法国巴黎赛努奇亚洲艺术博物馆藏',
      material: '范铸青铜 · 苍翠铜绿与褐红氧化层',
      dimensions: '通高（含盖）49.7 cm · 肩宽 34.5 cm',
      collection: '巴黎赛努奇博物馆（Musée Cernuschi）',
      accessionNo: 'M.C. 440 (Body)'
    },
    pairedRelicId: 'lei-lid',
    reunionRole: 'body',
    rawAsset: {
      objUrl: '20-bronze-vase/MC.obj',
      rawSizeMb: 310.1,
      rawTriangles: 600018,
      textureResolution: '8192 × 8192 全套五通道原图',
      scale: 0.024,
      rotateY: 0,
      pedestalLift: 0,
      baseColorUrl: '20-bronze-vase/tex/MC_440_Vase_Lei_1x8k_basecolor_subdiv.jpg',
      bumpUrl: '20-bronze-vase/tex/MC_440_Vase_Lei_1x8k_bump_subdiv.jpg',
      bumpScale: 0.018,
      roughnessUrl: '20-bronze-vase/tex/MC_440_Vase_Lei_1x8k_roughness_subdiv.jpg',
      metalnessUrl: '20-bronze-vase/tex/MC_440_Vase_Lei_1x8k_metalness_subdiv.jpg',
      occlusionUrl: '20-bronze-vase/tex/MC_440_Vase_Lei_1x8k_occlusion_subdiv.jpg',
      fallbackRoughness: 1.0,
      fallbackMetalness: 1.0
    },
    materialTuning: {
      envMapIntensity: 1.2,
      normalScale: 1.1,
      roughnessMultiplier: 1.0
    },
    defaultCamera: {
      azimuth: 0.28,
      polar: 1.3,
      distanceFactor: 2.35,
      targetHeightRatio: 0.48
    },
    presets: [
      { id: 'front', label: '正视尊身', azimuth: 0.0, polar: 1.32, distanceFactor: 2.35, targetHeightRatio: 0.48 },
      { id: 'handle', label: '肩耳特写', azimuth: 1.15, polar: 1.18, distanceFactor: 1.9, targetHeightRatio: 0.62 },
      { id: 'mouth', label: '俯视子口', azimuth: 0.2, polar: 0.45, distanceFactor: 2.1, targetHeightRatio: 0.72 },
      { id: 'lower', label: '腹底倾酒钮', azimuth: -0.1, polar: 1.55, distanceFactor: 1.95, targetHeightRatio: 0.28 }
    ],
    hotspots: [
      {
        id: 'lei-shoulder-handles',
        title: '双肩圆雕兽首衔环',
        subtitle: '西周盛酒重器的标志性双耳',
        description:
          '宽阔溜肩两侧铸出立体兽首，双角后伏，口中牢牢衔住圆环。搬运时铜环轻撞器壁微响，兼具礼乐节律与承重功能。',
        cameraDistanceFactor: 1.4
      },
      {
        id: 'lei-belly-taotie',
        title: '腹部涡纹与斜方格雷纹',
        subtitle: '深绿粉状锈层下的细密刀工',
        description:
          '器腹饰连续几何雷纹与涡纹带，历经三千年埋藏生成的翠绿、靛蓝与褐红锈层交织其上，在斜射光下肌理尤为深邃。',
        cameraDistanceFactor: 1.42
      },
      {
        id: 'lei-lower-loop',
        title: '下腹单侧倾酒穿鼻',
        subtitle: '四两拨千斤的斟酒支点',
        description:
          '靠近圈足上方单设一枚兽首小系钮。古人舀酒至尾声时，以指或绳勾提此钮即可令器身平顺前倾，足见西周造物对使用场景的体察。',
        cameraDistanceFactor: 1.38
      }
    ]
  },
  {
    id: 'lei-lid',
    indexNumeral: '叁',
    shortName: '西周铜罍·盖',
    title: '西周早期 兽面纹青铜罍（器盖）',
    originalTitle: 'Couvercle du Vase Lei en bronze · M.C. 440',
    categoryTag: '商周吉金 · 礼器冠冕',
    sealText: '同器重逢',
    poeticLead:
      '穹隆覆顶如华盖，平日展柜里难得一见的器盖内壁，藏着泥范浇铸最朴素的胎骨。',
    curatorNotes: [
      '在线下博物馆的实体展柜里，青铜罍的器盖常年严丝合缝地扣在尊口之上，观众只能远远仰望盖顶；而在早期的三维模型库里，它又被单独编为 17 号“青铜器盖子”，与 20 号器身遥遥相隔。',
      '单独把它请上展台，反而成全了一种难得的观看角度：正面看，盖顶隆起如伞盖，中央立一枚稳重的柱状捉手钮，盖面兽面与涡纹环绕生姿；而当你把视角轻轻拨到器盖背面，子母扣合的止口台阶与未经雕饰的斑驳青铜内壁一览无余——那些自然流淌的矿化翠锈，正是岁月写给吉金的亲笔信。'
    ],
    craftTags: ['子母止口扣合', '穹隆盖顶捉手钮', '可翻转观内壁', '支持器盖合璧'],
    archive: {
      dynasty: '西周早期',
      dateRange: '约公元前 1050 — 前 771 年',
      origin: '中国 · 法国巴黎赛努奇亚洲艺术博物馆藏',
      material: '范铸青铜 · 矿化孔雀石绿与蓝铜矿锈色',
      dimensions: '盖径约 24.8 cm · 盖高约 16.5 cm',
      collection: '巴黎赛努奇博物馆（Musée Cernuschi）',
      accessionNo: 'M.C. 440 (Lid)'
    },
    pairedRelicId: 'lei-body',
    reunionRole: 'lid',
    rawAsset: {
      objUrl: '17-bronze-vessel-lid/MC440.obj',
      rawSizeMb: 219.4,
      rawTriangles: 600006,
      textureResolution: '8192 × 8192 全套五通道原图',
      scale: 0.024,
      rotateY: 0,
      pedestalLift: 0,
      baseColorUrl: '17-bronze-vessel-lid/tex/MC440_Couvercle_du_Vase_Lei_8k_basecolor_s.jpg',
      bumpUrl: '17-bronze-vessel-lid/tex/MC440_Couvercle_du_Vase_Lei_8k_bump_subdiv.jpg',
      bumpScale: 0.018,
      roughnessUrl: '17-bronze-vessel-lid/tex/MC440_Couvercle_du_Vase_Lei_8k_roughness_s.jpg',
      metalnessUrl: '17-bronze-vessel-lid/tex/MC440_Couvercle_du_Vase_Lei_8k_metalness_s.jpg',
      occlusionUrl: '17-bronze-vessel-lid/tex/MC440_Couvercle_du_Vase_Lei_8k_occlusion_s.jpg',
      fallbackRoughness: 1.0,
      fallbackMetalness: 1.0
    },
    materialTuning: {
      envMapIntensity: 1.2,
      normalScale: 1.12,
      roughnessMultiplier: 1.0
    },
    defaultCamera: {
      azimuth: 0.4,
      polar: 1.12,
      distanceFactor: 2.25,
      targetHeightRatio: 0.42
    },
    presets: [
      { id: 'front', label: '斜俯观盖', azimuth: 0.35, polar: 1.08, distanceFactor: 2.2, targetHeightRatio: 0.42 },
      { id: 'top', label: '正俯顶钮', azimuth: 0.0, polar: 0.25, distanceFactor: 2.15, targetHeightRatio: 0.45 },
      { id: 'rim', label: '平视止口', azimuth: -0.6, polar: 1.48, distanceFactor: 2.1, targetHeightRatio: 0.3 },
      { id: 'inside', label: '翻转观内壁', azimuth: 0.2, polar: 2.25, distanceFactor: 2.05, targetHeightRatio: 0.35 }
    ],
    hotspots: [
      {
        id: 'lid-knob-top',
        title: '穹顶立柱捉手钮',
        subtitle: '一器之冠的视觉中心',
        description:
          '盖顶正中高耸一枚束腰宝顶式捉手钮，既便于古人五指拢握揭盖封酒，也在合璧时将整尊青铜罍的纵向气势稳稳收束于中轴线上。',
        cameraDistanceFactor: 1.4
      },
      {
        id: 'lid-dome-whorl',
        title: '坡面兽面与涡纹层带',
        subtitle: '顺应弧面排布的礼制纹样',
        description:
          '匠人顺着器盖由窄渐宽的穹隆坡度，将浮雕纹饰自然舒展排开，孔雀石绿与褐铁色包浆交错沉淀，厚重而温润。',
        cameraDistanceFactor: 1.42
      },
      {
        id: 'lid-rim-flange',
        title: '子母扣合折沿止口',
        subtitle: '严丝合缝的防尘封酒机构',
        description:
          '盖沿内侧折出规整的止口圆唇，落于器身颈口时严密咬合、不偏不倚，历经三千年仍能与 M.C. 440 尊身精准对位。',
        cameraDistanceFactor: 1.45
      }
    ]
  },
  {
    id: 'kalong-vase',
    indexNumeral: '肆',
    shortName: '卡隆窑鱼藻壶',
    title: '兰纳卡隆窑 釉下黑彩鱼藻纹双耳扁壶',
    originalTitle: 'Kalong Ware Glazed Vase with Fish · Mia 2019.53',
    categoryTag: '亚洲窑火 · 釉下铁绘',
    sealText: '溪山野趣',
    poeticLead:
      '并非森严规整的宫廷官窑，而是五百年前泰北山谷窑工借一抹雨云青釉，留住的溪涧活鱼。',
    curatorNotes: [
      '这件扁壶旧标签曾笼统写作“中国古代瓷器”，但核对明尼阿波利斯艺术博物馆馆藏档案（2019.53）便会发现一段更鲜活的身世：它烧造于 14 至 16 世纪东南亚兰纳王国（今泰国北部）的卡隆窑。彼时中国元明青花与磁州窑白地黑花技艺沿商路南传，泰北山谷窑工淘洗当地高岭白泥，烧出了这批胎体轻薄、釉色微泛雨云灰青的乡土佳器。',
      '它最让人会心一笑的，是壶腹正中那尾游鱼——没有宫廷画院尺规打稿的拘束，匠人蘸饱含铁黑褐彩料，手腕轻灵几笔便撇出鼓腹摆尾的鱼儿，两侧水草顺着水流轻轻摇晃。肩头两枚小系耳可供穿绳提挂，满是山林行旅的自在气息。'
    ],
    craftTags: ['泰北兰纳卡隆窑', '雨云灰青透釉', '釉下铁绘鱼藻', '东亚制瓷交流'],
    archive: {
      dynasty: '14 — 16 世纪（中国明代同期）',
      dateRange: '公元 1300 — 1599 年间',
      origin: '东南亚兰纳王国 · 卡隆窑（Kalong Kilns）',
      material: '高岭土白胎 · 釉下铁褐彩 · 半透明灰青釉',
      dimensions: '高约 26.8 cm · 腹径约 17.3 cm',
      collection: '美国明尼阿波利斯艺术博物馆（Mia · 亚洲艺术馆）',
      accessionNo: 'Mia 2019.53 (#127611)'
    },
    rawAsset: {
      objUrl: '19-porcelain-vessel/190521.obj',
      rawSizeMb: 13.2,
      rawTriangles: 64000,
      textureResolution: '4096 × 4096 原图',
      scale: 0.032,
      rotateY: 0,
      pedestalLift: 0,
      baseColorUrl: '19-porcelain-vessel/tex/190521_mia337_127611_100_64Kmesh_OBJ.jpeg',
      fallbackRoughness: 0.32,
      fallbackMetalness: 0.04
    },
    materialTuning: {
      clearcoat: 0.72,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.25,
      roughnessMultiplier: 0.85
    },
    defaultCamera: {
      azimuth: 0.12,
      polar: 1.34,
      distanceFactor: 2.3,
      targetHeightRatio: 0.5
    },
    presets: [
      { id: 'front', label: '正赏游鱼', azimuth: 0.08, polar: 1.34, distanceFactor: 2.25, targetHeightRatio: 0.5 },
      { id: 'back', label: '转观背腹', azimuth: 3.14, polar: 1.34, distanceFactor: 2.25, targetHeightRatio: 0.5 },
      { id: 'neck', label: '双系穿耳', azimuth: 0.85, polar: 1.08, distanceFactor: 1.85, targetHeightRatio: 0.72 },
      { id: 'glaze', label: '侧观釉光', azimuth: -0.65, polar: 1.25, distanceFactor: 1.95, targetHeightRatio: 0.52 }
    ],
    hotspots: [
      {
        id: 'vase-underglaze-fish',
        title: '釉下铁绘游鱼穿藻',
        subtitle: '不假修饰的写意笔触',
        description:
          '画工以毛笔饱蘸含铁矿物彩料直接在素胎上挥洒，寥寥数笔勾出鱼背、腹鳍与摇曳水草，入窑高温烧成后呈现沉着柔和的墨褐色调。',
        cameraDistanceFactor: 1.35
      },
      {
        id: 'vase-lug-ears',
        title: '盘口束颈与双系肩耳',
        subtitle: '便于穿绳携行的实用器型',
        description:
          '细颈向盘口优雅敞开，溜肩两侧对称贴塑小巧桥形系耳，既柔化了颈肩转折的线条，又可穿入麻绳悬挂携行。',
        cameraDistanceFactor: 1.42
      },
      {
        id: 'vase-raincloud-glaze',
        title: '“雨云青”薄施透明釉',
        subtitle: '卡隆窑独有的温润胎釉质感',
        description:
          '卡隆窑胎泥富含高岭土，素胎呈暖白粉质，外罩一层薄如雨后轻云的微灰青釉。转动视角可见柔和的玻璃质釉光与细微开片肌理。',
        cameraDistanceFactor: 1.4
      }
    ]
  },
  {
    id: 'dragon-wall',
    indexNumeral: '伍',
    shortName: '团龙影壁心',
    title: '传统建筑构件 团龙戏珠纹浮雕影壁心',
    originalTitle: 'Architectural Circular Relief Medallion with Coiling Dragon',
    categoryTag: '古建营造 · 瑞兽浮雕',
    sealText: '开门见瑞',
    poeticLead:
      '迎门一幅团龙影壁，不露张牙舞爪之威，只见流云翻涌间游龙回首戏珠的从容气度。',
    curatorNotes: [
      '中国传统院落讲究“曲径藏风、开门不直通”，入户迎面常立一堵影壁，既遮蔽了院内外匆忙的视线，也让归家与来客抬头先撞见一份安宁吉庆。嵌在影壁正中央的这块圆形高浮雕，便是整面墙提振神采的“影壁心”。',
      '在约四十余厘米见方的圆盘天地里，匠人以铲地高浮雕技法雕出一条腾跃回旋的升龙：龙首居中昂起，双目圆睁却神态祥和，前爪轻托火焰宝珠，周身流云与如意纹如水波向四周层层漾开。不妨点开下方的「侧光手电」慢慢拨动光线角度——当低角度斜光掠过盘面，龙鳞与云头的深浅刀路会一层层鲜活地浮现出来。'
    ],
    craftTags: ['影壁中心构件', '团窠满构图', '铲地高浮雕', '适合侧光鉴赏'],
    archive: {
      dynasty: '传统官式与大宅礼制建筑规制',
      dateRange: '明清传统营造形制 · 高精度三维拓采',
      origin: '中国北方传统影壁 / 照壁中心嵌件',
      material: '精制砖雕 / 金属质感古建浮雕构件',
      dimensions: '圆盘直径约 42.5 cm · 浮雕厚约 5.9 cm',
      collection: '传统建筑装饰数字典藏档案',
      accessionNo: 'Arch-Relief #21'
    },
    rawAsset: {
      objUrl: '21-dragon-relief-wall/degon_circle_reuv.obj',
      rawSizeMb: 20.8,
      rawTriangles: 75973,
      textureResolution: '8192 × 8192 全精度原图',
      scale: 0.03,
      rotateY: Math.PI,
      pedestalLift: 0.08,
      baseColorUrl: '21-dragon-relief-wall/tex/degon_circle_reuv_u1_c.jpg',
      bumpUrl: '21-dragon-relief-wall/tex/degon_circle_reuv_u1_bump.jpeg',
      bumpScale: 0.024,
      metalnessUrl: '21-dragon-relief-wall/tex/degon_circle_reuv_u1_metal.jpeg',
      fallbackRoughness: 0.46,
      fallbackMetalness: 0.62
    },
    materialTuning: {
      envMapIntensity: 1.15,
      normalScale: 1.25,
      roughnessMultiplier: 0.95
    },
    defaultCamera: {
      azimuth: 0.0,
      polar: 1.52,
      distanceFactor: 2.15,
      targetHeightRatio: 0.52
    },
    presets: [
      { id: 'front', label: '正观团龙', azimuth: 0.0, polar: 1.54, distanceFactor: 2.12, targetHeightRatio: 0.52 },
      { id: 'raking-left', label: '左斜观刀路', azimuth: -0.62, polar: 1.48, distanceFactor: 2.0, targetHeightRatio: 0.52 },
      { id: 'raking-right', label: '右斜观起位', azimuth: 0.62, polar: 1.48, distanceFactor: 2.0, targetHeightRatio: 0.52 },
      { id: 'closeup', label: '龙首戏珠特写', azimuth: 0.08, polar: 1.42, distanceFactor: 1.32, targetHeightRatio: 0.6 }
    ],
    hotspots: [
      {
        id: 'dragon-head-pearl',
        title: '龙首昂颌与火焰宝珠',
        subtitle: '全幅圆雕级起位的视觉焦点',
        description:
          '龙首置于圆心偏上位置，鬃发向后飘拂，颌下火焰宝珠光芒四射。此处起位最高，营造出破壁而出的纵深立体感。',
        cameraDistanceFactor: 1.3
      },
      {
        id: 'dragon-coiled-scales',
        title: '盘曲龙躯与细密鳞甲',
        subtitle: '疏密有致的S形动势线',
        description:
          '龙身呈灵动的“之”字形穿行于云气之中，时隐时现（俗称“神龙见首不见尾”），鳞片刀法整齐利落，在斜光下烁烁生辉。',
        cameraDistanceFactor: 1.35
      },
      {
        id: 'dragon-cloud-border',
        title: '流云纹地与素平圆框',
        subtitle: '一动一静的章法呼应',
        description:
          '外圈以沉稳的宽边素圆框拢住内部翻涌的祥云与游龙，内动外静、刚柔相济，便于严丝合缝地嵌砌入整砖影壁墙心。',
        cameraDistanceFactor: 1.4
      }
    ]
  }
];
