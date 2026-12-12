import { useEffect, useMemo, useRef, useState } from "react";
import { createSpeechPlayer } from "./speech";
import { fetchMandiRecords, type MandiRecord } from "./mandiService";
import { shareOnWhatsApp } from "./share";

type Language = "en" | "kn" | "hi" | "te" | "ta" | "mr";
type Season = "Kharif" | "Rabi" | "Zaid";
type Soil = "Red" | "Black" | "Loamy" | "Sandy" | "Laterite";
type ScheduleTerm = "basal" | "day25" | "day45" | "day60" | "flowering" | "preMonsoon" | "postMonsoon";
type Nutrients = { n: number; p: number; k: number };
type CropGuide = {
  id: string;
  name: string;
  icon: string;
  seasons: Season[];
  soils: Soil[];
  ph: string;
  preparation: string;
  fymTonPerAcre: number;
  varieties: string;
  spacing: string;
  seedRate: { min: number; max: number; unit: string };
  fertilizer: Array<{ term: ScheduleTerm; nutrients: Nutrients }>;
  water: string;
  symptoms: string;
  organic: string;
  maturity: string;
  storage: string;
};

const guideData: CropGuide[] = [
  {
    id: "ragi", name: "Ragi", icon: "🌾", seasons: ["Kharif", "Rabi"], soils: ["Red", "Loamy"],
    ph: "5.5–7.0", preparation: "Fine, level seedbed; ensure drainage and remove weeds.", fymTonPerAcre: 2,
    varieties: "GPU-28, GPU-67, ML-365", spacing: "22.5 × 10 cm (line sowing)",
    seedRate: { min: 8, max: 10, unit: "kg" },
    fertilizer: [
      { term: "basal", nutrients: { n: 8, p: 8, k: 8 } },
      { term: "day25", nutrients: { n: 4, p: 0, k: 0 } },
      { term: "day45", nutrients: { n: 4, p: 0, k: 0 } },
    ],
    water: "Establish the crop with light irrigation if rain is delayed; avoid waterlogging, especially at flowering.",
    symptoms: "Blast (leaf/neck lesions), shoot fly, and fall armyworm damage.",
    organic: "Use clean seed and a locally recommended Trichoderma seed treatment; remove diseased clumps and scout for larvae.",
    maturity: "Heads turn brown and grains are hard; harvest in dry weather and thresh after sun-drying.",
    storage: "Dry grain to about 12% moisture or less; store clean grain in sealed, pest-proof containers.",
  },
  {
    id: "tomato", name: "Tomato", icon: "🍅", seasons: ["Kharif", "Rabi", "Zaid"], soils: ["Red", "Loamy", "Sandy"],
    ph: "6.0–7.0", preparation: "Prepare raised, well-drained beds; use a nursery and transplant healthy seedlings.", fymTonPerAcre: 8,
    varieties: "Arka Rakshak, Arka Vikas, Arka Samrat", spacing: "75 × 60 cm (adjust for variety and season)",
    seedRate: { min: 0.04, max: 0.06, unit: "kg" },
    fertilizer: [
      { term: "basal", nutrients: { n: 12, p: 40, k: 10 } },
      { term: "day25", nutrients: { n: 12, p: 0, k: 10 } },
      { term: "day45", nutrients: { n: 12, p: 0, k: 10 } },
      { term: "day60", nutrients: { n: 12, p: 0, k: 10 } },
    ],
    water: "Keep moisture even during flowering and fruit set; use drip or furrow irrigation and avoid wetting foliage.",
    symptoms: "Leaf curl/virus symptoms, fruit borer, early blight, and bacterial wilt.",
    organic: "Remove virus-affected plants, use clean seedlings and sanitation, and use neem-based products only as their label permits.",
    maturity: "Harvest at mature-green, breaker, or red stage according to the market; pick gently to avoid bruising.",
    storage: "Sort out damaged fruit; use clean ventilated crates and keep produce cool, shaded, and dry.",
  },
  {
    id: "paddy", name: "Paddy", icon: "🌱", seasons: ["Kharif", "Rabi"], soils: ["Loamy", "Black"],
    ph: "5.5–7.0", preparation: "Level the field and prepare a firm nursery or puddled transplanting bed as locally practised.", fymTonPerAcre: 4,
    varieties: "Jyothi, MTU-1001, KRH-4", spacing: "20 × 10–15 cm (transplanted; follow local package)",
    seedRate: { min: 8, max: 10, unit: "kg" },
    fertilizer: [
      { term: "basal", nutrients: { n: 20, p: 20, k: 20 } },
      { term: "day25", nutrients: { n: 10, p: 0, k: 0 } },
      { term: "day45", nutrients: { n: 10, p: 0, k: 0 } },
    ],
    water: "Use locally recommended alternate wetting and drying where suitable; maintain field-water depth at sensitive stages and drain before harvest.",
    symptoms: "Blast, bacterial leaf blight, stem borer, and planthoppers.",
    organic: "Use clean seed, balanced nutrients, field sanitation, and regular pest scouting; protect beneficial insects.",
    maturity: "Harvest when most grains are straw-coloured and hard; avoid delayed harvest and shattering.",
    storage: "Dry paddy to about 12–14% moisture; store in a clean, dry, raised, rodent-proof space.",
  },
  {
    id: "maize", name: "Maize", icon: "🌽", seasons: ["Kharif", "Rabi"], soils: ["Red", "Black", "Loamy"],
    ph: "5.5–7.5", preparation: "Make a fine seedbed with good drainage; sow into moist soil at the recommended depth.", fymTonPerAcre: 4,
    varieties: "Nithyashree, Hema, locally recommended hybrids", spacing: "60 × 20 cm (adjust for hybrid)",
    seedRate: { min: 6, max: 8, unit: "kg" },
    fertilizer: [
      { term: "basal", nutrients: { n: 13.3, p: 20, k: 10 } },
      { term: "day25", nutrients: { n: 13.3, p: 0, k: 0 } },
      { term: "day45", nutrients: { n: 13.4, p: 0, k: 0 } },
    ],
    water: "Avoid moisture stress at tasselling, silking, and grain filling; ensure drainage after heavy rain.",
    symptoms: "Fall armyworm, stem borer, and turcicum leaf blight.",
    organic: "Scout whorls early, remove egg masses where practical, and conserve natural enemies; use only locally validated biocontrols.",
    maturity: "Harvest when husks dry and kernels are hard; shell only after cobs are adequately dried.",
    storage: "Dry grain to about 12–13% moisture; use clean, moisture-proof, pest-proof storage.",
  },
  {
    id: "onion", name: "Onion", icon: "🧅", seasons: ["Kharif", "Rabi"], soils: ["Red", "Loamy", "Sandy"],
    ph: "6.0–7.0", preparation: "Use fine, raised beds with reliable drainage; transplant sturdy, healthy seedlings.", fymTonPerAcre: 8,
    varieties: "Arka Kalyan, Bhima Super, local market-preferred types", spacing: "15 × 10 cm",
    seedRate: { min: 3, max: 4, unit: "kg" },
    fertilizer: [
      { term: "basal", nutrients: { n: 20, p: 20, k: 20 } },
      { term: "day25", nutrients: { n: 10, p: 0, k: 0 } },
      { term: "day45", nutrients: { n: 10, p: 0, k: 0 } },
    ],
    water: "Irrigate lightly and regularly while bulbs develop; stop irrigation before harvest as locally advised.",
    symptoms: "Thrips, purple blotch, and basal rot.",
    organic: "Use clean planting material, rotate fields, remove affected debris, and monitor thrips; neem products must be label-approved.",
    maturity: "Harvest when tops fall naturally and necks soften; cure bulbs in a dry, airy place.",
    storage: "Store cured, graded bulbs in a shaded, well-ventilated structure; remove damaged bulbs regularly.",
  },
  {
    id: "groundnut", name: "Groundnut", icon: "🥜", seasons: ["Kharif", "Rabi"], soils: ["Red", "Sandy", "Loamy"],
    ph: "6.0–7.0", preparation: "Use a loose, friable seedbed so pegs can enter the soil; avoid compaction and waterlogging.", fymTonPerAcre: 2,
    varieties: "GPBD-4, TMV-2, K-6", spacing: "30 × 10 cm (bunch types; check variety)",
    seedRate: { min: 40, max: 50, unit: "kg pods" },
    fertilizer: [
      { term: "basal", nutrients: { n: 10, p: 20, k: 30 } },
    ],
    water: "Avoid waterlogging; moisture is especially important during flowering, pegging, and pod filling.",
    symptoms: "Leaf spots, rust, leaf miner, and stem rot.",
    organic: "Rotate crops, use clean seed, remove infected residues, and check the crop frequently; base any bio-input on local advice.",
    maturity: "Check sample plants for filled pods and mature inner shells; harvest at the variety's recommended duration.",
    storage: "Dry pods thoroughly (around 8% moisture or less); store off the floor in a cool, dry, pest-proof place.",
  },
  {
    id: "arecanut", name: "Arecanut", icon: "🌴", seasons: ["Kharif", "Rabi", "Zaid"], soils: ["Laterite", "Loamy", "Red"],
    ph: "5.5–7.0", preparation: "Plant healthy seedlings in deep, well-drained soil; provide shade and mulch while young.", fymTonPerAcre: 4,
    varieties: "Mangala, Sumangala, Sreemangala", spacing: "2.7 × 2.7 m (about 150 palms/acre)",
    seedRate: { min: 150, max: 150, unit: "seedlings" },
    fertilizer: [
      { term: "preMonsoon", nutrients: { n: 7.5, p: 3, k: 10.5 } },
      { term: "postMonsoon", nutrients: { n: 7.5, p: 3, k: 10.5 } },
    ],
    water: "Keep the root zone evenly moist in dry months; mulch and ensure drainage during monsoon.",
    symptoms: "Yellow leaf disease, fruit rot, spindle bug, and mite damage.",
    organic: "Remove and dispose of infected plant material safely, maintain drainage, and seek local diagnosis before treatment.",
    maturity: "Harvest bunches at the maturity stage required by the local market and processing method.",
    storage: "Dry or process nuts to the buyer's specification; keep finished produce cool, dry, and protected from mould.",
  },
  {
    id: "cotton", name: "Cotton", icon: "☁️", seasons: ["Kharif"], soils: ["Black", "Red", "Loamy"],
    ph: "6.0–8.0", preparation: "Prepare a deep, well-drained seedbed; use certified seed suited to the zone and sowing window.", fymTonPerAcre: 2,
    varieties: "DCH-32, locally recommended hybrids; verify zone and seed label", spacing: "90 × 60 cm (hybrids; follow package)",
    seedRate: { min: 1.5, max: 2, unit: "kg hybrid seed" },
    fertilizer: [
      { term: "basal", nutrients: { n: 10, p: 20, k: 20 } },
      { term: "day25", nutrients: { n: 15, p: 0, k: 0 } },
      { term: "day45", nutrients: { n: 15, p: 0, k: 0 } },
    ],
    water: "Avoid waterlogging; schedule irrigation by soil moisture and crop stage, especially during flowering and boll development.",
    symptoms: "Bollworms, sucking pests, and bacterial blight.",
    organic: "Scout weekly, remove crop residues after harvest, and conserve beneficial insects; avoid unnecessary broad-spectrum sprays.",
    maturity: "Pick only fully opened, dry bolls; keep kapas clean and separate stained or wet material.",
    storage: "Keep kapas dry, clean, and off the ground; protect bales or bags from rain and contamination.",
  },
];

