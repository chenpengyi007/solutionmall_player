import { SubtitleCue, SupportedLanguageCode } from '../types/lab';

export interface LanguageMetadata {
  code: SupportedLanguageCode;
  name: string;
  nativeName: string;
  isRtl: boolean;
  defaultFont: string;
  avgExpansionRatio: number; // relative to en-US
}

export const SUPPORTED_LANGUAGES: LanguageMetadata[] = [
  { code: 'en-US', name: 'English (US)', nativeName: 'English (US)', isRtl: false, defaultFont: 'DM Sans', avgExpansionRatio: 1.0 },
  { code: 'en-GB', name: 'English (UK)', nativeName: 'English (UK)', isRtl: false, defaultFont: 'DM Sans', avgExpansionRatio: 1.02 },
  { code: 'zh-CN', name: 'Simplified Chinese', nativeName: '简体中文', isRtl: false, defaultFont: 'Noto Sans SC', avgExpansionRatio: 0.72 },
  { code: 'zh-TW', name: 'Traditional Chinese', nativeName: '繁體中文', isRtl: false, defaultFont: 'Noto Sans SC', avgExpansionRatio: 0.74 },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', isRtl: false, defaultFont: 'Noto Sans JP', avgExpansionRatio: 0.85 },
  { code: 'ko', name: 'Korean', nativeName: '한국어', isRtl: false, defaultFont: 'Noto Sans KR', avgExpansionRatio: 0.88 },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', isRtl: true, defaultFont: 'Noto Sans Arabic', avgExpansionRatio: 1.15 },
  { code: 'fr', name: 'French', nativeName: 'Français', isRtl: false, defaultFont: 'DM Sans', avgExpansionRatio: 1.24 },
  { code: 'de', name: 'German', nativeName: 'Deutsch', isRtl: false, defaultFont: 'DM Sans', avgExpansionRatio: 1.32 },
  { code: 'es', name: 'Spanish', nativeName: 'Español', isRtl: false, defaultFont: 'DM Sans', avgExpansionRatio: 1.22 },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', isRtl: false, defaultFont: 'DM Sans', avgExpansionRatio: 1.2 },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', isRtl: true, defaultFont: 'Noto Sans Hebrew', avgExpansionRatio: 1.08 },
];

