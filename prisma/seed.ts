import { PrismaClient, SkillLevel, SiteStatus, SiteSensitivity, LaunchType, DataSource, DataLicense } from '@prisma/client';

const prisma = new PrismaClient();

// NSW Paragliding Sites Data
const nswSites = [
  {
    name: 'Stanwell Park',
    slug: 'stanwell-park',
    description: 'Iconic coastal soaring site south of Sydney. Consistent sea breeze conditions make this one of the most reliable sites in NSW. Home of the famous Bald Hill launch with stunning ocean views.',
    latitude: -34.2281,
    longitude: 150.9878,
    elevation: 300,
    launchType: LaunchType.CLIFF,
    directions: ['SE', 'S', 'SSE'],
    minSkill: SkillLevel.PG2,
    status: SiteStatus.ACTIVE,
    sensitivity: SiteSensitivity.PUBLIC,
    accessNotes: 'Public access via Bald Hill Lookout car park. Pay parking on weekends.',
    capacityMax: 30,
    contactUrl: 'https://www.nswhpa.org/',
    windWindows: [
      { direction: 'SE', minWind: 10, maxWind: 30, idealMin: 15, idealMax: 25, pg2MaxWind: 20, pg3MaxWind: 25, maxGust: 35 },
      { direction: 'S', minWind: 12, maxWind: 28, idealMin: 15, idealMax: 22, pg2MaxWind: 18, pg3MaxWind: 22, maxGust: 32 },
      { direction: 'SSE', minWind: 10, maxWind: 28, idealMin: 14, idealMax: 24, pg2MaxWind: 18, pg3MaxWind: 22, maxGust: 32 },
    ],
    attributes: [
      { key: 'parking', value: 'Large car park at Bald Hill Lookout. Paid parking on weekends and holidays.' },
      { key: 'hazards', value: 'Power lines to the north. Rotor behind the hill in strong winds. Watch for sea eagles.' },
      { key: 'top_landing', value: 'Yes - large grassy area on Bald Hill. Be aware of tourists and other pilots.' },
      { key: 'bottom_landing', value: 'Beach landing at Stanwell Park beach. Watch for swimmers and beachgoers.' },
      { key: 'best_time', value: 'Late morning to afternoon when sea breeze establishes. Best Oct-Apr.' },
    ],
  },
  {
    name: 'Hill 60',
    slug: 'hill-60',
    description: 'Coastal soaring site at Port Kembla with morning glass-off conditions. Works in east to southeast winds. Great for early morning flights before the sea breeze kicks in.',
    latitude: -34.4847,
    longitude: 150.9089,
    elevation: 60,
    launchType: LaunchType.CLIFF,
    directions: ['E', 'SE', 'NE'],
    minSkill: SkillLevel.PG3,
    status: SiteStatus.ACTIVE,
    sensitivity: SiteSensitivity.PUBLIC,
    accessNotes: 'Park at Hill 60 car park. Short walk to launch.',
    capacityMax: 15,
    contactUrl: 'https://www.nswhpa.org/',
    windWindows: [
      { direction: 'E', minWind: 8, maxWind: 22, idealMin: 12, idealMax: 18, pg3MaxWind: 18, maxGust: 25 },
      { direction: 'SE', minWind: 10, maxWind: 20, idealMin: 12, idealMax: 16, pg3MaxWind: 16, maxGust: 22 },
      { direction: 'NE', minWind: 8, maxWind: 18, idealMin: 10, idealMax: 15, pg3MaxWind: 15, maxGust: 20 },
    ],
    attributes: [
      { key: 'parking', value: 'Free parking at Hill 60 Reserve.' },
      { key: 'hazards', value: 'Industrial area to the south. Turbulence possible near the refinery. Limited landing options.' },
      { key: 'best_time', value: 'Early morning before sea breeze. Works best in lighter conditions.' },
    ],
  },
  {
    name: 'Blackheath',
    slug: 'blackheath',
    description: 'Blue Mountains inland site. Excellent thermal site in northwest winds. Launch from Govetts Leap Lookout with spectacular views over the Grose Valley.',
    latitude: -33.6347,
    longitude: 150.2844,
    elevation: 1100,
    launchType: LaunchType.FOOT,
    directions: ['NW', 'W', 'N'],
    minSkill: SkillLevel.PG3,
    status: SiteStatus.ACTIVE,
    sensitivity: SiteSensitivity.REGISTERED,
    accessNotes: 'Site briefing required. Contact Sydney Paragliding Club for access.',
    capacityMax: 10,
    contactEmail: 'info@sydneyparagliding.com',
    windWindows: [
      { direction: 'NW', minWind: 5, maxWind: 25, idealMin: 10, idealMax: 20, pg3MaxWind: 20, maxGust: 30 },
      { direction: 'W', minWind: 5, maxWind: 22, idealMin: 8, idealMax: 18, pg3MaxWind: 18, maxGust: 28 },
      { direction: 'N', minWind: 5, maxWind: 20, idealMin: 8, idealMax: 15, pg3MaxWind: 15, maxGust: 25 },
    ],
    attributes: [
      { key: 'parking', value: 'Govetts Leap Lookout car park. Can be busy on weekends.' },
      { key: 'hazards', value: 'Valley wind convergence. Strong thermals in summer. Watch for bushfire smoke.' },
      { key: 'top_landing', value: 'Limited. Abort to Blackheath oval if unable to stay up.' },
      { key: 'best_time', value: 'Mid-morning for thermals. Best in spring and autumn.' },
      { key: 'xc_potential', value: 'Excellent XC potential along the Blue Mountains escarpment.' },
    ],
  },
  {
    name: 'Long Reef',
    slug: 'long-reef',
    description: 'Sydney\'s most accessible coastal site. Ridge soaring on the headland in northeast conditions. Popular with Sydney pilots for after-work flights.',
    latitude: -33.7444,
    longitude: 151.3194,
    elevation: 40,
    launchType: LaunchType.CLIFF,
    directions: ['NE', 'E', 'ENE'],
    minSkill: SkillLevel.PG3,
    status: SiteStatus.ACTIVE,
    sensitivity: SiteSensitivity.PUBLIC,
    accessNotes: 'Walk from Long Reef Golf Club car park. Respect the golf course.',
    capacityMax: 8,
    windWindows: [
      { direction: 'NE', minWind: 12, maxWind: 25, idealMin: 15, idealMax: 22, pg3MaxWind: 20, maxGust: 30 },
      { direction: 'E', minWind: 12, maxWind: 22, idealMin: 14, idealMax: 20, pg3MaxWind: 18, maxGust: 28 },
      { direction: 'ENE', minWind: 12, maxWind: 24, idealMin: 15, idealMax: 21, pg3MaxWind: 19, maxGust: 29 },
    ],
    attributes: [
      { key: 'parking', value: 'Long Reef Golf Club car park. Walk to launch.' },
      { key: 'hazards', value: 'Golf course below - watch for golfers. Small launch area.' },
      { key: 'best_time', value: 'Afternoon northeast sea breeze. Best in summer months.' },
    ],
  },
  {
    name: 'Manilla',
    slug: 'manilla',
    description: 'World-renowned XC and competition site in the New England region. Mt Borah launch offers incredible thermal conditions and has hosted multiple world championships.',
    latitude: -30.7500,
    longitude: 150.7167,
    elevation: 900,
    launchType: LaunchType.FOOT,
    directions: ['N', 'NE', 'NW', 'E', 'W'],
    minSkill: SkillLevel.PG3,
    status: SiteStatus.ACTIVE,
    sensitivity: SiteSensitivity.REGISTERED,
    accessNotes: 'Fly Manilla site briefing required. Book through Manilla Paragliding.',
    capacityMax: 50,
    contactUrl: 'https://www.flymanilla.com/',
    contactEmail: 'info@flymanilla.com',
    windWindows: [
      { direction: 'N', minWind: 0, maxWind: 25, idealMin: 5, idealMax: 18, pg3MaxWind: 18, maxGust: 30 },
      { direction: 'NE', minWind: 0, maxWind: 22, idealMin: 5, idealMax: 15, pg3MaxWind: 15, maxGust: 28 },
      { direction: 'NW', minWind: 0, maxWind: 22, idealMin: 5, idealMax: 15, pg3MaxWind: 15, maxGust: 28 },
      { direction: 'E', minWind: 0, maxWind: 20, idealMin: 5, idealMax: 15, pg3MaxWind: 15, maxGust: 25 },
      { direction: 'W', minWind: 0, maxWind: 20, idealMin: 5, idealMax: 15, pg3MaxWind: 15, maxGust: 25 },
    ],
    attributes: [
      { key: 'parking', value: 'Mt Borah launch car park. 4WD recommended for north launch.' },
      { key: 'hazards', value: 'Strong thermals. Dust devils on the flats. Summer afternoon storms.' },
      { key: 'best_time', value: 'Spring (Sep-Nov) and Autumn (Mar-May). Avoid summer afternoon storms.' },
      { key: 'xc_potential', value: 'World-class XC. 200km+ flights possible in good conditions.' },
      { key: 'facilities', value: 'Manilla Paragliding offers accommodation, transport, and retrieves.' },
    ],
  },
  {
    name: 'Tumut',
    slug: 'tumut',
    description: 'Snowy Mountains thermal site. Honey Pot launch offers excellent XC potential towards the main range. Best in summer with strong valley thermals.',
    latitude: -35.3000,
    longitude: 148.2167,
    elevation: 800,
    launchType: LaunchType.FOOT,
    directions: ['N', 'NE', 'NW'],
    minSkill: SkillLevel.PG3,
    status: SiteStatus.ACTIVE,
    sensitivity: SiteSensitivity.REGISTERED,
    accessNotes: 'Contact local pilots for site briefing. Private land access required.',
    capacityMax: 15,
    windWindows: [
      { direction: 'N', minWind: 0, maxWind: 20, idealMin: 5, idealMax: 15, pg3MaxWind: 15, maxGust: 25 },
      { direction: 'NE', minWind: 0, maxWind: 18, idealMin: 5, idealMax: 12, pg3MaxWind: 12, maxGust: 22 },
      { direction: 'NW', minWind: 0, maxWind: 18, idealMin: 5, idealMax: 12, pg3MaxWind: 12, maxGust: 22 },
    ],
    attributes: [
      { key: 'hazards', value: 'Strong valley thermals. Tiger country to the south.' },
      { key: 'best_time', value: 'Summer mornings before overdevelopment.' },
      { key: 'xc_potential', value: 'Good XC towards Kosciuszko main range.' },
    ],
  },
];