type GuideCopy = {
  title: string; subtitle: string; search: string; chooseCrop: string; season: string; soil: string;
  anySeason: string; anySoil: string; selectedCrop: string; area: string; acres: string; profileArea: string;
  cropResults: string; noCrops: string; stageTitles: string[]; stageNotes: string[];
  ph: string; preparation: string; organicManure: string; varieties: string; spacing: string; seedRate: string;
  seedTreatment: string; sowingWindow: string; tonnes: string;
  fertilizerSchedule: string; timing: Record<ScheduleTerm, string>; nutrients: string; nutrientNote: string;
  water: string; openIrrigation: string; symptoms: string; organicCare: string; chemicalSafety: string;
  harvestSigns: string; storage: string; schemes: string; selling: string; marketPrices: string;
  live: string; cached: string; loading: string; noPrices: string; marketError: string; listen: string;
  stop: string; speechError: string; offline: string; safeNote: string; askAssistant: string;
  scanLeaf: string; shareWhatsapp: string; cropNames: Record<string, string>; askPrompt: string; scanPrompt: string;
};

const commonChemicalSafety: Record<Language, string> = {
  en: "No generic chemical dose is safe for every formulation. Use only a currently registered product whose label names this crop and target pest/disease. Follow its crop-specific rate, PPE, re-entry interval and pre-harvest interval; confirm with your KVK/agriculture officer. Never mix products or exceed the label.",
  kn: "ಪ್ರತಿ ಔಷಧದ ರೂಪಕ್ಕೆ ಒಂದೇ ಸಾಮಾನ್ಯ ಪ್ರಮಾಣ ಸುರಕ್ಷಿತವಲ್ಲ. ಈ ಬೆಳೆ ಮತ್ತು ಗುರಿ ಕೀಟ/ರೋಗಕ್ಕೆ ಲೇಬಲ್ ಅನುಮತಿಸುವ ನೋಂದಾಯಿತ ಉತ್ಪನ್ನವನ್ನಷ್ಟೇ ಬಳಸಿ. ಲೇಬಲ್ ಪ್ರಮಾಣ, ರಕ್ಷಣಾ ಸಾಧನ, ಮರುಪ್ರವೇಶ ಮತ್ತು ಕೊಯ್ಲು-ಮುನ್ನ ಅವಧಿ ಪಾಲಿಸಿ; KVK ಸಲಹೆ ಪಡೆಯಿರಿ. ಮಿಶ್ರಣ ಮಾಡಬೇಡಿ.",
  hi: "हर फॉर्मूलेशन के लिए एक सामान्य रासायनिक मात्रा सुरक्षित नहीं होती। केवल ऐसा पंजीकृत उत्पाद लें जिसके लेबल पर यही फसल और कीट/रोग हो। लेबल की मात्रा, PPE, खेत में दोबारा प्रवेश और कटाई-पूर्व अवधि मानें; KVK से पुष्टि करें। उत्पाद न मिलाएँ।",
  te: "ప్రతి ఫార్ములేషన్‌కు ఒకే సాధారణ రసాయన మోతాదు సురక్షితం కాదు. ఈ పంట, లక్ష్య పురుగు/తెగులును లేబుల్ పేర్కొన్న నమోదిత ఉత్పత్తినే వాడండి. లేబుల్ మోతాదు, రక్షణ పరికరాలు, తిరిగి ప్రవేశించే సమయం, కోతకు ముందు విరామం పాటించి KVK సలహా తీసుకోండి. మందులు కలపవద్దు.",
  ta: "ஒவ்வொரு மருந்து கலவைக்கும் ஒரே பொதுவான அளவு பாதுகாப்பானதல்ல. இந்தப் பயிர் மற்றும் இலக்கு பூச்சி/நோயை லேபிள் குறிப்பிடும் பதிவு செய்யப்பட்ட தயாரிப்பை மட்டும் பயன்படுத்தவும். லேபிள் அளவு, பாதுகாப்பு உபகரணம், மீள் நுழைவு மற்றும் அறுவடைக்கு முந்தைய இடைவெளியைப் பின்பற்றி KVK ஆலோசனை பெறவும். மருந்துகளை கலக்க வேண்டாம்.",
  mr: "प्रत्येक फॉर्म्युलेशनसाठी एकच सर्वसाधारण रासायनिक मात्रा सुरक्षित नसते. याच पिकासाठी व लक्ष्य कीड/रोगासाठी लेबलवर नोंद असलेले नोंदणीकृत उत्पादनच वापरा. लेबलवरील मात्रा, PPE, पुन्हा प्रवेशाचा कालावधी व काढणीपूर्व प्रतीक्षा पाळा; KVK चा सल्ला घ्या. उत्पादने मिसळू नका.",
};

