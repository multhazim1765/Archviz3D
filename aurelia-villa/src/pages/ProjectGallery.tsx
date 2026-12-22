import React from 'react';
import { ArrowRight, Box, Compass, Film, Footprints, Layers, Mail, Sparkles } from 'lucide-react';
import { PROJECT_REGISTRY } from '../projects/projectRegistry';

export const ProjectGallery: React.FC = () => {
  return (
    <div className="min-h-screen w-full overflow-y-auto bg-[#0d1117] text-slate-100 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#0d1117]/92 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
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

          <div className="flex items-center gap-3">
            <a
              href="https://archviz.vmakitec.tech"
              className="hidden sm:inline text-xs font-mono text-[#f2b84b] hover:underline"
            >
              archviz.vmakitec.tech
            </a>
            <a
              href="mailto:contact@vmakitec.tech?subject=VMAKITEC%20ArchViz%203D%20Inquiry"
              className="px-3.5 py-2 rounded-lg bg-[#171e28] hover:bg-[#1f2937] border border-slate-700 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-[#f2b84b]" />
              <span>Contact VMAKITEC</span>
            </a>
          </div>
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
            VMAKITEC Architectural Visualization Portfolio
          </h1>
          <p className="mt-3 text-sm md:text-base text-slate-400 leading-relaxed">
            Explore our residential and institutional 3D architectural projects in real-time WebGL
            with Exterior Orbit, Section Dollhouse, Orthographic Plans, First-Person Walkthrough,
            and Guided Cinematic Tours.
          </p>
        </div>

        {/* Project Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {PROJECT_REGISTRY.map((proj) => (
            <article
              key={proj.id}
              className="group bg-[#131922] border border-slate-800 hover:border-[#f2b84b]/70 rounded-2xl overflow-hidden shadow-2xl transition-all flex flex-col"
            >
              <div className="relative h-56 sm:h-64 bg-[#171e28] overflow-hidden">
                <img
                  src={proj.thumbnail}
                  alt={proj.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#131922] via-transparent to-transparent" />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#0d1117]/90 border border-slate-700 text-[11px] font-mono text-[#f2b84b]">
                  {proj.id}
                </span>
                <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#0d1117]/90 border border-slate-700 text-[11px] font-medium text-slate-200">
                  {proj.category}
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-white">{proj.name}</h2>
                  <p className="text-xs text-[#f2b84b] font-medium mt-0.5">{proj.subtitle}</p>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">{proj.description}</p>

                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-300">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1a2230] border border-slate-700/70">
                      <Compass className="w-3.5 h-3.5 text-[#f2b84b]" />
                      {proj.plotSummary}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1a2230] border border-slate-700/70">
                      <Layers className="w-3.5 h-3.5 text-[#f2b84b]" />
                      {proj.levelsSummary}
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
                    <span>Explore 3D Project</span>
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
            { icon: Layers, label: 'Orthographic Plans' },
            { icon: Footprints, label: '1st-Person Walkthrough' },
            { icon: Film, label: 'Guided Cinematic Tour' },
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
        © {new Date().getFullYear()} VMAKITEC Services and Tech Solutions ·{' '}
        <a href="https://vmakitec.tech" className="text-slate-400 hover:text-[#f2b84b]">
          vmakitec.tech
        </a>
      </footer>
    </div>
  );
};
