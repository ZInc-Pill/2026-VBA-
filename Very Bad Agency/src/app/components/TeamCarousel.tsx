import React, { useRef, useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import imgShota from "figma:asset/c62a454a6ba9aea2f5cdb54660306169d552dfd5.png";
import imgTengizi from "figma:asset/5cd5424f1d9b2f7a6bb299f9315b4d20881b6c9a.png";
import imgTeona from "figma:asset/cd41d10aae69d7be52338f38547a7128850a49b9.png";
import imgMariamTozashvili from "figma:asset/e858915c6f1caee5766fe2ccc0b6b73586116537.png";
import imgMariamGogilashvili from "figma:asset/718d974c6efbe9802e877a81070e0a8f2006d092.png";
import imgDavit from "figma:asset/c8ee4769026c9c9a8a9d5b9f429998d267d3773d.png";
import imgNatia from "figma:asset/fd117a606dfa82f6b67df3b0ef2961e9b204e04a.png";
import imgMariamAbramia from "figma:asset/c370d48ac2d2e3b640873959bea3896719a69852.png";

// Team member data
const team = [
  {
    id: 2,
    name: "Shota Datashvili",
    role: "Founder, 3D & Motion designer",
    quote: "Movement brings life to the static world.",
    action: "View Profile",
    image: imgShota
  },
  {
    id: 1,
    name: "Tengizi Khunashvili",
    role: "UX UI Designer",
    quote: "Simplicity is the ultimate sophistication in design.",
    action: "View Profile",
    image: imgTengizi
  },
  {
    id: 3,
    name: "Mariam Gogilashvili",
    role: "Brand & Graphic Designer",
    quote: "A brand is a voice, not just a logo.",
    action: "View Profile",
    image: imgMariamGogilashvili
  },
  {
    id: 5,
    name: "Davit Mamulashvili",
    role: "Full stack Developer",
    quote: "Building the bridge between design and function.",
    action: "View Profile",
    image: imgDavit
  },
  {
    id: 6,
    name: "Natia Kerdzaia",
    role: "Frontend Developer",
    quote: "Pixel perfection is not a goal, it's a standard.",
    action: "View Profile",
    image: imgNatia
  },
  {
    id: 7,
    name: "Teona Zhizhiashvili",
    role: "Cyber security Specialist",
    quote: "Security is the foundation of digital trust.",
    action: "View Profile",
    image: imgTeona
  },
  {
    id: 8,
    name: "Mariam Abramia",
    role: "Junior Motion Designer",
    quote: "Animating the future, one frame at a time.",
    action: "View Profile",
    image: imgMariamAbramia
  },
  {
    id: 9,
    name: "Mariam Tozashvili",
    role: "Junior UX/UI Designer",
    quote: "Empathy is the key to great user experience.",
    action: "View Profile",
    image: imgMariamTozashvili
  }
];

export const TeamCarousel = () => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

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
      const scrollAmount = 300;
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
    <section id="team" className="min-h-screen flex items-center px-8 md:px-20 py-20 border-b border-white/10 relative z-10 bg-black snap-section overflow-visible">
      <div className="w-full">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-12"
        >
          <span className="font-mono text-xs text-gray-500 border border-gray-800 px-3 py-1 rounded-full">
            09 — THE TEAM
          </span>
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-4xl md:text-[48px] font-light leading-none uppercase tracking-tighter mb-16"
        >
          The Minds <br />
          <span className="font-medium">Behind the Magic</span>
        </motion.h2>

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

          {/* Scrollable Content */}
          <div
            ref={scrollContainerRef}
            className="flex gap-6 md:gap-12 overflow-x-auto pb-8 px-8 md:px-20 snap-x snap-mandatory no-scrollbar"
            style={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              WebkitOverflowScrolling: 'touch'
            }}
          >
            {team.map((member) => (
              <div key={member.id} className="flex-shrink-0 snap-center">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6 }}
                  className="w-[260px] md:w-[320px] group cursor-pointer"
                >
                  <div className="h-[350px] md:h-[400px] bg-gray-900 mb-4 overflow-hidden relative grayscale hover:grayscale-0 transition-all duration-700">
                    <img
                      src={member.image}
                      alt={`${member.name} - ${member.role} at Very Bad Agency`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end p-6">
                       <p className="font-mono text-xs text-white">"{member.quote}"</p>
                    </div>
                  </div>
                  
                  <h3 className="text-2xl font-light mb-1">{member.name}</h3>
                  <p className="font-mono text-xs text-gray-500 uppercase tracking-widest">{member.role}</p>
                </motion.div>
              </div>
            ))}
          </div>

        </div>
      </div>
    </section>
  );
};