import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

type AllowedGenre =
  | 'All'
  | 'Pop'
  | 'Rock'
  | 'Electronic'
  | 'Hip-Hop & R&B'
  | 'Indie & Alt'
  | 'Funk & Soul'
  | 'Hot Girls';

type AllowedDecade = 'All' | '70s' | '80s' | '90s' | '2000s' | '2010s' | '2020s';

const ALLOWED_GENRES = new Set<AllowedGenre>([
  'All',
  'Pop',
  'Rock',
  'Electronic',
  'Hip-Hop & R&B',
  'Indie & Alt',
  'Funk & Soul',
  'Hot Girls',
]);

const ALLOWED_DECADES = new Set<AllowedDecade>([
  'All',
  '70s',
  '80s',
  '90s',
  '2000s',
  '2010s',
  '2020s',
]);

interface DiscoveredVideo {
  id: string;
  title: string;
  artist: string;
  genre: string;
  year: number;
  decade: '70s' | '80s' | '90s' | '2000s' | '2010s' | '2020s';
  duration: string;
  views?: string;
  publishedText?: string;
  discoveredQuery?: string;
}

// Huge diverse seed pools focused on English, North American, and European indie/underground/classic scenes
const RANDOM_WORDS = [
  'velvet', 'midnight', 'neon', 'static', 'canyon', 'ghost', 'mirror',
  'labyrinth', 'eclipse', 'harbor', 'cobalt', 'saturn', 'tangerine', 'solitude',
  'quartz', 'siren', 'meadow', 'asphalt', 'ember', 'cascade', 'drift',
  'prism', 'orchid', 'horizon', 'silver', 'crimson', 'highway', 'basement', 'rooftop',
  'telephone', 'submarine', 'postcard', 'polaroid', 'bicycle', 'lighthouse', 'asteroid',
  'cinnamon', 'lavender', 'marigold', 'mercury', 'paradise', 'phantom',
  'satellite', 'valentine', 'waterfall', 'alibi', 'amethyst', 'aurora', 'avalanche',
  'balcony', 'blossom', 'boulevard', 'butterfly', 'carousel', 'cathedral', 'celestial',
  'chameleon', 'champagne', 'cigarette', 'clover', 'compass', 'confetti', 'constellation',
  'copper', 'corridor', 'cosmos', 'crystal', 'cyclone', 'daffodil', 'daydream', 'delirium',
  'desert', 'diamond', 'dinosaur', 'domino', 'dragonfly', 'echoes', 'electric', 'elevator',
  'emerald', 'equinox', 'escalator', 'euphoria', 'fountain', 'flamingo', 'flicker',
  'forecast', 'frequency', 'galaxy', 'garden', 'gasoline', 'glacier', 'glitter', 'gravity',
  'halcyon', 'hammock', 'headlights', 'heartbeat', 'hibiscus', 'hologram', 'honeycomb',
  'hurricane', 'illusion', 'indigo', 'insomnia', 'island', 'ivory', 'jasmine', 'jellyfish',
  'jukebox', 'kaleidoscope', 'kestrel', 'lagoon', 'lantern', 'limousine',
  'lullaby', 'magnet', 'magnolia', 'marble', 'melancholy', 'melody', 'mirage',
  'monolith', 'moonbeam', 'mosaic', 'motel', 'nebula', 'nectar', 'nightfall', 'nirvana',
  'nostalgia', 'november', 'oasis', 'obsidian', 'october', 'odyssey', 'opal', 'orbit',
  'palace', 'panther', 'parachute', 'pavilion', 'peacock', 'pendulum', 'peony',
  'petrichor', 'phoenix', 'planet', 'playground', 'pomegranate', 'porcelain',
  'pyramid', 'quicksand', 'radiator', 'raindrop', 'rainbow', 'rendezvous', 'revolver',
  'rhapsody', 'ricochet', 'riverbank', 'rodeo', 'rosemary', 'roulette',
  'sapphire', 'scarecrow', 'seashore', 'serenade', 'silhouette', 'skyline', 'snowfall',
  'solstice', 'sonata', 'souvenir', 'spaceship', 'spectrum', 'sparrow', 'stardust',
  'starlight', 'sunflower', 'supernova', 'symphony', 'talisman', 'tapestry', 'telescope',
  'tempest', 'terracotta', 'thunder', 'tidal', 'tornado', 'trampoline', 'treasure',
  'trilogy', 'twilight', 'umbrella', 'undertow', 'utopia', 'vampire', 'vanilla',
  'veranda', 'vertigo', 'violet', 'volcano', 'voyager', 'wanderlust', 'whirlpool',
  'wildflower', 'windmill', 'winter', 'wisteria', 'zephyr', 'zodiac',
  'paris', 'berlin', 'brooklyn', 'london', 'montreal', 'glasgow', 'melbourne',
  'austin', 'seattle', 'chicago', 'detroit', 'bristol', 'stockholm', 'dublin',
  'manchester', 'portland', 'nashville', 'toronto', 'amsterdam', 'oslo', 'reykjavik',
];