const copy: Record<Language, GuideCopy> = {
  en: {
    title: "A-Z Crop Guide", subtitle: "A practical, stage-by-stage guide for eight important Indian and Karnataka crops.",
    search: "Search crops", chooseCrop: "Select crop", season: "Season", soil: "Soil type", anySeason: "All seasons", anySoil: "All soil types",
    selectedCrop: "Selected crop", area: "Farm area", acres: "acres", profileArea: "Area loaded from Your farm profile. Change it here if this field is smaller.",
    cropResults: "matching crops", noCrops: "No crops match these filters. Try another season or soil type.",
    stageTitles: ["Soil preparation & seed treatment", "Seed varieties, spacing & sowing", "Water & NPK fertilizer schedule", "Pest & disease management", "Harvesting & post-harvest storage", "Subsidies & selling"],
    stageNotes: [
      "Test soil before adding amendments. Prepare a level, well-drained seedbed and incorporate mature FYM before sowing.",
      "Choose certified seed suited to your zone and season. Seed rate and spacing below are per-acre starting points; follow the variety package.",
      "N, P₂O₅ and K₂O are nutrient quantities, not bags of fertilizer. Use a soil-test-based local recommendation; split timing is indicative.",
      "Scout regularly, identify the cause before treatment, and favour sanitation and locally validated biological controls.",
      "Harvest at the right maturity, grade clean produce, and dry it to a safe crop-specific moisture level before storage.",
      "Check current eligibility and deadlines on official scheme portals. Compare recent reported market prices and confirm with a buyer before selling.",
    ],
    ph: "Target soil pH", preparation: "Field preparation", organicManure: "Mature FYM", varieties: "Suggested varieties", spacing: "Spacing",
    seedRate: "Seed / planting rate", seedTreatment: "Seed treatment", sowingWindow: "Sowing window", tonnes: "tonnes", fertilizerSchedule: "Indicative split nutrients per acre", timing: {
      basal: "Basal / sowing", day25: "Around 25 days", day45: "Around 45 days", day60: "Around 60 days",
      flowering: "Flowering / pegging", preMonsoon: "Pre-monsoon", postMonsoon: "Post-monsoon",
    },
    nutrients: "kg nutrients", nutrientNote: "Amounts scale with the area above. Validate fertilizer product conversion and doses against soil test and local package of practices.",
    water: "Water guidance", openIrrigation: "Open Smart Irrigation Scheduler", symptoms: "Watch for", organicCare: "Lower-risk / organic actions",
    chemicalSafety: "Chemical safety & dose", harvestSigns: "Maturity signs", storage: "Grading & storage",
    schemes: "Open Schemes & Subsidies", selling: "Open Mandi prices", marketPrices: "Recent reported prices (₹/quintal)",
    live: "LIVE REPORTED", cached: "SAVED OFFLINE", loading: "Loading mandi prices…", noPrices: "No recent price records found for this crop.",
    marketError: "Mandi prices could not be refreshed. Showing saved records when available.",
    listen: "Listen", stop: "Stop", speechError: "Speech playback is unavailable. Check your connection or browser voice support.",
    offline: "Guide details are available offline on this device.", safeNote: "These are general starting points, not a crop-specific prescription. Confirm local timing, variety, soil test, label directions, and current scheme rules with your KVK/agriculture officer.",
    askAssistant: "Ask KrishiAssistant", cropNames: { ragi: "Ragi", tomato: "Tomato", paddy: "Paddy", maize: "Maize", onion: "Onion", groundnut: "Groundnut", arecanut: "Arecanut", cotton: "Cotton" },
    askPrompt: "I need help identifying a pest or disease issue in my {crop} crop. Please ask me about symptoms, crop stage, and recent weather before suggesting safe next steps.",
    scanLeaf: "📷 Scan Leaf", shareWhatsapp: "Share on WhatsApp",
    scanPrompt: "Inspect this photo of my {crop} leaf for a likely pest or disease and severity. State uncertainty, give an organic remedy, and give chemical dosage per liter only if verified on the exact product label; do not guess.",
  },
  kn: {
    title: "A-Z ಬೆಳೆ ಮಾರ್ಗದರ್ಶಿ", subtitle: "ಭಾರತ ಮತ್ತು ಕರ್ನಾಟಕದ ಎಂಟು ಪ್ರಮುಖ ಬೆಳೆಗಳಿಗೆ ಹಂತವಾರು ಪ್ರಾಯೋಗಿಕ ಮಾರ್ಗದರ್ಶಿ.",
    search: "ಬೆಳೆ ಹುಡುಕಿ", chooseCrop: "ಬೆಳೆ ಆಯ್ಕೆಮಾಡಿ", season: "ಋತು", soil: "ಮಣ್ಣಿನ ಪ್ರಕಾರ", anySeason: "ಎಲ್ಲಾ ಋತುಗಳು", anySoil: "ಎಲ್ಲಾ ಮಣ್ಣುಗಳು",
    selectedCrop: "ಆಯ್ದ ಬೆಳೆ", area: "ಕೃಷಿ ಭೂಮಿ", acres: "ಎಕರೆ", profileArea: "ನಿಮ್ಮ ಕೃಷಿ ಪ್ರೊಫೈಲ್‌ನಿಂದ ವಿಸ್ತೀರ್ಣ ತುಂಬಲಾಗಿದೆ. ಅಗತ್ಯವಿದ್ದರೆ ಇಲ್ಲಿ ಬದಲಾಯಿಸಿ.",
    cropResults: "ಹೊಂದುವ ಬೆಳೆಗಳು", noCrops: "ಈ ಆಯ್ಕೆಗಳಿಗೆ ಬೆಳೆ ಹೊಂದಿಕೆಯಾಗಿಲ್ಲ. ಋತು ಅಥವಾ ಮಣ್ಣನ್ನು ಬದಲಾಯಿಸಿ.",
    stageTitles: ["ಮಣ್ಣಿನ ಸಿದ್ಧತೆ ಮತ್ತು ಬೀಜೋಪಚಾರ", "ತಳಿ, ಅಂತರ ಮತ್ತು ಬಿತ್ತನೆ", "ನೀರು ಮತ್ತು NPK ಗೊಬ್ಬರ ವೇಳಾಪಟ್ಟಿ", "ಕೀಟ ಮತ್ತು ರೋಗ ನಿರ್ವಹಣೆ", "ಕೊಯ್ಲು ಮತ್ತು ಕೊಯ್ಲಿನ ನಂತರದ ಸಂಗ್ರಹ", "ಸಹಾಯಧನ ಮತ್ತು ಮಾರಾಟ"],
    stageNotes: [
      "ತಿದ್ದುಪಡಿ ಮಾಡುವ ಮೊದಲು ಮಣ್ಣಿನ ಪರೀಕ್ಷೆ ಮಾಡಿ. ಸಮತಟ್ಟಾದ, ನೀರು ನಿಲ್ಲದ ಹೊಲ ಸಿದ್ಧಪಡಿಸಿ; ಬಿತ್ತನೆಗೂ ಮೊದಲು ಚೆನ್ನಾಗಿ ಕೊಳೆತ FYM ಸೇರಿಸಿ.",
      "ಪ್ರದೇಶ ಮತ್ತು ಋತುವಿಗೆ ಸೂಕ್ತ ಪ್ರಮಾಣಿತ ಬೀಜ ಆರಿಸಿ. ಕೆಳಗಿನ ಬೀಜ ಪ್ರಮಾಣ ಮತ್ತು ಅಂತರ ಪ್ರತಿ ಎಕರೆಗೆ ಆರಂಭಿಕ ಸೂಚನೆ; ತಳಿಯ ಮಾರ್ಗಸೂಚಿ ಪಾಲಿಸಿ.",
      "N, P₂O₅, K₂O ಪೋಷಕಾಂಶಗಳ ಪ್ರಮಾಣ; ಗೊಬ್ಬರದ ಚೀಲಗಳ ಪ್ರಮಾಣವಲ್ಲ. ಮಣ್ಣಿನ ಪರೀಕ್ಷೆ ಆಧಾರಿತ ಸ್ಥಳೀಯ ಶಿಫಾರಸು ಪಡೆಯಿರಿ; ಹಂತಗಳು ಸೂಚಕ ಮಾತ್ರ.",
      "ನಿಯಮಿತವಾಗಿ ಹೊಲ ಪರಿಶೀಲಿಸಿ; ಚಿಕಿತ್ಸೆಗೂ ಮೊದಲು ಕಾರಣ ಗುರುತಿಸಿ. ಸ್ವಚ್ಛತೆ ಮತ್ತು ಸ್ಥಳೀಯವಾಗಿ ದೃಢೀಕರಿಸಿದ ಜೈವಿಕ ನಿಯಂತ್ರಣಕ್ಕೆ ಆದ್ಯತೆ ನೀಡಿ.",
      "ಸರಿಯಾದ ಪಕ್ವತೆಯಲ್ಲಿ ಕೊಯ್ದು, ಸ್ವಚ್ಛ ಉತ್ಪನ್ನವನ್ನು ವಿಂಗಡಿಸಿ, ಬೆಳೆಗೆ ತಕ್ಕ ಸುರಕ್ಷಿತ ತೇವಾಂಶಕ್ಕೆ ಒಣಗಿಸಿ ಸಂಗ್ರಹಿಸಿ.",
      "ಅಧಿಕೃತ ಯೋಜನಾ ತಾಣಗಳಲ್ಲಿ ಅರ್ಹತೆ ಮತ್ತು ಕೊನೆಯ ದಿನಾಂಕ ಪರಿಶೀಲಿಸಿ. ವರದಿಯಾದ ಇತ್ತೀಚಿನ ಮಾರುಕಟ್ಟೆ ದರ ಹೋಲಿಸಿ, ಮಾರಾಟಕ್ಕೂ ಮೊದಲು ಖರೀದಿದಾರರೊಂದಿಗೆ ಖಚಿತಪಡಿಸಿ.",
    ],
    ph: "ಗುರಿ ಮಣ್ಣಿನ pH", preparation: "ಹೊಲ ಸಿದ್ಧತೆ", organicManure: "ಚೆನ್ನಾಗಿ ಕೊಳೆತ FYM", varieties: "ಶಿಫಾರಸು ತಳಿಗಳು", spacing: "ಸಸಿಗಳ ಅಂತರ",
    seedRate: "ಬೀಜ / ನಾಟಿ ಪ್ರಮಾಣ", seedTreatment: "ಬೀಜೋಪಚಾರ", sowingWindow: "ಬಿತ್ತನೆ ಕಾಲ", tonnes: "ಟನ್", fertilizerSchedule: "ಪ್ರತಿ ಎಕರೆಗೆ ಸೂಚಕ ಹಂತದ ಪೋಷಕಾಂಶ", timing: {
      basal: "ಬಿತ್ತನೆ ಸಮಯ", day25: "ಸುಮಾರು 25 ದಿನ", day45: "ಸುಮಾರು 45 ದಿನ", day60: "ಸುಮಾರು 60 ದಿನ",
      flowering: "ಹೂ ಬಿಡುವ / ಕಾಯಿ ಇಳಿಯುವ ಹಂತ", preMonsoon: "ಮುಂಗಾರು ಮೊದಲು", postMonsoon: "ಮುಂಗಾರು ನಂತರ",
    },
    nutrients: "ಕೆ.ಜಿ. ಪೋಷಕಾಂಶ", nutrientNote: "ಮೇಲಿನ ವಿಸ್ತೀರ್ಣದಂತೆ ಪ್ರಮಾಣ ಬದಲಾಗುತ್ತದೆ. ಮಣ್ಣಿನ ಪರೀಕ್ಷೆ ಮತ್ತು ಸ್ಥಳೀಯ ಕೃಷಿ ಪದ್ಧತಿಯಂತೆ ಗೊಬ್ಬರ ರೂಪಾಂತರ ಹಾಗೂ ಪ್ರಮಾಣ ಪರಿಶೀಲಿಸಿ.",
    water: "ನೀರಿನ ಮಾರ್ಗದರ್ಶನ", openIrrigation: "ಸ್ಮಾರ್ಟ್ ನೀರಾವರಿ ವೇಳಾಪಟ್ಟಿ ತೆರೆಯಿರಿ", symptoms: "ಗಮನಿಸಬೇಕಾದ ಲಕ್ಷಣಗಳು", organicCare: "ಸಾವಯವ / ಕಡಿಮೆ ಅಪಾಯದ ಕ್ರಮಗಳು",
    chemicalSafety: "ರಾಸಾಯನಿಕ ಸುರಕ್ಷತೆ ಮತ್ತು ಪ್ರಮಾಣ", harvestSigns: "ಪಕ್ವತೆಯ ಲಕ್ಷಣಗಳು", storage: "ವಿಂಗಡಣೆ ಮತ್ತು ಸಂಗ್ರಹ",
    schemes: "ಯೋಜನೆ ಮತ್ತು ಸಹಾಯಧನ ತೆರೆಯಿರಿ", selling: "ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ತೆರೆಯಿರಿ", marketPrices: "ಇತ್ತೀಚಿನ ವರದಿಯಾದ ಬೆಲೆ (₹/ಕ್ವಿಂಟಾಲ್)",
    live: "ನೇರ ವರದಿ", cached: "ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ", loading: "ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಲೋಡ್ ಆಗುತ್ತಿದೆ…", noPrices: "ಈ ಬೆಳೆಗೆ ಇತ್ತೀಚಿನ ಬೆಲೆ ದಾಖಲೆಗಳಿಲ್ಲ.",
    marketError: "ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ನವೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಉಳಿಸಿದ ದಾಖಲೆಗಳಿದ್ದರೆ ತೋರಿಸಲಾಗಿದೆ.",
    listen: "ಕೇಳಿ", stop: "ನಿಲ್ಲಿಸಿ", speechError: "ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ. ಇಂಟರ್ನೆಟ್ ಅಥವಾ ಬ್ರೌಸರ್ ಧ್ವನಿ ಬೆಂಬಲ ಪರಿಶೀಲಿಸಿ.",
    offline: "ಈ ಸಾಧನದಲ್ಲಿ ಮಾರ್ಗದರ್ಶಿ ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿಯೂ ಲಭ್ಯವಿದೆ.", safeNote: "ಇವು ಸಾಮಾನ್ಯ ಆರಂಭಿಕ ಸೂಚನೆಗಳು; ನಿಖರ ಶಿಫಾರಸುಗಳಲ್ಲ. ಸ್ಥಳೀಯ ಸಮಯ, ತಳಿ, ಮಣ್ಣಿನ ಪರೀಕ್ಷೆ, ಔಷಧ ಲೇಬಲ್ ಮತ್ತು ಪ್ರಸ್ತುತ ಯೋಜನೆಗಳಿಗಾಗಿ KVK/ಕೃಷಿ ಅಧಿಕಾರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.",
    askAssistant: "ಕೃಷಿಮಿತ್ರನನ್ನು ಕೇಳಿ", cropNames: { ragi: "ರಾಗಿ", tomato: "ಟೊಮೆಟೊ", paddy: "ಭತ್ತ", maize: "ಮೆಕ್ಕೆಜೋಳ", onion: "ಈರುಳ್ಳಿ", groundnut: "ಶೇಂಗಾ", arecanut: "ಅಡಿಕೆ", cotton: "ಹತ್ತಿ" },
    askPrompt: "ನನ್ನ {crop} ಬೆಳೆಯಲ್ಲಿ ಕೀಟ ಅಥವಾ ರೋಗದ ಸಮಸ್ಯೆ ಗುರುತಿಸಲು ಸಹಾಯ ಬೇಕು. ಸುರಕ್ಷಿತ ಮುಂದಿನ ಕ್ರಮ ಸೂಚಿಸುವ ಮೊದಲು ಲಕ್ಷಣಗಳು, ಬೆಳೆ ಹಂತ ಮತ್ತು ಇತ್ತೀಚಿನ ಹವಾಮಾನವನ್ನು ಕೇಳಿ.",
    scanLeaf: "📷 ಎಲೆ ಪರೀಕ್ಷಿಸಿ", shareWhatsapp: "WhatsApp ನಲ್ಲಿ ಹಂಚಿಕೊಳ್ಳಿ",
    scanPrompt: "ನನ್ನ {crop} ಎಲೆಯ ಈ ಚಿತ್ರದಲ್ಲಿ ಕಾಣುವ ಕೀಟ ಅಥವಾ ರೋಗ ಮತ್ತು ಅದರ ತೀವ್ರತೆಯನ್ನು ಗುರುತಿಸಿ. ಖಚಿತವಿಲ್ಲದಿದ್ದರೆ ತಿಳಿಸಿ, ಸಾವಯವ ಪರಿಹಾರ ನೀಡಿ; ನಿಖರ ಉತ್ಪನ್ನದ ಲೇಬಲ್ ದೃಢಪಡಿಸಿದಾಗ ಮಾತ್ರ ಪ್ರತಿ ಲೀಟರ್ ರಾಸಾಯನಿಕ ಪ್ರಮಾಣ ಹೇಳಿ, ಊಹಿಸಬೇಡಿ.",
  },
  hi: {
    title: "A-Z फसल मार्गदर्शिका", subtitle: "भारत और कर्नाटक की आठ प्रमुख फसलों के लिए चरण-दर-चरण मार्गदर्शन।",
    search: "फसल खोजें", chooseCrop: "फसल चुनें", season: "मौसम", soil: "मिट्टी का प्रकार", anySeason: "सभी मौसम", anySoil: "सभी मिट्टी",
    selectedCrop: "चुनी गई फसल", area: "खेत का क्षेत्र", acres: "एकड़", profileArea: "क्षेत्र आपके खेत प्रोफ़ाइल से लिया गया है। ज़रूरत हो तो यहाँ बदलें।",
    cropResults: "मिलती फसलें", noCrops: "इन फ़िल्टर से कोई फसल नहीं मिली। मौसम या मिट्टी बदलें।",
    stageTitles: ["मिट्टी की तैयारी और बीज उपचार", "किस्म, दूरी और बुवाई", "पानी और NPK खाद अनुसूची", "कीट और रोग प्रबंधन", "कटाई और कटाई-पश्चात भंडारण", "सब्सिडी और बिक्री"],
    stageNotes: [
      "मिट्टी में सुधार करने से पहले जाँच कराएँ। समतल, जल-निकास वाली क्यारी बनाएँ और बुवाई से पहले अच्छी तरह सड़ी FYM मिलाएँ।",
      "क्षेत्र और मौसम के अनुकूल प्रमाणित बीज चुनें। नीचे की बीज दर और दूरी प्रति एकड़ शुरुआती मार्गदर्शन हैं; किस्म की सलाह मानें।",
      "N, P₂O₅ और K₂O पोषक तत्वों की मात्रा है, खाद के बैग नहीं। मिट्टी-जाँच आधारित स्थानीय सलाह लें; विभाजन केवल संकेतक है।",
      "नियमित निगरानी करें, उपचार से पहले कारण पहचानें और खेत की स्वच्छता व स्थानीय रूप से सत्यापित जैविक नियंत्रण अपनाएँ।",
      "उचित परिपक्वता पर कटाई करें, साफ उपज की ग्रेडिंग करें और फसल के अनुसार सुरक्षित नमी तक सुखाकर रखें।",
      "आधिकारिक पोर्टल पर पात्रता और अंतिम तिथि जाँचें। हाल के रिपोर्टेड भावों की तुलना करें और बेचने से पहले खरीदार से पुष्टि करें।",
    ],
    ph: "लक्ष्य मिट्टी pH", preparation: "खेत की तैयारी", organicManure: "अच्छी सड़ी FYM", varieties: "सुझाई किस्में", spacing: "पौधों की दूरी",
    seedRate: "बीज / रोपण दर", seedTreatment: "बीज उपचार", sowingWindow: "बुवाई का समय", tonnes: "टन", fertilizerSchedule: "प्रति एकड़ संकेतक पोषक तत्व", timing: {
      basal: "बुवाई के समय", day25: "लगभग 25 दिन", day45: "लगभग 45 दिन", day60: "लगभग 60 दिन",
      flowering: "फूल / पेगिंग अवस्था", preMonsoon: "मानसून से पहले", postMonsoon: "मानसून के बाद",
    },
    nutrients: "किलो पोषक तत्व", nutrientNote: "मात्रा ऊपर दिए क्षेत्र के अनुसार बदली है। मिट्टी जाँच और स्थानीय पैकेज के अनुसार उर्वरक उत्पाद व खुराक तय करें।",
    water: "पानी संबंधी सलाह", openIrrigation: "स्मार्ट सिंचाई अनुसूचक खोलें", symptoms: "ध्यान देने योग्य लक्षण", organicCare: "कम जोखिम / जैविक उपाय",
    chemicalSafety: "रासायनिक सुरक्षा और मात्रा", harvestSigns: "परिपक्वता के संकेत", storage: "ग्रेडिंग और भंडारण",
    schemes: "योजनाएँ और सब्सिडी खोलें", selling: "मंडी भाव खोलें", marketPrices: "हाल के रिपोर्टेड भाव (₹/क्विंटल)",
    live: "लाइव रिपोर्टेड", cached: "ऑफ़लाइन सहेजा", loading: "मंडी भाव लोड हो रहे हैं…", noPrices: "इस फसल के हाल के भाव उपलब्ध नहीं हैं।",
    marketError: "मंडी भाव अपडेट नहीं हो सके। उपलब्ध सहेजे भाव दिखाए जा रहे हैं।",
    listen: "सुनें", stop: "रोकें", speechError: "आवाज़ उपलब्ध नहीं। इंटरनेट या ब्राउज़र वॉइस सहायता जाँचें।",
    offline: "इस उपकरण पर मार्गदर्शिका ऑफ़लाइन उपलब्ध है।", safeNote: "ये सामान्य शुरुआती सुझाव हैं, नुस्खा नहीं। स्थानीय समय, किस्म, मिट्टी-जाँच, उत्पाद लेबल और मौजूदा योजना नियम KVK/कृषि अधिकारी से पक्का करें।",
    askAssistant: "कृषिमित्र से पूछें", cropNames: { ragi: "रागी", tomato: "टमाटर", paddy: "धान", maize: "मक्का", onion: "प्याज़", groundnut: "मूँगफली", arecanut: "सुपारी", cotton: "कपास" },
    askPrompt: "मेरी {crop} फसल में कीट या रोग की समस्या पहचानने में मदद करें। सुरक्षित अगला कदम बताने से पहले लक्षण, फसल की अवस्था और हाल का मौसम पूछें।",
    scanLeaf: "📷 पत्ती की जाँच करें", shareWhatsapp: "WhatsApp पर साझा करें",
    scanPrompt: "मेरी {crop} फसल की इस पत्ती की तस्वीर में संभावित कीट या रोग और उसकी गंभीरता पहचानें। अनिश्चितता बताएँ, जैविक उपाय सुझाएँ, और प्रति लीटर रासायनिक मात्रा केवल सही उत्पाद के लेबल से पुष्टि होने पर दें; अनुमान न लगाएँ।",
  },
  te: {
    title: "A-Z పంట మార్గదర్శిని", subtitle: "భారతదేశం, కర్ణాటకలోని ఎనిమిది ముఖ్య పంటలకు దశలవారీ మార్గదర్శకం.",
    search: "పంటలను వెతకండి", chooseCrop: "పంటను ఎంచుకోండి", season: "సీజన్", soil: "నేల రకం", anySeason: "అన్ని సీజన్లు", anySoil: "అన్ని నేలలు",
    selectedCrop: "ఎంచుకున్న పంట", area: "వ్యవసాయ విస్తీర్ణం", acres: "ఎకరాలు", profileArea: "మీ ఫార్మ్ ప్రొఫైల్ నుంచి విస్తీర్ణం తీసుకున్నాం. అవసరమైతే ఇక్కడ మార్చండి.",
    cropResults: "సరిపోలిన పంటలు", noCrops: "ఈ ఫిల్టర్లకు పంటలు లేవు. సీజన్ లేదా నేలను మార్చండి.",
    stageTitles: ["నేల సిద్ధం & విత్తన శుద్ధి", "రకాలు, దూరం & విత్తడం", "నీరు & NPK ఎరువు షెడ్యూల్", "చీడపీడలు & తెగుళ్ల నిర్వహణ", "కోత & కోత తర్వాత నిల్వ", "సబ్సిడీలు & అమ్మకం"],
    stageNotes: [
      "మట్టి సవరణలకు ముందు నేల పరీక్ష చేయించండి. చదునైన, నీరు నిలవని పొలాన్ని సిద్ధం చేసి, విత్తే ముందు బాగా కుళ్లిన FYM కలపండి.",
      "ప్రాంతం, సీజన్‌కు సరిపోయే ధృవీకరించిన విత్తనాన్ని ఎంచుకోండి. కిందివి ఎకరానికి ప్రాథమిక సూచనలు; రకం ప్యాకేజీని అనుసరించండి.",
      "N, P₂O₅, K₂O పోషకాల పరిమాణం; ఎరువు సంచుల పరిమాణం కాదు. నేల పరీక్ష ఆధారిత స్థానిక సిఫార్సు తీసుకోండి; విభజన సూచన మాత్రమే.",
      "తరచూ పరిశీలించి, చికిత్సకు ముందు కారణం గుర్తించండి. పొల శుభ్రత, స్థానికంగా ధృవీకరించిన జీవ నియంత్రణకు ప్రాధాన్యత ఇవ్వండి.",
      "సరైన పరిపక్వతలో కోసి, శుభ్రమైన పంటను గ్రేడ్ చేసి, పంటకు సురక్షితమైన తేమ స్థాయికి ఆరబెట్టి నిల్వ చేయండి.",
      "అధికారిక పోర్టళ్లలో అర్హత, చివరి తేదీ చూడండి. ఇటీవలి నివేదిత ధరలను పోల్చి, అమ్మకానికి ముందు కొనుగోలుదారుతో నిర్ధారించండి.",
    ],
    ph: "లక్ష్య నేల pH", preparation: "పొలం సిద్ధం", organicManure: "బాగా కుళ్లిన FYM", varieties: "సూచించిన రకాలు", spacing: "మొక్కల దూరం",
    seedRate: "విత్తనం / నాటు పరిమాణం", seedTreatment: "విత్తన శుద్ధి", sowingWindow: "విత్తే సమయం", tonnes: "టన్నులు", fertilizerSchedule: "ఎకరానికి సూచనాత్మక పోషకాలు", timing: {
      basal: "విత్తే సమయంలో", day25: "సుమారు 25వ రోజు", day45: "సుమారు 45వ రోజు", day60: "సుమారు 60వ రోజు",
      flowering: "పూత / కాయ దశ", preMonsoon: "వర్షాకాలానికి ముందు", postMonsoon: "వర్షాకాలం తర్వాత",
    },
    nutrients: "కిలోల పోషకాలు", nutrientNote: "పరిమాణం పై విస్తీర్ణానికి అనుగుణంగా మారుతుంది. నేల పరీక్ష, స్థానిక పద్ధతి ఆధారంగా ఎరువు ఉత్పత్తి, మోతాదును నిర్ధారించండి.",
    water: "నీటి సూచనలు", openIrrigation: "స్మార్ట్ నీటిపారుదల షెడ్యూలర్ తెరవండి", symptoms: "గమనించాల్సిన లక్షణాలు", organicCare: "తక్కువ ప్రమాద / సేంద్రీయ చర్యలు",
    chemicalSafety: "రసాయన భద్రత & మోతాదు", harvestSigns: "పక్వత లక్షణాలు", storage: "గ్రేడింగ్ & నిల్వ",
    schemes: "పథకాలు & సబ్సిడీలు తెరవండి", selling: "మార్కెట్ ధరలు తెరవండి", marketPrices: "ఇటీవలి నివేదిత ధరలు (₹/క్వింటాల్)",
    live: "ప్రత్యక్ష నివేదిక", cached: "ఆఫ్‌లైన్‌లో సేవ్", loading: "మార్కెట్ ధరలు లోడ్ అవుతున్నాయి…", noPrices: "ఈ పంటకు ఇటీవలి ధరల రికార్డులు లేవు.",
    marketError: "మార్కెట్ ధరలను నవీకరించలేకపోయాం. సేవ్ చేసిన ధరలు ఉంటే చూపిస్తున్నాం.",
    listen: "వినండి", stop: "ఆపండి", speechError: "ధ్వని అందుబాటులో లేదు. ఇంటర్నెట్ లేదా బ్రౌజర్ వాయిస్‌ను తనిఖీ చేయండి.",
    offline: "ఈ పరికరంలో మార్గదర్శిని ఆఫ్‌లైన్‌లో అందుబాటులో ఉంటుంది.", safeNote: "ఇవి సాధారణ ప్రారంభ సూచనలు మాత్రమే. స్థానిక సమయం, రకం, నేల పరీక్ష, లేబుల్ సూచనలు, ప్రస్తుత పథకాల కోసం KVK/వ్యవసాయ అధికారిని సంప్రదించండి.",
    askAssistant: "కృషిమిత్రను అడగండి", cropNames: { ragi: "రాగి", tomato: "టమాటా", paddy: "వరి", maize: "మొక్కజొన్న", onion: "ఉల్లి", groundnut: "వేరుశెనగ", arecanut: "అడక", cotton: "పత్తి" },
    askPrompt: "నా {crop} పంటలో చీడ లేదా తెగులు సమస్యను గుర్తించడంలో సహాయం చేయండి. సురక్షితమైన తదుపరి చర్యలకు ముందు లక్షణాలు, పంట దశ, ఇటీవలి వాతావరణం అడగండి.",
    scanLeaf: "📷 ఆకు పరీక్షించండి", shareWhatsapp: "WhatsAppలో పంచుకోండి",
    scanPrompt: "నా {crop} పంట ఆకు చిత్రంలో కనిపించే అవకాశం ఉన్న పురుగు లేదా తెగులును, దాని తీవ్రతను గుర్తించండి. అనిశ్చితిని చెప్పి సేంద్రీయ పరిష్కారం ఇవ్వండి; ఖచ్చితమైన ఉత్పత్తి లేబుల్‌తో నిర్ధారించినప్పుడే లీటరుకు రసాయన మోతాదు చెప్పండి, ఊహించవద్దు.",
  },
  ta: {
    title: "A-Z பயிர் வழிகாட்டி", subtitle: "இந்தியா மற்றும் கர்நாடகாவின் எட்டு முக்கிய பயிர்களுக்கான படிப்படியான வழிகாட்டி.",
    search: "பயிர்களைத் தேடுங்கள்", chooseCrop: "பயிரைத் தேர்ந்தெடுக்கவும்", season: "பருவம்", soil: "மண் வகை", anySeason: "அனைத்து பருவங்கள்", anySoil: "அனைத்து மண் வகைகள்",
    selectedCrop: "தேர்ந்த பயிர்", area: "பண்ணை பரப்பு", acres: "ஏக்கர்", profileArea: "உங்கள் பண்ணை சுயவிவரத்திலிருந்து பரப்பு எடுக்கப்பட்டது. தேவைப்பட்டால் இங்கே மாற்றவும்.",
    cropResults: "பொருந்தும் பயிர்கள்", noCrops: "இந்த வடிகட்டிகளுக்கு பயிர்கள் இல்லை. பருவம் அல்லது மண்ணை மாற்றவும்.",
    stageTitles: ["மண் தயாரிப்பு & விதை நேர்த்தி", "ரகங்கள், இடைவெளி & விதைப்பு", "நீர் & NPK உர அட்டவணை", "பூச்சி & நோய் மேலாண்மை", "அறுவடை & அறுவடைக்குப் பிந்தைய சேமிப்பு", "மானியங்கள் & விற்பனை"],
    stageNotes: [
      "மண் திருத்தங்களைச் செய்வதற்கு முன் மண் பரிசோதனை செய்யுங்கள். சமமான, நல்ல வடிகால் கொண்ட நிலத்தைத் தயாரித்து, நன்கு மக்கிய FYM சேர்க்கவும்.",
      "பகுதி மற்றும் பருவத்திற்குப் பொருத்தமான சான்றளிக்கப்பட்ட விதைகளைத் தேர்ந்தெடுக்கவும். கீழே உள்ளவை ஏக்கருக்கான தொடக்க வழிகாட்டி; ரகப் பரிந்துரையைப் பின்பற்றவும்.",
      "N, P₂O₅, K₂O ஆகியவை ஊட்டச்சத்து அளவுகள்; உர மூட்டைகள் அல்ல. மண் பரிசோதனை அடிப்படையிலான உள்ளூர் பரிந்துரையைப் பெறவும்; பிரிப்பு ஒரு வழிகாட்டி மட்டுமே.",
      "தொடர்ந்து கண்காணித்து, சிகிச்சைக்கு முன் காரணத்தை அடையாளம் காணுங்கள். சுகாதாரம் மற்றும் உள்ளூரில் சரிபார்க்கப்பட்ட உயிரியல் கட்டுப்பாட்டைப் பயன்படுத்துங்கள்.",
      "சரியான முதிர்ச்சியில் அறுவடை செய்து, சுத்தமான விளைபொருளைத் தரம் பிரித்து, பயிருக்கு பாதுகாப்பான ஈரப்பதம் வரும் வரை உலர்த்தவும்.",
      "அதிகாரப்பூர்வ இணையதளங்களில் தகுதி, கடைசி தேதியைச் சரிபார்க்கவும். சமீபத்திய அறிவிக்கப்பட்ட விலைகளை ஒப்பிட்டு, விற்பதற்கு முன் வாங்குபவரிடம் உறுதி செய்யவும்.",
    ],
    ph: "இலக்கு மண் pH", preparation: "நிலத் தயாரிப்பு", organicManure: "நன்கு மக்கிய FYM", varieties: "பரிந்துரைக்கப்படும் ரகங்கள்", spacing: "இடைவெளி",
    seedRate: "விதை / நடவு அளவு", seedTreatment: "விதை நேர்த்தி", sowingWindow: "விதைப்பு காலம்", tonnes: "டன்", fertilizerSchedule: "ஏக்கருக்கான வழிகாட்டி ஊட்டச்சத்து", timing: {
      basal: "விதைப்பின்போது", day25: "சுமார் 25ஆம் நாள்", day45: "சுமார் 45ஆம் நாள்", day60: "சுமார் 60ஆம் நாள்",
      flowering: "பூக்கும் / காய் பிடிக்கும் நிலை", preMonsoon: "மழைக்காலத்திற்கு முன்", postMonsoon: "மழைக்காலத்திற்குப் பின்",
    },
    nutrients: "கிலோ ஊட்டச்சத்து", nutrientNote: "மேலே உள்ள பரப்பிற்கு ஏற்ப அளவுகள் மாறும். மண் பரிசோதனை மற்றும் உள்ளூர் நடைமுறையின் அடிப்படையில் உரப் பொருள், அளவை உறுதி செய்யவும்.",
    water: "நீர் வழிகாட்டல்", openIrrigation: "ஸ்மார்ட் பாசன அட்டவணையைத் திறக்கவும்", symptoms: "கவனிக்க வேண்டிய அறிகுறிகள்", organicCare: "குறைந்த ஆபத்து / இயற்கை நடவடிக்கைகள்",
    chemicalSafety: "ரசாயன பாதுகாப்பு & அளவு", harvestSigns: "முதிர்ச்சி அறிகுறிகள்", storage: "தரம் பிரித்தல் & சேமிப்பு",
    schemes: "திட்டங்கள் & மானியங்களைத் திறக்கவும்", selling: "சந்தை விலைகளைத் திறக்கவும்", marketPrices: "சமீபத்திய அறிவிக்கப்பட்ட விலைகள் (₹/குவிண்டால்)",
    live: "நேரடி அறிக்கை", cached: "ஆஃப்லைனில் சேமிக்கப்பட்டது", loading: "சந்தை விலைகள் ஏற்றப்படுகின்றன…", noPrices: "இந்தப் பயிருக்கு சமீபத்திய விலைப் பதிவுகள் இல்லை.",
    marketError: "சந்தை விலைகளைப் புதுப்பிக்க முடியவில்லை. சேமித்த விலைகள் இருந்தால் காட்டப்படும்.",
    listen: "கேளுங்கள்", stop: "நிறுத்து", speechError: "குரல் கிடைக்கவில்லை. இணையம் அல்லது உலாவி குரல் ஆதரவைச் சரிபார்க்கவும்.",
    offline: "இந்தச் சாதனத்தில் வழிகாட்டி ஆஃப்லைனிலும் கிடைக்கும்.", safeNote: "இவை பொதுவான தொடக்க வழிகாட்டுதல்கள்; பரிந்துரை அல்ல. உள்ளூர் காலம், ரகம், மண் பரிசோதனை, லேபிள் மற்றும் திட்ட விதிகளை KVK/வேளாண் அலுவலரிடம் உறுதி செய்யவும்.",
    askAssistant: "கிருஷிமித்ராவிடம் கேளுங்கள்", cropNames: { ragi: "கேழ்வரகு", tomato: "தக்காளி", paddy: "நெல்", maize: "மக்காச்சோளம்", onion: "வெங்காயம்", groundnut: "நிலக்கடலை", arecanut: "பாக்கு", cotton: "பருத்தி" },
    askPrompt: "என் {crop} பயிரில் பூச்சி அல்லது நோய் சிக்கலைக் கண்டறிய உதவுங்கள். பாதுகாப்பான அடுத்த படிகளைச் சொல்வதற்கு முன் அறிகுறிகள், பயிர் நிலை மற்றும் சமீபத்திய வானிலையைக் கேளுங்கள்.",
    scanLeaf: "📷 இலையைப் பரிசோதிக்கவும்", shareWhatsapp: "WhatsApp-ல் பகிரவும்",
    scanPrompt: "என் {crop} பயிரின் இந்த இலைப் படத்தில் சாத்தியமான பூச்சி அல்லது நோயையும் அதன் தீவிரத்தையும் கண்டறியுங்கள். உறுதியின்மையைக் கூறி இயற்கைத் தீர்வை வழங்குங்கள்; சரியான தயாரிப்பின் லேபிளில் உறுதிப்படுத்தப்பட்டால் மட்டுமே ஒரு லிட்டருக்கான வேதியியல் அளவைக் கூறுங்கள்; ஊகிக்க வேண்டாம்.",
  },
  mr: {
    title: "A-Z पीक मार्गदर्शक", subtitle: "भारत आणि कर्नाटकातील आठ महत्त्वाच्या पिकांसाठी टप्प्याटप्प्याने मार्गदर्शन.",
    search: "पिके शोधा", chooseCrop: "पीक निवडा", season: "हंगाम", soil: "मातीचा प्रकार", anySeason: "सर्व हंगाम", anySoil: "सर्व माती",
    selectedCrop: "निवडलेले पीक", area: "शेतीचे क्षेत्र", acres: "एकर", profileArea: "क्षेत्र तुमच्या शेती प्रोफाइलमधून घेतले आहे. गरज असल्यास येथे बदला.",
    cropResults: "जुळणारी पिके", noCrops: "या फिल्टरला पीक जुळत नाही. हंगाम किंवा माती बदला.",
    stageTitles: ["मातीची तयारी आणि बीजप्रक्रिया", "वाण, अंतर आणि पेरणी", "पाणी आणि NPK खत वेळापत्रक", "कीड व रोग व्यवस्थापन", "काढणी आणि काढणीनंतरची साठवण", "अनुदान आणि विक्री"],
    stageNotes: [
      "माती सुधारण्यापूर्वी तपासणी करा. सपाट, उत्तम निचरा असलेले वाफे तयार करून पेरणीपूर्वी पूर्ण कुजलेले FYM मिसळा.",
      "प्रदेश आणि हंगामाला योग्य प्रमाणित बियाणे निवडा. खालील बीजदर व अंतर प्रति एकर सुरुवातीचे मार्गदर्शन आहे; वाणाची शिफारस पाळा.",
      "N, P₂O₅, K₂O ही अन्नद्रव्यांची मात्रा आहे, खताच्या पोत्यांची नाही. माती तपासणीवर आधारित स्थानिक शिफारस घ्या; विभागणी सूचक आहे.",
      "नियमित पाहणी करा, उपचारापूर्वी कारण ओळखा आणि स्वच्छता व स्थानिकरीत्या तपासलेले जैविक नियंत्रण वापरा.",
      "योग्य परिपक्वतेला काढणी करा, स्वच्छ मालाची प्रतवारी करा आणि पिकासाठी सुरक्षित ओलावा येईपर्यंत वाळवा.",
      "अधिकृत पोर्टलवर पात्रता व अंतिम तारीख तपासा. अलीकडील नोंदवलेले बाजारभाव तुलना करून विक्रीपूर्वी खरेदीदाराकडून खात्री करा.",
    ],
    ph: "लक्ष्य माती pH", preparation: "शेताची तयारी", organicManure: "पूर्ण कुजलेले FYM", varieties: "सुचवलेले वाण", spacing: "अंतर",
    seedRate: "बियाणे / लागवड दर", seedTreatment: "बीजप्रक्रिया", sowingWindow: "पेरणीचा कालावधी", tonnes: "टन", fertilizerSchedule: "प्रति एकर सूचक अन्नद्रव्ये", timing: {
      basal: "पेरणीवेळी", day25: "सुमारे 25वा दिवस", day45: "सुमारे 45वा दिवस", day60: "सुमारे 60वा दिवस",
      flowering: "फुलोरा / शेंगा लागणे", preMonsoon: "पावसाळ्यापूर्वी", postMonsoon: "पावसानंतर",
    },
    nutrients: "किलो अन्नद्रव्ये", nutrientNote: "मात्रा वरील क्षेत्रानुसार बदलते. माती तपासणी व स्थानिक पीक पद्धतीनुसार खताचे उत्पादन आणि मात्रा ठरवा.",
    water: "पाणी मार्गदर्शन", openIrrigation: "स्मार्ट सिंचन वेळापत्रक उघडा", symptoms: "लक्ष ठेवण्याची लक्षणे", organicCare: "कमी धोका / सेंद्रिय उपाय",
    chemicalSafety: "रासायनिक सुरक्षितता व मात्रा", harvestSigns: "परिपक्वतेची लक्षणे", storage: "प्रतवारी व साठवण",
    schemes: "योजना व अनुदान उघडा", selling: "बाजारभाव उघडा", marketPrices: "अलीकडील नोंदवलेले भाव (₹/क्विंटल)",
    live: "थेट नोंद", cached: "ऑफलाइन जतन", loading: "बाजारभाव लोड होत आहेत…", noPrices: "या पिकासाठी अलीकडील भाव उपलब्ध नाहीत.",
    marketError: "बाजारभाव अपडेट करता आले नाहीत. जतन केलेले भाव उपलब्ध असल्यास दाखवले आहेत.",
    listen: "ऐका", stop: "थांबवा", speechError: "आवाज उपलब्ध नाही. इंटरनेट किंवा ब्राउझरचा आवाज तपासा.",
    offline: "या उपकरणावर मार्गदर्शक ऑफलाइन उपलब्ध आहे.", safeNote: "ही सामान्य सुरुवातीची माहिती आहे, पीकनिहाय शिफारस नाही. स्थानिक वेळ, वाण, माती तपासणी, लेबल व सध्याचे योजना नियम KVK/कृषी अधिकाऱ्यांकडून खात्री करा.",
    askAssistant: "कृषिमित्राला विचारा", cropNames: { ragi: "नाचणी", tomato: "टोमॅटो", paddy: "भात", maize: "मका", onion: "कांदा", groundnut: "भुईमूग", arecanut: "सुपारी", cotton: "कापूस" },
    askPrompt: "माझ्या {crop} पिकातील कीड किंवा रोगाची समस्या ओळखण्यास मदत करा. सुरक्षित पुढील उपाय सांगण्यापूर्वी लक्षणे, पिकाची अवस्था आणि अलीकडील हवामान विचारा.",
    scanLeaf: "📷 पान तपासा", shareWhatsapp: "WhatsApp वर शेअर करा",
    scanPrompt: "माझ्या {crop} पिकाच्या या पानाच्या फोटोतील संभाव्य कीड किंवा रोग आणि त्याची तीव्रता ओळखा. अनिश्चितता सांगा, सेंद्रिय उपाय द्या; अचूक उत्पादनाच्या लेबलवरून खात्री झाल्यासच प्रति लिटर रासायनिक मात्रा सांगा, अंदाज लावू नका.",
  },
};

