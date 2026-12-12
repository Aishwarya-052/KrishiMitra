export type MandiRecord = {
  state: string;
  district: string;
  market: string;
  commodity: string;
  variety: string | null;
  arrivalDate: string;
  minPrice: number | null;
  maxPrice: number | null;
  modalPrice: number | null;
};

export type MandiResponse = {
  records: MandiRecord[];
  total: number;
  source: "data.gov.in";
  resourceId: string;
  fetchedAt: string;
  fallbackReason?: string;
};

export type MandiFilters = {
  state?: string;
  district?: string;
  market?: string;
  commodity?: string;
};

export const MANDI_API_KEY_STORAGE_KEY = "krishimitra_datagov_key";

export const INDIAN_STATES_AND_UTS = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
] as const;

export type MandiLanguage = "en" | "kn" | "hi" | "te" | "ta" | "mr";

const mandiTermTranslations: Record<Exclude<MandiLanguage, "en">, Record<string, string>> = {
  kn: {
    Karnataka: "ಕರ್ನಾಟಕ", Maharashtra: "ಮಹಾರಾಷ್ಟ್ರ", "Tamil Nadu": "ತಮಿಳುನಾಡು",
    "Andhra Pradesh": "ಆಂಧ್ರಪ್ರದೇಶ", Telangana: "ತೆಲಂಗಾಣ", Kerala: "ಕೇರಳ",
    Bagalkote: "ಬಾಗಲಕೋಟೆ", Ballari: "ಬಳ್ಳಾರಿ", Belagavi: "ಬೆಳಗಾವಿ",
    "Bengaluru Rural": "ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ", "Bengaluru Urban": "ಬೆಂಗಳೂರು ನಗರ",
    Bidar: "ಬೀದರ್", Chamarajanagar: "ಚಾಮರಾಜನಗರ", Chikkaballapura: "ಚಿಕ್ಕಬಳ್ಳಾಪುರ",
    Chikkamagaluru: "ಚಿಕ್ಕಮಗಳೂರು", Chitradurga: "ಚಿತ್ರದುರ್ಗ",
    "Dakshina Kannada": "ದಕ್ಷಿಣ ಕನ್ನಡ", Davanagere: "ದಾವಣಗೆರೆ", Dharwad: "ಧಾರವಾಡ",
    Gadag: "ಗದಗ", Hassan: "ಹಾಸನ", Haveri: "ಹಾವೇರಿ", Kalaburagi: "ಕಲಬುರಗಿ",
    Kodagu: "ಕೊಡಗು", Kolar: "ಕೋಲಾರ", Koppal: "ಕೊಪ್ಪಳ", Mandya: "ಮಂಡ್ಯ",
    Mysuru: "ಮೈಸೂರು", Raichur: "ರಾಯಚೂರು", Ramanagara: "ರಾಮನಗರ",
    Shivamogga: "ಶಿವಮೊಗ್ಗ", Tumakuru: "ತುಮಕೂರು", Udupi: "ಉಡುಪಿ",
    "Uttara Kannada": "ಉತ್ತರ ಕನ್ನಡ", Vijayanagara: "ವಿಜಯನಗರ",
    Vijayapura: "ವಿಜಯಪುರ", Yadgir: "ಯಾದಗಿರಿ",
    Yeshwanthpur: "ಯಶವಂತಪುರ", Bandipalya: "ಬಂಡಿಪಾಳ್ಯ",
    Tomato: "ಟೊಮೆಟೊ", Ragi: "ರಾಗಿ", Onion: "ಈರುಳ್ಳಿ", Maize: "ಮೆಕ್ಕೆಜೋಳ",
    Paddy: "ಭತ್ತ", Cotton: "ಹತ್ತಿ", Tur: "ತೊಗರಿ", "Tur Dal": "ತೊಗರಿ ಬೇಳೆ",
    Groundnut: "ಶೇಂಗಾ", Arecanut: "ಅಡಿಕೆ", Potato: "ಆಲೂಗಡ್ಡೆ",
    "Green Chilli": "ಹಸಿ ಮೆಣಸಿನಕಾಯಿ", Chilli: "ಮೆಣಸಿನಕಾಯಿ",
    Hybrid: "ಹೈಬ್ರಿಡ್", Local: "ಸ್ಥಳೀಯ", Dry: "ಒಣ", Common: "ಸಾಮಾನ್ಯ",
    Red: "ಕೆಂಪು", "Medium Staple": "ಮಧ್ಯಮ ನಾರು", Rashi: "ರಾಶಿ",
    Mature: "ಪಕ್ವ", Banana: "ಬಾಳೆಹಣ್ಣು", Coconut: "ತೆಂಗಿನಕಾಯಿ", Barley: "ಬಾರ್ಲಿ",
    Apricot: "ಏಪ್ರಿಕಾಟ್", Ginger: "ಶುಂಠಿ", Turmeric: "ಅರಿಶಿನ",
    "Large Cardamom": "ದೊಡ್ಡ ಏಲಕ್ಕಿ", Wheat: "ಗೋಧಿ", Fresh: "ತಾಜಾ",
    Dried: "ಒಣಗಿಸಿದ", Market: "ಮಾರುಕಟ್ಟೆ",
  },
  hi: {
    Karnataka: "कर्नाटक", Maharashtra: "महाराष्ट्र", "Tamil Nadu": "तमिलनाडु",
    "Andhra Pradesh": "आंध्र प्रदेश", Telangana: "तेलंगाना", Kerala: "केरल",
    Bagalkote: "बागलकोट", Ballari: "बल्लारी", Belagavi: "बेलगावी",
    "Bengaluru Rural": "बेंगलुरु ग्रामीण", "Bengaluru Urban": "बेंगलुरु शहरी",
    Bidar: "बीदर", Chamarajanagar: "चामराजनगर", Chikkaballapura: "चिक्कबल्लापुर",
    Chikkamagaluru: "चिक्कमगलूरु", Chitradurga: "चित्रदुर्ग",
    "Dakshina Kannada": "दक्षिण कन्नड़", Davanagere: "दावणगेरे", Dharwad: "धारवाड़",
    Gadag: "गदग", Hassan: "हासन", Haveri: "हावेरी", Kalaburagi: "कलबुर्गी",
    Kodagu: "कोडगु", Kolar: "कोलार", Koppal: "कोप्पल", Mandya: "मांड्या",
    Mysuru: "मैसूरु", Raichur: "रायचूर", Ramanagara: "रामनगर",
    Shivamogga: "शिवमोग्गा", Tumakuru: "तुमकुरु", Udupi: "उडुपी",
    "Uttara Kannada": "उत्तर कन्नड़", Vijayanagara: "विजयनगर",
    Vijayapura: "विजयपुरा", Yadgir: "यादगीर",
    Yeshwanthpur: "यशवंतपुर", Bandipalya: "बंडीपाल्या",
    Tomato: "टमाटर", Ragi: "रागी", Onion: "प्याज", Maize: "मक्का", Paddy: "धान",
    Cotton: "कपास", Tur: "अरहर", "Tur Dal": "अरहर दाल", Groundnut: "मूंगफली",
    Arecanut: "सुपारी", Potato: "आलू", "Green Chilli": "हरी मिर्च",
    Chilli: "मिर्च", Hybrid: "संकर", Local: "स्थानीय", Dry: "सूखा",
    Common: "सामान्य", Red: "लाल", "Medium Staple": "मध्यम रेशा",
    Rashi: "राशि", Mature: "पका हुआ", Banana: "केला", Coconut: "नारियल",
    Barley: "जौ", Apricot: "खुबानी", Ginger: "अदरक", Turmeric: "हल्दी",
    "Large Cardamom": "बड़ी इलायची", Wheat: "गेहूँ", Fresh: "ताज़ा",
    Dried: "सूखा", Market: "बाज़ार",
  },
  te: {
    Karnataka: "కర్ణాటక", Maharashtra: "మహారాష్ట్ర", "Tamil Nadu": "తమిళనాడు",
    "Andhra Pradesh": "ఆంధ్రప్రదేశ్", Telangana: "తెలంగాణ", Kerala: "కేరళ",
    Bagalkote: "బాగల్కోటె", Ballari: "బళ్లారి", Belagavi: "బెలగావి",
    "Bengaluru Rural": "బెంగళూరు గ్రామీణ", "Bengaluru Urban": "బెంగళూరు నగరం",
    Bidar: "బీదర్", Chamarajanagar: "చామరాజనగర", Chikkaballapura: "చిక్కబళ్లాపుర",
    Chikkamagaluru: "చిక్కమగళూరు", Chitradurga: "చిత్రదుర్గ",
    "Dakshina Kannada": "దక్షిణ కన్నడ", Davanagere: "దావణగెరె", Dharwad: "ధారవాడ",
    Gadag: "గదగ్", Hassan: "హాసన్", Haveri: "హావేరి", Kalaburagi: "కలబురగి",
    Kodagu: "కొడగు", Kolar: "కోలార్", Koppal: "కొప్పల్", Mandya: "మండ్య",
    Mysuru: "మైసూరు", Raichur: "రాయచూరు", Ramanagara: "రామనగర",
    Shivamogga: "శివమొగ్గ", Tumakuru: "తుమకూరు", Udupi: "ఉడుపి",
    "Uttara Kannada": "ఉత్తర కన్నడ", Vijayanagara: "విజయనగర",
    Vijayapura: "విజయపుర", Yadgir: "యాదగిరి",
    Yeshwanthpur: "యశ్వంత్‌పూర్", Bandipalya: "బండిపాళ్య",
    Tomato: "టమాటా", Ragi: "రాగి", Onion: "ఉల్లిపాయ", Maize: "మొక్కజొన్న",
    Paddy: "వరి", Cotton: "పత్తి", Tur: "కందులు", "Tur Dal": "కందిపప్పు",
    Groundnut: "వేరుశెనగ", Arecanut: "వక్క", Potato: "బంగాళాదుంప",
    "Green Chilli": "పచ్చిమిర్చి", Chilli: "మిర్చి", Hybrid: "హైబ్రిడ్",
    Local: "స్థానిక", Dry: "ఎండు", Common: "సాధారణ", Red: "ఎరుపు",
    "Medium Staple": "మధ్యస్థ నారు", Rashi: "రాశి", Mature: "పండిన",
    Banana: "అరటి", Coconut: "కొబ్బరి", Barley: "బార్లీ", Apricot: "ఆప్రికాట్",
    Ginger: "అల్లం", Turmeric: "పసుపు", "Large Cardamom": "పెద్ద యాలకులు",
    Wheat: "గోధుమ", Fresh: "తాజా", Dried: "ఎండిన", Market: "మార్కెట్",
  },
  ta: {
    Karnataka: "கர்நாடகா", Maharashtra: "மகாராஷ்டிரா", "Tamil Nadu": "தமிழ்நாடு",
    "Andhra Pradesh": "ஆந்திரப் பிரதேசம்", Telangana: "தெலங்கானா", Kerala: "கேரளா",
    Bagalkote: "பாகல்கோட்", Ballari: "பல்லாரி", Belagavi: "பெலகாவி",
    "Bengaluru Rural": "பெங்களூரு கிராமப்புறம்", "Bengaluru Urban": "பெங்களூரு நகரம்",
    Bidar: "பீதர்", Chamarajanagar: "சாமராஜநகர்", Chikkaballapura: "சிக்கபல்லாபுரா",
    Chikkamagaluru: "சிக்கமகளூரு", Chitradurga: "சித்ரதுர்கா",
    "Dakshina Kannada": "தட்சிண கன்னடா", Davanagere: "தாவணகெரே", Dharwad: "தார்வாட்",
    Gadag: "கடக்", Hassan: "ஹாசன்", Haveri: "ஹாவேரி", Kalaburagi: "கலபுரகி",
    Kodagu: "கொடகு", Kolar: "கோலார்", Koppal: "கொப்பல்", Mandya: "மாண்டியா",
    Mysuru: "மைசூரு", Raichur: "ராய்ச்சூர்", Ramanagara: "ராமநகரா",
    Shivamogga: "சிவமொக்கா", Tumakuru: "துமகூரு", Udupi: "உடுப்பி",
    "Uttara Kannada": "உத்தர கன்னடா", Vijayanagara: "விஜயநகரா",
    Vijayapura: "விஜயபுரா", Yadgir: "யாதகிரி",
    Yeshwanthpur: "யஷ்வந்த்பூர்", Bandipalya: "பண்டிபாள்யா",
    Tomato: "தக்காளி", Ragi: "கேழ்வரகு", Onion: "வெங்காயம்", Maize: "மக்காச்சோளம்",
    Paddy: "நெல்", Cotton: "பருத்தி", Tur: "துவரை", "Tur Dal": "துவரம் பருப்பு",
    Groundnut: "நிலக்கடலை", Arecanut: "பாக்கு", Potato: "உருளைக்கிழங்கு",
    "Green Chilli": "பச்சை மிளகாய்", Chilli: "மிளகாய்", Hybrid: "கலப்பினம்",
    Local: "உள்ளூர்", Dry: "உலர்", Common: "பொது", Red: "சிவப்பு",
    "Medium Staple": "நடுத்தர நார்", Rashi: "ராசி", Mature: "முதிர்ந்த",
    Banana: "வாழைப்பழம்", Coconut: "தேங்காய்", Barley: "பார்லி",
    Apricot: "ஆப்ரிகாட்", Ginger: "இஞ்சி", Turmeric: "மஞ்சள்",
    "Large Cardamom": "பெரிய ஏலக்காய்", Wheat: "கோதுமை", Fresh: "புதிய",
    Dried: "உலர்ந்த", Market: "சந்தை",
  },
  mr: {
    Karnataka: "कर्नाटक", Maharashtra: "महाराष्ट्र", "Tamil Nadu": "तामिळनाडू",
    "Andhra Pradesh": "आंध्र प्रदेश", Telangana: "तेलंगणा", Kerala: "केरळ",
    Bagalkote: "बागलकोट", Ballari: "बल्लारी", Belagavi: "बेळगावी",
    "Bengaluru Rural": "बेंगळुरू ग्रामीण", "Bengaluru Urban": "बेंगळुरू शहर",
    Bidar: "बिदर", Chamarajanagar: "चामराजनगर", Chikkaballapura: "चिक्कबळ्ळापूर",
    Chikkamagaluru: "चिक्कमगळूरू", Chitradurga: "चित्रदुर्ग",
    "Dakshina Kannada": "दक्षिण कन्नड", Davanagere: "दावणगेरे", Dharwad: "धारवाड",
    Gadag: "गदग", Hassan: "हासन", Haveri: "हावेरी", Kalaburagi: "कलबुर्गी",
    Kodagu: "कोडगू", Kolar: "कोलार", Koppal: "कोप्पळ", Mandya: "मांड्या",
    Mysuru: "म्हैसूर", Raichur: "रायचूर", Ramanagara: "रामनगर",
    Shivamogga: "शिवमोग्गा", Tumakuru: "तुमकूर", Udupi: "उडुपी",
    "Uttara Kannada": "उत्तर कन्नड", Vijayanagara: "विजयनगर",
    Vijayapura: "विजयपूर", Yadgir: "यादगीर",
    Yeshwanthpur: "यशवंतपूर", Bandipalya: "बंडीपाल्या",
    Tomato: "टोमॅटो", Ragi: "नाचणी", Onion: "कांदा", Maize: "मका",
    Paddy: "भात", Cotton: "कापूस", Tur: "तूर", "Tur Dal": "तूर डाळ",
    Groundnut: "भुईमूग", Arecanut: "सुपारी", Potato: "बटाटा",
    "Green Chilli": "हिरवी मिरची", Chilli: "मिरची", Hybrid: "संकरित",
    Local: "स्थानिक", Dry: "कोरडे", Common: "सामान्य", Red: "लाल",
    "Medium Staple": "मध्यम तंतू", Rashi: "राशी", Mature: "पिकलेले",
    Banana: "केळी", Coconut: "नारळ", Barley: "जव", Apricot: "जर्दाळू",
    Ginger: "आले", Turmeric: "हळद", "Large Cardamom": "मोठी वेलची",
    Wheat: "गहू", Fresh: "ताजे", Dried: "वाळवलेले", Market: "बाजार",
  },
};