const RANDOM_SYLLABLES = [
  'vel', 'lun', 'mor', 'zel', 'riv', 'nor', 'sol', 'cor', 'mar', 'val', 'bel', 'ver',
  'cal', 'del', 'fen', 'gar', 'hal', 'jul', 'kel', 'lor', 'mel', 'nel', 'pal', 'ren',
  'sal', 'tel', 'van', 'wil', 'bar', 'car', 'dar', 'far', 'har', 'lar', 'par', 'tar',
];

const ALL_SUBGENRES = [
  'shoegaze', 'dream pop', 'french touch', 'italo disco', 'krautrock',
  'post punk', 'uk garage', 'lo-fi hip hop', 'psychedelic rock', 'synthpop',
  'math rock', 'neo soul', 'garage rock', 'trip hop', 'chillwave',
  'vaporwave', 'ambient electronic', 'grime', 'boom bap', 'dub reggae',
  'nordic folk', 'bedroom pop', 'surf rock', 'new wave', 'deep house', 'drum and bass',
  'jazz fusion', 'alt r&b', 'indie folk', 'electroclash', 'darkwave', 'acid jazz',
  'swedish indie', 'australian psych rock', 'underground hip hop',
  'diy punk', 'experimental pop', 'future funk', 'nu disco', 'minimal techno', 'midwest emo',
  'hyperpop', 'art rock', 'chamber pop', 'noise pop', 'coldwave', 'breakbeat',
  'jungle music', 'italian indie', 'french indie pop', 'german post punk', 'britpop',
  'stoner rock', 'sludge metal', 'folk rock', 'bluegrass', 'celtic punk', 'ska punk',
  'g-funk', 'jazz rap', 'lo-fi house', 'downtempo', 'idm electronic', 'synthwave',
  'retrowave', 'funk soul', 'disco boogie', 'quiet storm', 'psychedelic soul', 'motown soul',
  'indie electronic', 'electropop', 'glam rock', 'prog rock', 'space rock', 'post rock',
  'alt country', 'americana rock', 'grunge', 'uk indie rock', 'canadian indie',
];