const languages: Record<Language, { locale: string; label: string }> = {
  en: { locale: "en-IN", label: "English" }, kn: { locale: "kn-IN", label: "ಕನ್ನಡ" },
  hi: { locale: "hi-IN", label: "हिंदी" }, te: { locale: "te-IN", label: "తెలుగు" },
  ta: { locale: "ta-IN", label: "தமிழ்" }, mr: { locale: "mr-IN", label: "मराठी" },
};

const seasonNames: Record<Language, Record<Season, string>> = {
  en: { Kharif: "Kharif", Rabi: "Rabi", Zaid: "Zaid" },
  kn: { Kharif: "ಖರೀಫ್", Rabi: "ರಬಿ", Zaid: "ಝೈದ್" },
  hi: { Kharif: "खरीफ", Rabi: "रबी", Zaid: "ज़ायद" },
  te: { Kharif: "ఖరీఫ్", Rabi: "రబీ", Zaid: "జైద్" },
  ta: { Kharif: "காரிஃப்", Rabi: "ரபி", Zaid: "ஜைத்" },
  mr: { Kharif: "खरीप", Rabi: "रब्बी", Zaid: "उन्हाळी" },
};
const soilNames: Record<Language, Record<Soil, string>> = {
  en: { Red: "Red", Black: "Black", Loamy: "Loamy", Sandy: "Sandy", Laterite: "Laterite" },
  kn: { Red: "ಕೆಂಪು", Black: "ಕಪ್ಪು", Loamy: "ಲೋಮಿ", Sandy: "ಮರಳು", Laterite: "ಲ್ಯಾಟರೈಟ್" },
  hi: { Red: "लाल", Black: "काली", Loamy: "दोमट", Sandy: "रेतीली", Laterite: "लैटेराइट" },
  te: { Red: "ఎర్ర", Black: "నల్ల", Loamy: "లోమీ", Sandy: "ఇసుక", Laterite: "లేటరైట్" },
  ta: { Red: "சிவப்பு", Black: "கருப்பு", Loamy: "வண்டல்", Sandy: "மணல்", Laterite: "லேட்டரைட்" },
  mr: { Red: "लाल", Black: "काळी", Loamy: "पोयट्याची", Sandy: "वाळूमिश्रित", Laterite: "जांभी" },
};
const spokenUnits: Record<Language, Record<string, string>> = {
  en: { kg: "kilograms", "kg pods": "kilograms of pods", "kg hybrid seed": "kilograms of hybrid seed", seedlings: "seedlings" },
  kn: { kg: "ಕಿಲೋಗ್ರಾಂ", "kg pods": "ಕಿಲೋಗ್ರಾಂ ಶೇಂಗಾ", "kg hybrid seed": "ಕಿಲೋಗ್ರಾಂ ಹೈಬ್ರಿಡ್ ಬೀಜ", seedlings: "ಸಸಿಗಳು" },
  hi: { kg: "किलोग्राम", "kg pods": "किलोग्राम फली", "kg hybrid seed": "किलोग्राम हाइब्रिड बीज", seedlings: "पौधे" },
  te: { kg: "కిలోగ్రాములు", "kg pods": "కిలోగ్రాముల కాయలు", "kg hybrid seed": "కిలోగ్రాముల హైబ్రిడ్ విత్తనం", seedlings: "మొక్కలు" },
  ta: { kg: "கிலோகிராம்", "kg pods": "கிலோகிராம் காய்கள்", "kg hybrid seed": "கிலோகிராம் கலப்பின விதை", seedlings: "நாற்றுகள்" },
  mr: { kg: "किलोग्रॅम", "kg pods": "किलोग्रॅम शेंगा", "kg hybrid seed": "किलोग्रॅम संकरित बियाणे", seedlings: "रोपे" },
};

