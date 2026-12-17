import { type LangCode, type LanguageSetting, langCodeFromTag } from './languages';
import { findKnownCity, foldText, type KnownCity } from './cities';

export type Intent =
  | 'weather_now'
  | 'temperature'
  | 'rain'
  | 'umbrella'
  | 'snow'
  | 'travel'
  | 'safety'
  | 'explain'
  | 'unknown';

export type TimeWindow = 'today' | 'tomorrow';

export interface QuestionPlan {
  lang: LangCode;
  intent: Intent;
  when: TimeWindow;
  /** A city from the built-in gazetteer (no network lookup needed). */
  city: KnownCity | null;
  /** A place name extracted from the sentence, to be resolved via geocoding. */
  cityQuery: string | null;
  /** True when `lang` came from automatic script/marker detection. */
  languageWasDetected: boolean;
}

interface LangKeywords {
  umbrella: string[];
  snow: string[];
  rain: string[];
  travel: string[];
  safety: string[];
  explain: string[];
  temperature: string[];
  weather: string[];
  tomorrow: string[];
}

const EN: LangKeywords = {
  umbrella: ['umbrella', 'umbrellas', 'raincoat', 'rain jacket', 'raincoat'],
  snow: ['snow', 'snowing', 'snowfall', 'snowy', 'blizzard', 'sleet'],
  rain: ['rain', 'raining', 'rainy', 'rainfall', 'showers', 'precipitation', 'drizzle', 'wet weather'],
  travel: ['travel', 'traveling', 'travelling', 'trip', 'journey', 'drive', 'driving', 'commute', 'commuting', 'road', 'roads', 'flight', 'fly', 'go out', 'going out', 'head out', 'set out'],
  safety: ['safety', 'safe', 'precaution', 'precautions', 'advice', 'tips', 'recommendation', 'recommendations', 'guidance', 'what should i do', 'how to stay safe', 'stay safe'],
  explain: ['explain', 'why', 'what does the forecast mean', 'describe the weather', 'weather explained'],
  temperature: ['temperature', 'temp', 'how cold', 'how hot', 'how warm', 'degrees', 'celsius', 'fahrenheit'],
  weather: ['weather', 'forecast', 'climate', 'outside', 'conditions', 'how is it'],
  tomorrow: ['tomorrow', 'tmrw', 'tommorow'],
};