const normalizedMandiTerm = (term: string) => term.trim().toLocaleLowerCase().replace(/\s+/gu, " ");
const normalizedMandiTermTranslations = Object.fromEntries(
  Object.entries(mandiTermTranslations).map(([language, translations]) => [
    language,
    Object.fromEntries(Object.entries(translations).map(([term, translation]) => [normalizedMandiTerm(term), translation])),
  ]),
) as Record<Exclude<MandiLanguage, "en">, Record<string, string>>;

export function localizeMandiTerm(term: string, lang: MandiLanguage): string {
  const trimmedTerm = term.trim();
  if (!trimmedTerm || lang === "en") return term;
  const translations = normalizedMandiTermTranslations[lang];
  const directTranslation = translations[normalizedMandiTerm(trimmedTerm)];
  if (directTranslation) return directTranslation;

  const apmcSuffix = /^(.+?)\s+APMC$/iu.exec(trimmedTerm);
  if (apmcSuffix) {
    const apmcLabel = lang === "kn" ? "ಎಪಿಎಂಸಿ" : "APMC";
    return `${localizeMandiTerm(apmcSuffix[1], lang)} ${apmcLabel}`;
  }

  const marketSuffix = /^(.+?)\s+Market$/iu.exec(trimmedTerm);
  if (marketSuffix) {
    return `${localizeMandiTerm(marketSuffix[1], lang)} ${translations.market}`;
  }

  return term;
}

