import React, { useRef, useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import svgPaths from "../imports/svg-bartm6l2zm";
import imgImage7 from "figma:asset/9ac8d01abacd0d27ef0ad09f72dedd737d98a16c.png";
import imgImage1 from "figma:asset/711e61d44e932338af167edd8c4d9669879ab4ef.png";
import imgImage6 from "figma:asset/5520c59de3f00490b45ea571ee3acc3ecc3d7b82.png";
import ServiceTilesWrappers from "../imports/ServiceTilesWrappers";
import ServiceTilesWrappersMobile from "../imports/ServiceTilesWrappers-mobile";

// Service card data
const services = [
  {
    id: 1,
    title: "UXstassy",
    category: "[UX/UI Design]",
    description: "If users hesitate, you lose. We design UX/UI that removes friction and drives action.",
    action: "Start Interface Anxiety Treatment",
    image: imgImage7,
    imageStyle: "absolute inset-0 max-w-none object-50%-50% object-cover pointer-events-none size-full"
  },
  {
    id: 2,
    title: "BrandDose",
    category: "[Brand Design]",
    description: "If you blend in, you’re invisible. We build brands people recognize and remember.",
    action: "Start Trust Deficiency Treatment",
    image: imgImage1,
    imageStyle: "absolute left-[-14.87%] max-w-none size-[129.74%] top-[-15.18%]"
  },
  {
    id: 3,
    title: "MotionMolly",
    category: "[Motion Design]",
    description: "Attention is everything. We use motion to explain faster and hold focus.",
    action: "Start Attention Deficit Design Treatment",
    image: imgImage6,
    imageStyle: "absolute inset-0 max-w-none object-50%-50% object-cover pointer-events-none size-full"
  },
  {
    id: 4,
    title: "3Drelanine",
    category: "[3D Design]",
    description: "Flat visuals don’t win. We add depth that creates impact.",
    action: "Start Dimensional Deficiency Treatment",
    image: imgImage1,
    imageStyle: "absolute left-[-14.87%] max-w-none size-[129.74%] top-[-15.18%]"
  },
  {
    id: 5,
    title: "Webdevelopment",
    category: "Brand Design",
    description: "Built with Webflow, Framer, or custom code — fast, stable, and made to scale.",
    action: "Start Performance Degeneration Treatment",
    image: imgImage1,
    imageStyle: "absolute left-[-14.87%] max-w-none size-[129.74%] top-[-15.18%]"
  }
];

// Icon Component
const Icon = () => (
  <div className="absolute left-[8px] size-[15px] top-[8.75px]">
    <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 15 15">
      <g>
        <path d="M3.125 7.5H11.875" stroke="white" strokeLinecap="round" strokeLinejoin="round" />
        <path d={svgPaths.pb698300} stroke="white" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  </div>
);

// Service Card Component
const ServiceCard = ({ service }: { service: typeof services[0] }) => {
  return (
    <div className="flex-shrink-0 snap-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="flex flex-col gap-[16px] items-center justify-center p-[8px] relative rounded-[13px] w-[262px] h-[450px]"
      >
        <div aria-hidden="true" className="absolute border border-[#585858] border-solid inset-[-1px] pointer-events-none rounded-[14px]" />
        
        {/* Image */}
        <div className="relative shrink-0 size-[170px] overflow-hidden rounded-lg">
          <img
            src={service.image}
            alt={service.title}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Content */}
        <div className="flex flex-col grow items-center justify-between w-full h-full">
          
          {/* Text Section */}
          <div className="flex flex-col items-start w-full">
             <div className="flex flex-col gap-[5px] items-start w-full">
                <div className="flex flex-col font-light items-start justify-center text-nowrap text-white">
                   <h3 className="font-['Albert_Sans',sans-serif] font-light text-[24px] leading-[32px] whitespace-nowrap">
                     {service.title}
                   </h3>
                   <span className="font-['Inconsolata',monospace] font-light text-[16px] leading-[32px] whitespace-nowrap">
                     {service.category}
                   </span>
                </div>
                
                <div className="font-['Inconsolata',monospace] text-[#6a7282] text-[16px] tracking-[1.2px] leading-[1.2] whitespace-normal">
                   <p>{service.description}</p>
                </div>
             </div>
          </div>

          {/* Action Button */}
          <div className="flex items-center w-full justify-between mt-4 group cursor-pointer">
             <span className="font-['Inconsolata',monospace] text-[16px] text-white leading-[20px] group-hover:text-gray-300 transition-colors text-left">
               {service.action}
             </span>
             <div className="relative rounded-full shrink-0 size-[32px] border border-black group-hover:bg-white/10 transition-colors">
               <div aria-hidden="true" className="absolute border border-black border-solid inset-0 pointer-events-none rounded-full" />
               <Icon />
             </div>
          </div>

        </div>
      </motion.div>
    </div>
  );
};

export const ServicesCarousel = () => {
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
    <section id="services-all" className="min-h-screen flex items-center px-8 md:px-20 py-20 border-b border-white/10 relative z-10 bg-black snap-section overflow-visible">
      <div className="w-full">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-12"
        >
          <span className="font-mono text-xs text-gray-500 border border-gray-800 px-3 py-1 rounded-full">
            ALL SERVICES
          </span>
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-4xl md:text-[48px] font-light leading-none uppercase tracking-tighter mb-16"
        >
          Full Spectrum <br />
          <span className="font-medium">Design Solutions</span>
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
            className="overflow-x-auto pb-8 px-8 md:px-20 snap-x snap-mandatory no-scrollbar"
            style={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              WebkitOverflowScrolling: 'touch'
            }}
          >
            {/* Mobile: Vertical tiles */}
            <div className="md:hidden">
              <ServiceTilesWrappersMobile />
            </div>
            {/* Desktop: Horizontal tiles */}
            <div className="hidden md:block">
              <ServiceTilesWrappers />
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};