export const DEFAULT_SUBTITLE_CUES: Record<SupportedLanguageCode, SubtitleCue[]> = {
  'en-US': [
    { id: '1', start: 0.5, end: 5.5, text: 'Introducing the AX-1 processor: engineered for real-time 4K HDR encoding.' },
    { id: '2', start: 5.8, end: 11.2, text: 'Across 42 global markets, viewers expect instant playback without buffering.' },
    { id: '3', start: 11.5, end: 17.5, text: 'Yet every social feed crops, scales, and overlays UI on your original frame.' },
    { id: '4', start: 17.8, end: 23.5, text: 'Watch how safe-area margins protect captions, product specs, and brand marks.' },
    { id: '5', start: 23.8, end: 29.5, text: 'Deliver adapted masters in WebVTT, TTML, and multi-track audio from one source.' },
  ],
  'en-GB': [
    { id: '1', start: 0.5, end: 5.5, text: 'Introducing the AX-1 processor: engineered for real-time 4K HDR mastering.' },
    { id: '2', start: 5.8, end: 11.2, text: 'Across 42 global markets, audiences expect seamless playback with zero stalling.' },
    { id: '3', start: 11.5, end: 17.5, text: 'Yet every social feed crops, scales, and overlays UI onto your original programme.' },
    { id: '4', start: 17.8, end: 23.5, text: 'Observe how safe-area margins safeguard subtitles, technical specs, and logos.' },
    { id: '5', start: 23.8, end: 29.5, text: 'Deliver localised masters in WebVTT, IMSC1, and multi-language audio tracks.' },
  ],
  'zh-CN': [
    { id: '1', start: 0.5, end: 5.5, text: '全新 AX-1 处理器：专为实时 4K HDR 视频编码与全球分发打造。' },
    { id: '2', start: 5.8, end: 11.2, text: '在覆盖 42 个国家与地区的播控网络中，观众期待零卡顿的即时播放体验。' },
    { id: '3', start: 11.5, end: 17.5, text: '但不同社交平台的画幅裁切与界面遮挡，往往会直接破坏原始构图与字幕。' },
    { id: '4', start: 17.8, end: 23.5, text: '通过精准的安全区域（Safe Area）校验，有效保护关键人物、品牌标识与字幕。' },
    { id: '5', start: 23.8, end: 29.5, text: '基于同一母版即可输出 WebVTT、TTML 及多语言配音的跨平台交付资产。' },
  ],
  'zh-TW': [
    { id: '1', start: 0.5, end: 5.5, text: '全新 AX-1 處理器：專為即時 4K HDR 編碼與跨國串流傳輸而設計。' },
    { id: '2', start: 5.8, end: 11.2, text: '在橫跨 42 個市場的全球發行中，觀眾期望獲得穩定流暢的播放體驗。' },
    { id: '3', start: 11.5, end: 17.5, text: '然而各個社群平台的長寬比裁切與介面元件，經常會遮蔽核心視覺與字幕。' },
    { id: '4', start: 17.8, end: 23.5, text: '透過即時安全區域檢測，確保品牌標誌、產品規格與多語字幕完整呈現。' },
    { id: '5', start: 23.8, end: 29.5, text: '由單一母帶快速產生符合 WebVTT、IMSC 與多聲道規範的區域化版本。' },
  ],
  ja: [
    { id: '1', start: 0.5, end: 5.5, text: '新世代 AX-1 プロセッサ：リアルタイム 4K HDR エンコードを実現。' },
    { id: '2', start: 5.8, end: 11.2, text: '世界42地域の配信環境において、視聴者はバッファリングのない再生を求めます。' },
    { id: '3', start: 11.5, end: 17.5, text: 'しかしSNSごとのアスペクト比やUIオーバーレイが、重要な字幕やロゴを覆い隠します。' },
    { id: '4', start: 17.8, end: 23.5, text: 'セーフエリア検証により、被写体と字幕の可読性をあらゆる画面サイズで維持します。' },
    { id: '5', start: 23.8, end: 29.5, text: '単一マスターからWebVTT・TTML字幕と多言語音声トラックを一括配信可能です。' },
  ],
  ko: [
    { id: '1', start: 0.5, end: 5.5, text: '새로운 AX-1 프로세서: 실시간 4K HDR 인코딩과 글로벌 전송에 최적화되었습니다.' },
    { id: '2', start: 5.8, end: 11.2, text: '전 세계 42개 시장의 시청자는 버퍼링 없는 즉각적인 재생 품질을 기대합니다.' },
    { id: '3', start: 11.5, end: 17.5, text: '하지만 플랫폼별 화면비 크롭과 UI 오버레이가 자막과 핵심 로고를 가릴 수 있습니다.' },
    { id: '4', start: 17.8, end: 23.5, text: '세이프 에리어 가이드를 통해 인물, 자막, 브랜드 요소를 안전하게 보호하세요.' },
    { id: '5', start: 23.8, end: 29.5, text: '하나의 원본 마스터로 WebVTT, TTML 및 다국어 오디오 트랙을 손쉽게 제공합니다.' },
  ],
  ar: [
    { id: '1', start: 0.5, end: 5.5, text: 'معالج AX-1 الجديد: مصمم للبث بدقة 4K HDR في الوقت الفعلي!' },
    { id: '2', start: 5.8, end: 11.2, text: 'في 42 سوقاً عالمياً، يتوقع المشاهدون تشغيلاً فورياً بدون تقطيع (0ms).' },
    { id: '3', start: 11.5, end: 17.5, text: 'ومع ذلك، تقوم منصات التواصل بقص الإطار وتغطية الترجمة بعناصر الواجهة.' },
    { id: '4', start: 17.8, end: 23.5, text: 'تضمن هوامش المنطقة الآمنة (Safe Area) وضوح النصوص العربية والشعارات.' },
    { id: '5', start: 23.8, end: 29.5, text: 'تصدير ملفات WebVTT و TTML مع مسارات صوتية متعددة من مصدر واحد.' },
  ],
  fr: [
    { id: '1', start: 0.5, end: 5.5, text: 'Découvrez le processeur AX-1 : conçu pour l’encodage 4K HDR en temps réel.' },
    { id: '2', start: 5.8, end: 11.2, text: 'Dans 42 marchés internationaux, les spectateurs exigent une lecture fluide sans mise en mémoire tampon.' },
    { id: '3', start: 11.5, end: 17.5, text: 'Pourtant, chaque réseau social recadre l’image et superpose son interface sur vos sous-titres.' },
    { id: '4', start: 17.8, end: 23.5, text: 'Vérifiez les zones de sécurité pour protéger les légendes, les visuels et les logos.' },
    { id: '5', start: 23.8, end: 29.5, text: 'Livrez des masters adaptés en WebVTT, TTML et pistes audio multilingues.' },
  ],
  de: [
    { id: '1', start: 0.5, end: 5.5, text: 'Der neue AX-1 Prozessor: entwickelt für Echtzeit-4K-HDR-Videokomprimierung.' },
    { id: '2', start: 5.8, end: 11.2, text: 'In 42 internationalen Märkten erwarten Zuschauer verzögerungsfreie Wiedergabequalität.' },
    { id: '3', start: 11.5, end: 17.5, text: 'Doch Plattform-Overlays und Seitenverhältnis-Zuschnitte verdecken oft wichtige Untertitelbereiche.' },
    { id: '4', start: 17.8, end: 23.5, text: 'Sicherheitsbereichsprüfungen schützen Untertitellesbarkeit und Markenidentifikation.' },
    { id: '5', start: 23.8, end: 29.5, text: 'Auslieferung lokalisierter Masterdateien mit WebVTT-, IMSC- und Mehrsprachen-Audiospuren.' },
  ],
  es: [
    { id: '1', start: 0.5, end: 5.5, text: 'Presentamos el procesador AX-1: diseñado para codificación 4K HDR en tiempo real.' },
    { id: '2', start: 5.8, end: 11.2, text: 'En 42 mercados globales, la audiencia exige reproducción instantánea sin interrupciones.' },
    { id: '3', start: 11.5, end: 17.5, text: 'Sin embargo, cada red social recorta el encuadre y superpone botones sobre los subtítulos.' },
    { id: '4', start: 17.8, end: 23.5, text: 'Las áreas seguras protegen los subtítulos, los detalles técnicos y la marca.' },
    { id: '5', start: 23.8, end: 29.5, text: 'Entrega másters adaptados en WebVTT, TTML y pistas de audio multilingües.' },
  ],
  pt: [
    { id: '1', start: 0.5, end: 5.5, text: 'Conheça o processador AX-1: projetado para codificação 4K HDR em tempo real.' },
    { id: '2', start: 5.8, end: 11.2, text: 'Em 42 mercados globais, o público espera reprodução imediata e sem travamentos.' },
    { id: '3', start: 11.5, end: 17.5, text: 'Porém, cada rede social corta o enquadramento e sobrepõe botões às legendas.' },
    { id: '4', start: 17.8, end: 23.5, text: 'As margens de segurança preservam legendas, especificações e logotipos.' },
    { id: '5', start: 23.8, end: 29.5, text: 'Distribua masters em WebVTT, TTML e múltiplas faixas de áudio de uma única fonte.' },
  ],
  he: [
    { id: '1', start: 0.5, end: 5.5, text: 'מעבד AX-1 החדש: מתוכנן לקידוד 4K HDR בזמן אמת!' },
    { id: '2', start: 5.8, end: 11.2, text: 'ב-42 שווקים גלובליים, הצופים מצפים להזרמה חלקה ללא השהייה (Buffer).' },
    { id: '3', start: 11.5, end: 17.5, text: 'אך כל פלטפורמה חותכת את המסגרת ומסתירה כתוביות עם ממשק המשתמש.' },
    { id: '4', start: 17.8, end: 23.5, text: 'בדיקת אזור בטוח שומרת על קריאות הכתוביות והלוגו בכל מכשיר.' },
    { id: '5', start: 23.8, end: 29.5, text: 'הפצת קובצי WebVTT ו-TTML עם ערוצי שמע מרובים ממקור מאוחד.' },
  ],
};