const sampleCommodities = {
  Tomato: { variety: "Local", basePrice: 2400, trend: [0.92, 0.96, 1, 1.04] },
  Paddy: { variety: "Common", basePrice: 2350, trend: [1.01, 0.99, 1.02, 1] },
  Ragi: { variety: "Local", basePrice: 3850, trend: [1.06, 1.02, 1, 0.97] },
  Onion: { variety: "Red", basePrice: 2200, trend: [0.94, 0.98, 1.03, 1.07] },
  Maize: { variety: "Hybrid", basePrice: 2150, trend: [1.03, 1.01, 0.99, 0.97] },
  Cotton: { variety: "Medium Staple", basePrice: 6900, trend: [0.96, 0.99, 1.03, 1.05] },
  Chilli: { variety: "Dry", basePrice: 9200, trend: [1.02, 1.01, 0.99, 0.98] },
  Potato: { variety: "Local", basePrice: 1850, trend: [0.96, 0.98, 1.01, 1.04] },
  Coconut: { variety: "Mature", basePrice: 4200, trend: [1.02, 1, 0.99, 1.03] },
  Banana: { variety: "Local", basePrice: 1650, trend: [0.98, 1.01, 1.03, 1] },
  "Tur Dal": { variety: "Tur", basePrice: 9200, trend: [0.96, 0.99, 1.02, 1.04] },
  Arecanut: { variety: "Rashi", basePrice: 38000, trend: [1.03, 1, 0.98, 1.02] },
  Barley: { variety: "Local", basePrice: 2700, trend: [1.04, 1.02, 0.99, 1.01] },
  Apricot: { variety: "Dried", basePrice: 12500, trend: [0.97, 1, 1.02, 1.05] },
  Ginger: { variety: "Fresh", basePrice: 9800, trend: [0.93, 0.98, 1.03, 1.07] },
  Turmeric: { variety: "Local", basePrice: 8800, trend: [0.98, 1.01, 1.04, 1.02] },
  "Large Cardamom": { variety: "Large", basePrice: 42000, trend: [1.03, 1.01, 0.98, 1.02] },
  Wheat: { variety: "Common", basePrice: 2600, trend: [0.99, 1.02, 1.01, 1.04] },
} as const;

