"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight, CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";
import ProjectShowcase3D from "./ProjectShowcase3D";
import { featuredProjects } from "../data/projects";

const projectFilters = [
  { id: "all", label: "All Work" },
  { id: "ecommerce", label: "eCommerce" },
  { id: "platforms", label: "Platforms & Apps" },
] as const;

type FilterId = (typeof projectFilters)[number]["id"];

export default function FeaturedProjects() {
  const [activeFilter, setActiveFilter] = useState<FilterId>("all");
  const [activeIndex, setActiveIndex] = useState(0);

  const visibleProjects = featuredProjects.filter((proj) => {
    if (activeFilter === "all") return true;
    const isEcommerce = proj.category.toLowerCase().includes("ecommerce");
    return activeFilter === "ecommerce" ? isEcommerce : !isEcommerce;
  });

  const safeIndex = Math.min(activeIndex, Math.max(0, visibleProjects.length - 1));
  const activeProject = visibleProjects[safeIndex] ?? featuredProjects[0];
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      const activeChild = containerRef.current.children[safeIndex] as HTMLElement;
      if (activeChild) {
        const container = containerRef.current;
        const containerWidth = container.clientWidth;
        const childWidth = activeChild.clientWidth;
        const childLeft = activeChild.offsetLeft;
        
        // Calculate the ideal scroll position to center the active child
        let targetScrollLeft = childLeft - (containerWidth / 2) + (childWidth / 2);
        
        // Clamp targetScrollLeft to be between 0 and the max scroll width to prevent negative values or scrolling past the end
        const maxScrollLeft = container.scrollWidth - containerWidth;
        targetScrollLeft = Math.max(0, Math.min(maxScrollLeft, targetScrollLeft));
        
        container.scrollTo({
          left: targetScrollLeft,
          behavior: "smooth",
        });
      }
    }
  }, [safeIndex]);

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % visibleProjects.length);
  };

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + visibleProjects.length) % visibleProjects.length);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      handleNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      handlePrev();
    }
  };

  return (
    <section
      id="projects"
      tabIndex={-1}
      onKeyDown={handleKeyDown}
      className="relative min-h-screen py-14 sm:py-16 flex items-center justify-center bg-bg-primary overflow-hidden focus:outline-none"
    >
      {/* Background spotlights */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 -right-1/4 w-[300px] sm:w-[600px] h-[300px] sm:h-[600px] rounded-full bg-cyan-500/5 blur-[130px]" />
        <div className="absolute bottom-1/4 -left-1/4 w-[300px] sm:w-[600px] h-[300px] sm:h-[600px] rounded-full bg-purple-500/5 blur-[130px]" />
      </div>

      {/* Huge Background Mask Text */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
        <h2 className="absolute -left-10 top-10 text-[100px] sm:text-[180px] lg:text-[250px] font-black text-text-mask tracking-widest leading-none">
          PORTFOLIO
        </h2>
      </div>

      {/* Section Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 relative z-10 w-full min-w-0 flex flex-col justify-center">
        
        {/* Header Block + Category Filters */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4 sm:mb-5"
        >
          <div className="text-center sm:text-left">
            <span className="text-cyan-600 dark:text-cyan-400 font-bold uppercase tracking-[4px] text-xs sm:text-sm">
              Featured Projects
            </span>
            <h2 className="mt-1.5 text-4xl sm:text-5xl font-black leading-none uppercase tracking-tight">
              Selected Work
            </h2>
          </div>

          <div className="flex items-center justify-center sm:justify-end gap-2 flex-wrap" role="tablist" aria-label="Filter projects by category">
            {projectFilters.map((filter) => {
              const isSelected = activeFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    setActiveFilter(filter.id);
                    setActiveIndex(0);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer focus-ring ${
                    isSelected
                      ? "bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border border-cyan-500/35"
                      : "border border-surface-border bg-surface/20 text-text-muted hover:text-slate-900 dark:hover:text-white hover:bg-surface/50"
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* ============================================================
           UPPER SECTION: Active Project Detailed Showcase (Compact for single-view)
           ============================================================ */}
        <motion.div
          initial={{ opacity: 0, y: 36, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center justify-center w-full min-w-0"
        >
          <div className="w-full min-w-0 overflow-hidden glass-panel rounded-[28px] p-4 sm:p-6 lg:p-7 border border-surface-border glowing-border-parent relative">
            <div className="glowing-border-glow" />
            
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center w-full min-w-0">
              
              {/* Details grid column */}
              <div className="lg:col-span-5 flex flex-col justify-center min-w-0">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeProject.id}
                    initial={{ opacity: 0, x: -15 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 15 }}
                    transition={{ duration: 0.3, ease: "easeOut" }}
                  >
                    <span className="text-cyan-600 dark:text-cyan-400 text-xs sm:text-sm font-bold uppercase tracking-widest">
                      {activeProject.category}
                    </span>
                    <h3 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white uppercase mt-1 tracking-tight">
                      {activeProject.title}
                    </h3>
                    <p className="text-text-secondary mt-4 text-sm sm:text-base leading-relaxed">
                      {activeProject.description}
                    </p>

                    {/* Highlights Bullet List */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-5">
                      {activeProject.highlights.map((item) => (
                        <div
                          key={item}
                          className="flex items-center gap-2 p-2.5 rounded-xl bg-surface/30 border border-surface-border/50 text-text-secondary text-xs font-semibold min-w-0"
                        >
                          <CheckCircle2 className="text-cyan-600 dark:text-cyan-400 shrink-0" size={12} />
                          <span className="truncate">{item}</span>
                        </div>
                      ))}
                    </div>

                    {/* Technologies pills */}
                    <div className="flex flex-wrap gap-1.5 mt-5">
                      {activeProject.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="px-2.5 py-1 rounded-md border border-cyan-500/20 bg-cyan-500/5 text-cyan-600 dark:text-cyan-300 text-[10px] sm:text-xs font-bold"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>

                    {/* CTA Buttons */}
                    <div className="flex flex-wrap items-center gap-3 mt-6">
                      <a
                        href={activeProject.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        suppressHydrationWarning
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg border border-surface-border bg-surface/30 hover:bg-surface/60 text-slate-900 dark:text-white font-bold text-xs sm:text-sm transition-all duration-300 hover:border-cyan-500/50 hover:text-cyan-600 dark:hover:text-cyan-400 hover:-translate-y-0.5"
                      >
                        <span>Live Demo</span>
                        <ArrowUpRight size={15} />
                      </a>
                      <span className="text-xs font-mono font-semibold text-text-tertiary">
                        {String(safeIndex + 1).padStart(2, "0")} / {String(visibleProjects.length).padStart(2, "0")}
                      </span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Large Showcase Mockup Column (Dynamic 3D Holographic Projector) */}
              <div className="lg:col-span-7 relative flex items-center justify-center h-full min-h-[260px] sm:min-h-[320px] md:min-h-[360px] lg:min-h-[390px] w-full min-w-0 overflow-hidden">
                <ProjectShowcase3D imageUrl={activeProject.image.src} title={activeProject.title} />
              </div>
            </div>
          </div>
        </motion.div>

        {/* ============================================================
           LOWER SECTION: Horizontal Ribbon Project Switcher
           ============================================================ */}
        <div className="mt-4 sm:mt-5 flex flex-col gap-3 w-full min-w-0">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-text-tertiary px-2">
            <span>NAVIGATE SHOWCASE</span>
            <div className="flex gap-2.5">
              <button
                onClick={handlePrev}
                suppressHydrationWarning
                className="p-1.5 rounded-full border border-surface-border bg-surface/30 hover:bg-surface/85 hover:text-cyan-500 dark:hover:text-cyan-400 text-slate-900 dark:text-white transition-colors"
                aria-label="Previous project"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                onClick={handleNext}
                suppressHydrationWarning
                className="p-1.5 rounded-full border border-surface-border bg-surface/30 hover:bg-surface/85 hover:text-cyan-500 dark:hover:text-cyan-400 text-slate-900 dark:text-white transition-colors"
                aria-label="Next project"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          {/* Horizontal scrollbar carousel track (staggered bubble-pop) */}
          <motion.div
            ref={containerRef}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={{
              hidden: {},
              visible: {
                transition: {
                  staggerChildren: 0.08,
                },
              },
            }}
            className="relative flex gap-4 overflow-x-auto pt-3 pb-4 px-1 scrollbar-none snap-x snap-mandatory w-full max-w-full min-w-0"
          >
            {visibleProjects.map((project, idx) => {
              const isActive = idx === safeIndex;
              return (
                <motion.button
                  key={project.id}
                  variants={{
                    hidden: { opacity: 0, scale: 0.72, y: 18 },
                    visible: {
                      opacity: 1,
                      scale: 1,
                      y: 0,
                      transition: {
                        type: "spring",
                        stiffness: 320,
                        damping: 20,
                        mass: 0.7,
                      },
                    },
                  }}
                  onClick={() => setActiveIndex(idx)}
                  suppressHydrationWarning
                  className={`group flex-shrink-0 snap-start w-[240px] sm:w-[270px] md:w-[295px] flex flex-col gap-2.5 p-2.5 sm:p-3 rounded-2xl border text-left transition-[colors,box-shadow,background-color,border-color] duration-300 relative cursor-pointer overflow-hidden ${
                    isActive 
                      ? "border-cyan-500/50 bg-cyan-500/5 text-cyan-600 dark:text-cyan-400 shadow-[0_0_18px_rgba(6,182,212,0.16)]" 
                      : "border-surface-border bg-surface/15 hover:bg-surface/40 text-text-muted hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {/* Top Full-Width Preview Image */}
                  <div className="relative w-full aspect-[16/9] rounded-xl overflow-hidden bg-black/50 border border-surface-border/60 shrink-0">
                    <Image
                      src={project.image}
                      alt={project.title}
                      fill
                      className={`object-cover transition-all duration-500 group-hover:scale-105 ${
                        isActive ? "opacity-100" : "opacity-75 group-hover:opacity-95"
                      }`}
                      sizes="300px"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                    <span
                      className={`absolute top-2 left-2 px-2 py-0.5 rounded-md text-[9px] uppercase font-bold tracking-widest backdrop-blur-md border ${
                        isActive
                          ? "bg-cyan-500/20 border-cyan-400/40 text-cyan-200"
                          : "bg-black/55 border-white/10 text-zinc-300"
                      }`}
                    >
                      {project.id} {"//"} {project.category.split(" ")[0]}
                    </span>
                  </div>

                  {/* Card Footer Content */}
                  <div className="min-w-0 w-full px-0.5">
                    <span className="block text-xs sm:text-sm font-black uppercase tracking-wide truncate text-slate-900 dark:text-white">
                      {project.title}
                    </span>
                    <span className="block text-[11px] text-text-muted truncate mt-0.5">
                      {project.description}
                    </span>
                    <div className="flex items-center gap-1.5 mt-2">
                      {project.technologies.slice(0, 2).map((tech) => (
                        <span
                          key={tech}
                          className="text-[9px] px-2 py-0.5 rounded-md bg-surface/60 border border-surface-border/60 text-text-secondary font-semibold truncate"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </motion.div>
        </div>

      </div>
    </section>
  );
}