import type { Source } from '@prisma/client';

// Cities whose local news is inherently relevant to the Muslim world.
// Stories from feeds tied to these hubs pass without a keyword gate.
const MUSLIM_MAJORITY_CITIES = new Set<string>([
  'cairo', 'casablanca', 'khartoum', 'tunis', 'algiers', 'dakar',
  'istanbul', 'ankara', 'riyadh', 'dubai', 'doha', 'islamabad', 'lahore',
  'karachi', 'kuala-lumpur', 'jakarta', 'medan', 'dhaka', 'kabul', 'tehran',
  'baghdad', 'beirut', 'amman', 'ramallah',
]);

// Feeds that are themselves dedicated Muslim-world / MENA outlets. Their whole
// output is on-topic, so they skip the keyword gate regardless of host city.
const DEDICATED_SOURCE_IDS = new Set<string>([
  'al-jazeera', 'arab-news', 'saudi-gazette', 'trt-world', 'daily-sabah',
  'anadolu', 'hurriyet', 'gulf-news', 'the-national-ae', 'khaleej-times',
  'the-peninsula', 'middle-east-eye', 'muslim-news-uk', 'dawn', 'the-news-pk',
  'geo-news', 'express-tribune', 'daily-times-pk', 'tehran-times', 'press-tv',
  'rudaw', 'wafa', 'jordan-times', 'tolo-news', 'dabanga', 'morocco-world-news',
  'aps-dz', 'tap-tn', 'ahram-en', 'egypt-today', 'egypt-independent',
  'jakarta-post', 'tempo-en', 'antara-en', 'the-star-my', 'malay-mail',
  'daily-star-bd', 'east-african',
  // Dedicated Muslim-American / Palestine / Muslim-world outlets (expansion).
  'aa-americas', 'aa-world', 'arab-american-news', 'india-tomorrow-la', 'cair',
  'wardheer', 'electronic-intifada', 'middle-east-monitor', 'sarajevo-times',
  'somali-guardian', 'kashmir-observer', 'iqna', 'islamonline',
]);

// Islam / Muslim-world relevance keywords for gating general outlets.
const RELEVANCE_KEYWORDS = [
  'islam', 'islamic', 'muslim', 'muslims', 'ummah', 'mosque', 'masjid',
  'quran', 'koran', 'sharia', 'shariah', 'halal', 'hijab', 'ramadan', 'eid',
  'hajj', 'umrah', 'imam', 'caliph', 'sufi', 'shia', 'shiite', 'sunni',
  'jihad', 'madrasa', 'fatwa', 'sheikh', 'sharif', 'ayatollah',
  // Muslim-world geographies / bodies frequently central to relevant stories
  'palestin', 'gaza', 'west bank', 'jerusalem', 'al-aqsa', 'aqsa',
  'middle east', 'arab', 'gulf', 'oic', 'arab league', 'hamas', 'hezbollah',
  'saudi', 'qatar', 'uae', 'emirat', 'kuwait', 'bahrain', 'oman', 'yemen',
  'iran', 'iraq', 'syria', 'lebanon', 'jordan', 'egypt', 'turkey', 'turkish',
  'pakistan', 'afghan', 'bangladesh', 'indonesia', 'malaysia', 'morocco',
  'algeria', 'tunisia', 'sudan', 'somalia', 'kurd', 'rohingya', 'uyghur',
  'uighur', 'kashmir',
];

// Celebrity / showbiz / lifestyle noise. Muslim-majority outlets (e.g. Geo
// News, Dawn) run large entertainment sections; those leak in via the
// "keep everything" rule. Drop obvious junk regardless of source.
const NOISE_KEYWORDS = [
  'taylor swift', 'kim kardashian', 'kanye', 'kylie', 'kendall jenner',
  'travis kelce', 'blake lively', 'justin bieber', 'selena gomez', 'bollywood',
  'hollywood', 'box office', 'red carpet', 'grammy', 'oscars', 'met gala',
  'celebrity', 'kardashian', 'beyonce', 'rihanna', 'drake', 'netflix series',
  'gossip', 'dating rumor', 'baby bump', 'engagement ring', 'wedding photos',
  'viral video', 'tiktok star', 'instagram model', 'reality show', 'gta 6',
  'marvel', 'box-office', 'showbiz', 'kelce',
];

function isNoise(hay: string): boolean {
  return NOISE_KEYWORDS.some((kw) => hay.includes(kw));
}

// Decide whether a story should be kept.
export function isRelevant(
  title: string,
  summary: string,
  source: Source,
): boolean {
  const hay = `${title} ${summary}`.toLowerCase();

  // 0. Hard noise filter — applies to ALL sources. If the story is clearly
  // celebrity/showbiz gossip AND carries no Islamic/Muslim-world signal, drop it.
  if (isNoise(hay) && !RELEVANCE_KEYWORDS.some((kw) => hay.includes(kw))) {
    return false;
  }

  // 1. Dedicated Muslim-world outlet -> keep everything (minus the noise above).
  if (DEDICATED_SOURCE_IDS.has(source.id)) return true;

  // 2. Feed tied to a Muslim-majority city -> keep everything (local relevance).
  if (MUSLIM_MAJORITY_CITIES.has(source.cityId)) return true;

  // 3. General / Western outlet -> require a relevance keyword hit.
  return RELEVANCE_KEYWORDS.some((kw) => hay.includes(kw));
}