async function main() {
  console.log('🌱 Seeding SoarCaster database...');

  // Create admin user
  const adminUser = await prisma.user.upsert({
    where: { email: process.env.ADMIN_EMAIL || 'admin@soarcaster.com' },
    update: {},
    create: {
      email: process.env.ADMIN_EMAIL || 'admin@soarcaster.com',
      name: 'Admin',
      role: 'ADMIN',
      skillLevel: 'PG5',
      skillVerified: true,
      skillVerifiedAt: new Date(),
    },
  });

  console.log(`✓ Admin user created: ${adminUser.email}`);

  // Create sites
  for (const siteData of nswSites) {
    const { windWindows, attributes, ...site } = siteData;

    const createdSite = await prisma.site.upsert({
      where: { slug: site.slug },
      update: site,
      create: site,
    });

    console.log(`✓ Site created: ${createdSite.name}`);

    // Create wind windows
    for (const window of windWindows) {
      await prisma.siteWindWindow.upsert({
        where: {
          siteId_direction: {
            siteId: createdSite.id,
            direction: window.direction,
          },
        },
        update: {
          ...window,
          source: DataSource.ADMIN,
          license: DataLicense.PUBLIC,
          lastVerified: new Date(),
          verifiedById: adminUser.id,
        },
        create: {
          ...window,
          siteId: createdSite.id,
          source: DataSource.ADMIN,
          license: DataLicense.PUBLIC,
          lastVerified: new Date(),
          verifiedById: adminUser.id,
        },
      });
    }

    // Create attributes
    for (const attr of attributes) {
      await prisma.siteAttribute.upsert({
        where: {
          siteId_key: {
            siteId: createdSite.id,
            key: attr.key,
          },
        },
        update: {
          ...attr,
          source: DataSource.ADMIN,
          license: DataLicense.PUBLIC,
          lastVerified: new Date(),
          verifiedById: adminUser.id,
        },
        create: {
          ...attr,
          siteId: createdSite.id,
          source: DataSource.ADMIN,
          license: DataLicense.PUBLIC,
          lastVerified: new Date(),
          verifiedById: adminUser.id,
        },
      });
    }
  }

  console.log('\n✅ Seeding complete!');
  console.log(`   - ${nswSites.length} NSW sites created`);
  console.log(`   - Wind windows and attributes added`);
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
