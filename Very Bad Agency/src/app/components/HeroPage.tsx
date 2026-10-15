import React, { useState, useEffect, useRef } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import { ArrowRight, Github, Twitter, Instagram } from 'lucide-react';

// Font Injection
const FontStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Albert+Sans:ital,wght@0,100..900;1,100..900&family=Inconsolata:wght@200..900&display=swap');
    
    body {
      background-color: #000000;
      color: #ffffff;
      font-family: 'Albert Sans', sans-serif;
    }
    
    .font-mono {
      font-family: 'Inconsolata', monospace;
    }
    
    /* Hide scrollbar for cleaner look */
    ::-webkit-scrollbar {
      width: 8px;
    }
    ::-webkit-scrollbar-track {
      background: #000;
    }
    ::-webkit-scrollbar-thumb {
      background: #333;
      border-radius: 4px;
    }
    ::-webkit-scrollbar-thumb:hover {
      background: #555;
    }
    
    /* Hide scrollbar for mobile nav */
    .no-scrollbar::-webkit-scrollbar {
      display: none;
    }
    .no-scrollbar {
      -ms-overflow-style: none;
      scrollbar-width: none;
    }
  `}</style>
);

import { HorizontalWorks } from './HorizontalWorks';

const sections = [
  { id: 'hero', label: '01 START' },
  { id: 'about', label: '02 VISION' },
  { id: 'works', label: '03 WORKS' },
  { id: 'contact', label: '04 CONNECT' },
];

const HeroPage = () => {
  const [activeSection, setActiveSection] = useState('hero');
  const mobileNavRef = useRef<HTMLDivElement>(null);

  // Scroll spy logic with IntersectionObserver
  useEffect(() => {
    const observerOptions = {
      root: null,
      rootMargin: '-45% 0px -45% 0px', // Trigger when section is in the middle 10% of screen
      threshold: 0
    };

    const observerCallback = (entries: IntersectionObserverEntry[]) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveSection(entry.target.id);
        }
      });
    };

    const observer = new IntersectionObserver(observerCallback, observerOptions);

    sections.forEach((section) => {
      const element = document.getElementById(section.id);
      if (element) observer.observe(element);
    });

    return () => observer.disconnect();
  }, []);

  // Auto-scroll mobile nav to active item
  useEffect(() => {
    if (mobileNavRef.current) {
      const activeBtn = mobileNavRef.current.querySelector(`[data-id="${activeSection}"]`);
      if (activeBtn) {
        activeBtn.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
          inline: 'center'
        });
      }
    }
  }, [activeSection]);

  const scrollTo = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-black text-white relative">
      <FontStyles />
      
      {/* Horizontal Menu (Top Left) */}
      <nav className="fixed top-0 left-0 w-full p-8 z-50 flex justify-between items-center mix-blend-difference">
        <div className="flex gap-8 font-mono text-sm tracking-widest uppercase">
          <button onClick={() => scrollTo('hero')} className="hover:text-gray-400 transition-colors">Index</button>
          <button onClick={() => scrollTo('works')} className="hover:text-gray-400 transition-colors">Projects</button>
          <button onClick={() => scrollTo('contact')} className="hover:text-gray-400 transition-colors">Contact</button>
        </div>
        
        <div className="hidden md:flex gap-6">
           <Twitter className="w-5 h-5 opacity-50 hover:opacity-100 transition-opacity cursor-pointer" />
           <Github className="w-5 h-5 opacity-50 hover:opacity-100 transition-opacity cursor-pointer" />
           <Instagram className="w-5 h-5 opacity-50 hover:opacity-100 transition-opacity cursor-pointer" />
        </div>
      </nav>

      {/* Left Side Scroll Indicator (Desktop) */}
      <div className="fixed left-8 top-1/2 -translate-y-1/2 z-40 hidden md:flex flex-col gap-6">
        {sections.map((section) => (
          <button
            key={section.id}
            onClick={() => scrollTo(section.id)}
            className={`text-left font-mono text-xs tracking-widest transition-all duration-300 ${
              activeSection === section.id 
                ? 'font-bold text-white scale-110 origin-left' 
                : 'font-normal text-gray-600 hover:text-gray-400'
            }`}
          >
            {section.label}
          </button>
        ))}
      </div>

      {/* Bottom Scroll Indicator (Mobile) */}
      <div className="fixed bottom-0 left-0 w-full z-50 md:hidden bg-black/80 backdrop-blur-md border-t border-white/10">
        <div ref={mobileNavRef} className="flex overflow-x-auto px-6 py-4 gap-8 no-scrollbar items-center whitespace-nowrap mask-linear-fade">
          {sections.map((section) => (
            <button
              key={section.id}
              data-id={section.id}
              onClick={() => scrollTo(section.id)}
              className={`font-mono text-xs tracking-widest transition-all duration-300 ${
                activeSection === section.id 
                  ? 'font-bold text-white' 
                  : 'font-normal text-gray-500'
              }`}
            >
              {section.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <main className="pl-0 md:pl-32 pb-24 md:pb-0"> {/* Offset for sidebar/bottom bar */}
        
        {/* SECTION 1: HERO */}
        <section id="hero" className="min-h-screen flex flex-col justify-center px-8 md:px-20 relative border-b border-white/10">
            {/* Abstract background element */}
            <div className="absolute right-0 top-0 w-1/2 h-full opacity-20 pointer-events-none mix-blend-screen">
                <div className="w-full h-full bg-gradient-to-b from-gray-800 via-black to-black blur-3xl" />
                <img 
                    src="https://images.unsplash.com/photo-1762258344624-52d8c3b74c66?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMGJsYWNrJTIwbWluaW1hbGlzdCUyMHRleHR1cmV8ZW58MXx8fHwxNzYzNzA4MDQ1fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral" 
                    alt="" 
                    className="w-full h-full object-cover opacity-30 grayscale"
                />
            </div>

            <div className="relative z-10 max-w-4xl">
                <motion.h1 
                    initial={{ opacity: 0, y: 50 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="text-6xl md:text-9xl font-light leading-[0.9] tracking-tight mb-8"
                >
                    PURE <br />
                    <span className="font-medium">DIGITAL</span> <br />
                    <span className="italic font-thin opacity-50">FORM</span>
                </motion.h1>
                
                <motion.div 
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    transition={{ delay: 0.4, duration: 0.8 }}
                    className="flex items-center gap-4 pl-2"
                >
                    <div className="h-[1px] w-12 bg-white/50"></div>
                    <p className="font-mono text-sm text-gray-400 uppercase tracking-widest">
                        EST. 2024 — Design System
                    </p>
                </motion.div>
            </div>
        </section>

        {/* SECTION 2: VISION */}
        <section id="about" className="min-h-screen flex items-center px-8 md:px-20 border-b border-white/10 relative">
            <div className="max-w-3xl">
                <motion.div
                    initial={{ opacity: 0, x: -30 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6 }}
                    className="mb-12"
                >
                     <span className="font-mono text-xs text-gray-500 border border-gray-800 px-3 py-1 rounded-full">02 — THE VISION</span>
                </motion.div>

                <motion.h2 
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                    className="text-4xl md:text-6xl font-light leading-tight mb-12"
                >
                    We craft digital experiences that exist at the intersection of <span className="font-bold">function</span> and <span className="font-mono italic text-gray-400">aesthetic precision</span>.
                </motion.h2>

                <motion.div 
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    transition={{ delay: 0.3, duration: 0.8 }}
                    className="grid grid-cols-1 md:grid-cols-2 gap-12 font-mono text-sm text-gray-400"
                >
                    <p>
                        Our approach is rooted in the belief that simplicity is the ultimate sophistication. By stripping away the non-essential, we reveal the core purpose.
                    </p>
                    <p>
                        Utilizing modern frameworks and timeless design principles to build software that feels inevitable.
                    </p>
                </motion.div>
            </div>
        </section>

        {/* SECTION 3: WORKS (Horizontal Scroll) */}
        <HorizontalWorks />

        {/* SECTION 4: CONTACT */}
        <section id="contact" className="min-h-[80vh] flex flex-col justify-between px-8 md:px-20 py-32">
            <div>
                <span className="font-mono text-xs text-gray-500 border border-gray-800 px-3 py-1 rounded-full">04 — CONTACT</span>
            </div>

            <div className="max-w-4xl">
                <h2 className="text-5xl md:text-8xl font-light mb-12 leading-none">
                    Let's start a <br />
                    <span className="font-bold border-b-2 border-white pb-2 hover:bg-white hover:text-black transition-colors cursor-pointer inline-block">conversation.</span>
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-12 font-mono text-sm">
                    <div>
                        <h4 className="text-gray-500 mb-4 uppercase tracking-widest text-xs">Email</h4>
                        <a href="mailto:hello@figma-make.com" className="block text-xl hover:text-gray-400 transition-colors">hello@example.com</a>
                    </div>
                    <div>
                        <h4 className="text-gray-500 mb-4 uppercase tracking-widest text-xs">Studio</h4>
                        <p className="text-lg text-gray-300">
                            1209 N Orange St<br />
                            Wilmington, DE 19801
                        </p>
                    </div>
                    <div>
                         <h4 className="text-gray-500 mb-4 uppercase tracking-widest text-xs">Socials</h4>
                         <div className="flex flex-col gap-2">
                            <a href="#" className="hover:underline">Instagram</a>
                            <a href="#" className="hover:underline">Twitter / X</a>
                            <a href="#" className="hover:underline">LinkedIn</a>
                         </div>
                    </div>
                </div>
            </div>

            <footer className="flex justify-between items-end pt-20 border-t border-gray-900 mt-20">
                <p className="font-mono text-xs text-gray-600">© 2024 Figma Make. All rights reserved.</p>
                <button 
                    onClick={() => scrollTo('hero')}
                    className="font-mono text-xs uppercase tracking-widest hover:text-gray-400 transition-colors"
                >
                    Back to Top ↑
                </button>
            </footer>
        </section>

      </main>
    </div>
  );
};

export default HeroPage;