const GENRE_SUBGENRES: Record<Exclude<AllowedGenre, 'All'>, string[]> = {
  Pop: [
    'dream pop', 'synthpop', 'bedroom pop', 'experimental pop', 'french indie pop',
    'electropop', 'hyperpop', 'chamber pop', 'art pop', 'italo disco', 'new wave pop',
    'scandinavian pop', 'baroque pop', 'uk indie pop', 'disco pop', 'indie pop',
  ],
  Rock: [
    'post punk', 'psychedelic rock', 'garage rock', 'math rock', 'surf rock', 'stoner rock',
    'diy punk', 'krautrock', 'midwest emo', 'art rock', 'space rock', 'post rock',
    'noise rock', 'australian psych rock', 'grunge rock', 'britpop rock', 'blues rock',
  ],
  Electronic: [
    'french touch', 'uk garage', 'deep house', 'drum and bass', 'trip hop', 'chillwave',
    'vaporwave', 'darkwave', 'lo-fi house', 'breakbeat', 'minimal techno', 'synthwave',
    'downtempo', 'idm', 'future funk', 'nu disco', 'electroclash', 'jungle', 'ambient',
  ],
  'Hip-Hop & R&B': [
    'underground hip hop', 'boom bap', 'jazz rap', 'alt r&b', 'grime', 'lo-fi hip hop',
    'neo soul r&b', 'g-funk', 'uk hip hop', 'abstract hip hop', 'french rap',
    'conscious hip hop', 'experimental hip hop', 'west coast hip hop', 'east coast rap',
  ],
  'Indie & Alt': [
    'shoegaze', 'indie folk', 'swedish indie', 'italian indie', 'noise pop',
    'coldwave', 'britpop', 'dream pop', 'bedroom pop', 'slacker rock',
    'jangle pop', 'freak folk', 'indie electronic', 'alt rock', 'canadian indie',
  ],
  'Funk & Soul': [
    'neo soul', 'acid jazz', 'psychedelic soul', 'disco boogie',
    'jazz fusion', 'quiet storm', 'dub reggae', 'modern funk', 'soul jazz',
    'motown soul', 'groove funk', 'blue eyed soul', 'northern soul', 'p-funk',
  ],
  'Hot Girls': [
    'sexy dance pop', 'glamorous pop diva', 'summer beach club pop', 'female pop dance',
    '2000s pop diva', 'female r&b singer', 'fashion runway pop', 'eurodance female',
    'pool party dance pop', 'club dance female', 'electro pop female', '90s dance diva',
    'house music diva', 'female hip hop r&b', 'alt pop female', 'disco diva dance',
    'bikini beach house music', 'miami club dance', 'glamour pop star', 'sexy r&b slow jam',
  ],
};

const DECADE_YEARS: Record<Exclude<AllowedDecade, 'All'>, [number, number]> = {
  '70s': [1970, 1979],
  '80s': [1980, 1989],
  '90s': [1990, 1999],
  '2000s': [2000, 2009],
  '2010s': [2010, 2019],
  '2020s': [2020, 2026],
};

// YouTube search `sp` filter tokens (all restrict results to Videos only)
const YT_VIDEO_SP_FILTERS = [
  'EgIQAQ%3D%3D', // Videos (default relevance)
  'EgIQAQ%3D%3D', // Weighted toward default relevance
  'EgQIBBAB',     // Videos uploaded this year (fresh indie & new releases)
  'EgQIAxAB',     // Videos uploaded this month (brand new obscure drops)
  'EgQQARgB',     // Videos under 4 minutes (tight music videos)
];

// Exclude non-music-video noise plus Middle-Eastern, Arabic, Asian, and South American/Latin music
const EXCLUDED_SCRIPT_REGEX =
  /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\u0900-\u0DFF\u0E00-\u0E7F\u1100-\u11FF\u3040-\u30FF\u3130-\u318F\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF]/;