type SampleCommodityName = keyof typeof sampleCommodities;
type SampleMarket = {
  district: string;
  market: string;
  factor: number;
  crops?: readonly SampleCommodityName[];
};
type SampleMarketGroup = {
  state: typeof INDIAN_STATES_AND_UTS[number];
  crops: readonly SampleCommodityName[];
  markets: readonly SampleMarket[];
};

const sampleMarketGroups: readonly SampleMarketGroup[] = [
  { state: "Andaman and Nicobar Islands", crops: ["Paddy", "Tomato", "Chilli", "Coconut", "Banana"], markets: [
    { district: "South Andaman", market: "Port Blair Market", factor: 1.03 },
    { district: "North and Middle Andaman", market: "Diglipur Market", factor: 0.97 },
  ] },
  { state: "Andhra Pradesh", crops: ["Tomato", "Paddy", "Ragi", "Onion", "Maize", "Cotton", "Chilli"], markets: [
    { district: "Guntur", market: "Guntur APMC", factor: 1.1 },
    { district: "NTR", market: "Vijayawada APMC", factor: 1.03 },
  ] },
  { state: "Arunachal Pradesh", crops: ["Paddy", "Maize", "Chilli", "Ginger"], markets: [
    { district: "Papum Pare", market: "Naharlagun Market", factor: 1.02 },
    { district: "East Siang", market: "Pasighat Market", factor: 0.98 },
  ] },
  { state: "Assam", crops: ["Paddy", "Maize", "Chilli", "Ginger"], markets: [
    { district: "Kamrup Metropolitan", market: "Guwahati APMC", factor: 1.06 },
    { district: "Jorhat", market: "Jorhat APMC", factor: 1 },
  ] },
  { state: "Bihar", crops: ["Paddy", "Maize", "Tomato", "Potato"], markets: [
    { district: "Patna", market: "Patna APMC", factor: 1.04 },
    { district: "Muzaffarpur", market: "Muzaffarpur APMC", factor: 0.98 },
  ] },
  { state: "Chandigarh", crops: ["Tomato", "Onion", "Potato"], markets: [
    { district: "Chandigarh", market: "Sector 26 Market", factor: 1.05 },
    { district: "Chandigarh", market: "Manimajra Market", factor: 0.99 },
  ] },
  { state: "Chhattisgarh", crops: ["Paddy", "Maize", "Chilli", "Tomato"], markets: [
    { district: "Raipur", market: "Raipur APMC", factor: 1.03 },
    { district: "Durg", market: "Durg APMC", factor: 0.98 },
  ] },
  { state: "Dadra and Nagar Haveli and Daman and Diu", crops: ["Paddy", "Tomato", "Coconut", "Banana"], markets: [
    { district: "Dadra and Nagar Haveli", market: "Silvassa Market", factor: 1.02 },
    { district: "Daman", market: "Daman Market", factor: 0.98 },
  ] },
  { state: "Delhi", crops: ["Tomato", "Onion", "Potato", "Paddy"], markets: [
    { district: "North Delhi", market: "Azadpur APMC", factor: 1.08 },
    { district: "East Delhi", market: "Ghazipur APMC", factor: 1.03 },
  ] },
  { state: "Goa", crops: ["Paddy", "Tomato", "Coconut", "Chilli"], markets: [
    { district: "North Goa", market: "Mapusa Market", factor: 1.04 },
    { district: "South Goa", market: "Margao Market", factor: 1 },
  ] },
  { state: "Gujarat", crops: ["Tomato", "Onion", "Maize", "Cotton", "Chilli"], markets: [
    { district: "Ahmedabad", market: "Ahmedabad APMC", factor: 1.05 },
    { district: "Rajkot", market: "Rajkot APMC", factor: 1.01 },
  ] },
  { state: "Haryana", crops: ["Paddy", "Maize", "Cotton", "Potato"], markets: [
    { district: "Karnal", market: "Karnal APMC", factor: 1.06 },
    { district: "Hisar", market: "Hisar APMC", factor: 1.01 },
  ] },
  { state: "Himachal Pradesh", crops: ["Tomato", "Potato", "Maize", "Ginger"], markets: [
    { district: "Shimla", market: "Shimla APMC", factor: 1.08 },
    { district: "Solan", market: "Solan APMC", factor: 1.02 },
  ] },
  { state: "Jammu and Kashmir", crops: ["Paddy", "Maize", "Potato", "Chilli"], markets: [
    { district: "Jammu", market: "Jammu APMC", factor: 1.04 },
    { district: "Srinagar", market: "Srinagar APMC", factor: 1.08 },
  ] },
  { state: "Jharkhand", crops: ["Paddy", "Maize", "Tomato", "Potato"], markets: [
    { district: "Ranchi", market: "Ranchi APMC", factor: 1.04 },
    { district: "Dhanbad", market: "Dhanbad APMC", factor: 1 },
  ] },
  { state: "Karnataka", crops: ["Ragi", "Paddy", "Maize", "Tomato", "Onion", "Cotton", "Chilli", "Tur Dal", "Arecanut"], markets: [
    { district: "Bagalkote", market: "Bagalkote APMC", factor: 1.02, crops: ["Maize", "Onion", "Chilli", "Tur Dal"] },
    { district: "Ballari", market: "Ballari APMC", factor: 1.04, crops: ["Paddy", "Maize", "Tomato", "Cotton", "Chilli"] },
    { district: "Belagavi", market: "Belagavi APMC", factor: 0.98, crops: ["Maize", "Cotton", "Chilli", "Onion", "Tur Dal"] },
    { district: "Bengaluru Rural", market: "Bengaluru Rural APMC", factor: 1.05, crops: ["Ragi", "Tomato", "Maize", "Onion"] },
    { district: "Bengaluru Urban", market: "Yeshwanthpur APMC", factor: 1.08, crops: ["Tomato", "Onion", "Ragi"] },
    { district: "Bidar", market: "Bidar APMC", factor: 1.01, crops: ["Tur Dal", "Maize", "Cotton", "Chilli"] },
    { district: "Chamarajanagar", market: "Chamarajanagar APMC", factor: 0.99, crops: ["Ragi", "Maize", "Tomato", "Paddy"] },
    { district: "Chikkaballapura", market: "Chikkaballapura APMC", factor: 1.03, crops: ["Ragi", "Tomato", "Maize", "Onion"] },
    { district: "Chikkamagaluru", market: "Chikkamagaluru APMC", factor: 1.02, crops: ["Arecanut", "Paddy", "Maize", "Tomato"] },
    { district: "Chitradurga", market: "Chitradurga APMC", factor: 0.97, crops: ["Maize", "Onion", "Ragi", "Chilli"] },
    { district: "Dakshina Kannada", market: "Mangaluru APMC", factor: 1.06, crops: ["Arecanut", "Paddy", "Chilli", "Coconut"] },
    { district: "Davanagere", market: "Davanagere APMC", factor: 1, crops: ["Maize", "Paddy", "Cotton", "Chilli"] },
    { district: "Dharwad", market: "Hubballi APMC", factor: 0.97, crops: ["Maize", "Onion", "Cotton", "Chilli", "Ragi"] },
    { district: "Gadag", market: "Gadag APMC", factor: 0.96, crops: ["Maize", "Onion", "Cotton", "Chilli"] },
    { district: "Hassan", market: "Hassan APMC", factor: 1.01, crops: ["Arecanut", "Paddy", "Maize", "Tomato"] },
    { district: "Haveri", market: "Haveri APMC", factor: 0.99, crops: ["Maize", "Cotton", "Chilli", "Onion"] },
    { district: "Kalaburagi", market: "Kalaburagi APMC", factor: 1.03, crops: ["Tur Dal", "Maize", "Cotton", "Chilli"] },
    { district: "Kodagu", market: "Madikeri APMC", factor: 1.07, crops: ["Arecanut", "Paddy", "Ginger", "Tomato"] },
    { district: "Kolar", market: "Kolar APMC", factor: 1.05, crops: ["Tomato", "Ragi", "Maize", "Onion"] },
    { district: "Koppal", market: "Koppal APMC", factor: 0.98, crops: ["Paddy", "Maize", "Cotton", "Chilli"] },
    { district: "Mandya", market: "Mandya APMC", factor: 1.02, crops: ["Paddy", "Ragi", "Tomato", "Maize", "Chilli"] },
    { district: "Mysuru", market: "Bandipalya APMC", factor: 1, crops: ["Ragi", "Paddy", "Tomato", "Maize", "Chilli"] },
    { district: "Raichur", market: "Raichur APMC", factor: 1.01, crops: ["Paddy", "Maize", "Cotton", "Chilli"] },
    { district: "Ramanagara", market: "Ramanagara APMC", factor: 1.02, crops: ["Ragi", "Tomato", "Maize", "Arecanut"] },
    { district: "Shivamogga", market: "Shivamogga APMC", factor: 1.04, crops: ["Arecanut", "Paddy", "Maize", "Chilli"] },
    { district: "Tumakuru", market: "Tumakuru APMC", factor: 1.01, crops: ["Ragi", "Maize", "Tomato", "Onion"] },
    { district: "Udupi", market: "Udupi APMC", factor: 1.05, crops: ["Arecanut", "Paddy", "Coconut", "Chilli"] },
    { district: "Uttara Kannada", market: "Sirsi APMC", factor: 1.03, crops: ["Arecanut", "Paddy", "Maize", "Chilli", "Coconut"] },
    { district: "Vijayanagara", market: "Hosapete APMC", factor: 1, crops: ["Maize", "Cotton", "Chilli", "Paddy"] },
    { district: "Vijayapura", market: "Vijayapura APMC", factor: 1.02, crops: ["Maize", "Onion", "Tur Dal", "Cotton"] },
    { district: "Yadgir", market: "Yadgir APMC", factor: 0.98, crops: ["Tur Dal", "Maize", "Cotton", "Chilli"] },
  ] },
  { state: "Kerala", crops: ["Paddy", "Tomato", "Coconut", "Banana", "Ginger", "Chilli"], markets: [
    { district: "Ernakulam", market: "Aluva Market", factor: 1.05 },
    { district: "Palakkad", market: "Palakkad APMC", factor: 1 },
  ] },
  { state: "Ladakh", crops: ["Barley", "Apricot", "Potato"], markets: [
    { district: "Leh", market: "Leh Market", factor: 1.04 },
    { district: "Kargil", market: "Kargil Market", factor: 0.98 },
  ] },
  { state: "Lakshadweep", crops: ["Coconut", "Banana", "Chilli"], markets: [
    { district: "Lakshadweep", market: "Kavaratti Market", factor: 1.05 },
    { district: "Lakshadweep", market: "Agatti Market", factor: 0.98 },
  ] },
  { state: "Madhya Pradesh", crops: ["Paddy", "Maize", "Onion", "Cotton", "Chilli", "Wheat"], markets: [
    { district: "Indore", market: "Indore APMC", factor: 1.07 },
    { district: "Bhopal", market: "Bhopal APMC", factor: 1.01 },
  ] },
  { state: "Maharashtra", crops: ["Tomato", "Paddy", "Ragi", "Onion", "Maize", "Cotton", "Chilli"], markets: [
    { district: "Pune", market: "Pune APMC", factor: 1.08 },
    { district: "Nashik", market: "Nashik APMC", factor: 1.12 },
    { district: "Nagpur", market: "Nagpur APMC", factor: 1.02 },
  ] },
  { state: "Manipur", crops: ["Paddy", "Maize", "Chilli", "Ginger"], markets: [
    { district: "Imphal West", market: "Imphal APMC", factor: 1.05 },
    { district: "Thoubal", market: "Thoubal Market", factor: 0.99 },
  ] },
  { state: "Meghalaya", crops: ["Tomato", "Maize", "Chilli", "Ginger"], markets: [
    { district: "East Khasi Hills", market: "Shillong Market", factor: 1.08 },
    { district: "West Garo Hills", market: "Tura Market", factor: 1 },
  ] },
  { state: "Mizoram", crops: ["Paddy", "Tomato", "Chilli", "Ginger"], markets: [
    { district: "Aizawl", market: "Aizawl Market", factor: 1.06 },
    { district: "Lunglei", market: "Lunglei Market", factor: 1 },
  ] },
  { state: "Nagaland", crops: ["Paddy", "Maize", "Chilli", "Ginger"], markets: [
    { district: "Dimapur", market: "Dimapur Market", factor: 1.05 },
    { district: "Kohima", market: "Kohima Market", factor: 1 },
  ] },
  { state: "Odisha", crops: ["Paddy", "Maize", "Chilli", "Potato"], markets: [
    { district: "Cuttack", market: "Cuttack APMC", factor: 1.04 },
    { district: "Khordha", market: "Bhubaneswar APMC", factor: 1.02 },
  ] },
  { state: "Puducherry", crops: ["Paddy", "Tomato", "Chilli", "Banana"], markets: [
    { district: "Puducherry", market: "Puducherry Market", factor: 1.04 },
    { district: "Karaikal", market: "Karaikal Market", factor: 0.99 },
  ] },
  { state: "Punjab", crops: ["Paddy", "Maize", "Cotton", "Potato", "Onion"], markets: [
    { district: "Ludhiana", market: "Ludhiana APMC", factor: 1.06 },
    { district: "Amritsar", market: "Amritsar APMC", factor: 1.02 },
  ] },
  { state: "Rajasthan", crops: ["Maize", "Cotton", "Onion", "Chilli", "Wheat"], markets: [
    { district: "Jaipur", market: "Jaipur APMC", factor: 1.05 },
    { district: "Kota", market: "Kota APMC", factor: 1 },
  ] },
  { state: "Sikkim", crops: ["Tomato", "Potato", "Ginger", "Large Cardamom"], markets: [
    { district: "Gangtok", market: "Gangtok Market", factor: 1.08 },
    { district: "Namchi", market: "Namchi Market", factor: 1 },
  ] },
  { state: "Tamil Nadu", crops: ["Tomato", "Paddy", "Ragi", "Onion", "Maize", "Cotton", "Chilli"], markets: [
    { district: "Coimbatore", market: "Coimbatore APMC", factor: 1.04 },
    { district: "Madurai", market: "Madurai APMC", factor: 0.99 },
    { district: "Salem", market: "Salem APMC", factor: 0.96 },
  ] },
  { state: "Telangana", crops: ["Tomato", "Paddy", "Ragi", "Onion", "Maize", "Cotton", "Chilli"], markets: [
    { district: "Hyderabad", market: "Bowenpally APMC", factor: 1.08 },
    { district: "Warangal", market: "Warangal Enamamula APMC", factor: 1 },
  ] },
  { state: "Tripura", crops: ["Paddy", "Tomato", "Chilli", "Potato"], markets: [
    { district: "West Tripura", market: "Agartala APMC", factor: 1.05 },
    { district: "Gomati", market: "Udaipur Market", factor: 1 },
  ] },
  { state: "Uttar Pradesh", crops: ["Paddy", "Potato", "Onion", "Maize", "Wheat"], markets: [
    { district: "Lucknow", market: "Lucknow APMC", factor: 1.04 },
    { district: "Agra", market: "Agra APMC", factor: 1 },
  ] },
  { state: "Uttarakhand", crops: ["Paddy", "Potato", "Maize", "Wheat"], markets: [
    { district: "Dehradun", market: "Dehradun APMC", factor: 1.06 },
    { district: "Nainital", market: "Haldwani APMC", factor: 1.02 },
  ] },
  { state: "West Bengal", crops: ["Paddy", "Potato", "Onion", "Chilli"], markets: [
    { district: "Kolkata", market: "Kolkata APMC", factor: 1.08 },
    { district: "Darjeeling", market: "Siliguri APMC", factor: 1.02 },
  ] },
];

