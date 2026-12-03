import React from 'react';
import { ArrowRight, Box, Compass, Footprints, Layers, Sparkles } from 'lucide-react';

interface ProjectCard {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  route: string;
  image: string;
  plot: string;
  levels: string;
  highlights: string[];
}

const PROJECTS: ProjectCard[] = [
  {
    id: 'aurelia',
    code: 'VMK-VILLA-001',
    name: 'The Aurelia Villa',
    subtitle: '4BHK Modern Luxury Duplex',
    route: '/aurelia',
    image: './showcase/aurelia-preview.png',
    plot: '50′ × 70′ Plot (3,500 sq ft)',
    levels: 'Ground + First + Roof Terrace',
    highlights: [
      'Double-Height Living & Curtain Glazing',
      'Detailed Luxury SUV & Sedan in Driveway',
      'Rooftop Pergola, Solar Array & Garden',
      'Full First-Person Walkthrough & Staircases',
    ],
  },
  {
    id: 'solaris',
    code: 'VMK-HOME-002',
    name: 'The Solaris Residence',
    subtitle: 'Contemporary Duplex & 2BHK Upper Suite',
    route: '/solaris',
    image: './showcase/solaris-preview.jpg',
    plot: '35′-5″ × 49′-9″ Plot',
    levels: 'Ground + First Floor + Roof',
    highlights: [
      'Sunlit Double-Height Dining & Sunroof',
      'Landscaped Side Garden & Portico Parking',
      'Wrap-around Balcony & Custom Interiors',
      'Interactive Dollhouse, Plan & Walk Mode',
    ],
  },
];

export const ShowcaseHome: React.FC = () => {
  return (
    <div className="min-h-screen w-full overflow-y-auto bg-[#0d1117] text-slate-100 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#0d1117]/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#f2b84b] text-[#0d1117] flex items-center justify-center font-black text-base shadow">
              V
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-white block leading-none">
                VMAKITEC ArchViz 3D
              </span>
              <span className="text-[11px] text-slate-400">
                VMAKITEC Services and Tech Solutions
              </span>
            </div>
          </div>

          <a
            href="https://archviz.vmakitec.tech"
            className="text-xs font-mono text-[#f2b84b] hover:underline"
          >
            archviz.vmakitec.tech
          </a>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-5 py-10 md:py-14">
        <div className="max-w-2xl mb-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#171e28] border border-slate-700 text-[#f2b84b] text-xs font-medium mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Interactive Real-Time WebGL Architecture</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white">
            Explore Luxury Architectural Projects in Real 3D Space
          </h1>
          <p className="mt-3 text-sm md:text-base text-slate-400 leading-relaxed">
            Select a property below to launch its full interactive 3D viewer with Exterior Orbit,
            Section Dollhouse, Orthographic Floor Plans, Sunlight Simulation, and First-Person
            Walkthrough.
          </p>
        </div>

        {/* Project Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PROJECTS.map((proj) => (
            <article
              key={proj.id}
              className="group bg-[#131922] border border-slate-800 hover:border-[#f2b84b]/70 rounded-2xl overflow-hidden shadow-2xl transition-all flex flex-col"
            >
              <div className="relative h-56 sm:h-64 bg-[#171e28] overflow-hidden">
                <img
                  src={proj.image}
                  alt={proj.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#131922] via-transparent to-transparent" />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#0d1117]/85 border border-slate-700 text-[11px] font-mono text-[#f2b84b]">
                  {proj.code}
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-white">{proj.name}</h2>
                  <p className="text-xs text-[#f2b84b] font-medium mt-0.5">{proj.subtitle}</p>

                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-300">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1a2230] border border-slate-700/70">
                      <Compass className="w-3.5 h-3.5 text-[#f2b84b]" />
                      {proj.plot}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1a2230] border border-slate-700/70">
                      <Layers className="w-3.5 h-3.5 text-[#f2b84b]" />
                      {proj.levels}
                    </span>
                  </div>

                  <ul className="mt-4 space-y-1.5 text-xs text-slate-400">
                    {proj.highlights.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#f2b84b] shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={proj.route}
                  className="w-full min-h-[46px] px-5 rounded-xl bg-[#f2b84b] hover:bg-[#f5c565] active:bg-[#d99b2c] text-[#0d1117] font-bold text-sm flex items-center justify-between transition-colors shadow-md"
                >
                  <span className="flex items-center gap-2">
                    <Box className="w-4 h-4" />
                    <span>Launch 3D Experience</span>
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </article>
          ))}
        </div>

        {/* Capabilities strip */}
        <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-slate-300">
          {[
            { icon: Box, label: 'Exterior & Dollhouse' },
            { icon: Layers, label: 'Multi-Floor Plans' },
            { icon: Footprints, label: '1st-Person Walkthrough' },
            { icon: Compass, label: 'Live Minimap & Sun' },
          ].map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.label}
                className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-[#131922] border border-slate-800/80"
              >
                <Icon className="w-4 h-4 text-[#f2b84b] shrink-0" />
                <span className="font-medium">{cap.label}</span>
              </div>
            );
          })}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-5 px-5 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} VMAKITEC Services and Tech Solutions · All 3D scenes rendered in real-time WebGL
      </footer>
    </div>
  );
};