const EXCLUDE_TITLE_PATTERNS = [
  /\b(1\s*hour|2\s*hour|3\s*hour|10\s*hour|full\s*album|mixtape\s*full|playlist|compilation|megamix|nonstop|non-stop)\b/i,
  /\b(reaction|reacts\s*to|first\s*time\s*hearing|review|breakdown|explained|ranking|top\s*\d+)\b/i,
  /\b(tutorial|how\s*to\s*play|guitar\s*lesson|piano\s*lesson|drum\s*cover|piano\s*cover|guitar\s*cover|vocal\s*cover|karaoke)\b/i,
  /\b(type\s*beat|free\s*beat|instrumental\s*beat|loop\s*pack|sample\s*pack)\b/i,
  /\b(podcast|interview|behind\s*the\s*scenes|making\s*of|documentary|vlog|unboxing|teaser|trailer)\b/i,
  /\b(slowed\s*\+?\s*reverb|nightcore|8d\s*audio|sped\s*up)\b/i,
  /\b(live\s*stream|24\/7|radio\s*station)\b/i,
  /\b(nursery\s*rhymes?|baby\s*songs?|for\s*toddlers?|for\s*kids|preschoolers?|kids\s*learning|educational\s*video|cocomelon|abc\s*song)\b/i,
  /\b(arabic|habibi|middle\s*east|khaleeji|dabke|shaabi|turkish|persian|farsi|kurdish|bollywood|punjabi|hindi|tamil|telugu|bhangra|desi|tollywood|kollywood|k-pop|kpop|j-pop|jpop|c-pop|cpop|mandopop|cantopop|v-pop|vpop|thai\s*pop|pinoy|opm|anime\s*op|anime\s*ed|ost\s*korean|korean\s*mv|japanese\s*mv|chinese\s*mv|vietnamese)\b/i,
  /\b(reggaeton|cumbia|bachata|salsa|merengue|vallenato|corridos?|banda|norte[ñn]o|ranchera|sertanejo|pagode|forr[oó]|funk\s*carioca|baile\s*funk|bossa\s*nova|samba|mpb|tango|cuarteto|trap\s*argentino|trap\s*latino|m[uú]sica\s*latina|video\s*oficial|videoclip\s*oficial|clipe\s*oficial|cancion|canci[oó]n|brasileir[ao]|colombian[ao]|mexican[ao]|argentin[ao]|peruan[ao]|chilen[ao]|venezolan[ao])\b/i,
];

function randInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  return crypto.randomInt(0, maxExclusive);
}

function pickRandom<T>(arr: readonly T[]): T {
  return arr[randInt(arr.length)];
}

function cryptoShuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function yearToDecade(year: number): '70s' | '80s' | '90s' | '2000s' | '2010s' | '2020s' {
  if (year < 1980) return '70s';
  if (year < 1990) return '80s';
  if (year < 2000) return '90s';
  if (year < 2010) return '2000s';
  if (year < 2020) return '2010s';
  return '2020s';
}

function parseDurationSeconds(text: string | undefined): number | null {
  if (!text) return null;
  const parts = text.trim().split(':').map((p) => Number.parseInt(p, 10));
  if (parts.some((n) => !Number.isFinite(n))) return null;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}

function estimateYearFromPublished(publishedText?: string, fallbackYear?: number): number {
  const nowYear = new Date().getFullYear();
  if (publishedText) {
    const yearMatch = publishedText.match(/(\d+)\s*(?:y|yr|year)/i);
    if (yearMatch) {
      const ago = Number.parseInt(yearMatch[1], 10);
      if (Number.isFinite(ago)) return Math.max(1965, nowYear - ago);
    }
    if (/(mo|month|wk|week|day|hour|min)/i.test(publishedText)) {
      return nowYear;
    }
  }
  return fallbackYear ?? nowYear;
}

function cleanVideoTitleAndArtist(rawTitle: string, channelName: string): {
  title: string;
  artist: string;
} {
  const cleanChannel = channelName
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/VEVO$/i, '')
    .replace(/\s*Official$/i, '')
    .trim();

  const stripped = rawTitle
    .replace(/\s*\((Official\s*(Music\s*)?Video|Official\s*HD\s*Video|Music\s*Video|Official\s*Visualizer|Video\s*Oficial|Clip\s*Officiel|HD|4K.*?|Remastered.*?)\)/gi, '')
    .replace(/\s*\[(Official\s*(Music\s*)?Video|Music\s*Video|Official\s*Visualizer|Video\s*Oficial|Clip\s*Officiel|HD|4K.*?)\]/gi, '')
    .replace(/\s*\|\s*Official\s*(Music\s*)?Video/gi, '')
    .trim();

  const splitDash = stripped.split(/\s[-–—]\s/);
  if (splitDash.length >= 2) {
    const artist = splitDash[0].trim();
    const title = splitDash.slice(1).join(' - ').trim();
    if (artist.length >= 2 && artist.length <= 60 && title.length >= 1) {
      return { artist, title };
    }
  }

  return {
    artist: cleanChannel || 'YouTube Artist',
    title: stripped || rawTitle.trim(),
  };
}