export function createSampleMandiRecords(referenceDate = new Date()): MandiRecord[] {
  const today = Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth(), referenceDate.getUTCDate());
  return sampleMarketGroups.flatMap((group) => group.markets.flatMap((market) =>
    (market.crops ?? group.crops).flatMap((commodity) => {
      const crop = sampleCommodities[commodity];
      return crop.trend.map((dailyFactor, dayIndex) => {
        const arrivalDate = new Date(today + (dayIndex - 3) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
        const modalPrice = Math.round(crop.basePrice * market.factor * dailyFactor);
        return {
          state: group.state,
          district: market.district,
          market: market.market,
          commodity,
          variety: crop.variety,
          arrivalDate,
          minPrice: Math.round(modalPrice * 0.94),
          maxPrice: Math.round(modalPrice * 1.06),
          modalPrice,
        };
      });
    }),
  ));
}

export class MandiServiceError extends Error {
  constructor(readonly code: string, readonly fallbackReason = "") {
    super(code);
    this.name = "MandiServiceError";
  }
}

const MANDI_RESOURCE_ID = "9ef84268-d588-465a-a308-a864a43d0070";
const MANDI_SOURCE_URL = `https://api.data.gov.in/resource/${MANDI_RESOURCE_ID}`;

function usableApiKey(value: string | null | undefined): string {
  const key = value?.trim() ?? "";
  return key && !/^your_.*api_key.*$/i.test(key) ? key : "";
}