function parseTimestamp(raw: string): number {
  const cleaned = raw.trim().replace(',', '.');
  const parts = cleaned.split(':');
  if (parts.length === 3) {
    return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2]);
  }
  if (parts.length === 2) {
    return Number(parts[0]) * 60 + Number(parts[1]);
  }
  return 0;
}

export function parseSubtitleFile(content: string): { cues: SubtitleCue[]; format: 'WebVTT' | 'SRT'; error?: string } {
  const normalized = content.replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    return { cues: [], format: 'SRT', error: '字幕文件内容为空' };
  }

  const isVtt = normalized.startsWith('WEBVTT');
  const blocks = normalized.split(/\n{2,}/);
  const cues: SubtitleCue[] = [];

  for (let i = 0; i < blocks.length; i++) {
    const lines = blocks[i].split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) continue;
    if (lines[0].startsWith('WEBVTT') || lines[0].startsWith('NOTE')) continue;

    const timingLineIdx = lines.findIndex((l) => l.includes('-->'));
    if (timingLineIdx === -1) continue;

    const timingLine = lines[timingLineIdx];
    const [startRaw, endRaw] = timingLine.split('-->').map((s) => s.trim().split(' ')[0]);
    const start = parseTimestamp(startRaw);
    const end = parseTimestamp(endRaw);
    const text = lines.slice(timingLineIdx + 1).join('\n');

    if (!Number.isNaN(start) && !Number.isNaN(end) && text) {
      cues.push({
        id: `custom-${cues.length + 1}`,
        start,
        end,
        text,
      });
    }
  }

  if (cues.length === 0) {
    return {
      cues: [],
      format: isVtt ? 'WebVTT' : 'SRT',
      error: '未能解析出有效的时间轴字幕块，请确认符合 WebVTT (.vtt) 或 SubRip (.srt) 格式。',
    };
  }

  return { cues, format: isVtt ? 'WebVTT' : 'SRT' };
}