function inferGenreFromLabel(genreParam: AllowedGenre, queryContext: string): string {
  if (genreParam !== 'All') return genreParam;
  const q = queryContext.toLowerCase();
  if (/(shoegaze|indie|britpop|jangle|folk|emo|slacker|dream pop|bedroom pop)/.test(q)) {
    return 'Indie & Alt';
  }
  if (/(house|techno|garage|drum and bass|jungle|trip hop|chillwave|vaporwave|synthwave|darkwave|electronic|breakbeat|disco|idm|downtempo|ambient|french touch)/.test(q)) {
    return 'Electronic';
  }
  if (/(hip hop|rap|r&b|grime|boom bap|g-funk|afroswing)/.test(q)) {
    return 'Hip-Hop & R&B';
  }
  if (/(soul|funk|jazz|bossa|afrobeats|reggae|dub|amapiano|boogie|mpb)/.test(q)) {
    return 'Funk & Soul';
  }
  if (/(rock|punk|metal|grunge|krautrock|stoner)/.test(q)) {
    return 'Rock';
  }
  if (/(pop|new wave|city pop|hyperpop)/.test(q)) {
    return 'Pop';
  }
  return 'YouTube Discovery';
}

interface SearchSpec {
  query: string;
  sp: string;
  hintYear?: number;
  contextLabel: string;
}

function buildRandomQueries(genre: AllowedGenre, decade: AllowedDecade): SearchSpec[] {
  const suffixChoices = ['official music video', 'official video', 'music video'];
  const specs: SearchSpec[] = [];

  let decadeYearHint: number | undefined;
  if (decade !== 'All') {
    const [minY, maxY] = DECADE_YEARS[decade];
    decadeYearHint = minY + randInt(maxY - minY + 1);
  }

  // Dedicated tight queries for Hot Girls category so results stay strictly on-theme
  if (genre === 'Hot Girls') {
    const picked = cryptoShuffle([...GENRE_SUBGENRES['Hot Girls']]).slice(0, 3);
    return picked.map((theme) => {
      const yearHint =
        decade !== 'All'
          ? DECADE_YEARS[decade][0] +
            randInt(DECADE_YEARS[decade][1] - DECADE_YEARS[decade][0] + 1)
          : undefined;
      return {
        query: [theme, yearHint ? String(yearHint) : '', pickRandom(suffixChoices)]
          .filter(Boolean)
          .join(' '),
        sp: decade === 'All' ? pickRandom(YT_VIDEO_SP_FILTERS) : 'EgIQAQ%3D%3D',
        hintYear: yearHint,
        contextLabel: 'Hot Girls',
      };
    });
  }

  // Query 1: Deep Subgenre + optional decade/random word
  const subgenrePool = genre === 'All' ? ALL_SUBGENRES : GENRE_SUBGENRES[genre];
  const sub1 = pickRandom(subgenrePool);
  const q1Parts = [sub1];
  if (decadeYearHint) {
    q1Parts.push(String(decadeYearHint));
  } else if (randInt(3) === 0) {
    q1Parts.push(pickRandom(RANDOM_WORDS));
  }
  q1Parts.push(pickRandom(suffixChoices));
  specs.push({
    query: q1Parts.join(' '),
    sp: decade === 'All' ? pickRandom(YT_VIDEO_SP_FILTERS) : 'EgIQAQ%3D%3D',
    hintYear: decadeYearHint,
    contextLabel: sub1,
  });

  // Query 2: Pure Random Word Discovery (surfaces totally unexpected artists worldwide)
  const word2 = pickRandom(RANDOM_WORDS);
  const q2Parts = [word2];
  if (genre !== 'All') {
    q2Parts.push(pickRandom(GENRE_SUBGENRES[genre]));
  }
  if (decadeYearHint) {
    q2Parts.push(String(decadeYearHint));
  }
  q2Parts.push(pickRandom(suffixChoices));
  specs.push({
    query: q2Parts.join(' '),
    sp: decade === 'All' ? pickRandom(YT_VIDEO_SP_FILTERS) : 'EgIQAQ%3D%3D',
    hintYear: decadeYearHint,
    contextLabel: genre === 'All' ? word2 : genre,
  });

  // Query 3: Ultra-random syllable / deep subgenre + year seed
  if (genre === 'All' && decade === 'All') {
    const useSyllable = randInt(2) === 0;
    if (useSyllable) {
      const token = `${pickRandom(RANDOM_SYLLABLES)}${pickRandom(RANDOM_SYLLABLES)}`;
      specs.push({
        query: `${token} official music video`,
        sp: pickRandom(YT_VIDEO_SP_FILTERS),
        contextLabel: 'random',
      });
    } else {
      const randYear = 1978 + randInt(48);
      const sub3 = pickRandom(ALL_SUBGENRES);
      specs.push({
        query: `${sub3} ${randYear} music video`,
        sp: 'EgIQAQ%3D%3D',
        hintYear: randYear,
        contextLabel: sub3,
      });
    }
  } else {
    const sub3 = pickRandom(subgenrePool);
    const word3 = pickRandom(RANDOM_WORDS);
    const year3 =
      decade !== 'All'
        ? DECADE_YEARS[decade][0] +
          randInt(DECADE_YEARS[decade][1] - DECADE_YEARS[decade][0] + 1)
        : undefined;
    specs.push({
      query: [sub3, word3, year3 ? String(year3) : '', 'music video']
        .filter(Boolean)
        .join(' '),
      sp: 'EgIQAQ%3D%3D',
      hintYear: year3,
      contextLabel: sub3,
    });
  }

  return specs;
}

