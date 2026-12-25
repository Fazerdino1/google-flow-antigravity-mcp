import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const outDir = path.join(repoRoot, "docs", "i18n");
fs.mkdirSync(outDir, { recursive: true });

const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"));

const PLATFORMS = {
  "google-flow-lmstudio-mcp": {
    branch: "lmstudio-desktop",
    client: "LM Studio / AnythingLLM / Cherry Studio",
    cloneDir: "~/.lmstudio/google-flow-lmstudio-mcp",
    installCmd: "npm install && npm run build && npm test && npm run install:lmstudio",
    extraCmd: "npm run studio",
    extraLabel: "lmstudio-desktop",
  },
  "google-flow-antigravity-mcp": {
    branch: "antigravity",
    client: "Antigravity (AGY)",
    cloneDir: "~/.gemini/config/plugins/google-flow-antigravity-mcp",
    installCmd: "npm install && npm run build && npm test",
    extraCmd: "",
    extraLabel: "Antigravity",
  },
  "google-flow-codex-mcp": {
    branch: "codex",
    client: "OpenAI Codex (CLI & App)",
    cloneDir: "~/.codex/google-flow-codex-mcp",
    installCmd: "npm install && npm run build && npm test && npm run install:codex",
    extraCmd: "npm run studio",
    extraLabel: "Codex",
  },
  "google-flow-claude-mcp": {
    branch: "claude-code",
    client: "Claude Code (CLI) & Claude Desktop",
    cloneDir: "~/.claude/google-flow-claude-mcp",
    installCmd: "npm install && npm run build && npm test && npm run install:all",
    extraCmd: "npm run studio",
    extraLabel: "Claude",
  },
  "google-flow-opencode-mcp": {
    branch: "opencode",
    client: "OpenCode",
    cloneDir: "~/.config/opencode/google-flow-opencode-mcp",
    installCmd: "npm install && npm run build && npm test && npm run install:opencode",
    extraCmd: "npm run studio",
    extraLabel: "OpenCode",
  },
};

const platform = PLATFORMS[pkg.name] || PLATFORMS["google-flow-antigravity-mcp"];

const LANGS = [
  { code: "fr", native: "Français", dir: "ltr" },
  { code: "en", native: "English", dir: "ltr" },
  { code: "es", native: "Español", dir: "ltr" },
  { code: "pt", native: "Português", dir: "ltr" },
  { code: "de", native: "Deutsch", dir: "ltr" },
  { code: "it", native: "Italiano", dir: "ltr" },
  { code: "nl", native: "Nederlands", dir: "ltr" },
  { code: "pl", native: "Polski", dir: "ltr" },
  { code: "ru", native: "Русский", dir: "ltr" },
  { code: "uk", native: "Українська", dir: "ltr" },
  { code: "tr", native: "Türkçe", dir: "ltr" },
  { code: "ar", native: "العربية", dir: "rtl" },
  { code: "he", native: "עברית", dir: "rtl" },
  { code: "fa", native: "فارسی", dir: "rtl" },
  { code: "ur", native: "اردو", dir: "rtl" },
  { code: "hi", native: "हिन्दी", dir: "ltr" },
  { code: "bn", native: "বাংলা", dir: "ltr" },
  { code: "pa", native: "ਪੰਜਾਬੀ", dir: "ltr" },
  { code: "ta", native: "தமிழ்", dir: "ltr" },
  { code: "te", native: "తెలుగు", dir: "ltr" },
  { code: "th", native: "ไทย", dir: "ltr" },
  { code: "vi", native: "Tiếng Việt", dir: "ltr" },
  { code: "id", native: "Bahasa Indonesia", dir: "ltr" },
  { code: "ms", native: "Bahasa Melayu", dir: "ltr" },
  { code: "tl", native: "Filipino", dir: "ltr" },
  { code: "zh-CN", native: "简体中文", dir: "ltr" },
  { code: "zh-TW", native: "繁體中文", dir: "ltr" },
  { code: "ja", native: "日本語", dir: "ltr" },
  { code: "ko", native: "한국어", dir: "ltr" },
  { code: "sv", native: "Svenska", dir: "ltr" },
  { code: "da", native: "Dansk", dir: "ltr" },
  { code: "no", native: "Norsk", dir: "ltr" },
  { code: "fi", native: "Suomi", dir: "ltr" },
  { code: "cs", native: "Čeština", dir: "ltr" },
  { code: "sk", native: "Slovenčina", dir: "ltr" },
  { code: "hu", native: "Magyar", dir: "ltr" },
  { code: "ro", native: "Română", dir: "ltr" },
  { code: "bg", native: "Български", dir: "ltr" },
  { code: "el", native: "Ελληνικά", dir: "ltr" },
  { code: "hr", native: "Hrvatski", dir: "ltr" },
];

