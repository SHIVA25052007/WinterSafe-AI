import type { LocationInfo } from '../types';

export interface KnownCity extends LocationInfo {
  /** All names (English, exonyms and native scripts) that should resolve to this city. */
  aliases: string[];
}

/**
 * A compact gazetteer of well-known cities with native-script names and common
 * exonyms. It lets Nivara resolve "बेंगलुरु", "ಬೆಂಗಳೂರು", "Bengaluru" or
 * "Bangalore" to the same coordinates instantly, without a network round-trip.
 * Unknown places are extracted by `extractCityQuery` and sent to Open-Meteo
 * geocoding instead.
 */
export const KNOWN_CITIES: KnownCity[] = [
  {
    name: 'New Delhi', admin1: 'Delhi', country: 'India', timezone: 'Asia/Kolkata', latitude: 28.6139, longitude: 77.209,
    aliases: ['new delhi', 'delhi', 'dilli', 'नई दिल्ली', 'दिल्ली', 'नई दिल्ली', 'ಹೊಸ ದೆಹಲಿ', 'ದೆಹಲಿ', 'ನ್ಯೂ ಡೆಲ್ಲಿ', 'న్యూ ఢిల్లీ', 'ఢిల్లీ', 'புது டெல்லி', 'டெல்லி', 'new-delhi', 'nueva delhi', 'neu-delhi', 'nova déli', 'نيودلهي', 'دلهي', 'ニューデリー', 'デリー', '뉴델리', '델리', '新德里', '德里'],
  },
  {
    name: 'Bengaluru', admin1: 'Karnataka', country: 'India', timezone: 'Asia/Kolkata', latitude: 12.9716, longitude: 77.5946,
    aliases: ['bengaluru', 'bangalore', 'banglore', 'bengalooru', 'बेंगलुरु', 'बेंगलूरु', 'बेंगलुरु', 'बंगलौर', 'ಬೆಂಗಳೂರು', 'ಬೆಂಗಳೂರಿನ', 'ಬೆಂಗಳೂರಿನಲ್ಲಿ', 'బెంగళూరు', 'బెంగుళూరు', 'బెంగళూరులో', 'பெங்களூரு', 'பெங்களூர்', 'بنگلور', 'بنغالور', 'بنجالور', 'ベンガルール', 'バンガロール', '벵갈루루', '방갈로르', '班加罗尔', '邦加罗尔', '班加羅爾'],
  },
  {
    name: 'Mumbai', admin1: 'Maharashtra', country: 'India', timezone: 'Asia/Kolkata', latitude: 19.076, longitude: 72.8777,
    aliases: ['mumbai', 'bombay', 'मुंबई', 'मुंबई', 'बम्बई', 'ಮುಂಬೈ', 'ಮುಂಬಯಿ', 'ముంబై', 'ముంబయి', 'மும்பை', 'بومباي', 'مومباي', 'ムンバイ', '뭄바이', '孟买', '孟買'],
  },
  {
    name: 'Chennai', admin1: 'Tamil Nadu', country: 'India', timezone: 'Asia/Kolkata', latitude: 13.0827, longitude: 80.2707,
    aliases: ['chennai', 'madras', 'चेन्नई', 'मद्रास', 'ಚೆನ್ನೈ', 'ಚెన్నೈ', 'చెన్నై', 'சென்னை', 'சென்னையில்', 'تشيناي', 'マドラス', 'チェンナイ', '첸나이', '金奈', '钦奈', '清奈'],
  },
  {
    name: 'Kolkata', admin1: 'West Bengal', country: 'India', timezone: 'Asia/Kolkata', latitude: 22.5726, longitude: 88.3639,
    aliases: ['kolkata', 'calcutta', 'कोलकाता', 'कलकत्ता', 'ಕೋಲ್ಕತ್ತಾ', 'కోల్‌కతా', 'కోల్‌కత', 'கொல்கத்தா', 'كولكاتا', 'カルカッタ', 'コルカタ', '콜카타', '加尔各答'],
  },
  {
    name: 'Hyderabad', admin1: 'Telangana', country: 'India', timezone: 'Asia/Kolkata', latitude: 17.385, longitude: 78.4867,
    aliases: ['hyderabad', 'हैदराबाद', 'ಹೈದರಾಬಾದ್', 'హైదరాబాద్', 'హైదరాబాద్‌లో', 'ஹைதராபாத்', 'حيدر أباد', 'ハイデラバード', '하이데라바드', '海得拉巴'],
  },
  {
    name: 'London', admin1: 'England', country: 'United Kingdom', timezone: 'Europe/London', latitude: 51.5072, longitude: -0.1276,
    aliases: ['london', 'londres', 'londra', 'लंदन', 'लन्दन', 'ಲಂಡನ್', 'ಲಂಡನ್‌ನಲ್ಲಿ', 'లండన్', 'లండన్‌లో', 'லண்டன்', 'لندن', 'لندن में', 'ロンドン', '런던', '伦敦', '倫敦'],
  },
  {
    name: 'Paris', admin1: 'Île-de-France', country: 'France', timezone: 'Europe/Paris', latitude: 48.8566, longitude: 2.3522,
    aliases: ['paris', 'पेरिस', 'पैरिस', 'ಪ್ಯಾರಿಸ್', 'పారిస్', 'பாரிஸ்', 'باريس', 'パリ', '파리', '巴黎'],
  },
  {
    name: 'New York', admin1: 'New York', country: 'United States', timezone: 'America/New_York', latitude: 40.7128, longitude: -74.006,
    aliases: ['new york', 'new york city', 'nyc', 'nueva york', 'nova york', 'न्यूयॉर्क', 'ನ್ಯೂಯಾರ್ಕ್', 'న్యూయార్క్', 'நியூயார்க்', 'نيويورك', 'ニューヨーク', '뉴욕', '纽约', '紐約'],
  },
  {
    name: 'Tokyo', admin1: 'Tokyo', country: 'Japan', timezone: 'Asia/Tokyo', latitude: 35.6762, longitude: 139.6503,
    aliases: ['tokyo', 'tokio', 'toquio', 'तोक्यो', 'टोक्यो', 'ಟೋಕಿಯೋ', 'టోక్యో', 'டோக்கியோ', 'طوكيو', '東京', 'とうきょう', '도쿄', '동경'],
  },
  {
    name: 'Sydney', admin1: 'New South Wales', country: 'Australia', timezone: 'Australia/Sydney', latitude: -33.8688, longitude: 151.2093,
    aliases: ['sydney', 'sidney', 'सिडनी', 'ಸಿಡ್ನಿ', 'సిడ్నీ', 'சிட்னி', 'سيدني', 'シドニー', '시드니', '悉尼'],
  },
  {
    name: 'Reykjavik', admin1: 'Capital Region', country: 'Iceland', timezone: 'Atlantic/Reykjavik', latitude: 64.1466, longitude: -21.9426,
    aliases: ['reykjavik', 'reykjavík', 'रेक्याविक', 'ರೇಕ್ಜಾವಿಕ್', 'రేక్జావిక్', 'ரெய்காவிக்', 'ريكيافيك', 'レイキャビク', '레이캬비크', '雷克雅未克'],
  },
  {
    name: 'Dubai', admin1: 'Dubai', country: 'United Arab Emirates', timezone: 'Asia/Dubai', latitude: 25.2048, longitude: 55.2708,
    aliases: ['dubai', 'دبي', 'दुबई', 'ದುಬೈ', 'దుబాయ్', 'துபாய்', 'ドバイ', '두바이', '迪拜'],
  },
  {
    name: 'Singapore', country: 'Singapore', timezone: 'Asia/Singapore', latitude: 1.3521, longitude: 103.8198,
    aliases: ['singapore', 'singapur', 'singapour', 'सिंगापुर', 'ಸಿಂಗಾಪುರ', 'సింగపూర్', 'சிங்கப்பூர்', 'سنغافورة', 'シンガポール', '싱가포르', '新加坡'],
  },
  {
    name: 'Toronto', admin1: 'Ontario', country: 'Canada', timezone: 'America/Toronto', latitude: 43.6532, longitude: -79.3832,
    aliases: ['toronto', 'टोरंटो', 'ಟೊರೊಂಟೊ', 'టొరంటో', 'டொராண்டோ', 'تورونتو', 'トロント', '토론토', '多伦多'],
  },
  {
    name: 'Moscow', admin1: 'Moscow', country: 'Russia', timezone: 'Europe/Moscow', latitude: 55.7558, longitude: 37.6173,
    aliases: ['moscow', 'moskva', 'moscou', 'moscú', 'moskau', 'москва', 'मास्को', 'ಮಾಸ್ಕೋ', 'మాస్కో', 'மாஸ்கோ', 'موسكو', 'モスクワ', '모스크바', '莫斯科'],
  },
  {
    name: 'Cairo', admin1: 'Cairo', country: 'Egypt', timezone: 'Africa/Cairo', latitude: 30.0444, longitude: 31.2357,
    aliases: ['cairo', 'caire', 'el cairo', 'القاهرة', 'काहिरा', 'ಕೈರೋ', 'కైరో', 'கெய்ரோ', 'カイロ', '카이로', '开罗'],
  },
  {
    name: 'Berlin', admin1: 'Berlin', country: 'Germany', timezone: 'Europe/Berlin', latitude: 52.52, longitude: 13.405,
    aliases: ['berlin', 'berlín', 'berlim', 'برلين', 'बर्लिन', 'ಬರ್ಲಿನ್', 'బెర్లిన్', 'பெர்லின்', 'ベルリン', '베를린', '柏林'],
  },
  {
    name: 'Madrid', admin1: 'Community of Madrid', country: 'Spain', timezone: 'Europe/Madrid', latitude: 40.4168, longitude: -3.7038,
    aliases: ['madrid', 'مادريد', 'मैड्रिड', 'ಮ್ಯಾಡ್ರಿಡ್', 'మాడ్రిడ్', 'மாட்ரிட்', 'マドリード', '마드리드', '马德里'],
  },
  {
    name: 'Rome', admin1: 'Lazio', country: 'Italy', timezone: 'Europe/Rome', latitude: 41.9028, longitude: 12.4964,
    aliases: ['rome', 'roma', 'rom', 'रोम', 'ರೋಮ್', 'రోమ్', 'ரோம்', 'روما', 'ローマ', '로마', '罗马'],
  },
  {
    name: 'São Paulo', admin1: 'São Paulo', country: 'Brazil', timezone: 'America/Sao_Paulo', latitude: -23.5505, longitude: -46.6333,
    aliases: ['são paulo', 'sao paulo', 'साओ पाउलो', 'ಸಾವೊ ಪಾಲೊ', 'సావో పాలో', 'சாவோ பாவுலோ', 'ساو باولو', 'サンパウロ', '상파울루', '圣保罗'],
  },
  {
    name: 'Beijing', admin1: 'Beijing', country: 'China', timezone: 'Asia/Shanghai', latitude: 39.9042, longitude: 116.4074,
    aliases: ['beijing', 'peking', 'pékin', 'pekín', 'بكين', 'बीजिंग', 'ಬೀಜಿಂಗ್', 'బీజింగ్', 'பெய்ஜிங்', '北京', 'ペキン', '베이징'],
  },
  {
    name: 'Shanghai', admin1: 'Shanghai', country: 'China', timezone: 'Asia/Shanghai', latitude: 31.2304, longitude: 121.4737,
    aliases: ['shanghai', 'شانغهاي', 'शंघाई', 'ಶಾಂಘೈ', 'షాంఘై', 'ஷாங்காய்', '上海', 'シャンハイ', '상하이'],
  },
  {
    name: 'Seoul', admin1: 'Seoul', country: 'South Korea', timezone: 'Asia/Seoul', latitude: 37.5665, longitude: 126.978,
    aliases: ['seoul', 'söul', 'سيول', 'सियोल', 'ಸಿಯೋಲ್', 'సియోల్', 'சியோல்', 'ソウル', '서울'],
  },
  {
    name: 'Bangkok', admin1: 'Bangkok', country: 'Thailand', timezone: 'Asia/Bangkok', latitude: 13.7563, longitude: 100.5018,
    aliases: ['bangkok', 'bancoc', 'banguecoque', 'بانكوك', 'बैंकॉक', 'ಬ್ಯಾಂಕಾಕ್', 'బ్యాంకాక్', 'பாங்காக்', 'バンコク', '방콕', '曼谷'],
  },
  {
    name: 'Istanbul', admin1: 'Istanbul', country: 'Türkiye', timezone: 'Europe/Istanbul', latitude: 41.0082, longitude: 28.9784,
    aliases: ['istanbul', 'istambul', 'إسطنبول', 'इस्तांबुल', 'ಇಸ್ತಾಂಬುಲ್', 'ఇస్తాంబుల్', 'இஸ்தான்புல்', 'イスタンブール', '이스탄불', '伊斯坦布尔'],
  },
  {
    name: 'Cape Town', admin1: 'Western Cape', country: 'South Africa', timezone: 'Africa/Johannesburg', latitude: -33.9249, longitude: 18.4241,
    aliases: ['cape town', 'ciudad del cabo', 'le cap', 'kaapstad', 'كيب تاون', 'केप टाउन', 'ಕೇಪ್ ಟೌನ್', 'కేప్ టౌన్', 'கேப் டவுன்', 'ケープタウン', '케이프타운', '开普敦'],
  },
  {
    name: 'Los Angeles', admin1: 'California', country: 'United States', timezone: 'America/Los_Angeles', latitude: 34.0522, longitude: -118.2437,
    aliases: ['los angeles', 'لوس أنجلوس', 'लॉस एंजिल्स', 'ಲಾಸ್ ಏಂಜಲೀಸ್', 'లాస్ ఏంజెలెస్', 'லாஸ் ஏஞ்சல்ஸ்', 'ロサンゼルス', '로스앤젤레스', '洛杉矶'],
  },
  {
    name: 'San Francisco', admin1: 'California', country: 'United States', timezone: 'America/Los_Angeles', latitude: 37.7749, longitude: -122.4194,
    aliases: ['san francisco', '旧金山', 'サンフランシスコ', '샌프란시스코', 'सैन फ्रांसिस्को', 'سان فرانسيسكو', 'ಸ್ಯಾನ್ ಫ್ರಾನ್ಸಿಸ್ಕೋ', 'శాన్ ఫ్రాన్సిస్కో', 'சான் பிரான்சிஸ்கோ'],
  },
  {
    name: 'Chicago', admin1: 'Illinois', country: 'United States', timezone: 'America/Chicago', latitude: 41.8781, longitude: -87.6298,
    aliases: ['chicago', 'شيكاغو', 'शिकागो', 'ಶಿಕಾಗೋ', 'షికాగో', 'சிகாகோ', 'シカゴ', '시카고', '芝加哥'],
  },
  {
    name: 'Washington', admin1: 'District of Columbia', country: 'United States', timezone: 'America/New_York', latitude: 38.9072, longitude: -77.0369,
    aliases: ['washington', 'washington dc', 'washington d.c.', 'واشنطن', 'वाशिंगटन', 'ವಾಷಿಂಗ್ಟನ್', 'వాషింగ్టన్', 'வாஷிங்டன்', 'ワシントン', '워싱턴', '华盛顿'],
  },
  {
    name: 'Rio de Janeiro', admin1: 'Rio de Janeiro', country: 'Brazil', timezone: 'America/Sao_Paulo', latitude: -22.9068, longitude: -43.1729,
    aliases: ['rio de janeiro', 'ريو دي جانيرو', 'रियो डी जनेरियो', 'ರಿಯೊ ಡಿ ಜನೈರೊ', 'రియో డి జనైరో', 'ரியோ டி ஜனேரோ', 'リオデジャネイロ', '리우데자네이루', '里约热内卢'],
  },
  {
    name: 'Buenos Aires', admin1: 'Buenos Aires', country: 'Argentina', timezone: 'America/Argentina/Buenos_Aires', latitude: -34.6037, longitude: -58.3816,
    aliases: ['buenos aires', 'بوينس آيرس', 'ब्यूनस आयर्स', 'ಬ್ಯೂನಸ್ ಐರಿಸ್', 'బ్యూనస్ ఐరెస్', 'புவனோஸ் ஐரஸ்', 'ブエノスアイレス', '부에노스아이레스', '布宜诺斯艾利斯'],
  },
  {
    name: 'Mexico City', admin1: 'Mexico City', country: 'Mexico', timezone: 'America/Mexico_City', latitude: 19.4326, longitude: -99.1332,
    aliases: ['mexico city', 'ciudad de mexico', 'ciudad de méxico', 'cdmx', 'مكسيكو سيتي', 'मेक्सिको सिटी', 'ಮೆಕ್ಸಿಕೋ ಸಿಟಿ', 'మెక్సికో సిటీ', 'மெக்சிகோ நகரம்', 'メキシコシティ', '멕시코시티', '墨西哥城'],
  },
  {
    name: 'Amsterdam', admin1: 'North Holland', country: 'Netherlands', timezone: 'Europe/Amsterdam', latitude: 52.3676, longitude: 4.9041,
    aliases: ['amsterdam', 'ámsterdam', 'أمستردام', 'एम्स्टर्डम', 'ಆಮ್ಸ್ಟರ್ಡ್ಯಾಮ್', 'అమ్‌స్టర్‌డ్యామ్', 'ஆம்ஸ்டர்டாம்', 'アムステルダム', '암스테르담', '阿姆斯特丹'],
  },
  {
    name: 'Zurich', admin1: 'Zurich', country: 'Switzerland', timezone: 'Europe/Zurich', latitude: 47.3769, longitude: 8.5417,
    aliases: ['zurich', 'zürich', 'زيورخ', 'ज्यूरिख', 'ಜ್ಯೂರಿಚ್', 'జ్యూరిచ్', 'சூரிச்', 'チューリッヒ', '취리히', '苏黎世'],
  },
  {
    name: 'Nairobi', admin1: 'Nairobi', country: 'Kenya', timezone: 'Africa/Nairobi', latitude: -1.2921, longitude: 36.8219,
    aliases: ['nairobi', 'نيروبي', 'नैरोबी', 'ನೈರೋಬಿ', 'నైరోబీ', 'நைரோபி', 'ナイロビ', '나이로비', '内罗毕'],
  },
  {
    name: 'Kathmandu', admin1: 'Bagmati', country: 'Nepal', timezone: 'Asia/Kathmandu', latitude: 27.7172, longitude: 85.324,
    aliases: ['kathmandu', 'काठमांडौ', 'काठमाडौं', 'ಕಠ್ಮಂಡು', 'కాఠ్మండూ', 'காத்மாண்டு', 'كاتماندو', 'カトマンズ', '카트만두', '加德满都'],
  },
  {
    name: 'Colombo', admin1: 'Western', country: 'Sri Lanka', timezone: 'Asia/Colombo', latitude: 6.9271, longitude: 79.8612,
    aliases: ['colombo', 'कोलंबो', 'ಕೊಲಂಬೊ', 'కొలంబో', 'கொழும்பு', 'كولومبو', 'コロンボ', '콜롬보', '科伦坡'],
  },
  {
    name: 'Dhaka', admin1: 'Dhaka', country: 'Bangladesh', timezone: 'Asia/Dhaka', latitude: 23.8103, longitude: 90.4125,
    aliases: ['dhaka', 'dacca', 'ढाका', 'ಢಾಕಾ', 'ఢాకా', 'டாக்கா', 'دكا', 'ダッカ', '다카', '达卡'],
  },
  {
    name: 'Auckland', admin1: 'Auckland', country: 'New Zealand', timezone: 'Pacific/Auckland', latitude: -36.8485, longitude: 174.7633,
    aliases: ['auckland', 'أوكلاند', 'ऑकलैंड', 'ಆಕ್ಲೆಂಡ್', 'ఆక్లాండ్', 'ஆக்ல্যান্ড', 'オークランド', '오클랜드', '奥克兰'],
  },
];