function getBrowserMandiApiKey(): string {
  const environmentKey = usableApiKey(import.meta.env.VITE_DATA_GOV_API_KEY)
    || usableApiKey(import.meta.env.VITE_DATA_GOV_IN_API_KEY);
  if (environmentKey) return environmentKey;
  return usableApiKey(localStorage.getItem(MANDI_API_KEY_STORAGE_KEY));
}

function normalizeDataGovRecord(value: unknown): MandiRecord | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const fields = Object.fromEntries(
    Object.entries(value).map(([key, fieldValue]) => [key.toLowerCase().replace(/[^a-z0-9]/g, ""), fieldValue]),
  );
  const text = (key: string) => {
    const fieldValue = fields[key];
    if (typeof fieldValue !== "string" && typeof fieldValue !== "number") return null;
    return String(fieldValue).trim() || null;
  };
  const price = (key: string) => {
    const fieldValue = text(key);
    if (!fieldValue) return null;
    const parsed = Number(fieldValue.replaceAll(",", ""));
    return Number.isFinite(parsed) ? parsed : null;
  };
  const rawDate = text("arrivaldate");
  const dateParts = rawDate ? /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(rawDate) : null;
  const arrivalDate = dateParts
    ? `${dateParts[3]}-${dateParts[2].padStart(2, "0")}-${dateParts[1].padStart(2, "0")}`
    : rawDate;
  const state = text("state");
  const district = text("district");
  const market = text("market") ?? text("marketname") ?? text("apmc");
  const commodity = text("commodity");
  if (!state || !district || !market || !commodity || !arrivalDate) return null;

  return {
    state,
    district,
    market,
    commodity,
    variety: text("variety"),
    arrivalDate,
    minPrice: price("minprice") ?? price("minimumprice"),
    maxPrice: price("maxprice") ?? price("maximumprice"),
    modalPrice: price("modalprice"),
  };
}