async function fetchYouTubeSearch(
  spec: SearchSpec,
  genreParam: AllowedGenre,
  decadeParam: AllowedDecade
): Promise<DiscoveredVideo[]> {
  // Strictly fixed allowlisted YouTube search URL — never fetches user-supplied hosts
  const targetUrl = new URL('https://www.youtube.com/results');
  targetUrl.searchParams.set('search_query', spec.query);
  targetUrl.searchParams.set('sp', decodeURIComponent(spec.sp));
  targetUrl.searchParams.set('gl', 'US');
  targetUrl.searchParams.set('hl', 'en');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7500);

  try {
    const response = await fetch(targetUrl.toString(), {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
        Cookie: 'CONSENT=YES+cb',
      },
    });

    if (!response.ok) return [];
    const html = await response.text();
    const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
    if (!match) return [];

    const data = JSON.parse(match[1]) as {
      contents?: {
        twoColumnSearchResultsRenderer?: {
          primaryContents?: {
            sectionListRenderer?: {
              contents?: Array<{
                itemSectionRenderer?: {
                  contents?: Array<{
                    videoRenderer?: {
                      videoId?: string;
                      title?: { runs?: Array<{ text?: string }> };
                      ownerText?: { runs?: Array<{ text?: string }> };
                      lengthText?: { simpleText?: string };
                      viewCountText?: { simpleText?: string };
                      publishedTimeText?: { simpleText?: string };
                    };
                  }>;
                };
              }>;
            };
          };
        };
      };
    };

    const sections =
      data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer
        ?.contents ?? [];

    const results: DiscoveredVideo[] = [];

    for (const section of sections) {
      const items = section?.itemSectionRenderer?.contents ?? [];
      for (const item of items) {
        const vr = item?.videoRenderer;
        if (!vr || !vr.videoId) continue;

        const videoId = vr.videoId.trim();
        if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) continue;

        const rawTitle = vr.title?.runs?.map((r) => r.text ?? '').join('').trim() ?? '';
        const channelName = vr.ownerText?.runs?.[0]?.text?.trim() ?? '';
        const durationText = vr.lengthText?.simpleText?.trim() ?? '';
        const viewsText = vr.viewCountText?.simpleText?.trim();
        const publishedText = vr.publishedTimeText?.simpleText?.trim();

        if (!rawTitle) continue;
        if (
          EXCLUDED_SCRIPT_REGEX.test(rawTitle) ||
          EXCLUDED_SCRIPT_REGEX.test(channelName) ||
          EXCLUDE_TITLE_PATTERNS.some(
            (pattern) => pattern.test(rawTitle) || pattern.test(channelName)
          )
        ) {
          continue;
        }

        // Enforce genuine music-video length (1:15 to 9:30)
        const durationSecs = parseDurationSeconds(durationText);
        if (durationSecs === null || durationSecs < 75 || durationSecs > 570) continue;

        const { title, artist } = cleanVideoTitleAndArtist(rawTitle, channelName);
        const estimatedYear = estimateYearFromPublished(publishedText, spec.hintYear);
        const computedDecade =
          decadeParam !== 'All' ? decadeParam : yearToDecade(estimatedYear);

        results.push({
          id: videoId,
          title,
          artist,
          genre: inferGenreFromLabel(genreParam, spec.contextLabel),
          year: spec.hintYear ?? estimatedYear,
          decade: computedDecade,
          duration: durationText,
          views: viewsText,
          publishedText,
          discoveredQuery: spec.contextLabel,
        });
      }
    }

    return results;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