const seasonOptions: Season[] = ["Kharif", "Rabi", "Zaid"];
const soilOptions: Soil[] = ["Red", "Black", "Loamy", "Sandy", "Laterite"];
const scheduleTerms: ScheduleTerm[] = ["basal", "day25", "day45", "day60", "flowering", "preMonsoon", "postMonsoon"];
const guideCacheKey = "krishimitra-crop-guide-v1";
const marketCachePrefix = "krishimitra-crop-guide-mandi-";

function readCachedPrices(cropId: string): { records: MandiRecord[]; fetchedAt: string } | null {
  try {
    const raw = localStorage.getItem(`${marketCachePrefix}${cropId}`);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !("records" in parsed) || !Array.isArray(parsed.records) || !("fetchedAt" in parsed) || typeof parsed.fetchedAt !== "string") return null;
    const records = parsed.records.filter(isMandiRecord);
    if (records.length !== parsed.records.length) return null;
    return { records, fetchedAt: parsed.fetchedAt };
  } catch (error) {
    console.error("Could not read cached crop-guide mandi prices.", error);
    return null;
  }
}

function isMandiRecord(value: unknown): value is MandiRecord {
  if (!value || typeof value !== "object") return false;
  return "state" in value && typeof value.state === "string" &&
    "district" in value && typeof value.district === "string" &&
    "market" in value && typeof value.market === "string" &&
    "commodity" in value && typeof value.commodity === "string" &&
    "variety" in value && (typeof value.variety === "string" || value.variety === null) &&
    "arrivalDate" in value && typeof value.arrivalDate === "string" &&
    "minPrice" in value && (typeof value.minPrice === "number" || value.minPrice === null) &&
    "maxPrice" in value && (typeof value.maxPrice === "number" || value.maxPrice === null) &&
    "modalPrice" in value && (typeof value.modalPrice === "number" || value.modalPrice === null);
}