const KEYWORDS: Record<LangCode, LangKeywords> = {
  en: EN,
  fr: {
    umbrella: ['parapluie', 'parapluies', 'imperméable', 'impermeable', 'k-way'],
    snow: ['neige', 'neiger', 'enneigé', 'enneige', 'chutes de neige', 'verglas'],
    rain: ['pluie', 'pleuvoir', 'pluvieux', 'averses', 'bruine', 'précipitations', 'precipitations', 'pleuvera'],
    travel: ['voyager', 'voyage', 'trajet', 'trajets', 'déplacement', 'deplacement', 'conduire', 'route', 'routes', 'partir', 'sortir', 'vol', 'aller au travail'],
    safety: ['sécurité', 'securite', 'conseils', 'conseil', 'précautions', 'precautions', 'recommandations', 'recommandation', 'rester en sécurité', 'danger'],
    explain: ['expliquer', 'explique', 'expliquez', 'pourquoi', 'explication'],
    temperature: ['température', 'temperature', 'degrés', 'degres', 'combien fait-il', 'ressenti'],
    weather: ['météo', 'meteo', 'temps', 'prévisions', 'previsions', 'climat', 'quel temps'],
    tomorrow: ['demain'],
  },
  es: {
    umbrella: ['paraguas', 'impermeable', 'chubasquero'],
    snow: ['nieve', 'nevar', 'nevada', 'nevadas', 'hielo', 'granizo'],
    rain: ['lluvia', 'llover', 'lloverá', 'llovera', 'lluvias', 'chubascos', 'llovizna', 'precipitación', 'precipitacion'],
    travel: ['viajar', 'viaje', 'viajes', 'conducir', 'carretera', 'carreteras', 'desplazamiento', 'salir', 'ir al trabajo', 'vuelo', 'traslado'],
    safety: ['seguridad', 'seguro', 'segura', 'consejos', 'consejo', 'precauciones', 'precaución', 'precaucion', 'recomendaciones', 'recomendación', 'recomendacion', 'cuidado', 'protegerte'],
    explain: ['explicar', 'explica', 'explícame', 'explicame', 'por qué', 'por que', 'porque', 'explicación', 'explicacion'],
    temperature: ['temperatura', 'grados', 'cuánto hace', 'cuanto hace', 'hace frío', 'hace frio', 'hace calor', 'sensación térmica', 'sensacion termica'],
    weather: ['tiempo', 'clima', 'pronóstico', 'pronostico', 'predicción', 'prediccion', 'qué tiempo', 'que tiempo'],
    tomorrow: ['mañana', 'manana'],
  },
  de: {
    umbrella: ['regenschirm', 'schirm', 'regenjacke', 'regenmantel'],
    snow: ['schnee', 'schneien', 'schneit', 'schneefall', 'glätte', 'glaette', 'glatteis', 'hagel'],
    rain: ['regen', 'regnet', 'regnen', 'regenfälle', 'regenfaelle', 'schauer', 'nieselregen', 'niederschlag'],
    travel: ['reisen', 'reise', 'fahrt', 'fahren', 'autofahren', 'unterwegs', 'ausflug', 'pendeln', 'flug', 'rausgehen', 'losfahren'],
    safety: ['sicherheit', 'sicher', 'vorsicht', 'tipps', 'tipp', 'hinweise', 'hinweis', 'empfehlungen', 'empfehlung', 'schutz', 'maßnahmen', 'massnahmen', 'rat'],
    explain: ['erklären', 'erklaeren', 'erkläre', 'erklaere', 'erklär', 'erklaer', 'warum', 'wieso', 'weshalb', 'erklärung', 'erklaerung'],
    temperature: ['temperatur', 'temperaturen', 'grad', 'grade', 'wie kalt', 'wie warm', 'wie heiß', 'wie heiss', 'gefühlt', 'gefuehlt', 'kälte', 'kaelte'],
    weather: ['wetter', 'vorhersage', 'prognose', 'wetterbericht', 'klima', 'wetterlage'],
    tomorrow: ['morgen'],
  },
  pt: {
    umbrella: ['guarda-chuva', 'guarda chuva', 'guarda-chuvas', 'capa de chuva', 'impermeável', 'impermeavel', 'sombrinha'],
    snow: ['neve', 'nevar', 'nevando', 'nevada', 'gelo', 'granizo'],
    rain: ['chuva', 'chover', 'chovendo', 'chuvas', 'pancadas', 'garoa', 'precipitação', 'precipitacao'],
    travel: ['viajar', 'viagem', 'viagens', 'dirigir', 'estrada', 'estradas', 'deslocamento', 'sair', 'ir trabalhar', 'voo', 'passeio', 'locomoção', 'locomocao'],
    safety: ['segurança', 'seguranca', 'seguro', 'segura', 'dicas', 'dica', 'conselhos', 'conselho', 'cuidados', 'cuidado', 'recomendações', 'recomendacoes', 'recomendação', 'recomendacao', 'precauções', 'precaucoes', 'proteção', 'protecao'],
    explain: ['explicar', 'explica', 'explique', 'por que', 'porque', 'porquê', 'explicação', 'explicacao'],
    temperature: ['temperatura', 'temperaturas', 'graus', 'quão frio', 'quo frio', 'sensação térmica', 'sensacao termica', 'frio', 'calor'],
    weather: ['tempo', 'clima', 'previsão', 'previsao', 'previsões', 'previsoes', 'meteorologia'],
    tomorrow: ['amanhã', 'amanha'],
  },
  ar: {
    umbrella: ['مظلة', 'مظله', 'شمسية', 'شمسيه', 'معطف مطر', 'معطف واق من المطر'],
    snow: ['ثلج', 'ثلوج', 'تثلج', 'تساقط الثلوج', 'جليد', 'برد'],
    rain: ['مطر', 'أمطار', 'امطار', 'تمطر', 'ممطر', 'هطول', 'زخات', 'رذاذ'],
    travel: ['السفر', 'سفر', 'أسافر', 'اسافر', 'تنقل', 'قيادة', 'القيادة', 'رحلة', 'رحلات', 'طريق', 'الطريق', 'الخروج', 'أخرج', 'اخرج'],
    safety: ['السلامة', 'سلامة', 'نصائح', 'نصيحة', 'نصيحه', 'احتياطات', 'احتياط', 'توصيات', 'توصية', 'أمان', 'امان', 'آمن', 'آمنة', 'حماية', 'وقاية'],
    explain: ['اشرح', 'اشرحي', 'فسر', 'فسري', 'لماذا', 'شرح', 'توضيح', 'ما سبب'],
    temperature: ['درجة الحرارة', 'درجه الحراره', 'الحرارة', 'حرارة', 'درجات', 'كم درجة', 'كم البرد'],
    weather: ['الطقس', 'طقس', 'الجو', 'توقعات', 'التوقعات', 'تنبؤ', 'حالة الطقس', 'الأرصاد', 'الارصاد'],
    tomorrow: ['غدا', 'غدًا', 'غداً', 'بكرة', 'الغد'],
  },
  hi: {
    umbrella: ['छाता', 'छाते', 'छतरी', 'रेनकोट', 'बरसाती'],
    snow: ['बर्फ़', 'बर्फ', 'बर्फबारी', 'बर्फ़बारी', 'हिमपात', 'बर्फीला', 'बर्फ़ीली', 'ओला', 'ओले'],
    rain: ['बारिश', 'बरसात', 'वर्षा', 'बारिस', 'मूसलाधार', 'फुहार', 'बूंदाबांदी', 'बूँदाबाँदी'],
    travel: ['यात्रा', 'सफर', 'सफ़र', 'घूमने', 'जाना', 'ड्राइव', 'सड़क', 'ट्रिप', 'निकलना', 'उड़ान'],
    safety: ['सुरक्षा', 'सुझाव', 'सलाह', 'सावधानी', 'एहतियात', 'बचाव', 'सुरक्षित'],
    explain: ['समझाइए', 'समझाओ', 'समझाएं', 'समझाएँ', 'क्यों', 'व्याख्या', 'कारण'],
    temperature: ['तापमान', 'गर्मी', 'ठंड', 'सर्दी', 'डिग्री', 'कितनी ठंड', 'कितनी गर्मी', 'कैसी ठंड'],
    weather: ['मौसम', 'पूर्वानुमान', 'जलवायु', 'माहौल'],
    tomorrow: ['कल', 'आने वाला कल', 'कल का'],
  },
  kn: {
    umbrella: ['ಛತ್ರಿ', 'ಛತ್ರಿಯನ್ನು', 'ಕೊಡೆ', 'ರೇನ್‌ಕೋಟ್', 'ರೇನ್ಕೋಟ್'],
    snow: ['ಹಿಮ', 'ಹಿಮಪಾತ', 'ಹಿಮಬಿರಿ', 'ಮಂಜುಗಡ್ಡೆ', 'ಆಲಿಕಲ್ಲು'],
    rain: ['ಮಳೆ', 'ಮಳೆಯ', 'ಮಳೆಗೆ', 'ಬಿರುಮಳೆ', 'ತುಂತುರು', 'ಜಿಟಿಜಿಟಿ'],
    travel: ['ಪ್ರಯಾಣ', 'ಪ್ರಯಾಣಿಸ', 'ಪ್ರವಾಸ', 'ಸಂಚಾರ', 'ಚಲನೆ', 'ಡ್ರೈವಿಂಗ್', 'ರಸ್ತೆ', 'ಹೊರಡು', 'ಹೊರಗೆ ಹೋಗ', 'ವಿಮಾನ'],
    safety: ['ಸುರಕ್ಷತೆ', 'ಸುರಕ್ಷಿತ', 'ಸಲಹೆ', 'ಸಲಹೆಗಳು', 'ಮುನ್ನೆಚ್ಚರಿಕೆ', 'ಎಚ್ಚರಿಕೆ', 'ರಕ್ಷಣೆ', 'ಕಾಳಜಿ'],
    explain: ['ವಿವರಿಸಿ', 'ವಿವರಣೆ', 'ವಿವರಿಸು', 'ಏಕೆ', 'ಯಾಕೆ', 'ಕಾರಣ'],
    temperature: ['ತಾಪಮಾನ', 'ಬಿಸಿ', 'ಚಳಿ', 'ಡಿಗ್ರಿ', 'ಎಷ್ಟು ಚಳಿ', 'ಎಷ್ಟು ಬಿಸಿ', 'ಉಷ್ಣತೆ'],
    weather: ['ಹವಾಮಾನ', 'ಮುನ್ಸೂಚನೆ', 'ವಾತಾವರಣ', 'ಹವೆ'],
    tomorrow: ['ನಾಳೆ', 'ನಾಳಿನ'],
  },
  te: {
    umbrella: ['గొడుగు', 'గొడుగును', 'గొడుగుతో', 'రెయిన్‌కోట్', 'రెయిన్‌కోట్'],
    snow: ['మంచు', 'హిమం', 'మంచుకురియడం', 'మంచుబండ', 'వడగండ్లు'],
    rain: ['వర్షం', 'వర్షాలు', 'వాన', 'వానలు', 'జల్లులు', 'భారీ వర్షం', 'తుంపర్లు'],
    travel: ['ప్రయాణం', 'ప్రయాణించ', 'ట్రిప్', 'పయనం', 'ప్రయాణాలు', 'డ్రైవింగ్', 'రోడ్డు', 'బయలుదేర', 'వెళ్లడం', 'విమానం'],
    safety: ['భద్రత', 'భద్రతా', 'సురక్షిత', 'జాగ్రత్తలు', 'సూచనలు', 'సలహాలు', 'హెచ్చరికలు', 'రక్షణ'],
    explain: ['వివరించండి', 'వివరణ', 'వివరించు', 'ఎందుకు', 'ఎందుకంటే', 'కారణం'],
    temperature: ['ఉష్ణోగ్రత', 'ఉష్ణోగ్రతలు', 'చలి', 'వేడి', 'డిగ్రీలు', 'ఎంత చలి', 'ఎంత వేడి'],
    weather: ['వాతావరణం', 'వాతావరణ', 'ముందస్తు సూచన', 'వాతావరణ సూచన'],
    tomorrow: ['రేపు', 'రేపటి'],
  },
  ta: {
    umbrella: ['குடை', 'குடையை', 'குடையுடன்', 'ரெயின்கோட்', 'மழைக்கோட்'],
    snow: ['பனி', 'பனிப்பொழிவு', 'பனித்தூவல்', 'உறைபனி', 'ஆலங்கட்டி'],
    rain: ['மழை', 'மழையா', 'தூறல்', 'கனமழை', 'பெய்யுமா', 'பெய்யும்'],
    travel: ['பயணம்', 'பயணிக்க', 'டிரிப்', 'பயணங்கள்', 'வாகனம்', 'ஓட்டுதல்', 'சாலை', 'வெளியே செல்', 'புறப்படு', 'விமானம்'],
    safety: ['பாதுகாப்பு', 'பாதுகாப்பான', 'பாதுகாப்பானதா', 'ஆலோசனை', 'ஆலோசனைகள்', 'எச்சரிக்கை', 'முன்னெச்சரிக்கை', 'கவனம்', 'பரிந்துரை', 'பரிந்துரைகள்'],
    explain: ['விளக்குங்கள்', 'விளக்கம்', 'விளக்கு', 'ஏன்', 'எதற்கு', 'காரணம்'],
    temperature: ['வெப்பநிலை', 'வெப்பநிலையை', 'சூடு', 'குளிர்', 'டிகிரி', 'எவ்வளவு குளிர்', 'எவ்வளவு சூடு'],
    weather: ['வானிலை', 'வானிலையை', 'வானிலை முன்னறிவிப்பு', 'முன்னறிவிப்பு'],
    tomorrow: ['நாளை', 'நாளைய'],
  },
  ja: {
    umbrella: ['傘', 'かさ', 'レインコート', '雨具'],
    snow: ['雪', 'ゆき', '積雪', '降雪', '吹雪', 'みぞれ'],
    rain: ['雨', 'あめ', '降雨', '降水', 'にわか雨', '小雨', '大雨', '雷雨'],
    travel: ['旅行', '移動', '運転', '外出', '出張', 'ドライブ', '観光', '通勤', '旅'],
    safety: ['安全', 'アドバイス', '注意', '対策', '心得', '備え', '気をつける', '危険'],
    explain: ['説明', 'なぜ', 'どうして', '理由', '解説', '詳しく'],
    temperature: ['気温', '温度', '何度', '寒さ', '暑さ', '暖かさ'],
    weather: ['天気', '天候', '予報', '気象', '空模様'],
    tomorrow: ['明日', 'あした', 'あす', '翌日'],
  },
  ko: {
    umbrella: ['우산', '우비', '판초'],
    snow: ['눈이', '눈이 와', '눈이 올', '눈 올', '눈 오', '눈 예보', '눈 소식', '폭설', '대설'],
    rain: ['비가', '비와', '비는', '비 올', '비 오', '비 예보', '비 소식', '장마', '소나기', '폭우', '강수'],
    travel: ['여행', '이동', '운전', '출장', '드라이브', '외출', '통근', '비행기', '기차', '출발', '나들이'],
    safety: ['안전', '주의', '수칙', '대비', '조언', '팁', '권장', '위험'],
    explain: ['설명', '왜', '이유', '왜냐', '자세히'],
    temperature: ['기온', '온도', '몇 도', '추위', '더위'],
    weather: ['날씨', '기상', '예보', '일기예보', '기후'],
    tomorrow: ['내일', '명일'],
  },
  zh: {
    umbrella: ['伞', '傘', '雨伞', '雨傘', '雨具', '雨衣', '带伞', '帶傘'],
    snow: ['下雪', '雪', '降雪', '积雪', '積雪', '暴雪', '雨夹雪', '雨夾雪'],
    rain: ['下雨', '降雨', '雨天', '雨', '会不会下雨', '會下雨', '有雨', '阵雨', '陣雨', '雷阵雨', '雷陣雨', '暴雨', '小雨', '大雨'],
    travel: ['出行', '旅游', '旅遊', '旅行', '开车', '開車', '出门', '出門', '外出', '通勤', '航班', '高铁', '高鐵', '自驾', '自駕', '行程', '路上'],
    safety: ['安全', '建议', '建議', '注意', '防护', '防護', '预防', '預防', '提醒', '措施', '注意事项', '注意事項', '怎么办', '怎麼辦'],
    explain: ['解释', '解釋', '说明', '說明', '为什么', '為什麼', '为何', '為何', '原因', '怎么回事', '怎麼回事'],
    temperature: ['气温', '氣溫', '温度', '溫度', '多少度', '几度', '幾度', '冷吗', '冷嗎', '热吗', '熱嗎', '冷不冷', '热不热', '熱不熱'],
    weather: ['天气', '天氣', '预报', '預報', '气象', '氣象', '气候', '氣候'],
    tomorrow: ['明天', '明日', '明早'],
  },
};