async function fetchDirectMandiRecords(
  filters: MandiFilters,
  apiKey: string,
  signal?: AbortSignal,
): Promise<MandiResponse> {
  const url = new URL(MANDI_SOURCE_URL);
  url.searchParams.set("api-key", apiKey);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "200");
  for (const [filter, value] of Object.entries(filters)) {
    if (value?.trim()) url.searchParams.set(`filters[${filter}]`, value.trim());
  }

  let response: Response;
  try {
    response = await fetch(url, { headers: { Accept: "application/json" }, signal });
  } catch (error) {
    if (signal?.aborted || (error instanceof DOMException && error.name === "AbortError")) throw error;
    throw new MandiServiceError("upstream_unavailable", "data.gov.in unavailable");
  }
  if (!response.ok) {
    throw new MandiServiceError("upstream_error", `HTTP ${response.status}`);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new MandiServiceError("invalid_upstream_response", "Invalid data.gov.in response");
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new MandiServiceError("invalid_upstream_response", "Invalid data.gov.in response");
  }

  const data = payload as Record<string, unknown>;
  if (!Array.isArray(data.records)) {
    throw new MandiServiceError("invalid_upstream_response", "Invalid data.gov.in response");
  }
  const records = data.records
    .map(normalizeDataGovRecord)
    .filter((record): record is MandiRecord => record !== null)
    .sort((left, right) => right.arrivalDate.localeCompare(left.arrivalDate));
  if (data.records.length > 0 && records.length === 0) {
    throw new MandiServiceError("unrecognized_upstream_fields", "Unrecognized data.gov.in fields");
  }

  const total = Number(data.total);
  return {
    records,
    total: Number.isFinite(total) ? total : records.length,
    source: "data.gov.in",
    resourceId: MANDI_RESOURCE_ID,
    fetchedAt: new Date().toISOString(),
    ...(records.length === 0 ? { fallbackReason: "data.gov.in returned 0 records" } : {}),
  };
}