const EN_BASE = {
  title: "Google Flow MCP — AI Image Studio",
  tagline: "Control Google Flow (Nano Banana 3, 2.1 & 2 Lite) directly from {client} with 54 MCP tools, a 40-language Studio UI (RTL included), surgical NB3 editing, isolated multi-accounts, 16 specialized agents, and 36 skills.",
  hFeatures: "Key Features",
  f1: "54 MCP tools: 2K PNG generation, batch up to 10 prompts, surgical NB3 zone editing with 10×10 grid, 0.05 zoom, V2 History capture, and red Before/After diff.",
  f2: "Isolated Google multi-accounts & per-model daily quota tracking (Nano Banana 3 dedicated vs NB 2.1 / 2 Lite shared) with SVG rings.",
  f3: "Custom user rules (ON/OFF, JSON import/export) auto-injected into generations and edits, plus anti-implicit-reference linting.",
  f4: "GameDev Pixel Art / Spritesheet pipeline (flow_slice_sheet in pure Node via sharp, autoTrim, inner hole removal, < 100 ms).",
  f5: "6-tab Studio UI in 40 offline languages (with RTL support for Arabic, Hebrew, Persian, Urdu) + built-in Terms & Report tab.",
  hPrompt: "1-Prompt Automatic Setup",
  promptIntro: "Copy-paste this prompt into {client} to automatically install, build, test, and configure everything:",
  promptBody: "Install and fully configure Google Flow MCP from branch `{branch}` of https://github.com/Fazerdino1/google-flow-antigravity-mcp.git:\n1. Check Node.js >= 22, npm, git, and Chrome/Chromium.\n2. Clone branch `{branch}` into `{cloneDir}`.\n3. Run `{installCmd}` and verify all tests pass.\n4. Check connection with `flow_status` (if not signed in, instruct me to run `flow_login`; never bypass 2FA or CAPTCHA).\n5. Open the Studio UI (`open_studio`) and show a short summary.",
  hManual: "Quick Manual Installation",
  hBranches: "Available Platform Branches",
  hTerms: "Terms of Use & Support Report",
  termsText: "Independent open-source MIT project (© 2026 Fazerdino1), not affiliated with Google LLC. Use only your own Google accounts in compliance with Google Flow ToS. 100% local, zero telemetry, never bypasses auth/2FA/CAPTCHA.",
  reportText: "Bug, security issue, or feature request? Email:",
  backRoot: "Full French documentation",
};