const STOPWORDS: Record<LangCode, string[]> = {
  en: ['today', 'tomorrow', 'now', 'currently', 'please', 'like', 'the', 'a', 'an', 'at', 'moment', 'tonight', 'this', 'week', 'weekend', 'outside', 'weather', 'forecast', 'temperature', 'rain', 'raining', 'snow', 'umbrella', 'travel', 'travelling', 'traveling', 'safe', 'safety', 'tips', 'advice', 'recommendations', 'explain', 'why', 'what', 'is', 'it', 'will', 'going', 'to', 'do', 'i', 'need', 'carry', 'should', 'in', 'on', 'for', 'tell', 'me', 'about', 'good', 'bad', 'cold', 'hot', 'warm', 'degrees', 'day', 'morning', 'evening', 'afternoon', 'and', 'or', 'near', 'around', 'city', 'there', 'here', 'right', 'be', 'my', 'our', 'currently'],
  fr: ["aujourd'hui", 'aujourdhui', 'demain', 'maintenant', 'svp', "s'il vous plaît", "s'il vous plait", 's il vous plait', 'please', 'le', 'la', 'les', "l'", 'un', 'une', 'des', 'du', 'de', 'en', 'a', 'à', 'au', 'aux', 'est', 'il', 'elle', 'fait', 'quel', 'quelle', 'temps', 'météo', 'meteo', 'va', 't', 'y', 'avoir', 'pour', 'aujourd', 'hui', "s'il", 'vous', 'plaît', 'plait', 'city', 'ville', 'like', 'mon', 'ma', 'mes', 'ce', 'cette', 'dans', 'sur', 'par', 'avec', 'et', 'ou', 'du', 'aujourd’hui'],
  es: ['hoy', 'mañana', 'manana', 'ahora', 'por', 'favor', 'porfavor', 'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'de', 'del', 'en', 'a', 'al', 'que', 'qué', 'hace', 'tiempo', 'clima', 'pronóstico', 'pronostico', 'va', 'llover', 'seguro', 'es', 'viajar', 'cuál', 'cual', 'ciudad', 'mi', 'tu', 'su', 'mis', 'tus', 'sus', 'esta', 'este', 'como', 'cómo', 'está', 'esta', 'porque', 'y', 'o', 'con', 'para', 'hay', 'me', 'puedes', 'decir', 'dime'],
  de: ['heute', 'morgen', 'jetzt', 'gerade', 'bitte', 'der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'einer', 'in', 'im', 'am', 'an', 'ist', 'es', 'wie', 'wird', 'werden', 'wetter', 'temperatur', 'regen', 'schnee', 'schirm', 'regenschirm', 'sicher', 'reisen', 'fahren', 'stadt', 'zur', 'zeit', 'nahe', 'nähe', 'bei', 'und', 'oder', 'mit', 'für', 'fuer', 'mir', 'mich', 'ich', 'du', 'kannst', 'sagen', 'gerade', 'wohl', 'moment', 'gerade', 'mal', 'denn', 'eigentlich'],
  pt: ['hoje', 'amanhã', 'amanha', 'agora', 'por', 'favor', 'porfavor', 'o', 'a', 'os', 'as', 'um', 'uma', 'uns', 'umas', 'de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'nos', 'nas', 'que', 'está', 'esta', 'tempo', 'clima', 'previsão', 'previsao', 'vai', 'chover', 'seguro', 'viajar', 'qual', 'cidade', 'meu', 'minha', 'meus', 'minhas', 'como', 'é', 'e', 'ou', 'com', 'para', 'porque', 'me', 'pode', 'dizer'],
  ar: ['اليوم', 'غدا', 'غدًا', 'غداً', 'الغد', 'الآن', 'الان', 'حاليا', 'حالياً', 'من', 'فضلك', 'لو', 'سمحت', 'في', 'ب', 'هل', 'ما', 'هو', 'هي', 'كيف', 'حالة', 'الطقس', 'طقس', 'الجو', 'جو', 'توقعات', 'التوقعات', 'درجة', 'الحرارة', 'مطر', 'أمطار', 'تمطر', 'ثلج', 'ثلوج', 'مظلة', 'سفر', 'السفر', 'آمن', 'آمنة', 'سلامة', 'السلامة', 'نصائح', 'توصيات', 'اشرح', 'لماذا', 'مدينة', 'لي', 'هل', 'متى', 'هذا', 'هذه', 'عن', 'إلى', 'الى', 'على', 'مع', 'و', 'أو', 'او', 'ال', 'يا'],
  hi: ['आज', 'कल', 'अभी', 'अब', 'फिलहाल', 'कृपया', 'का', 'की', 'के', 'में', 'पर', 'से', 'को', 'है', 'हैं', 'होगा', 'होगी', 'होगा', 'कैसा', 'कैसी', 'कैसे', 'क्या', 'कितना', 'कितनी', 'बताइए', 'बताओ', 'मौसम', 'तापमान', 'बारिश', 'बर्फ़', 'बर्फ', 'छाता', 'छतरी', 'यात्रा', 'सुरक्षा', 'सुझाव', 'सलाह', 'समझाइए', 'शहर', 'रहा', 'रही', 'रहे', 'चाहिए', 'मुझे', 'मैं', 'आने', 'वाला', 'हवा', 'यह', 'वह', 'कौन', 'कौनसा', 'लिए', 'तो', 'भी', 'और', 'या', 'कोई', 'कुछ', 'बता', 'दीजिए', 'दीजिये', 'करना', 'करें', 'हूँ', 'हूं'],
  kn: ['ಇಂದು', 'ನಾಳೆ', 'ಈಗ', 'ದಯವಿಟ್ಟು', 'ಅಲ್ಲಿ', 'ಇಲ್ಲಿ', 'ನಲ್ಲಿ', 'ದಲ್ಲಿ', 'ಯಲ್ಲಿ', 'ರಲ್ಲಿ', 'ನ', 'ದ', 'ಯ', 'ಅ', 'ಇ', 'ಆ', 'ಗೆ', 'ಕ್ಕೆ', 'ಅನ್ನು', 'ಎಂದು', 'ಏನು', 'ಹೇಗಿದೆ', 'ಹೇಗೆ', 'ಇದೆ', 'ಇವೆ', 'ಆಗುತ್ತದೆ', 'ಆಗುತ್ತದೆಯೇ', 'ಸಾಧ್ಯತೆ', 'ನಗರ', 'ಹವಾಮಾನ', 'ತಾಪಮಾನ', 'ಮಳೆ', 'ಹಿಮ', 'ಛತ್ರಿ', 'ಪ್ರಯಾಣ', 'ಸುರಕ್ಷತೆ', 'ಸಲಹೆ', 'ವಿವರಿಸಿ', 'ಮತ್ತು', 'ಅಥವಾ', 'ಈ', 'ಆ', 'ಒಂದು', 'ಗಾಗಿ', 'ಬಗ್ಗೆ', 'ನನಗೆ', 'ನಾನು', 'ದಯವಿಟ್ಟು', 'ಸ್ವಲ್ಪ', 'ಹೇಳಿ'],
  te: ['ఈరోజు', 'రేపు', 'ఇప్పుడు', 'దయచేసి', 'లో', 'లోని', 'లోన', 'కి', 'కు', 'నుండి', 'ఎలా', 'ఉంది', 'ఉన్నాయి', 'ఏమిటి', 'ఏమి', 'ఎంత', 'ఉంటుంది', 'పడుతుందా', 'అవకాశం', 'నగరం', 'వాతావరణం', 'ఉష్ణోగ్రత', 'వర్షం', 'మంచు', 'గొడుగు', 'ప్రయాణం', 'భద్రత', 'సూచనలు', 'సలహాలు', 'వివరించండి', 'మరియు', 'లేదా', 'ఈ', 'ఆ', 'ఒక', 'కోసం', 'గురించి', 'నాకు', 'నేను', 'చెప్పండి', 'కాస్త'],
  ta: ['இன்று', 'நாளை', 'இப்போது', 'தயவுசெய்து', 'இல்', 'யில்', 'வில்', 'யின்', 'இன்', 'ஐ', 'யை', 'உடன்', 'இலிருந்து', 'இருந்து', 'எப்படி', 'உள்ளது', 'உள்ளன', 'என்ன', 'எவ்வளவு', 'பெய்யுமா', 'பெய்யும்', 'வாய்ப்பு', 'நகரம்', 'வானிலை', 'வெப்பநிலை', 'மழை', 'பனி', 'குடை', 'பயணம்', 'பாதுகாப்பு', 'ஆலோசனை', 'விளக்குங்கள்', 'மற்றும்', 'அல்லது', 'இந்த', 'அந்த', 'ஒரு', 'க்காக', 'பற்றி', 'எனக்கு', 'நான்', 'சொல்லுங்கள்', 'கொஞ்சம்'],
  ja: ['今日', '明日', 'あした', 'あす', '今', '現在', '今すぐ', '教えて', 'ください', 'ですか', 'ますか', 'の', 'は', 'が', 'を', 'に', 'で', 'と', 'も', 'どんな', 'どう', '天気', '気温', '温度', '雨', '雪', '傘', '旅行', '移動', '安全', 'アドバイス', '説明', 'について', '教えてください', 'でしょうか', 'かな', 'ですか？', 'ますか？', 'て', 'た', 'です', 'ます', 'する', 'した', 'city', 'please'],
  ko: ['오늘', '내일', '지금', '현재', '어때', '어때요', '알려줘', '알려주세요', '은', '는', '이', '가', '의', '에서', '에', '도', '좀', 'please', '날씨', '기온', '온도', '비가', '비와', '비는', '비', '눈이', '눈', '우산', '여행', '이동', '안전', '설명', '해요', '하나요', '할까', '할까요', '올까', '올까요', '와요', '있나요', '있어요', '궁금해요', '궁금해', '알고', '싶어요', '싶어', '어떄요', '어떤가요', '어떤지', '려고', '하려고', '으로', '로', '만', '좀', '제발'],
  zh: ['今天', '明天', '明日', '现在', '現在', '目前', '请问', '請問', '的', '了', '吗', '嗎', '呢', '啊', '吧', '会', '會', '要', '能', '可能', '怎么样', '怎麼樣', '如何', '天气', '天氣', '气温', '氣溫', '温度', '溫度', '下雨', '降雨', '下雪', '雪', '雨', '伞', '傘', '出行', '旅行', '旅游', '旅遊', '安全', '建议', '建議', '解释', '解釋', '说明', '說明', '为什么', '為什麼', '城市', '这里', '這裡', '那里', '那裡', '我们', '我們', '我', '你', '在', '去', '到', '从', '從', '和', '或', '请', '請', '一下', '会不会', '會不會', '有没有', '有沒有', '怎么样呢', 'please'],
};

const LEADING_NOISE = new Set([
  'the', 'a', 'an', 'le', 'la', 'les', 'un', 'une', 'des', 'el', 'los', 'las', 'o', 'os', 'as', 'um', 'uma',
  'der', 'die', 'das', 'den', 'dem', 'il', 'lo', 'gli', 'i', 'please', 'por', 'favor', 's il', 'vous', 'plait', 'plaît',
  'कृपया', 'आज', 'कल', 'अभी', 'ದಯವಿಟ್ಟು', 'ಇಂದು', 'ನಾಳೆ', 'ದయచేసి', 'ఈరోజు', 'రేపు', 'தயவுசெய்து', 'இன்று', 'நாளை',
  'today', 'tomorrow', 'now', 'currently', 'please', 'aujourd hui', "aujourd'hui", 'demain', 'heute', 'morgen', 'jetzt', 'hoy', 'mañana', 'manana', 'ahora', 'hoje', 'amanhã', 'amanha', 'agora',
  'اليوم', 'غدا', 'غدًا', 'الآن', 'الان', 'حاليا', 'حالياً', 'من', 'فضلك', 'في',
]);

const EXTRACTION_INTENTS = new Set<Intent>(['weather_now', 'temperature', 'rain', 'umbrella', 'snow', 'travel', 'explain']);

const EXTRACT_PATTERNS: Record<LangCode, { source: 'folded' | 'raw'; pattern: RegExp }[]> = {
  en: [{ source: 'folded', pattern: /\b(?:in|at|near|around)\s+(.+)$/u }],
  fr: [
    { source: 'raw', pattern: /\bà\s+(.+)$/u },
    { source: 'folded', pattern: /\b(?:au|aux|dans|pres de)\s+(.+)$/u },
  ],
  es: [{ source: 'folded', pattern: /\b(?:en|cerca de|hacia)\s+(.+)$/u }],
  de: [{ source: 'folded', pattern: /\b(?:in|nahe|bei|nach)\s+(.+)$/u }],
  pt: [{ source: 'folded', pattern: /\b(?:em|no|na|perto de)\s+(.+)$/u }],
  ar: [
    { source: 'folded', pattern: /(?:^|\s)في\s+(.+)$/u },
    { source: 'folded', pattern: /(?:^|\s)بمدينة\s+(.+)$/u },
  ],
  hi: [
    {
      source: 'folded',
      pattern: /([\p{L}\p{M}]+(?:\s+[\p{L}\p{M}]+){0,2})\s+(?:में|मे|का|की|के)\s+(?:\S+\s+){0,2}?(?:मौसम|तापमान|बारिश|बर्फ़|बर्फ|छाता|छतरी|यात्रा|सफ़र|सफर|सुरक्षा|सुझाव)/u,
    },
  ],
  kn: [
    {
      source: 'folded',
      pattern: /([\p{L}\p{M}\u200c\u200d]+(?:ನಲ್ಲಿ|ನಲಿ|ದಲ್ಲಿ|ಯಲ್ಲಿ|ಲ್ಲಿ|ಿಗೆ|ಗೆ))\s+(?:\S+\s+){0,2}?(?:ಹವಾಮಾನ|ತಾಪಮಾನ|ಮಳೆ|ಹಿಮ|ಛತ್ರಿ|ಪ್ರಯಾಣ|ಸುರಕ್ಷತೆ)/u,
    },
  ],
  te: [
    {
      source: 'folded',
      pattern: /([\p{L}\p{M}\u200c\u200d]+(?:లోని|లోన|లో|కి|కు))\s+(?:\S+\s+){0,2}?(?:వాతావరణం|ఉష్ణోగ్రత|వర్షం|మంచు|గొడుగు|ప్రయాణం|భద్రత)/u,
    },
  ],
  ta: [
    {
      source: 'folded',
      pattern: /([\p{L}\p{M}\u200c\u200d]+(?:யில்|வில்|இல்|ில்|யின்|ின்|க்கு))\s+(?:\S+\s+){0,2}?(?:வானிலை|வெப்பநிலை|மழை|பனி|குடை|பயணம்|பாதுகாப்பு)/u,
    },
  ],
  ja: [
    { source: 'folded', pattern: /^(.+?)の(?:天気|気温|温度|雨|雪|傘|降水|予報|移動|旅行|様子|寒さ|暑さ)/u },
    { source: 'folded', pattern: /^(.+?)(?:は|って)(?:どんな)?(?:天気|気温|温度|雨|雪|傘|予報)/u },
  ],
  zh: [
    { source: 'folded', pattern: /^([^，,。？?！!]{1,24}?)(?:的)?(?:天气|天氣|气温|氣溫|温度|溫度|下雨|降雨|会不会下雨|會下雨|下雪|會不會下雪|带伞|帶傘|出行|旅游|旅遊|旅行)/u },
  ],
  ko: [
    { source: 'folded', pattern: /^(.+?)(?:의|은|는|에서|에|도)?\s*(?:날씨|기온|온도|비가|비와|비는|비|눈이|눈|우산|여행|이동|출장|안전)/u },
  ],
};

const SCRIPT_SUFFIXES: Partial<Record<LangCode, string[]>> = {
  kn: ['ನಲ್ಲಿ', 'ನಲಿ', 'ದಲ್ಲಿ', 'ಯಲ್ಲಿ', 'ಲ್ಲಿ', 'ಿಗೆ', 'ಗೆ'],
  te: ['లోని', 'లోన', 'లో', 'కి', 'కు'],
  ta: ['யில்', 'வில்', 'இல்', 'ில்', 'யின்', 'ின்', 'க்கு'],
  ko: ['에서', '의', '은', '는', '에', '도', '이', '가'],
};

const ZH_TRAILING = ['會不會', '会不会', '可能', '的', '了', '吗', '嗎', '呢', '啊', '吧', '会', '會', '要', '能'];
const ZH_LEADING = ['请问', '請問', '在', '去', '到', '从', '從'];

function hasNoSpaceScript(value: string): boolean {
  return /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/u.test(value);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Match a keyword on word boundaries for spaced scripts, by substring for CJK/Hangul. */
export function containsKeyword(foldedText: string, keyword: string): boolean {
  const foldedKeyword = foldText(keyword);
  if (!foldedKeyword) return false;
  if (hasNoSpaceScript(foldedKeyword)) return foldedText.includes(foldedKeyword);
  const pattern = new RegExp(`(?<![\\p{L}\\p{M}])${escapeRegExp(foldedKeyword)}(?![\\p{L}\\p{M}])`, 'u');
  return pattern.test(foldedText);
}

function anyKeyword(foldedText: string, keywords: string[]): boolean {
  return keywords.some((keyword) => containsKeyword(foldedText, keyword));
}

const LATIN_MARKERS: { lang: LangCode; re: RegExp }[] = [
  { lang: 'es', re: /[¿¡ñ]/u },
  { lang: 'de', re: /ß/u },
  { lang: 'pt', re: /[ãõ]/u },
];

/**
 * Best-effort language detection for typed or recognised text.
 *
 * Script-based detection is reliable for Devanagari, Kannada, Telugu, Tamil,
 * Arabic, Japanese (kana), Korean (Hangul) and Chinese (Han without kana).
 * Latin-script text is only auto-detected on strong markers (¿¡ñ, ß, ã/õ);
 * everything else falls back to the browser/selected language — we never claim
 * reliable auto-detection for languages that share the Latin alphabet.
 */
export function detectTextLanguage(
  text: string,
  fallback: LangCode,
): { lang: LangCode; detected: boolean } {
  const sample = text.slice(0, 400);
  if (/[\u0900-\u097f]/u.test(sample)) return { lang: 'hi', detected: true };
  if (/[\u0c80-\u0cff]/u.test(sample)) return { lang: 'kn', detected: true };
  if (/[\u0c00-\u0c7f]/u.test(sample)) return { lang: 'te', detected: true };
  if (/[\u0b80-\u0bff]/u.test(sample)) return { lang: 'ta', detected: true };
  if (/[\u0600-\u06ff]/u.test(sample)) return { lang: 'ar', detected: true };
  if (/[\uac00-\ud7af\u1100-\u11ff]/u.test(sample)) return { lang: 'ko', detected: true };
  if (/[\u3040-\u30ff]/u.test(sample)) return { lang: 'ja', detected: true };
  if (/[\u4e00-\u9fff]/u.test(sample)) return { lang: 'zh', detected: true };
  for (const marker of LATIN_MARKERS) {
    if (marker.re.test(sample)) return { lang: marker.lang, detected: true };
  }
  return { lang: fallback, detected: false };
}

export function browserDefaultLanguage(navigatorLanguage?: string): LangCode {
  const tag =
    navigatorLanguage ?? (typeof navigator !== 'undefined' ? navigator.language : undefined);
  return langCodeFromTag(tag) ?? 'en';
}

/** Resolve the reply language and whether it was auto-detected. */
export function resolveLanguage(
  text: string,
  setting: LanguageSetting,
  browserLanguage?: string,
): { lang: LangCode; detected: boolean } {
  const fallback = browserDefaultLanguage(browserLanguage);
  if (setting === 'auto') return detectTextLanguage(text, fallback);
  return { lang: setting, detected: false };
}

function detectIntent(foldedText: string, lang: LangCode): Intent {
  const sets: LangKeywords[] = lang === 'en' ? [EN] : [KEYWORDS[lang], EN];
  const ordered: { intent: Intent; key: keyof LangKeywords }[] = [
    { intent: 'umbrella', key: 'umbrella' },
    { intent: 'snow', key: 'snow' },
    { intent: 'rain', key: 'rain' },
    { intent: 'travel', key: 'travel' },
    { intent: 'safety', key: 'safety' },
    { intent: 'explain', key: 'explain' },
    { intent: 'temperature', key: 'temperature' },
    { intent: 'weather_now', key: 'weather' },
  ];
  for (const { intent, key } of ordered) {
    for (const set of sets) {
      if (anyKeyword(foldedText, set[key])) return intent;
    }
  }
  return 'unknown';
}

function detectWhen(foldedText: string, lang: LangCode): TimeWindow {
  const sets = lang === 'en' ? [EN] : [KEYWORDS[lang], EN];
  for (const set of sets) {
    if (anyKeyword(foldedText, set.tomorrow)) return 'tomorrow';
  }
  return 'today';
}

function isStopToken(token: string, lang: LangCode): boolean {
  if (!token) return true;
  const own = STOPWORDS[lang];
  if (own.includes(token)) return true;
  if (lang !== 'en' && STOPWORDS.en.includes(token)) return true;
  return false;
}

/** Clean a raw captured place phrase into a probable city name. */
export function cleanCityCandidate(raw: string, lang: LangCode): string | null {
  let value = raw.replace(/[\u200c\u200d]/g, '').trim();
  value = value.split(/[?？।.!،؛,，。！!]/u)[0].trim();
  if (!value) return null;

  if (lang === 'zh') {
    let changed = true;
    while (changed) {
      changed = false;
      for (const lead of ZH_LEADING) {
        if (value.startsWith(lead) && value.length > lead.length) {
          value = value.slice(lead.length).trim();
          changed = true;
        }
      }
      for (const tail of ZH_TRAILING) {
        if (value.endsWith(tail) && value.length > tail.length) {
          value = value.slice(0, -tail.length).trim();
          changed = true;
        }
      }
    }
  }

  const suffixes = SCRIPT_SUFFIXES[lang] ?? [];
  if (suffixes.length > 0 && !value.includes(' ')) {
    for (let pass = 0; pass < 2; pass += 1) {
      const suffix = suffixes.find((s) => value.endsWith(s) && value.length - s.length >= 2);
      if (suffix) value = value.slice(0, -suffix.length);
    }
  }

  let tokens = value.split(/\s+/u).filter(Boolean);
  // Drop leading articles / polite words / time words.
  while (tokens.length > 1 && (LEADING_NOISE.has(tokens[0]) || isStopToken(tokens[0], lang))) {
    tokens.shift();
  }
  // Drop trailing question/time/weather words.
  while (tokens.length > 0 && (isStopToken(tokens[tokens.length - 1], lang) || LEADING_NOISE.has(tokens[tokens.length - 1]))) {
    tokens.pop();
  }
  if (lang === 'ko') {
    for (let pass = 0; pass < 2 && tokens.length > 0; pass += 1) {
      const last = tokens[tokens.length - 1];
      const suffix = (SCRIPT_SUFFIXES.ko ?? []).find((s) => last.endsWith(s) && last.length - s.length >= 1);
      if (suffix) tokens[tokens.length - 1] = last.slice(0, -suffix.length);
    }
    while (tokens.length > 0 && isStopToken(tokens[tokens.length - 1], lang)) tokens.pop();
  }

  const candidate = tokens.join(' ').replace(/^[-'’.]+|[-'’.]+$/g, '').trim();
  if (candidate.length < 2 || candidate.length > 48) return null;
  if (tokens.length > 5) return null;
  if (isStopToken(candidate, lang)) return null;
  if (hasNoSpaceScript(candidate) && [...candidate].length < 2) return null;
  return candidate;
}

function extractCityQuery(rawLower: string, folded: string, lang: LangCode): string | null {
  const patterns = EXTRACT_PATTERNS[lang] ?? [];
  for (const { source, pattern } of patterns) {
    const haystack = source === 'raw' ? rawLower : folded;
    const match = pattern.exec(haystack);
    if (match?.[1]) {
      const candidate = cleanCityCandidate(match[1], lang);
      if (candidate) return candidate;
    }
  }
  return null;
}

export interface UnderstandOptions {
  /** The user's explicit language setting, or 'auto'. */
  selected: LanguageSetting;
  browserLanguage?: string;
  /** Force a specific reply language (used when the caller already resolved it). */
  forcedLang?: LangCode;
}

/**
 * Turn a natural-language weather question into a structured plan: reply
 * language, intent, time window and a city (known gazetteer entry or a place
 * name to geocode). Purely deterministic — no AI model is involved.
 */
export function understand(text: string, options: UnderstandOptions): QuestionPlan {
  const rawLower = text.trim().toLowerCase();
  const folded = foldText(text);
  const resolved = options.forcedLang
    ? { lang: options.forcedLang, detected: options.selected === 'auto' && options.forcedLang !== 'en' }
    : resolveLanguage(text, options.selected, options.browserLanguage);
  const lang = resolved.lang;
  const intent = detectIntent(folded, lang);
  const when = detectWhen(folded, lang);

  if (intent === 'unknown') {
    return { lang, intent, when, city: null, cityQuery: null, languageWasDetected: resolved.detected };
  }

  const city = findKnownCity(text);
  let cityQuery: string | null = null;
  if (!city && EXTRACTION_INTENTS.has(intent)) {
    cityQuery = extractCityQuery(rawLower, folded, lang);
  }

  return {
    lang,
    intent,
    when,
    city,
    cityQuery,
    languageWasDetected: resolved.detected,
  };
}

export const INTENT_KEYWORDS_FOR_TESTS = { KEYWORDS, STOPWORDS };