function isCropGuide(value: unknown): value is CropGuide {
  if (!value || typeof value !== "object") return false;
  return "id" in value && typeof value.id === "string" &&
    "name" in value && typeof value.name === "string" &&
    "icon" in value && typeof value.icon === "string" &&
    "seasons" in value && Array.isArray(value.seasons) && value.seasons.every((season) => seasonOptions.includes(season)) &&
    "soils" in value && Array.isArray(value.soils) && value.soils.every((soil) => soilOptions.includes(soil)) &&
    "ph" in value && typeof value.ph === "string" &&
    "preparation" in value && typeof value.preparation === "string" &&
    "fymTonPerAcre" in value && typeof value.fymTonPerAcre === "number" &&
    "varieties" in value && typeof value.varieties === "string" &&
    "spacing" in value && typeof value.spacing === "string" &&
    "seedRate" in value && value.seedRate !== null && typeof value.seedRate === "object" &&
    "min" in value.seedRate && typeof value.seedRate.min === "number" &&
    "max" in value.seedRate && typeof value.seedRate.max === "number" &&
    "unit" in value.seedRate && typeof value.seedRate.unit === "string" &&
    "fertilizer" in value && Array.isArray(value.fertilizer) && value.fertilizer.every((dose) =>
      Boolean(dose) && typeof dose === "object" && "term" in dose && scheduleTerms.some((term) => term === dose.term) &&
      "nutrients" in dose && Boolean(dose.nutrients) && typeof dose.nutrients === "object" &&
      "n" in dose.nutrients && typeof dose.nutrients.n === "number" &&
      "p" in dose.nutrients && typeof dose.nutrients.p === "number" &&
      "k" in dose.nutrients && typeof dose.nutrients.k === "number",
    ) &&
    "water" in value && typeof value.water === "string" &&
    "symptoms" in value && typeof value.symptoms === "string" &&
    "organic" in value && typeof value.organic === "string" &&
    "maturity" in value && typeof value.maturity === "string" &&
    "storage" in value && typeof value.storage === "string";
}