export function cityToLocation(city: KnownCity): LocationInfo {
  return {
    name: city.name,
    latitude: city.latitude,
    longitude: city.longitude,
    country: city.country,
    admin1: city.admin1,
    timezone: city.timezone,
  };
}

/** Lowercase and strip Latin diacritics only, leaving Indic/Arabic/CJK marks intact. */
export function foldText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’‘`]/g, "'");
}

const LATIN_ONLY = /^[a-z0-9\s'.-]+$/i;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface AliasEntry {
  alias: string;
  folded: string;
  latin: boolean;
  city: KnownCity;
}

const ALIAS_ENTRIES: AliasEntry[] = KNOWN_CITIES.flatMap((city) =>
  city.aliases.map((alias) => {
    const folded = foldText(alias);
    return { alias, folded, latin: LATIN_ONLY.test(folded), city };
  }),
).sort((a, b) => b.folded.length - a.folded.length);

/**
 * Find a known city mentioned anywhere in the text. Longest aliases win and
 * space-delimited (Latin) aliases must match on word boundaries.
 */
export function findKnownCity(text: string): KnownCity | null {
  const folded = foldText(text);
  for (const entry of ALIAS_ENTRIES) {
    if (!entry.folded) continue;
    if (entry.latin) {
      const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(entry.folded)}(?=$|[^a-z0-9])`, 'u');
      if (pattern.test(folded)) return entry.city;
    } else if (folded.includes(entry.folded)) {
      return entry.city;
    }
  }
  return null;
}
