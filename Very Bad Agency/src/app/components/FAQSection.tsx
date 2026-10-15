import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Minus } from 'lucide-react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface FAQItem {
  question: string;
  answer: string;
}

const faqData: FAQItem[] = [
  {
    question: "What does Very Bad Agency actually do?",
    answer: "We build brands, websites, and digital systems that work.\nUX/UI design, web development, motion, and branding — stripped of noise, built for clarity, speed, and results.\n\nIf it doesn't move the user, we don't ship it."
  },
  {
    question: "Are you a branding agency or a web development agency?",
    answer: "Both — and we don't separate them.\nBrand without execution is decoration. Development without thinking is friction. We build the full system."
  },
  {
    question: "How fast can you build a landing page?",
    answer: "Fast enough to matter.\nWith clear input, we can design and launch landing pages in several days. In urgent situations, we can inject a functional page in minutes, then refine it properly.\n\nSpeed is not chaos. It's experience."
  },
  {
    question: "Can you handle urgent launches or last-minute situations?",
    answer: "Yes. That's the point.\nProduct launches, campaign drops, pivots, or deadlines that can't move — we're built for rapid response without breaking the system."
  },
  {
    question: "Is your work SEO optimized?",
    answer: "Yes — structurally, not cosmetically.\nWe build with search-friendly architecture, semantic hierarchy, fast performance, and content clarity. SEO is part of the foundation, not an add-on."
  },
  {
    question: "What makes Very Bad Agency different?",
    answer: "We don't chase trends.\nWe remove friction.\nIf users have to think, you already lost. We design so they don't."
  }
];

const FAQItem = ({ item, isOpen, onClick }: { item: FAQItem; isOpen: boolean; onClick: () => void }) => {
  return (
    <div className="border-b border-white/10">
      <button
        onClick={onClick}
        className="w-full py-6 md:py-8 flex items-start justify-between gap-6 text-left hover:bg-white/[0.02] transition-colors group"
        aria-expanded={isOpen}
      >
        <h3 className="text-xl md:text-2xl font-light flex-1 group-hover:text-white/90 transition-colors text-[18px]">
          {item.question}
        </h3>
        <div className="flex-shrink-0 mt-1 hidden md:block">
          {isOpen ? (
            <Minus className="w-5 h-5 text-white" />
          ) : (
            <Plus className="w-5 h-5 text-gray-500 group-hover:text-white transition-colors" />
          )}
        </div>
      </button>
      
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="pb-8 pr-12 md:pr-20">
              <p className="text-gray-400 leading-relaxed whitespace-pre-line text-base md:text-lg">
                {item.answer}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const FAQSection = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const handleToggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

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
    <section 
      id="faq" 
      className="min-h-screen flex items-center px-8 md:px-20 py-20 border-b border-white/10 relative z-10 bg-black snap-section"
    >
      <div className="w-full max-w-3xl mx-auto md:px-2">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-4"
        >
          <span className="font-mono text-xs text-gray-500 border border-gray-800 px-3 py-1 rounded-full">
            10 — FAQ
          </span>
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-4xl md:text-[48px] font-light leading-none uppercase tracking-tighter mb-8"
        >
          Questions <br />
          <span className="font-medium">Answered</span>
        </motion.h2>

        {/* Mobile: Horizontal Scrolling Cards */}
        <div className="md:hidden relative -mx-8">
          {/* Left Arrow */}
          <button
            onClick={() => scroll('left')}
            disabled={!canScrollLeft}
            className={`absolute left-4 top-1/2 -translate-y-1/2 z-10 size-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center transition-all duration-300 ${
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
            className={`absolute right-4 top-1/2 -translate-y-1/2 z-10 size-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center transition-all duration-300 ${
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
            className="flex gap-4 overflow-x-auto pb-4 px-8 snap-x snap-mandatory no-scrollbar"
            style={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              WebkitOverflowScrolling: 'touch'
            }}
          >
            {faqData.map((item, index) => (
              <div key={index} className="flex-shrink-0 snap-center">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.05 }}
                  viewport={{ once: true, margin: "-100px" }}
                  className="w-[280px] border border-white/10 rounded-lg p-6 bg-white/[0.02]"
                >
                  <h3 className="text-lg font-light mb-4 text-white">
                    {item.question}
                  </h3>
                  <p className="text-gray-400 leading-relaxed whitespace-pre-line text-sm">
                    {item.answer}
                  </p>
                </motion.div>
              </div>
            ))}
          </div>
        </div>

        {/* Desktop: Accordion */}
        <div className="hidden md:block space-y-0">
          {faqData.map((item, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.05 }}
              viewport={{ once: true, margin: "-100px" }}
            >
              <FAQItem
                item={item}
                isOpen={openIndex === index}
                onClick={() => handleToggle(index)}
              />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};