const T = {
  en: EN_BASE,
  es: {
    ...EN_BASE,
    title: "Google Flow MCP — Estudio de Imágenes IA",
    tagline: "Controla Google Flow (Nano Banana 3, 2.1 y 2 Lite) desde {client} con 54 herramientas MCP, interfaz Studio en 40 idiomas (con RTL), edición quirúrgica NB3, multicuentas aisladas, 16 agentes y 36 skills.",
    hFeatures: "Características principales",
    f1: "54 herramientas MCP: generación 2K PNG, lotes de hasta 10 prompts, edición quirúrgica NB3 (cuadrícula 10×10, zoom 0.05, historial V2 y diff rojo).",
    f2: "Multicuentas de Google aisladas y cuotas diarias por modelo con anillos SVG.",
    f3: "Reglas personalizadas (ON/OFF, JSON) auto-inyectadas y validación anti-referencias implícitas.",
    f4: "Pipeline Pixel Art / Spritesheets (flow_slice_sheet con sharp en < 100 ms).",
    f5: "Interfaz Studio de 6 pestañas en 40 idiomas sin conexión (RTL incluido) + pestaña Condiciones e Informes.",
    hPrompt: "Instalación automática en 1 prompt",
    promptIntro: "Copia y pega este prompt en {client} para instalar y configurar todo automáticamente:",
    hManual: "Instalación manual rápida",
    hBranches: "Ramas disponibles por plataforma",
    hTerms: "Condiciones de uso y Soporte",
    termsText: "Proyecto open source independiente bajo licencia MIT (© 2026 Fazerdino1), no afiliado a Google LLC. 100 % local, sin telemetría, nunca elude 2FA ni CAPTCHA.",
    reportText: "¿Bug, seguridad o sugerencia? Escribe a:",
    backRoot: "Documentación completa en francés",
  },
  pt: {
    ...EN_BASE,
    title: "Google Flow MCP — Estúdio de Imagens IA",
    tagline: "Controle o Google Flow (Nano Banana 3, 2.1 e 2 Lite) direto do {client} com 54 ferramentas MCP, interface Studio em 40 idiomas (com RTL), edição cirúrgica NB3, múltiplas contas, 16 agentes e 36 skills.",
    hFeatures: "Principais recursos",
    hPrompt: "Instalação automática em 1 prompt",
    promptIntro: "Copie e cole este prompt no {client} para instalar e configurar tudo automaticamente:",
    hManual: "Instalação manual rápida",
    hBranches: "Branches disponíveis por plataforma",
    hTerms: "Termos de Uso e Suporte",
    reportText: "Bug, segurança ou sugestão? Envie um e-mail para:",
    backRoot: "Documentação completa em francês",
  },
  de: {
    ...EN_BASE,
    title: "Google Flow MCP — KI-Bildstudio",
    tagline: "Steuere Google Flow (Nano Banana 3, 2.1 & 2 Lite) direkt aus {client} mit 54 MCP-Tools, 40-Sprachen-Studio-UI (inkl. RTL), präziser NB3-Bearbeitung, isolierten Multi-Konten, 16 Agenten und 36 Skills.",
    hFeatures: "Hauptfunktionen",
    hPrompt: "Automatische 1-Prompt-Installation",
    promptIntro: "Kopiere diesen Prompt in {client}, um alles automatisch zu installieren und einzurichten:",
    hManual: "Schnelle manuelle Installation",
    hBranches: "Verfügbare Plattform-Branches",
    hTerms: "Nutzungsbedingungen & Support",
    reportText: "Bug, Sicherheit oder Vorschlag? E-Mail an:",
    backRoot: "Vollständige französische Dokumentation",
  },
  it: {
    ...EN_BASE,
    title: "Google Flow MCP — Studio Immagini IA",
    tagline: "Controlla Google Flow (Nano Banana 3, 2.1 e 2 Lite) da {client} con 54 strumenti MCP, UI Studio in 40 lingue (RTL incluso), modifica chirurgica NB3, multi-account isolati, 16 agenti e 36 skill.",
    hFeatures: "Funzionalità principali",
    hPrompt: "Installazione automatica in 1 prompt",
    promptIntro: "Copia e incolla questo prompt in {client} per installare e configurare tutto:",
    hManual: "Installazione manuale rapida",
    hBranches: "Branch disponibili per piattaforma",
    hTerms: "Condizioni d'uso e Supporto",
    reportText: "Bug, sicurezza o suggerimento? Scrivi a:",
    backRoot: "Documentazione completa in francese",
  },
  nl: {
    ...EN_BASE,
    title: "Google Flow MCP — AI-beeldstudio",
    tagline: "Bedien Google Flow (Nano Banana 3, 2.1 & 2 Lite) vanuit {client} met 54 MCP-tools, Studio-UI in 40 talen (incl. RTL), nauwkeurige NB3-bewerking, multi-accounts, 16 agents en 36 skills.",
    hFeatures: "Belangrijkste functies",
    hPrompt: "Automatische installatie in 1 prompt",
    promptIntro: "Kopieer en plak deze prompt in {client} om alles automatisch te installeren:",
    hManual: "Snelle handmatige installatie",
    hBranches: "Beschikbare platform-branches",
    hTerms: "Gebruiksvoorwaarden & Support",
    reportText: "Bug, beveiliging of idee? Mail naar:",
    backRoot: "Volledige Franse documentatie",
  },
  pl: {
    ...EN_BASE,
    title: "Google Flow MCP — Studio Obrazów AI",
    tagline: "Steruj Google Flow (Nano Banana 3, 2.1 i 2 Lite) z {client}: 54 narzędzia MCP, interfejs Studio w 40 językach (z RTL), precyzyjna edycja NB3, wiele kont, 16 agentów i 36 umiejętności.",
    hFeatures: "Główne funkcje",
    hPrompt: "Automatyczna instalacja 1 promptem",
    hManual: "Szybka instalacja ręczna",
    hBranches: "Dostępne gałęzie platform",
    hTerms: "Warunki użytkowania i wsparcie",
    reportText: "Błąd, bezpieczeństwo lub pomysł? Napisz na:",
  },
  ru: {
    ...EN_BASE,
    title: "Google Flow MCP — ИИ-студия изображений",
    tagline: "Управляйте Google Flow (Nano Banana 3, 2.1 и 2 Lite) из {client}: 54 инструмента MCP, интерфейс Studio на 40 языках (с RTL), точное редактирование NB3, мультиаккаунты, 16 агентов и 36 навыков.",
    hFeatures: "Ключевые возможности",
    hPrompt: "Автоустановка в 1 промпт",
    promptIntro: "Скопируйте и вставьте этот промпт в {client} для полной автоматической настройки:",
    hManual: "Быстрая ручная установка",
    hBranches: "Доступные ветки платформ",
    hTerms: "Условия использования и поддержка",
    reportText: "Ошибка, безопасность или предложение? Напишите на:",
  },
  uk: {
    ...EN_BASE,
    title: "Google Flow MCP — ШІ-студія зображень",
    tagline: "Керуйте Google Flow (Nano Banana 3, 2.1 та 2 Lite) з {client}: 54 інструменти MCP, Studio UI 40 мовами (з RTL), точне редагування NB3, мультиакаунти, 16 агентів і 36 навичок.",
    hFeatures: "Основні можливості",
    hPrompt: "Автоматичне встановлення 1 промптом",
    hManual: "Швидке ручне встановлення",
    hBranches: "Доступні гілки платформ",
    hTerms: "Умови використання та підтримка",
    reportText: "Помилка чи пропозиція? Пишіть на:",
  },
  tr: {
    ...EN_BASE,
    title: "Google Flow MCP — Yapay Zeka Görsel Stüdyosu",
    tagline: "{client} içinden Google Flow'u (Nano Banana 3, 2.1 ve 2 Lite) 54 MCP aracı, 40 dilli Studio arayüzü (RTL dahil), hassas NB3 düzenleme, çoklu hesap, 16 ajan ve 36 beceriyle yönetin.",
    hFeatures: "Öne çıkan özellikler",
    hPrompt: "Tek istemle otomatik kurulum",
    hManual: "Hızlı manuel kurulum",
    hBranches: "Platform dalları",
    hTerms: "Kullanım Koşulları ve Destek",
    reportText: "Hata, güvenlik veya öneri için e-posta:",
  },
  ar: {
    ...EN_BASE,
    title: "Google Flow MCP — استوديو الصور بالذكاء الاصطناعي",
    tagline: "تحكم في Google Flow (Nano Banana 3 و 2.1 و 2 Lite) مباشرة من {client} مع 54 أداة MCP وواجهة Studio بـ 40 لغة (مع دعم RTL) وتعديل NB3 الدقيق وتعدد الحسابات و16 وكيلاً و36 مهارة.",
    hFeatures: "الميزات الرئيسية",
    hPrompt: "التثبيت التلقائي بأمر واحد",
    promptIntro: "انسخ هذا الأمر والصقه في {client} للتثبيت والإعداد التلقائي الكامل:",
    hManual: "التثبيت اليدوي السريع",
    hBranches: "فروع المنصات المتاحة",
    hTerms: "شروط الاستخدام والدعم",
    reportText: "للإبلاغ عن خطأ أو اقتراح، تواصل عبر البريد:",
  },
  he: {
    ...EN_BASE,
    title: "Google Flow MCP — סטודיו תמונות AI",
    tagline: "שלוט ב-Google Flow (Nano Banana 3, 2.1 ו-2 Lite) מתוך {client} עם 54 כלי MCP, ממשק Studio ב-40 שפות (כולל RTL), עריכת NB3 מדויקת, ריבוי חשבונות, 16 סוכנים ו-36 מיומנויות.",
    hFeatures: "תכונות עיקריות",
    hPrompt: "התקנה אוטומטית בפרומפט אחד",
    hManual: "התקנה ידנית מהירה",
    hBranches: "ענפי פלטפורמות זמינים",
    hTerms: "תנאי שימוש ותמיכה",
    reportText: "באג, אבטחה או הצעה? שלח אימייל ל:",
  },
  fa: {
    ...EN_BASE,
    title: "Google Flow MCP — استودیو تصویر هوش مصنوعی",
    tagline: "کنترل Google Flow از طریق {client} با ۵۴ ابزار MCP، رابط کاربری ۴۰ زبانه (با RTL)، ویرایش دقیق NB3، چندحسابی، ۱۶ عامل و ۳۶ مهارت.",
    hFeatures: "ویژگی‌های کلیدی",
    hPrompt: "نصب خودکار با یک پرامپت",
    hManual: "نصب دستی سریع",
    hBranches: "شاخه‌های پلتفرم",
    hTerms: "شرایط استفاده و پشتیبانی",
    reportText: "گزارش خطا یا پیشنهاد به ایمیل:",
  },
  ur: {
    ...EN_BASE,
    title: "Google Flow MCP — AI امیج اسٹوڈیو",
    tagline: "{client} سے Google Flow کو 54 MCP ٹولز، 40 زبانوں (RTL سمیت) کے اسٹوڈیو UI، NB3 ایڈیٹنگ، ملٹی اکاؤنٹس، 16 ایجنٹس اور 36 اسکلز کے ساتھ کنٹرول کریں۔",
    hFeatures: "اہم خصوصیات",
    hPrompt: "ایک پرامپٹ میں خودکار انسٹالیشن",
    hManual: "فوری دستی انسٹالیشن",
    hBranches: "دستیاب برانچز",
    hTerms: "استعمال کی شرائط اور سپورٹ",
    reportText: "بگ یا تجویز کے لیے ای میل:",
  },
  hi: {
    ...EN_BASE,
    title: "Google Flow MCP — AI इमेज स्टूडियो",
    tagline: "{client} से सीधे Google Flow (Nano Banana 3, 2.1 & 2 Lite) चलाएँ: 54 MCP टूल, 40-भाषा Studio UI (RTL सहित), सटीक NB3 एडिटिंग, मल्टी-अकाउंट, 16 एजेंट और 36 स्किल्स।",
    hFeatures: "मुख्य विशेषताएँ",
    hPrompt: "1-प्रॉम्प्ट स्वचालित सेटअप",
    hManual: "त्वरित मैनुअल इंस्टॉलेशन",
    hBranches: "उपलब्ध प्लेटफ़ॉर्म ब्रांच",
    hTerms: "उपयोग की शर्तें और सहायता",
    reportText: "बग, सुरक्षा या सुझाव के लिए ईमेल करें:",
  },
  bn: {
    ...EN_BASE,
    title: "Google Flow MCP — AI ইমেজ স্টুডিও",
    tagline: "{client} থেকে ৫৪টি MCP টুল, ৪০ ভাষার Studio UI, NB3 এডিটিং, ১৬টি এজেন্ট এবং ৩৬টি স্কিল সহ Google Flow নিয়ন্ত্রণ করুন।",
    hFeatures: "মূল বৈশিষ্ট্য",
    hPrompt: "১-প্রম্পট স্বয়ংক্রিয় সেটআপ",
    hManual: "দ্রুত ম্যানুয়াল ইনস্টলেশন",
    hBranches: "উপলব্ধ প্ল্যাটফর্ম ব্রাঞ্চ",
    hTerms: "ব্যবহারের শর্তাবলী ও সহায়তা",
    reportText: "বাগ বা পরামর্শের জন্য ইমেল করুন:",
  },
  pa: {
    ...EN_BASE,
    title: "Google Flow MCP — AI ਇਮੇਜ ਸਟੂਡੀਓ",
    tagline: "{client} ਤੋਂ 54 MCP ਟੂਲਜ਼, 40 ਭਾਸ਼ਾਵਾਂ ਦੇ Studio UI, NB3 ਐਡੀਟਿੰਗ, 16 ਏਜੰਟਾਂ ਅਤੇ 36 ਸਕਿੱਲਾਂ ਨਾਲ Google Flow ਚਲਾਓ।",
    hFeatures: "ਮੁੱਖ ਵਿਸ਼ੇਸ਼ਤਾਵਾਂ",
    hPrompt: "1-ਪ੍ਰੌਮਪਟ ਆਟੋ ਸੈੱਟਅੱਪ",
    hManual: "ਤੇਜ਼ ਮੈਨੁਅਲ ਇੰਸਟਾਲੇਸ਼ਨ",
    hBranches: "ਉਪਲਬਧ ਬ੍ਰਾਂਚਾਂ",
    hTerms: "ਵਰਤੋਂ ਦੀਆਂ ਸ਼ਰਤਾਂ ਅਤੇ ਸਹਾਇਤਾ",
  },
  ta: {
    ...EN_BASE,
    title: "Google Flow MCP — AI பட ஸ்டுடியோ",
    tagline: "{client} இலிருந்து 54 MCP கருவிகள், 40 மொழி Studio UI, NB3 திருத்தம், 16 முகவர்கள் மற்றும் 36 திறன்களுடன் Google Flow ஐ இயக்கவும்.",
    hFeatures: "முக்கிய அம்சங்கள்",
    hPrompt: "1-ப்ராம்ட் தானியங்கி நிறுவல்",
    hManual: "விரைவான கைமுறை நிறுவல்",
    hBranches: "கிடைக்கும் கிளைகள்",
    hTerms: "பயன்பாட்டு விதிமுறைகள் & ஆதரவு",
  },
  te: {
    ...EN_BASE,
    title: "Google Flow MCP — AI ఇమేజ్ స్టూడియో",
    tagline: "{client} నుండి 54 MCP టూల్స్, 40 భాషల Studio UI, NB3 ఎడిటింగ్, 16 ఏజెంట్లు మరియు 36 స్కిల్స్‌తో Google Flow ని నియంత్రించండి.",
    hFeatures: "ప్రధాన ఫీచర్లు",
    hPrompt: "1-ప్రాంప్ట్ ఆటోమేటిక్ సెటప్",
    hManual: "వేగవంతమైన మాన్యువల్ ఇన్‌స్టాలేషన్",
    hBranches: "అందుబాటులో ఉన్న బ్రాంచ్‌లు",
    hTerms: "వినియోగ నిబంధనలు & సపోర్ట్",
  },
  th: {
    ...EN_BASE,
    title: "Google Flow MCP — สตูดิโอสร้างภาพ AI",
    tagline: "ควบคุม Google Flow (Nano Banana 3, 2.1 และ 2 Lite) จาก {client} พร้อมเครื่องมือ MCP 54 รายการ, Studio UI 40 ภาษา, แก้ไขเฉพาะจุด NB3, 16 เอเจนต์ และ 36 ทักษะ",
    hFeatures: "ฟีเจอร์เด่น",
    hPrompt: "ติดตั้งอัตโนมัติด้วย 1 พรอมต์",
    hManual: "การติดตั้งด้วยตนเองแบบรวดเร็ว",
    hBranches: "สาขาแพลตฟอร์มที่มีให้ใช้งาน",
    hTerms: "เงื่อนไขการใช้งานและการสนับสนุน",
  },
  vi: {
    ...EN_BASE,
    title: "Google Flow MCP — Studio Tạo Ảnh AI",
    tagline: "Điều khiển Google Flow (Nano Banana 3, 2.1 & 2 Lite) từ {client} với 54 công cụ MCP, Studio UI 40 ngôn ngữ (hỗ trợ RTL), chỉnh sửa vùng NB3, 16 agent và 36 kỹ năng.",
    hFeatures: "Tính năng nổi bật",
    hPrompt: "Cài đặt tự động chỉ với 1 prompt",
    hManual: "Cài đặt thủ công nhanh",
    hBranches: "Các nhánh nền tảng khả dụng",
    hTerms: "Điều khoản sử dụng & Hỗ trợ",
  },
  id: {
    ...EN_BASE,
    title: "Google Flow MCP — Studio Gambar AI",
    tagline: "Kendalikan Google Flow (Nano Banana 3, 2.1 & 2 Lite) dari {client} dengan 54 alat MCP, Studio UI 40 bahasa (termasuk RTL), edit zona NB3, multi-akun, 16 agen, dan 36 skill.",
    hFeatures: "Fitur Utama",
    hPrompt: "Instalasi Otomatis dalam 1 Prompt",
    hManual: "Instalasi Manual Cepat",
    hBranches: "Cabang Platform Tersedia",
    hTerms: "Ketentuan Penggunaan & Dukungan",
  },
  ms: {
    ...EN_BASE,
    title: "Google Flow MCP — Studio Imej AI",
    tagline: "Kawal Google Flow dari {client} dengan 54 alat MCP, Studio UI 40 bahasa, suntingan NB3, 16 ejen dan 36 kemahiran.",
    hFeatures: "Ciri Utama",
    hPrompt: "Pemasangan Automatik 1 Prompt",
    hManual: "Pemasangan Manual Pantas",
    hBranches: "Cawangan Platform",
    hTerms: "Terma Penggunaan & Sokongan",
  },
  tl: {
    ...EN_BASE,
    title: "Google Flow MCP — AI Image Studio",
    tagline: "Kontrolin ang Google Flow mula sa {client} gamit ang 54 MCP tools, 40-wikang Studio UI, NB3 editing, 16 agents, at 36 skills.",
    hFeatures: "Pangunahing Tampok",
    hPrompt: "1-Prompt Awtomatikong Pag-install",
    hManual: "Mabilis na Manu-manong Pag-install",
    hBranches: "Magagamit na Mga Branch",
    hTerms: "Mga Tuntunin ng Paggamit at Suporta",
  },
  "zh-CN": {
    ...EN_BASE,
    title: "Google Flow MCP — AI 图像工作室",
    tagline: "直接通过 {client} 驱动 Google Flow（Nano Banana 3、2.1 与 2 Lite）：54 个 MCP 工具、40 种语言 Studio 界面（支持 RTL）、NB3 精准局部编辑、多账号隔离、16 个专用智能体与 36 项技能。",
    hFeatures: "核心功能",
    hPrompt: "一句话自动安装配置提示词",
    promptIntro: "将以下提示词直接复制到 {client} 中，即可自动完成克隆、构建、测试与配置：",
    hManual: "快速手动安装",
    hBranches: "各平台专用分支",
    hTerms: "使用条款与反馈支持",
    reportText: "反馈 Bug、安全问题或功能建议，请发送邮件至：",
  },
  "zh-TW": {
    ...EN_BASE,
    title: "Google Flow MCP — AI 圖像工作室",
    tagline: "直接從 {client} 驅動 Google Flow（Nano Banana 3、2.1 與 2 Lite）：54 個 MCP 工具、40 種語言 Studio 介面（支援 RTL）、NB3 精準局部編輯、多帳號隔離、16 個專責代理與 36 項技能。",
    hFeatures: "核心功能",
    hPrompt: "一句話自動安裝設定提示詞",
    hManual: "快速手動安裝",
    hBranches: "各平台專用分支",
    hTerms: "使用條款與回報支援",
  },
  ja: {
    ...EN_BASE,
    title: "Google Flow MCP — AI画像スタジオ",
    tagline: "{client} から Google Flow（Nano Banana 3 / 2.1 / 2 Lite）を直接操作：54個のMCPツール、40言語対応Studio UI（RTL対応）、NB3精密領域編集、マルチアカウント、16エージェント、36スキル。",
    hFeatures: "主な機能",
    hPrompt: "1プロンプト自動セットアップ",
    promptIntro: "以下のプロンプトを {client} に貼り付けるだけで、インストール・ビルド・テスト・設定が自動完了します：",
    hManual: "クイック手動インストール",
    hBranches: "プラットフォーム別ブランチ",
    hTerms: "利用規約・サポート報告",
    reportText: "バグ・セキュリティ・ご要望の連絡先メール：",
  },
  ko: {
    ...EN_BASE,
    title: "Google Flow MCP — AI 이미지 스튜디오",
    tagline: "{client}에서 Google Flow(Nano Banana 3, 2.1, 2 Lite)를 직접 제어: 54개 MCP 도구, 40개 언어 Studio UI(RTL 지원), NB3 정밀 영역 편집, 멀티 계정, 16개 에이전트, 36개 스킬.",
    hFeatures: "주요 기능",
    hPrompt: "1-프롬프트 자동 설치",
    promptIntro: "아래 프롬프트를 {client}에 복사해 붙여넣으면 설치부터 테스트까지 자동 구성됩니다:",
    hManual: "빠른 수동 설치",
    hBranches: "지원 플랫폼 브랜치",
    hTerms: "이용약관 및 지원 문의",
    reportText: "버그, 보안 또는 제안 문의 이메일:",
  },
  sv: { ...EN_BASE, title: "Google Flow MCP — AI-bildstudio", hFeatures: "Huvudfunktioner", hPrompt: "Automatisk installation med 1 prompt", hManual: "Snabb manuell installation", hBranches: "Tillgängliga plattformsgrenar", hTerms: "Användarvillkor & Support" },
  da: { ...EN_BASE, title: "Google Flow MCP — AI-billedstudie", hFeatures: "Nøglefunktioner", hPrompt: "Automatisk installation med 1 prompt", hManual: "Hurtig manuel installation", hBranches: "Tilgængelige platformgrene", hTerms: "Brugsvilkår & Support" },
  no: { ...EN_BASE, title: "Google Flow MCP — AI-bildestudio", hFeatures: "Hovedfunksjoner", hPrompt: "Automatisk oppsett med 1 prompt", hManual: "Rask manuell installasjon", hBranches: "Tilgjengelige plattformgrener", hTerms: "Bruksvilkår & Støtte" },
  fi: { ...EN_BASE, title: "Google Flow MCP — AI-kuvastudio", hFeatures: "Keskeiset ominaisuudet", hPrompt: "Automaattinen asennus 1 kehotteella", hManual: "Nopea manuaalinen asennus", hBranches: "Saatavilla olevat haarat", hTerms: "Käyttöehdot & Tuki" },
  cs: { ...EN_BASE, title: "Google Flow MCP — AI obrazové studio", hFeatures: "Klíčové funkce", hPrompt: "Automatická instalace 1 promptem", hManual: "Rychlá ruční instalace", hBranches: "Dostupné větve platforem", hTerms: "Podmínky použití a podpora" },
  sk: { ...EN_BASE, title: "Google Flow MCP — AI obrazové štúdio", hFeatures: "Kľúčové funkcie", hPrompt: "Automatická inštalácia 1 promptom", hManual: "Rýchla manuálna inštalácia", hBranches: "Dostupné vetvy platforiem", hTerms: "Podmienky používania a podpora" },
  hu: { ...EN_BASE, title: "Google Flow MCP — AI Képstúdió", hFeatures: "Fő funkciók", hPrompt: "Automatikus telepítés 1 prompttal", hManual: "Gyors kézi telepítés", hBranches: "Elérhető platformágak", hTerms: "Felhasználási feltételek és támogatás" },
  ro: { ...EN_BASE, title: "Google Flow MCP — Studio de Imagini AI", hFeatures: "Funcționalități cheie", hPrompt: "Instalare automată dintr-un prompt", hManual: "Instalare manuală rapidă", hBranches: "Ramuri disponibile", hTerms: "Termeni de utilizare și suport" },
  bg: { ...EN_BASE, title: "Google Flow MCP — AI Студио за изображения", hFeatures: "Основни функции", hPrompt: "Автоматична инсталация с 1 промпт", hManual: "Бърза ръчна инсталация", hBranches: "Налични клонове", hTerms: "Условия за ползване и поддръжка" },
  el: { ...EN_BASE, title: "Google Flow MCP — Στούντιο Εικόνων AI", hFeatures: "Κύρια χαρακτηριστικά", hPrompt: "Αυτόματη εγκατάσταση με 1 prompt", hManual: "Γρήγορη χειροκίνητη εγκατάσταση", hBranches: "Διαθέσιμα branches", hTerms: "Όροι Χρήσης & Υποστήριξη" },
  hr: { ...EN_BASE, title: "Google Flow MCP — AI Studio za slike", hFeatures: "Ključne značajke", hPrompt: "Automatska instalacija jednim promptom", hManual: "Brza ručna instalacija", hBranches: "Dostupne grane platformi", hTerms: "Uvjeti korištenja i podrška" },
};

