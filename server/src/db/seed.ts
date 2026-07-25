import { prisma } from './client.js';
import { logger } from '../utils/logger.js';
import cities from '../data/cities.json' with { type: 'json' };
import sources from '../data/sources.json' with { type: 'json' };

async function main() {
  logger.info(`seeding ${cities.length} cities, ${sources.length} sources`);

  for (const c of cities) {
    await prisma.city.upsert({
      where: { id: c.id },
      create: {
        id: c.id,
        name: c.name,
        country: c.country,
        countryCode: c.countryCode,
        continent: c.continent,
        lat: c.lat,
        lng: c.lng,
        timezone: c.timezone,
      },
      update: {
        name: c.name,
        country: c.country,
        countryCode: c.countryCode,
        continent: c.continent,
        lat: c.lat,
        lng: c.lng,
        timezone: c.timezone,
      },
    });
  }

  // Only seed sources whose city exists.
  const cityIds = new Set(cities.map((c) => c.id));
  for (const s of sources) {
    if (!cityIds.has(s.cityId)) {
      logger.warn(`source ${s.id} references unknown city ${s.cityId} — skipped`);
      continue;
    }
    const data = {
      name: s.name,
      url: s.url,
      country: s.country,
      language: s.language,
      reliability: s.reliability,
      categories: JSON.stringify(s.categories),
      cityId: s.cityId,
      active: true,
    };
    await prisma.source.upsert({
      where: { id: s.id },
      create: { id: s.id, ...data },
      update: data,
    });
  }

  const [cc, sc] = await Promise.all([
    prisma.city.count(),
    prisma.source.count(),
  ]);
  logger.info(`seed done — cities:${cc} sources:${sc}`);
}

main()
  .catch((e) => {
    logger.error('seed failed', e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