export async function fetchMandiRecords(filters: MandiFilters = {}, signal?: AbortSignal): Promise<MandiResponse> {
  const url = new URL("/api/mandi", window.location.origin);
  for (const [key, value] of Object.entries(filters)) {
    if (value) url.searchParams.set(key, value);
  }

  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new MandiServiceError("network_error", "Network error");
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new MandiServiceError("invalid_response");
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new MandiServiceError("invalid_response");
  }

  const data = payload as Record<string, unknown>;
  if (!response.ok) {
    const serviceError = new MandiServiceError(
      typeof data.error === "string" ? data.error : "api_error",
      typeof data.fallbackReason === "string" ? data.fallbackReason : "",
    );
    if (serviceError.code === "missing_credentials" || serviceError.fallbackReason === "Missing API key") {
      const apiKey = getBrowserMandiApiKey();
      if (apiKey) return fetchDirectMandiRecords(filters, apiKey, signal);
    }
    throw serviceError;
  }
  if (
    !Array.isArray(data.records) ||
    typeof data.total !== "number" ||
    data.source !== "data.gov.in" ||
    typeof data.resourceId !== "string" ||
    typeof data.fetchedAt !== "string"
  ) {
    throw new MandiServiceError("invalid_response");
  }

  return data as MandiResponse;
}