function readCachedGuides(): CropGuide[] {
  try {
    const raw = localStorage.getItem(guideCacheKey);
    if (!raw) return guideData;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !("version" in parsed) || parsed.version !== 1 || !("crops" in parsed) || !Array.isArray(parsed.crops)) return guideData;
    const crops = parsed.crops;
    if (crops.length !== guideData.length || !crops.every(isCropGuide) || crops.some((crop, index) => crop.id !== guideData[index].id)) return guideData;
    return crops;
  } catch (error) {
    console.error("Could not read cached crop guide data.", error);
    return guideData;
  }
}

function formatQuantity(value: number, language: Language) {
  return new Intl.NumberFormat(languages[language].locale, { maximumFractionDigits: 1 }).format(value);
}

function formatPrice(value: number | null, language: Language) {
  return value === null ? "—" : new Intl.NumberFormat(languages[language].locale, { maximumFractionDigits: 0 }).format(value);
}

function formatRange(minimum: number, maximum: number, language: Language) {
  const min = formatQuantity(minimum, language);
  return minimum === maximum ? min : `${min}–${formatQuantity(maximum, language)}`;
}

function getArea(value: string) {
  const parsed = Number.parseFloat(value.replace(",", "."));
  return Number.isFinite(parsed) && parsed > 0 && parsed <= 100000 ? parsed : null;
}

function getLocalizedSpeech(crop: CropGuide, stageIndex: number, area: number, language: Language, strings: GuideCopy) {
  const intro = `${strings.cropNames[crop.id]}. ${strings.stageTitles[stageIndex]}. ${strings.stageNotes[stageIndex]}`;
  if (stageIndex === 0) return `${intro} ${strings.ph}: ${crop.ph}. ${strings.organicManure}: ${crop.fymTonPerAcre * area} ${strings.tonnes}.`;
  if (stageIndex === 1) return `${intro} ${strings.varieties}: ${crop.varieties}. ${strings.spacing}: ${crop.spacing}. ${strings.seedRate}: ${formatRange(crop.seedRate.min * area, crop.seedRate.max * area, language)} ${spokenUnits[language][crop.seedRate.unit]}.`;
  if (stageIndex === 2) {
    const doses = crop.fertilizer.map(({ term, nutrients }) => `${strings.timing[term]}: ${nutrients.n * area} N, ${nutrients.p * area} P two O five, ${nutrients.k * area} K two O, kilograms`).join(". ");
    return `${intro} ${doses}.`;
  }
  if (stageIndex === 3) return `${intro} ${commonChemicalSafety[language]}`;
  return intro;
}

type Props = {
  language: Language;
  profileLand: string;
  navigate: (screen: "irrigation" | "schemes" | "mandi") => void;
  openIrrigation: (cropId: string) => void;
  onAskAssistant: (prompt: string) => void;
  onScanLeaf: (prompt: string) => void;
};