// Simple per-IP sliding window rate limiter for /api/discover
const rateWindow = new Map<string, number[]>();
function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 60;
  const timestamps = (rateWindow.get(ip) ?? []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    rateWindow.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  rateWindow.set(ip, timestamps);
  if (rateWindow.size > 2000) {
    rateWindow.clear();
  }
  return false;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/discover', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({ error: 'Too many requests. Please slow down.' });
      return;
    }

    const rawGenre = typeof req.query.genre === 'string' ? req.query.genre : 'All';
    const rawDecade = typeof req.query.decade === 'string' ? req.query.decade : 'All';
    const rawCount = typeof req.query.count === 'string' ? Number.parseInt(req.query.count, 10) : 12;
    const rawExclude = typeof req.query.exclude === 'string' ? req.query.exclude : '';

    const genre: AllowedGenre = ALLOWED_GENRES.has(rawGenre as AllowedGenre)
      ? (rawGenre as AllowedGenre)
      : 'All';
    const decade: AllowedDecade = ALLOWED_DECADES.has(rawDecade as AllowedDecade)
      ? (rawDecade as AllowedDecade)
      : 'All';
    const count = Number.isFinite(rawCount) ? Math.min(Math.max(rawCount, 1), 20) : 12;

    const excludeIds = new Set(
      rawExclude
        .split(',')
        .map((id) => id.trim())
        .filter((id) => /^[a-zA-Z0-9_-]{11}$/.test(id))
        .slice(0, 300)
    );

    const querySpecs = buildRandomQueries(genre, decade);
    const batchResults = await Promise.all(
      querySpecs.map((spec) => fetchYouTubeSearch(spec, genre, decade))
    );

    const uniqueMap = new Map<string, DiscoveredVideo>();
    for (const list of batchResults) {
      for (const vid of list) {
        if (excludeIds.has(vid.id)) continue;
        if (!uniqueMap.has(vid.id)) {
          uniqueMap.set(vid.id, vid);
        }
      }
    }

    // Shuffle and prefer at most one video per artist per batch for high variety
    const shuffledPool = cryptoShuffle(Array.from(uniqueMap.values()));
    const seenArtists = new Set<string>();
    const diverse: DiscoveredVideo[] = [];
    const overflow: DiscoveredVideo[] = [];

    for (const vid of shuffledPool) {
      const artistKey = vid.artist.toLowerCase().trim();
      if (!seenArtists.has(artistKey)) {
        seenArtists.add(artistKey);
        diverse.push(vid);
      } else {
        overflow.push(vid);
      }
    }

    const finalVideos = [...diverse, ...overflow].slice(0, count);

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      videos: finalVideos,
      source: 'youtube-live',
    });
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SpinReel server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
