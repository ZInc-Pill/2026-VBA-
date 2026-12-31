import React, { useRef, useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { fetchWorksData, type WorkProject } from '../../utils/fetchWorksData';

export const HorizontalWorks = () => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [projects, setProjects] = useState<WorkProject[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch works data on mount
  useEffect(() => {
    const loadWorks = async () => {
      setLoading(true);
      const data = await fetchWorksData();
      setProjects(data.slice(0, 3)); // Limit to 3 for home page
      setLoading(false);
    };
    loadWorks();
  }, []);

  // Update arrow visibility based on scroll position
  const updateScrollButtons = () => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
    }
  };

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (container) {
      container.addEventListener('scroll', updateScrollButtons);
      updateScrollButtons();
      return () => container.removeEventListener('scroll', updateScrollButtons);
    }
  }, []);

  // Scroll function
  const scroll = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const scrollAmount = window.innerWidth * 0.6; // Scroll about 60% of viewport width
      const newScrollLeft = direction === 'left'
        ? scrollContainerRef.current.scrollLeft - scrollAmount
        : scrollContainerRef.current.scrollLeft + scrollAmount;
      
      scrollContainerRef.current.scrollTo({
        left: newScrollLeft,
        behavior: 'smooth'
      });
    }
  };

  return (
    <section id="works" className="min-h-screen flex flex-col justify-center border-b border-white/10 snap-section py-20 relative z-10 bg-black overflow-visible">
      
        <div className="w-full relative px-8 md:px-20">
            {/* Section Header */}
            <div className="flex justify-between items-end mb-16">
                <motion.div
                    initial={{ opacity: 0, x: -30 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6 }}
                >
                    <span className="font-mono text-xs text-gray-500 border border-gray-800 px-3 py-1 rounded-full bg-black/50 backdrop-blur-md">08 — SELECTED WORKS</span>
                </motion.div>
                
                <Link
                    to="/works"
                    className="hidden md:flex items-center gap-2 font-mono text-xs uppercase hover:gap-4 transition-all"
                >
                    View All <ArrowRight size={14} />
                </Link>
            </div>

            {/* Carousel Container */}
            <div className="relative -mx-8 md:-mx-20">
                {/* Left Arrow */}
                <button
                    onClick={() => scroll('left')}
                    disabled={!canScrollLeft}
                    className={`absolute left-4 md:left-10 top-1/2 -translate-y-1/2 z-10 size-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center transition-all duration-300 ${
                    canScrollLeft 
                        ? 'opacity-100 hover:bg-white/20 hover:scale-110' 
                        : 'opacity-0 pointer-events-none'
                    }`}
                    aria-label="Scroll left"
                >
                    <ChevronLeft className="w-6 h-6 text-white" />
                </button>

                {/* Right Arrow */}
                <button
                    onClick={() => scroll('right')}
                    disabled={!canScrollRight}
                    className={`absolute right-4 md:right-10 top-1/2 -translate-y-1/2 z-10 size-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center transition-all duration-300 ${
                    canScrollRight 
                        ? 'opacity-100 hover:bg-white/20 hover:scale-110' 
                        : 'opacity-0 pointer-events-none'
                    }`}
                    aria-label="Scroll right"
                >
                    <ChevronRight className="w-6 h-6 text-white" />
                </button>

                {/* Horizontal Track */}
                <div
                    ref={scrollContainerRef}
                    className="flex gap-12 md:gap-24 overflow-x-auto pb-8 px-8 md:px-20 snap-x snap-mandatory no-scrollbar items-center"
                    style={{
                        scrollbarWidth: 'none',
                        msOverflowStyle: 'none',
                        WebkitOverflowScrolling: 'touch'
                    }}
                >
                    {loading ? (
                        <div className="flex items-center justify-center w-full h-[60vh]">
                            <div className="flex flex-col items-center gap-4">
                                <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                <span className="font-mono text-xs text-gray-400">LOADING WORKS...</span>
                            </div>
                        </div>
                    ) : projects.map((project, index) => (
                        <div
                            key={`${project.project_name}-${project.website_url}-${index}`}
                            className="group cursor-pointer shrink-0 snap-center"
                        >
                            <a
                                href={project.website_url || undefined}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block w-fit max-w-[672px]"
                            >
                                <div className="aspect-[7/9] h-[60vh] md:h-[65vh] lg:h-[70vh] max-h-[860px] w-auto bg-gray-900 mb-6 overflow-hidden relative">
                                    <div className="absolute inset-0 bg-gray-800 transition-transform duration-700 group-hover:scale-105">
                                        <img
                                            src={project.image_url || undefined}
                                            alt={`${project.project_name} - ${project.category} Project by Very Bad Agency`}
                                            className="w-full h-full object-cover opacity-80"
                                        />
                                    </div>
                                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                        <span className="font-mono text-lg tracking-widest uppercase border border-white/20 bg-black/50 backdrop-blur-md px-6 py-3">View Case</span>
                                    </div>
                                </div>
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h3 className="text-3xl font-medium mb-2 group-hover:text-gray-300 transition-colors">
                                            {project.project_name}
                                        </h3>
                                        <p className="font-mono text-sm text-gray-500">{project.category}</p>
                                    </div>
                                </div>
                            </a>
                        </div>
                    ))}

                    {/* "More" Card to encourage scrolling to the end */}
                    {!loading && (
                        <Link
                            to="/works"
                            className="w-[80vw] md:w-[30vw] flex items-center justify-center border-l border-white/10 h-[40vh] shrink-0 snap-center group"
                        >
                            <div className="text-center">
                                <p className="font-mono text-sm text-gray-500 mb-4">See All Projects</p>
                                <div className="w-16 h-16 rounded-full border border-white/20 flex items-center justify-center mx-auto group-hover:bg-white group-hover:text-black transition-colors cursor-pointer">
                                    <ArrowRight size={24} />
                                </div>
                            </div>
                        </Link>
                    )}
                </div>
            </div>
      </div>
    </section>
  );
};