function interp(str) {
  return str
    .replaceAll("{client}", platform.client)
    .replaceAll("{branch}", platform.branch)
    .replaceAll("{cloneDir}", platform.cloneDir)
    .replaceAll("{installCmd}", platform.installCmd);
}

function buildLangBar(currentCode, isRoot) {
  const links = LANGS.map((l) => {
    const href =
      l.code === "fr"
        ? isRoot
          ? "./README.md"
          : "../../README.md"
        : isRoot
          ? `./docs/i18n/README.${l.code}.md`
          : `./README.${l.code}.md`;
    return l.code === currentCode ? `**${l.native}**` : `[${l.native}](${href})`;
  });
  return [
    "<!-- I18N_LANG_BAR_START -->",
    "<details>",
    `<summary>🌐 <strong>Languages (40)</strong> — Français · English · Español · Português · Deutsch · Italiano · العربية · 简体中文 · 日本語 · 한국어 · +30</summary>`,
    "",
    links.join(" · "),
    "",
    "</details>",
    "<!-- I18N_LANG_BAR_END -->",
  ].join("\n");
}

// 1. Generate 39 localized README files in docs/i18n/
let generated = 0;
for (const lang of LANGS) {
  if (lang.code === "fr") continue;
  const d = T[lang.code] || EN_BASE;
  const rtlOpen = lang.dir === "rtl" ? `<div dir="rtl">\n\n` : "";
  const rtlClose = lang.dir === "rtl" ? `\n</div>\n` : "";
  const md = `${buildLangBar(lang.code, false)}

${rtlOpen}# ${d.title} (${platform.client})

> ${interp(d.tagline)}

## ${d.hFeatures}

- ${d.f1}
- ${d.f2}
- ${d.f3}
- ${d.f4}
- ${d.f5}

## ${d.hPrompt}

${interp(d.promptIntro)}

\`\`\`text
${interp(d.promptBody)}
\`\`\`

## ${d.hManual}

\`\`\`bash
git clone -b ${platform.branch} https://github.com/Fazerdino1/google-flow-antigravity-mcp.git ${platform.cloneDir}
cd ${platform.cloneDir}
${platform.installCmd}${platform.extraCmd ? `\n${platform.extraCmd}` : ""}
\`\`\`

## ${d.hBranches}

| Platform | Branch |
| :--- | :--- |
| **Antigravity (AGY)** | [\`antigravity\`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/antigravity) |
| **OpenAI Codex (CLI & App)** | [\`codex\`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/codex) |
| **Claude Code (CLI & Desktop)** | [\`claude-code\`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/claude-code) |
| **OpenCode** | [\`opencode\`](https://github.com/Fazerdino1/google-flow-antigravity-mcp/tree/opencode) |

## ${d.hTerms}

- ${d.termsText}
- ${d.reportText} [\`fazerdinotheck@outlook.fr\`](mailto:fazerdinotheck@outlook.fr?subject=Report%20Google%20Flow%20MCP%20${encodeURIComponent(platform.extraLabel)}%20v2.6.0)
- [${d.backRoot}](../../README.md)
${rtlClose}`;

  fs.writeFileSync(path.join(outDir, `README.${lang.code}.md`), md, "utf8");
  generated++;
}

// 2. Inject or update the 40-language switcher bar at the top of root README.md
const rootReadmePath = path.join(repoRoot, "README.md");
let rootReadme = fs.readFileSync(rootReadmePath, "utf8");
const rootBar = buildLangBar("fr", true);
const barRe = /<!-- I18N_LANG_BAR_START -->[\s\S]*?<!-- I18N_LANG_BAR_END -->\n*/m;
if (barRe.test(rootReadme)) {
  rootReadme = rootReadme.replace(barRe, `${rootBar}\n\n`);
} else {
  rootReadme = `${rootBar}\n\n${rootReadme}`;
}
fs.writeFileSync(rootReadmePath, rootReadme, "utf8");

console.log(`✔ README i18n generated for [${platform.branch}]: 1 root (fr) + ${generated} localized files in docs/i18n/ (40 total)`);
