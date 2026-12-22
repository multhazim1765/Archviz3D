import { ViewMode } from '../types/house';

export interface ProjectRegistryEntry {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: string;
  thumbnail: string;
  description: string;
  plotSummary: string;
  levelsSummary: string;
  configPath: string;
  route: string;
  legacyRoutes?: string[];
  supportedViewModes: (ViewMode | 'tour')[];
  highlights: string[];
  status: 'completed' | 'in-progress';
}

export const PROJECT_REGISTRY: ProjectRegistryEntry[] = [
  {
    id: 'VMK-VILLA-001',
    slug: 'aurelia-villa',
    name: 'The Aurelia Villa',
    subtitle: '4BHK Modern Luxury Duplex',
    category: 'Residential Luxury Architecture',
    thumbnail: '/showcase/aurelia-preview.png',
    description:
      'Contemporary 4BHK duplex villa on a 50′ × 70′ east-facing plot featuring a double-height living room, luxury vehicles, internal dog-legged staircase, and walkable roof terrace.',
    plotSummary: '50′ × 70′ Plot (3,500 sq ft)',
    levelsSummary: 'Ground + First + Roof Terrace',
    configPath: './projects/aurelia-villa/house-config.json',
    route: '/projects/aurelia-villa',
    legacyRoutes: ['/aurelia'],
    supportedViewModes: ['exterior', 'dollhouse', 'plan', 'walkthrough'],
    highlights: [
      'Double-Height Living & Curtain Glazing',
      'Detailed Luxury SUV & Sedan in Driveway',
      'Rooftop Pergola, Solar Array & Garden',
      'Full First-Person Walkthrough & Staircases',
    ],
    status: 'completed',
  },
  {
    id: 'VMK-ARCH-002',
    slug: 'temple-ticket-counter',
    name: 'Temple Ticket Counter',
    subtitle: 'Compact Institutional Ticket Booth',
    category: 'Institutional / Temple Infrastructure',
    thumbnail: '/projects/temple-ticket-counter/thumbnail.png',
    description:
      'Compact 2.10 m × 2.10 m (approx.) institutional ticket counter featuring four full-height corner pillars (H = 2.34 m), a continuous 90 mm flat horizontal concrete ceiling slab (0.90 m overhang), a pitched concrete gable roof with closed gables, twin flush arched windows, and three curved queue barriers.',
    plotSummary: '4.20 m × 4.20 m Roof Span (Approx.)',
    levelsSummary: 'Ground + 2 Staff Steps (0.15 m)',
    configPath: './projects/temple-ticket-counter/project-config.json',
    route: '/projects/temple-ticket-counter',
    supportedViewModes: ['exterior', 'dollhouse', 'plan', 'walkthrough', 'tour'],
    highlights: [
      '4 Full-Height Corner Pillars (H = 2.34 m)',
      'Continuous Flat Concrete Ceiling (90 mm)',
      'Pitched Concrete Roof + Closed Gables',
      'Three Curved Queue Barriers & 35s Guided Tour',
    ],
    status: 'completed',
  },
  {
    id: 'VMK-HOME-003',
    slug: 'solaris-residence',
    name: 'The Solaris Residence',
    subtitle: 'Contemporary Duplex & 2BHK Upper Suite',
    category: 'Residential Duplex Architecture',
    thumbnail: '/showcase/solaris-preview.jpg',
    description:
      'Sunlit 35′-5″ × 49′-9″ contemporary residence featuring a double-height dining hall with skylight, side garden strip, portico car parking, and a 2BHK upper floor.',
    plotSummary: '35′-5″ × 49′-9″ Plot',
    levelsSummary: 'Ground + First Floor + Roof',
    configPath: '/solaris',
    route: '/solaris',
    supportedViewModes: ['exterior', 'dollhouse', 'plan', 'walkthrough'],
    highlights: [
      'Sunlit Double-Height Dining & Glass Sunroof',
      'Landscaped Side Garden & Portico Parking',
      'Wrap-Around Balcony & Custom Interiors',
      'Interactive Dollhouse, Plan & Walk Mode',
    ],
    status: 'completed',
  },
];

export function findProjectByPath(pathname: string): ProjectRegistryEntry | null {
  const clean = pathname.replace(/\/+$/, '') || '/';
  for (const proj of PROJECT_REGISTRY) {
    if (proj.route === clean) return proj;
    if (proj.legacyRoutes?.includes(clean)) return proj;
  }
  return null;
}
