import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const sites = await prisma.site.findMany({
      where: {
        status: 'ACTIVE',
        sensitivity: {
          in: ['PUBLIC', 'REGISTERED'],
        },
      },
      include: {
        windWindows: true,
        attributes: true,
      },
      orderBy: {
        name: 'asc',
      },
    });

    // Transform sites with mock flyability scores for now
    // In production, this would come from the flyability engine
    const sitesWithFlyability = sites.map((site) => ({
      id: site.id,
      name: site.name,
      slug: site.slug,
      description: site.description,
      latitude: site.latitude,
      longitude: site.longitude,
      elevation: site.elevation,
      launchType: site.launchType,
      directions: site.directions,
      minSkill: site.minSkill,
      status: site.status,
      sensitivity: site.sensitivity,
      accessNotes: site.accessNotes,
      capacityMax: site.capacityMax,
      contactName: site.contactName,
      contactEmail: site.contactEmail,
      contactPhone: site.contactPhone,
      contactUrl: site.contactUrl,
      // Mock flyability data - will be replaced with real calculation
      flyabilityScore: getMockFlyabilityScore(site.name),
      flyabilityStatus: getMockFlyabilityStatus(site.name),
      windWindows: site.windWindows,
      attributes: site.attributes,
    }));

    return NextResponse.json(sitesWithFlyability);
  } catch (error) {
    console.error('Error fetching sites:', error);
    return NextResponse.json(
      { error: 'Failed to fetch sites' },
      { status: 500 }
    );
  }
}

// Mock flyability scores for demo - will be replaced with real weather integration
function getMockFlyabilityScore(siteName: string): number {
  const scores: Record<string, number> = {
    'Stanwell Park': 87,
    'Hill 60': 72,
    'Blackheath': 48,
    'Long Reef': 12,
    'Manilla': 65,
    'Tumut': 55,
  };
  return scores[siteName] ?? Math.floor(Math.random() * 100);
}

function getMockFlyabilityStatus(siteName: string): string {
  const statuses: Record<string, string> = {
    'Stanwell Park': 'EXCELLENT',
    'Hill 60': 'GOOD',
    'Blackheath': 'MARGINAL',
    'Long Reef': 'UNFLYABLE',
    'Manilla': 'GOOD',
    'Tumut': 'MARGINAL',
  };
  return statuses[siteName] ?? 'UNKNOWN';
}