export default function CropLifecycleGuide({ language, profileLand, navigate, openIrrigation, onAskAssistant, onScanLeaf }: Props) {
  const strings = copy[language];
  const [crops] = useState(readCachedGuides);
  const profileArea = getArea(profileLand);
  const [area, setArea] = useState(profileArea ?? 1);
  const [search, setSearch] = useState("");
  const [season, setSeason] = useState<Season | "">("");
  const [soil, setSoil] = useState<Soil | "">("");
  const [selectedId, setSelectedId] = useState(crops[0].id);
  const [activeStage, setActiveStage] = useState(0);
  const [market, setMarket] = useState<{ records: MandiRecord[]; fetchedAt: string; cached: boolean } | null>(null);
  const [marketLoading, setMarketLoading] = useState(false);
  const [marketError, setMarketError] = useState(false);
  const [speechError, setSpeechError] = useState(false);
  const [speakingStage, setSpeakingStage] = useState<number | null>(null);
  const speechPlayer = useRef<ReturnType<typeof createSpeechPlayer> | null>(null);

  const matchingCrops = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return crops.filter((crop) =>
      (!query || `${crop.name} ${strings.cropNames[crop.id]}`.toLocaleLowerCase().includes(query)) &&
      (!season || crop.seasons.includes(season)) &&
      (!soil || crop.soils.includes(soil)),
    );
  }, [crops, search, season, soil, strings.cropNames]);
  const selectedCrop = matchingCrops.find((crop) => crop.id === selectedId) ?? matchingCrops[0];
  const actualArea = area;

  useEffect(() => {
    setArea(profileArea ?? 1);
  }, [profileArea]);

  useEffect(() => {
    try {
      localStorage.setItem(guideCacheKey, JSON.stringify({ version: 1, crops }));
    } catch (error) {
      console.error("Could not cache the crop guide for offline use.", error);
    }
  }, [crops]);

  useEffect(() => {
    const player = createSpeechPlayer(languages[language].locale, (isSpeaking, stageId) => {
      setSpeakingStage(isSpeaking ? stageId : null);
    }, () => setSpeechError(true));
    speechPlayer.current = player;
    return () => {
      player.stop();
      if (speechPlayer.current === player) speechPlayer.current = null;
    };
  }, [language]);

  useEffect(() => {
    if (!selectedCrop) {
      setMarket(null);
      setMarketLoading(false);
      return;
    }
    const controller = new AbortController();
    const cached = readCachedPrices(selectedCrop.name);
    setMarket(cached ? { ...cached, cached: true } : null);
    setMarketLoading(true);
    setMarketError(false);
    async function loadPrices() {
      try {
        const response = await fetchMandiRecords({ commodity: selectedCrop.name }, controller.signal);
        const snapshot = { records: response.records, fetchedAt: response.fetchedAt };
        try {
          localStorage.setItem(`${marketCachePrefix}${selectedCrop.name}`, JSON.stringify(snapshot));
        } catch (error) {
          console.error("Could not cache crop-guide mandi prices.", error);
        }
        setMarket({ ...snapshot, cached: false });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Could not load crop-guide mandi prices.", error);
        setMarketError(true);
      } finally {
        if (!controller.signal.aborted) setMarketLoading(false);
      }
    }
    void loadPrices();
    return () => controller.abort();
  }, [selectedCrop]);

  function listen(stageIndex: number) {
    setSpeechError(false);
    if (speakingStage === stageIndex) {
      speechPlayer.current?.stop();
      return;
    }
    if (!selectedCrop) return;
    void speechPlayer.current?.play(getLocalizedSpeech(selectedCrop, stageIndex, actualArea, language, strings), stageIndex);
  }

  function shareStage(stageIndex: number) {
    if (!selectedCrop) return;
    const summary = getLocalizedSpeech(selectedCrop, stageIndex, actualArea, language, strings);
    shareOnWhatsApp(`${summary}\n\n${window.location.origin}/`);
  }

  const cropName = selectedCrop ? strings.cropNames[selectedCrop.id] : "";
  const sortedMarketRecords = market?.records
    .filter((record) => record.modalPrice !== null)
    .sort((left, right) => right.arrivalDate.localeCompare(left.arrivalDate))
    .slice(0, 3) ?? [];

  return (
    <section className="crop-guide">
      <header className="page-heading crop-guide-heading">
        <div><div className="eyebrow">{strings.selectedCrop}</div><h1>{strings.title}</h1><p>{strings.subtitle}</p></div>
        <span className="demo-badge"><i />{strings.offline}</span>
      </header>

      <section className="panel crop-guide-filters" aria-label={strings.title}>
        <label className="crop-guide-field crop-guide-search">
          <span>{strings.search}</span>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={strings.search} />
        </label>
        <label className="crop-guide-field">
          <span>{strings.season}</span>
          <select value={season} onChange={(event) => setSeason(event.target.value as Season | "")}>
            <option value="">{strings.anySeason}</option>
            {seasonOptions.map((option) => <option key={option} value={option}>{seasonNames[language][option]}</option>)}
          </select>
        </label>
        <label className="crop-guide-field">
          <span>{strings.soil}</span>
          <select value={soil} onChange={(event) => setSoil(event.target.value as Soil | "")}>
            <option value="">{strings.anySoil}</option>
            {soilOptions.map((option) => <option key={option} value={option}>{soilNames[language][option]}</option>)}
          </select>
        </label>
        <label className="crop-guide-field crop-guide-area">
          <span>{strings.area}</span>
          <span className="crop-guide-area-input"><input type="number" min="0.1" max="100000" step="0.1" value={area} onChange={(event) => setArea(getArea(event.target.value) ?? 0.1)} aria-label={strings.area} /><span>{strings.acres}</span></span>
        </label>
        {profileArea !== null && <small className="crop-guide-profile-note">{strings.profileArea}</small>}
      </section>

      {matchingCrops.length > 0 && <div className="crop-guide-picker" role="group" aria-label={strings.chooseCrop}>
        {matchingCrops.map((crop) => <button type="button" className={`crop-guide-crop-pill ${selectedCrop?.id === crop.id ? "selected" : ""}`} key={crop.id} onClick={() => { setSelectedId(crop.id); setActiveStage(0); }}>
          <span>{crop.icon}</span>{strings.cropNames[crop.id]}
        </button>)}
        <small>{matchingCrops.length} {strings.cropResults}</small>
      </div>}

      {!selectedCrop ? <div className="panel crop-guide-empty" role="status">{strings.noCrops}</div> : <>
        <section className="crop-guide-summary panel">
          <div className="crop-guide-summary-icon">{selectedCrop.icon}</div>
          <div className="crop-guide-summary-main">
            <div className="eyebrow">{strings.selectedCrop}</div><h2>{cropName}</h2>
            <p>{selectedCrop.seasons.map((item) => seasonNames[language][item]).join(" · ")} <span>·</span> {selectedCrop.soils.map((item) => soilNames[language][item]).join(", ")}</p>
          </div>
          <div className="crop-guide-summary-facts">
            <div><span>{strings.ph}</span><strong>{selectedCrop.ph}</strong></div>
            <div><span>{strings.area}</span><strong>{formatQuantity(actualArea, language)} {strings.acres}</strong></div>
          </div>
        </section>

        <ol className="crop-guide-timeline">
          {strings.stageTitles.map((stageTitle, stageIndex) => {
            const expanded = activeStage === stageIndex;
            return <li className={`crop-guide-stage ${expanded ? "expanded" : ""}`} key={stageTitle}>
              <button type="button" className="crop-guide-stage-toggle" onClick={() => setActiveStage(expanded ? -1 : stageIndex)} aria-expanded={expanded}>
                <span className="crop-guide-stage-number">{String.fromCharCode(65 + stageIndex)}</span>
                <span className="crop-guide-stage-label"><small>{`0${stageIndex + 1}`}</small><strong>{stageTitle}</strong></span>
                <span className="crop-guide-stage-chevron" aria-hidden="true">{expanded ? "−" : "+"}</span>
              </button>
              {expanded && <div className="crop-guide-stage-body">
                <p className="crop-guide-stage-note">{strings.stageNotes[stageIndex]}</p>
                {stageIndex === 0 && <div className="crop-guide-detail-grid">
                  <article><span>{strings.ph}</span><strong>{selectedCrop.ph}</strong></article>
                  <article><span>{strings.preparation}</span><strong>{selectedCrop.preparation}</strong></article>
                  <article><span>{strings.organicManure}</span><strong>{formatQuantity(selectedCrop.fymTonPerAcre * actualArea, language)} {strings.tonnes}</strong><small>{selectedCrop.fymTonPerAcre} {strings.tonnes}/acre × {formatQuantity(actualArea, language)} {strings.acres}</small></article>
                  <article><span>{strings.seedTreatment}</span><strong>Use certified seed; apply only a crop-approved biological seed treatment at its label rate.</strong></article>
                </div>}
                {stageIndex === 1 && <div className="crop-guide-detail-grid">
                  <article><span>{strings.varieties}</span><strong>{selectedCrop.varieties}</strong></article>
                  <article><span>{strings.spacing}</span><strong>{selectedCrop.spacing}</strong></article>
                  <article><span>{strings.seedRate}</span><strong>{formatRange(selectedCrop.seedRate.min * actualArea, selectedCrop.seedRate.max * actualArea, language)} {selectedCrop.seedRate.unit}</strong><small>{formatRange(selectedCrop.seedRate.min, selectedCrop.seedRate.max, language)} {selectedCrop.seedRate.unit}/acre × {formatQuantity(actualArea, language)} acres</small></article>
                  <article><span>{strings.sowingWindow}</span><strong>{selectedCrop.seasons.map((item) => seasonNames[language][item]).join(" / ")}</strong></article>
                </div>}
                {stageIndex === 2 && <div className="crop-guide-fertilizer">
                  <strong className="crop-guide-dose-heading">{strings.fertilizerSchedule}</strong>
                  <div className="crop-guide-dose-list">{selectedCrop.fertilizer.map(({ term, nutrients }, index) => <article key={`${term}-${index}`}>
                    <strong>{strings.timing[term]}</strong>
                    <span>N {formatQuantity(nutrients.n * actualArea, language)} · P₂O₅ {formatQuantity(nutrients.p * actualArea, language)} · K₂O {formatQuantity(nutrients.k * actualArea, language)} kg</span>
                  </article>)}</div>
                  <p>{strings.nutrientNote}</p>
                  <p className="crop-guide-water-note"><strong>{strings.water}:</strong> {selectedCrop.water}</p>
                  <button type="button" className="button button-outline" onClick={() => openIrrigation(selectedCrop.id)}>{strings.openIrrigation}<span>→</span></button>
                </div>}
                {stageIndex === 3 && <div className="crop-guide-detail-grid">
                  <article><span>{strings.symptoms}</span><strong>{selectedCrop.symptoms}</strong></article>
                  <article><span>{strings.organicCare}</span><strong>{selectedCrop.organic}</strong></article>
                  <article className="crop-guide-chemical"><span>{strings.chemicalSafety}</span><strong>{commonChemicalSafety[language]}</strong></article>
                  <div className="crop-guide-actions">
                    <button type="button" className="button button-primary" onClick={() => onAskAssistant(strings.askPrompt.replace("{crop}", cropName))}>{strings.askAssistant}<span>→</span></button>
                    <button type="button" className="button button-outline" onClick={() => onScanLeaf(strings.scanPrompt.replace("{crop}", cropName))}>{strings.scanLeaf}</button>
                  </div>
                </div>}
                {stageIndex === 4 && <div className="crop-guide-detail-grid">
                  <article><span>{strings.harvestSigns}</span><strong>{selectedCrop.maturity}</strong></article>
                  <article><span>{strings.storage}</span><strong>{selectedCrop.storage}</strong></article>
                </div>}
                {stageIndex === 5 && <div className="crop-guide-market">
                  <div className="crop-guide-market-head"><strong>{strings.marketPrices}</strong><span className={`crop-guide-market-status ${market?.cached ? "cached" : ""}`}>{marketLoading && !market ? strings.loading : market?.cached ? strings.cached : strings.live}</span></div>
                  {marketError && <p role="status">{strings.marketError}</p>}
                  {sortedMarketRecords.length > 0 ? <div className="crop-guide-market-records">{sortedMarketRecords.map((record, index) => <article key={`${record.market}-${record.arrivalDate}-${index}`}>
                    <strong>{formatPrice(record.modalPrice, language)}</strong><span>{record.market}, {record.district}</span><small>{record.arrivalDate}</small>
                  </article>)}</div> : !marketLoading && <p>{strings.noPrices}</p>}
                  <div className="crop-guide-actions">
                    <button type="button" className="button button-outline" onClick={() => navigate("schemes")}>{strings.schemes}<span>→</span></button>
                    <button type="button" className="button button-primary" onClick={() => navigate("mandi")}>{strings.selling}<span>→</span></button>
                  </div>
                </div>}
                <div className="crop-guide-stage-footer">
                  <button type="button" className="crop-guide-listen" onClick={() => listen(stageIndex)} aria-pressed={speakingStage === stageIndex}>
                    {speakingStage === stageIndex ? "■" : "🔊"} {speakingStage === stageIndex ? strings.stop : strings.listen}
                  </button>
                  <button type="button" className="crop-guide-share" onClick={() => shareStage(stageIndex)}>{strings.shareWhatsapp}</button>
                  {speechError && <small role="status">{strings.speechError}</small>}
                </div>
              </div>}
            </li>;
          })}
        </ol>
        <aside className="crop-guide-safe-note"><span>ⓘ</span><p>{strings.safeNote}</p></aside>
      </>}
    </section>
  );
}
