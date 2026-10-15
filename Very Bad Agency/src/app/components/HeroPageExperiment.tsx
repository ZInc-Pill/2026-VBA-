import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { motion, useScroll, useSpring, useTransform, AnimatePresence } from 'motion/react';
import { Copy, Check } from 'lucide-react';
import faviconImg from 'figma:asset/1c29e91b07fc8667abdcc618fbd3e7e49fed17fa.png';
import { ArrowRight } from 'lucide-react'; // Unused
import Navbar from './Navbar';

// Lazy Load Heavy Components
const HorizontalWorks = lazy(() => import('./HorizontalWorks').then(module => ({ default: module.HorizontalWorks })));
const ServicesCarousel = lazy(() => import('./ServicesCarousel').then(module => ({ default: module.ServicesCarousel })));
const TeamCarousel = lazy(() => import('./TeamCarousel').then(module => ({ default: module.TeamCarousel })));
const FAQSection = lazy(() => import('./FAQSection').then(module => ({ default: module.FAQSection })));

  // Optimized Font Loading & SEO Metadata
  const FontStyles = () => {
    useEffect(() => {
      // Set HTML lang attribute
      document.documentElement.lang = 'en';
      
      // Set viewport meta tag
      let viewportMeta = document.querySelector('meta[name="viewport"]');
      if (!viewportMeta) {
        viewportMeta = document.createElement('meta');
        viewportMeta.setAttribute('name', 'viewport');
        viewportMeta.setAttribute('content', 'width=device-width, initial-scale=1');
        document.head.appendChild(viewportMeta);
      }
      
      // 1. Set Title & Meta Tags dynamically
      document.title = "Very Bad Agency | Digital Pharmacy & Design Studio";
      
      const setMeta = (name: string, content: string) => {
        let element = document.querySelector(`meta[name='${name}']`);
        if (!element) {
          element = document.createElement('meta');
          element.setAttribute('name', name);
          document.head.appendChild(element);
        }
        element.setAttribute('content', content);
      };

      const setOg = (property: string, content: string) => {
        let element = document.querySelector(`meta[property='${property}']`);
        if (!element) {
          element = document.createElement('meta');
          element.setAttribute('property', property);
          document.head.appendChild(element);
        }
        element.setAttribute('content', content);
      };

      setMeta('description', "We are a Digital Pharmacy. We cure bad design. Top-tier UX/UI, Motion Design, and Web Development agency in Tbilisi.");
      setMeta('keywords', "UX/UI Design, Motion Design, Web Development, Digital Agency Georgia, Very Bad Agency");
      setMeta('robots', "index, follow");
      
      // Open Graph
      setOg('og:title', "Very Bad Agency | Digital Pharmacy & Design Studio");
      setOg('og:description', "We are a Digital Pharmacy. We cure bad design. Top-tier UX/UI, Motion Design, and Web Development agency in Tbilisi.");
      setOg('og:image', faviconImg); // Ideally this should be a larger banner image
      setOg('og:type', 'website');
      setOg('og:url', window.location.href);

      // Canonical Tag
      let canonicalLink = document.querySelector("link[rel='canonical']") as HTMLLinkElement;
      if (!canonicalLink) {
        canonicalLink = document.createElement('link');
        canonicalLink.setAttribute('rel', 'canonical');
        document.head.appendChild(canonicalLink);
      }
      canonicalLink.setAttribute('href', window.location.origin + window.location.pathname);

      // JSON-LD Schema for SEO (Prevent Google "Pharmacy" confusion)
      const schemaScript = document.createElement('script');
      schemaScript.type = 'application/ld+json';
      schemaScript.text = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "DesignAgency",
        "name": "Very Bad Agency",
        "alternateName": "Digital Pharmacy",
        "description": "Creative UX/UI, Motion Design, and Web Development agency specializing in high-end digital experiences",
        "url": window.location.origin,
        "logo": "https://github.com/ZInc-Pill/Verybadagency/blob/main/180x180.png?raw=true",
        "address": {
          "@type": "PostalAddress",
          "addressLocality": "Tbilisi",
          "addressCountry": "GE"
        },
        "geo": {
          "@type": "GeoCoordinates",
          "latitude": 41.7151,
          "longitude": 44.8271
        },
        "priceRange": "$$$",
        "areaServed": ["GE", "US", "EU"],
        "serviceType": ["UX/UI Design", "Motion Design", "Web Development", "Brand Identity"],
        "knowsLanguage": ["en", "ka"]
      });
      document.head.appendChild(schemaScript);

      // Organization Schema for Google Favicon SEO (CRITICAL for Search Results)
      const orgSchemaScript = document.createElement('script');
      orgSchemaScript.type = 'application/ld+json';
      orgSchemaScript.text = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Organization",
        "name": "Very Bad Agency",
        "url": window.location.origin,
        "logo": "https://github.com/ZInc-Pill/Verybadagency/blob/main/180x180.png?raw=true"
      });
      document.head.appendChild(orgSchemaScript);

      // FAQ Page JSON-LD Schema
      const faqSchemaScript = document.createElement('script');
      faqSchemaScript.type = 'application/ld+json';
      faqSchemaScript.text = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "What does Very Bad Agency do?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Very Bad Agency builds brands, websites, and digital systems through UX/UI design, web development, motion design, and branding focused on clarity, speed, and conversion."
            }
          },
          {
            "@type": "Question",
            "name": "Is Very Bad Agency a branding or web development agency?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Very Bad Agency delivers both branding and web development as a single system, combining strategy, design, and execution."
            }
          },
          {
            "@type": "Question",
            "name": "How fast can you build a landing page?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "With clear inputs, landing pages can be designed and launched within several days. In urgent cases, functional pages can be deployed in minutes."
            }
          },
          {
            "@type": "Question",
            "name": "Do you handle urgent website launches?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes. Very Bad Agency supports rapid-response launches for time-sensitive campaigns, product releases, and critical updates."
            }
          },
          {
            "@type": "Question",
            "name": "Is your work SEO optimized?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes. Websites are built with SEO-friendly structure, semantic hierarchy, fast performance, and content clarity from the ground up."
            }
          },
          {
            "@type": "Question",
            "name": "What makes Very Bad Agency different?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "We focus on removing friction, not chasing trends. Our work prioritizes usability, clarity, and results over decoration."
            }
          }
        ]
      });
      document.head.appendChild(faqSchemaScript);

      // 2. Set favicon dynamically - SEO Optimized for Google Search Visibility
      // Remove existing favicon links to avoid duplicates
      const existingFavicons = document.querySelectorAll("link[rel*='icon'], link[rel='manifest']");
      existingFavicons.forEach(link => link.remove());

      // Standard favicons for browsers (ICO format)
      const favicon16 = document.createElement('link');
      favicon16.type = 'image/x-icon';
      favicon16.rel = 'icon';
      favicon16.sizes = '16x16';
      favicon16.href = 'https://raw.githubusercontent.com/ZInc-Pill/Verybadagency/refs/heads/main/16x16.ico';
      document.head.appendChild(favicon16);

      const favicon32 = document.createElement('link');
      favicon32.type = 'image/x-icon';
      favicon32.rel = 'icon';
      favicon32.sizes = '32x32';
      favicon32.href = 'https://raw.githubusercontent.com/ZInc-Pill/Verybadagency/refs/heads/main/32x32.ico';
      document.head.appendChild(favicon32);

      // Shortcut icon for older browsers (fallback)
      const shortcutIcon = document.createElement('link');
      shortcutIcon.rel = 'shortcut icon';
      shortcutIcon.href = 'https://raw.githubusercontent.com/ZInc-Pill/Verybadagency/refs/heads/main/32x32.ico';
      document.head.appendChild(shortcutIcon);

      // Apple touch icon for iOS (180x180 PNG - required for Google SEO)
      const appleTouchIcon = document.createElement('link');
      appleTouchIcon.rel = 'apple-touch-icon';
      appleTouchIcon.sizes = '180x180';
      appleTouchIcon.href = 'https://github.com/ZInc-Pill/Verybadagency/blob/main/180x180.png?raw=true';
      document.head.appendChild(appleTouchIcon);

      // Web App Manifest (CRITICAL for Google Search favicon visibility)
      const manifestLink = document.createElement('link');
      manifestLink.rel = 'manifest';
      manifestLink.href = '/manifest.json';
      document.head.appendChild(manifestLink);

    // Google Analytics Setup
    const gtagScript = document.createElement('script');
    gtagScript.async = true;
    gtagScript.src = 'https://www.googletagmanager.com/gtag/js?id=G-JXZW0T7M0F';
    document.head.appendChild(gtagScript);

    const gtagInlineScript = document.createElement('script');
    gtagInlineScript.innerHTML = `
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', 'G-JXZW0T7M0F');
    `;
    document.head.appendChild(gtagInlineScript);
  }, []);

  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link href="https://fonts.googleapis.com/css2?family=Albert+Sans:ital,wght@0,100..900;1,100..900&family=Inconsolata:wght@200..900&display=swap" rel="stylesheet" />
      <style>{`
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

        /* Scroll Snap Logic - Global Reset */
        html {
          scroll-snap-type: y mandatory;
          scroll-behavior: smooth;
          /* Mobile Chrome optimization */
          -webkit-overflow-scrolling: touch;
          overscroll-behavior-y: none;
        }
        
        body {
          /* Fix mobile browser UI changes */
          min-height: 100vh;
          min-height: 100dvh;
          overscroll-behavior-y: none;
        }
        
        .snap-section {
          scroll-snap-align: start;
          scroll-snap-stop: always;
          /* Critical for mobile Chrome reverse scroll */
          min-height: 100vh;
          min-height: 100dvh;
          height: 100vh;
          height: 100dvh;
          /* GPU acceleration for smooth snapping */
          transform: translateZ(0);
          -webkit-transform: translateZ(0);
        }
        
        /* Fix for mobile Chrome snap behavior */
        @supports (height: 100dvh) {
          .snap-section {
            height: 100dvh !important;
            min-height: 100dvh !important;
          }
        }
      `}</style>
    </>
  );
};

const sections = [
  { id: 'hero', label: '01 START' },
  { id: 'about', label: '02 VISION' },
  { id: 'service-brand', label: '03 BRAND' },
  { id: 'service-motion', label: '04 MOTION' },
  { id: 'service-ux', label: '05 UX/UI' },
  { id: 'service-web', label: '06 WEB' },
  { id: 'services-all', label: '07 SERVICES' },
  { id: 'works', label: '08 WORKS' },
  { id: 'team', label: '09 TEAM' },
  { id: 'faq', label: '10 FAQ' },
  { id: 'contact', label: '11 CONNECT' },
];

// Lazy Loading Skeleton
const SectionLoader = () => (
  <div className="h-screen w-full flex items-center justify-center border-b border-white/10 bg-zinc-900/10 snap-section">
    <div className="flex flex-col items-center gap-4 opacity-50">
       <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
       {/* Improved Contrast for Accessibility */}
       <span className="font-mono text-xs tracking-widest text-gray-400">LOADING EXPERIENCE...</span>
    </div>
  </div>
);

const HeavySectionsFallback = () => (
  <>
    <div id="services-all"><SectionLoader /></div>
    <div id="works"><SectionLoader /></div>
    <div id="team"><SectionLoader /></div>
  </>
);

const CopyEmail = () => {
  const [copied, setCopied] = useState(false);
  const email = "lab@verybad.agency";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
    } catch (err) {
      // Fallback for environments where Clipboard API is blocked
      try {
        const textArea = document.createElement("textarea");
        textArea.value = email;
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        setCopied(true);
      } catch (fallbackErr) {
        console.error('Failed to copy email:', fallbackErr);
      }
    }
    
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div 
      onClick={handleCopy}
      className="group flex items-center gap-3 cursor-pointer w-fit"
      aria-label="Copy email address to clipboard"
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          handleCopy();
        }
      }}
    >
      <span className="block text-xl hover:text-gray-400 transition-colors text-[16px]">{email}</span>
      <div className="opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
        {copied ? (
          <Check className="w-4 h-4 text-green-500" />
        ) : (
          <Copy className="w-4 h-4 text-gray-500" />
        )}
      </div>
    </div>
  );
};

const ServiceSection = ({ id, number, title, align = 'left', children }: { id: string, number: string, title: string, align?: 'left' | 'right', children?: React.ReactNode }) => (
  <section id={id} className="h-screen flex items-center px-8 md:px-20 border-b border-white/10 relative overflow-hidden group snap-section">
      <div className={`w-full flex ${align === 'left' ? 'justify-start' : 'justify-end'}`}>
        <button className="text-left max-w-4xl z-10 absolute bottom-32 left-8 md:relative md:inset-auto focus:outline-none appearance-none">
            <motion.div
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6 }}
                className="mb-8"
            >
                 {/* Improved Contrast: gray-500 -> gray-400 */}
                 <span className="font-mono text-xs text-gray-400 border border-gray-700 px-3 py-1 rounded-full">{number} — SERVICE</span>
            </motion.div>

            <motion.h2 
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
                className="text-5xl font-light leading-none uppercase tracking-tighter"
            >
                {title}
            </motion.h2>

            <motion.div 
              initial={{ width: 0 }}
              whileInView={{ width: '100%' }}
              transition={{ duration: 1, delay: 0.2 }}
              className="h-[1px] bg-white/30 mt-8"
            />

            {children && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4, duration: 0.6 }}
                    className="mt-8"
                >
                    {children}
                </motion.div>
            )}
        </button>
      </div>
  </section>
);

const WebsiteLoader = ({ onComplete }: { onComplete: () => void }) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const duration = 2200; // 2.2 seconds
    const intervalTime = 20; // Update every 20ms
    const steps = duration / intervalTime;
    const increment = 100 / steps;

    const timer = setInterval(() => {
      setProgress((prev) => {
        const next = prev + increment;
        if (next >= 100) {
          clearInterval(timer);
          onComplete();
          return 100;
        }
        return next;
      });
    }, intervalTime);

    return () => clearInterval(timer);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5, ease: "easeInOut" }}
      className="fixed inset-0 z-[100] bg-black flex items-center justify-center pointer-events-none"
    >
      <div className="font-mono text-white text-xl">
        {Math.round(progress)}%
      </div>
    </motion.div>
  );
};

// Helper component to re-trigger observer when lazy components mount
// Defined outside the main component to avoid re-creation on every render
const ObserverTrigger = ({ onMount }: { onMount: () => void }) => {
  useEffect(() => {
     onMount();
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
};

const HeroPageExperiment = () => {
  const [activeSection, setActiveSection] = useState('hero');
  const mobileNavRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Canvas / Image Sequence State
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const frameRef = useRef(0);
  const [imagesLoaded, setImagesLoaded] = useState(false);
  
  // Total frames: 268 (0 to 267)
  const frameCount = 268;
  const baseUrl = "https://raw.githubusercontent.com/ShotaDmotion/VeryBad-webP/7582b97d68090593cfbefbc5f1f2e11775e9bc16/WebP%20Sequence%20Folder/frame_";


  // Lazy Loading State
  const [loadHeavySections, setLoadHeavySections] = useState(false);
  // State to force refresh of observer when lazy components mount
  const [observerRefresh, setObserverRefresh] = useState(0);

  // Initialize viewport height and Image Loader
  useEffect(() => {
    let lastWidth = window.innerWidth;
    
    const updateHeight = () => {
      const currentWidth = window.innerWidth;
      // Only update if width changes (orientation change or desktop resize)
      if (currentWidth !== lastWidth || viewportHeight === 0) {
        setViewportHeight(window.innerHeight);
        lastWidth = currentWidth;
      }
    };

    updateHeight();
    window.addEventListener('resize', updateHeight);

    // Image Preloader
    let loadedCount = 0;
    const images: HTMLImageElement[] = [];
    const priorityCount = 50; // Load first 50 frames for interactivity

    const loadImages = async () => {
      for (let i = 0; i < frameCount; i++) {
        const img = new Image();
        img.src = `${baseUrl}${i.toString().padStart(3, '0')}.webp`;
        img.onload = () => {
            loadedCount++;
            if (loadedCount === priorityCount) {
                setImagesLoaded(true);
            }
            if (loadedCount === frameCount) {
                setImagesLoaded(true);
            }
        };
        images[i] = img;
      }
      imagesRef.current = images;
    };
    loadImages();

    return () => {
        window.removeEventListener('resize', updateHeight);
    };
  }, []); // Run once on mount

  // Canvas Drawing Logic
  const drawFrame = (frameIndex: number) => {
    const canvas = canvasRef.current;
    const img = imagesRef.current[frameIndex];
    if (!canvas || !img || !img.complete) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const isMobile = window.innerWidth < 768;
    const displayWidth = isMobile ? window.innerWidth * 1.6 : window.innerWidth * 0.8;
    const displayHeight = isMobile ? window.innerHeight * 1.6 : window.innerHeight * 0.8;
    
    ctx.clearRect(0, 0, displayWidth * dpr, displayHeight * dpr);

    // Object-contain simulation (fit entire image without cropping)
    const imgRatio = img.width / img.height;
    const canvasRatio = displayWidth / displayHeight;
    
    let drawW, drawH, startX, startY;

    if (imgRatio > canvasRatio) {
        // Image is wider - fit to width
        drawW = displayWidth;
        drawH = displayWidth / imgRatio;
        startX = 0;
        startY = (displayHeight - drawH) / 2;
    } else {
        // Image is taller - fit to height
        drawH = displayHeight;
        drawW = displayHeight * imgRatio;
        startX = (displayWidth - drawW) / 2;
        startY = 0;
    }

    ctx.drawImage(img, startX, startY, drawW, drawH);
  };

  // Canvas Resizing
  useEffect(() => {
    const handleResize = () => {
        if (canvasRef.current) {
            const dpr = window.devicePixelRatio || 1;
            const isMobile = window.innerWidth < 768;
            
            // Calculate actual display size based on CSS size
            const displayWidth = isMobile ? window.innerWidth * 1.6 : window.innerWidth * 0.8;
            const displayHeight = isMobile ? window.innerHeight * 1.6 : window.innerHeight * 0.8;
            
            // Set canvas buffer size with device pixel ratio for sharp rendering
            canvasRef.current.width = displayWidth * dpr;
            canvasRef.current.height = displayHeight * dpr;
            
            // Scale context to match device pixel ratio
            const ctx = canvasRef.current.getContext('2d');
            if (ctx) {
                ctx.scale(dpr, dpr);
            }
            
            drawFrame(Math.round(frameRef.current));
        }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Scroll progress for Animation
  const { scrollY } = useScroll();

  // Map scroll position to frames based on section offsets
  const frameInput = [
    viewportHeight,      // Start of 02 (Vision) - Frame 0
    viewportHeight * 2,  // Start of 03 (Brand) - Frame 51
    viewportHeight * 3,  // Start of 04 (Motion) - Frame 121
    viewportHeight * 4,  // Start of 05 (UX/UI) - Frame 169
    viewportHeight * 5   // Start of 06 (Web) - Frame 267
  ];
  
  const frameOutput = [0, 51, 121, 169, 267];

  const rawFrame = useTransform(scrollY, frameInput, frameOutput, { clamp: true });
  
  const smoothFrame = useSpring(rawFrame, {
    stiffness: 45,
    damping: 30,
    restDelta: 0.1
  });

  // Sync Canvas frame with scroll
  useEffect(() => {
    const unsubscribe = smoothFrame.on("change", (latest) => {
      const frameIndex = Math.min(Math.round(latest), frameCount - 1);
      frameRef.current = frameIndex;
      requestAnimationFrame(() => drawFrame(frameIndex));
    });
    return () => unsubscribe();
  }, [smoothFrame, imagesLoaded]);

  // Initial Draw
  useEffect(() => {
     if (imagesLoaded) {
         drawFrame(Math.round(smoothFrame.get()));
     }
  }, [imagesLoaded]);


  // Lazy Loading Trigger Logic
  useEffect(() => {
    if (typeof window !== 'undefined' && window.scrollY > window.innerHeight * 4) {
      setLoadHeavySections(true);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setLoadHeavySections(true);
            observer.disconnect();
          }
        });
      },
      { rootMargin: '200px' }
    );

    const trigger = document.getElementById('service-web'); // Section 6
    if (trigger) observer.observe(trigger);

    return () => observer.disconnect();
  }, []);

  // Scroll spy logic - OPTIMIZED for mobile Chrome to prevent flashing
  useEffect(() => {
    let debounceTimer: NodeJS.Timeout;
    
    const observerOptions = {
      root: null,
      rootMargin: '-40% 0px -40% 0px', // Tighter threshold for better snap detection
      threshold: 0.1 // Require 10% visibility to trigger
    };

    const observerCallback = (entries: IntersectionObserverEntry[]) => {
      // Clear any pending updates
      clearTimeout(debounceTimer);
      
      // Debounce to prevent rapid flashing during snap transition
      debounceTimer = setTimeout(() => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      }, 100); // 100ms debounce prevents flashing
    };

    const observer = new IntersectionObserver(observerCallback, observerOptions);

    const timeoutId = setTimeout(() => {
      sections.forEach((section) => {
        const element = document.getElementById(section.id);
        if (element) observer.observe(element);
      });
    }, 100);

    return () => {
      clearTimeout(debounceTimer);
      observer.disconnect();
      clearTimeout(timeoutId);
    };
  }, [loadHeavySections, observerRefresh]);

  // Auto-scroll mobile nav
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

  // Determine if Animation should be visible
  // Added 'about' (S2) so the transition from S2->S3 is visible
  const lottieVisibleSections = ['about', 'service-brand', 'service-motion', 'service-ux', 'service-web'];
  const isLottieVisible = lottieVisibleSections.includes(activeSection);

  return (
    <div className="min-h-screen bg-black text-white relative">
      <FontStyles />
      
      <AnimatePresence>
        {isLoading && <WebsiteLoader onComplete={() => setTimeout(() => setIsLoading(false), 200)} />}
      </AnimatePresence>

      {/* Background Animation Canvas (Replacing Lottie) */}
      <div className={`fixed top-0 left-0 w-full h-[100lvh] z-0 pointer-events-none mix-blend-screen flex items-center justify-center transition-opacity ease-in-out ${isLottieVisible ? 'opacity-100 duration-1000' : 'opacity-0 duration-75'}`}>
         
         <canvas 
            ref={canvasRef}
            className="object-contain w-[160%] h-[160%] md:w-[80%] md:h-[80%]"
         />
         <div className="absolute inset-0 bg-gradient-to-b from-black via-transparent to-black pointer-events-none" />
      </div>

      {/* Horizontal Menu (Top Left) */}
      <Suspense fallback={<div className="fixed top-0 left-0 w-full h-20 z-50 bg-black/50" />}>
        <Navbar onNavigate={scrollTo} />
      </Suspense>

      {/* Left Side Scroll Indicator (Desktop) */}
      <div className="fixed left-8 top-1/2 -translate-y-1/2 z-40 hidden md:flex flex-col gap-6">
        {sections.map((section) => (
          <button
            key={section.id}
            onClick={() => scrollTo(section.id)}
            className={`text-left font-mono text-xs tracking-widest transition-all duration-300 ${
              activeSection === section.id 
                ? 'font-bold text-white scale-110 origin-left' 
                : 'font-normal text-gray-500 hover:text-gray-400'
            }`}
            aria-label={`Scroll to ${section.label}`}
          >
            {section.label}
          </button>
        ))}
      </div>

      {/* Bottom Scroll Indicator (Mobile) */}
      <div className="fixed bottom-0 left-0 w-full z-50 md:hidden bg-black/90 backdrop-blur-xl border-t border-white/10 pb-4">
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
              aria-label={`Navigate to ${section.label} section`}
            >
              {section.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <main className="pl-0 md:pl-32 pb-24 md:pb-0">
        
        {/* SECTION 1: HERO */}
        <section id="hero" className="h-screen flex flex-col justify-center px-8 md:px-20 relative border-b border-white/10 snap-section overflow-hidden">
            <div className="absolute right-0 top-0 w-1/2 h-full opacity-20 pointer-events-none mix-blend-screen">
                <div className="w-full h-full bg-gradient-to-b from-gray-800 via-black to-black blur-3xl" />
            </div>

            <div className="relative z-10 max-w-4xl">
                <motion.h1 
                    initial={{ opacity: 0, y: 50 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="text-[48px] md:text-[64px] font-light leading-[0.9] tracking-tight mb-8"
                >
                    THE PILL <br />
                    <span className="font-medium">YOUR BRAND NEEDS</span> <br />
                    <span className="italic font-thin opacity-50">FOR CREATIVE HIGH</span>
                </motion.h1>
                
                <motion.div 
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    transition={{ delay: 0.4, duration: 0.8 }}
                    className="flex items-center gap-4 pl-2"
                >
                    <div className="h-[1px] w-12 bg-white/50"></div>
                    <p className="font-mono text-sm text-gray-400 uppercase tracking-widest">
                        EST. 2026 — Digital Pharmacy
                    </p>
                </motion.div>
            </div>
        </section>

        {/* SECTION 2: VISION */}
        <section id="about" className="h-screen flex items-center px-8 md:px-20 border-b border-white/10 relative snap-section overflow-hidden">
            <div className="max-w-3xl">
                <motion.div
                    initial={{ opacity: 0, x: -30 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6 }}
                    className="mb-12"
                >
                     <span className="font-mono text-xs text-gray-400 border border-gray-700 px-3 py-1 rounded-full">02 — THE VISION</span>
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
                </motion.div>
            </div>
        </section>

        {/* SECTION 3,4,5,6: SERVICES */}
        <div ref={scrollContainerRef}>
            <ServiceSection id="service-brand" number="03" title="BRAND IDENTITY" align="left" />
            <ServiceSection id="service-motion" number="04" title="MOTION DESIGN" align="left" />
            <ServiceSection id="service-ux" number="05" title="UX/UI DESIGN" align="left" />
            <ServiceSection id="service-web" number="06" title="WEB DEVELOPMENT" align="left">

            </ServiceSection>
        </div>

        {/* SECTION 7, 8, 9: LAZY LOADED */}
        {loadHeavySections ? (
            <Suspense fallback={<HeavySectionsFallback />}>
                <ServicesCarousel />
                <HorizontalWorks />
                <TeamCarousel />
                <FAQSection />
                <ObserverTrigger onMount={() => setObserverRefresh(prev => prev + 1)} />
            </Suspense>
        ) : (
            <HeavySectionsFallback />
        )}

        {/* SECTION 11: CONTACT */}
        <section id="contact" className="min-h-[100svh] flex flex-col justify-between px-8 md:px-20 py-32 pb-48 md:pb-32 snap-section relative z-10 bg-black overflow-hidden">
            <div>
                <span className="font-mono text-xs text-gray-400 border border-gray-700 px-3 py-1 rounded-full">11 — CONTACT</span>
            </div>

            <div className="max-w-4xl">
                <h2 className="md:text-[64px] font-light mb-[48px] leading-none mt-[24px] mr-[0px] ml-[0px] text-[48px]">
                    Schedule a <br />
                    <a 
                      href="https://cal.com/verybadagency" 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="font-bold border-b-2 border-white pb-2 hover:bg-white hover:text-black transition-colors cursor-pointer inline-block"
                      aria-label="Schedule a meeting with Very Bad Agency"
                    >
                      meeting. <ArrowRight className="inline-block ml-2 w-6 h-6" />
                    </a>
                </h2>
                
                <div className="space-y-8 md:space-y-0 md:grid md:grid-cols-3 md:gap-12 font-mono text-sm">
                    <div>
                        <h3 className="text-gray-400 mb-4 uppercase tracking-widest text-xs">Email</h3>
                        <CopyEmail />
                    </div>
                    <div className="grid grid-cols-2 gap-6 md:contents">
                        <div>
                            <h3 className="text-gray-400 mb-4 uppercase tracking-widest text-xs">Studio</h3>
                            <p className="text-gray-300 hover:underline">
                                Independent digital studio<br />
                                <span className="inline-flex items-center gap-2">
                                    <span className="size-2 bg-green-500 rounded-full"></span>
                                    Remote · Online
                                </span>
                            </p>
                        </div>
                        <div>
                             <h3 className="text-gray-400 mb-4 uppercase tracking-widest text-xs">Socials</h3>
                             <div className="flex flex-col gap-2">
                                <a 
                                  href="https://www.instagram.com/verybad.agency/" 
                                  target="_blank" 
                                  rel="noopener noreferrer" 
                                  className="hover:underline"
                                  aria-label="Follow Very Bad Agency on Instagram"
                                >
                                  Instagram
                                </a>
                                <a 
                                  href="https://x.com/VeryBadAgency" 
                                  target="_blank" 
                                  rel="noopener noreferrer" 
                                  className="hover:underline"
                                  aria-label="Follow Very Bad Agency on Twitter/X"
                                >
                                  Twitter / X
                                </a>
                                <a 
                                  href="https://www.linkedin.com/company/verybadagency" 
                                  target="_blank" 
                                  rel="noopener noreferrer" 
                                  className="hover:underline"
                                  aria-label="Connect with Very Bad Agency on LinkedIn"
                                >
                                  LinkedIn
                                </a>
                                <a 
                                  href="https://dribbble.com/Verybadagency" 
                                  target="_blank" 
                                  rel="noopener noreferrer" 
                                  className="hover:underline"
                                  aria-label="View Very Bad Agency portfolio on Dribbble"
                                >
                                  Dribbble
                                </a>
                             </div>
                        </div>
                    </div>
                </div>
            </div>

            <footer className="flex justify-between items-end pt-20 border-t border-gray-900 mt-20">
                <p className="font-mono text-xs text-gray-500 text-center">© Very Bad Agency | Digital Pharmacy. All rights reserved.</p>
                <button 
                    onClick={() => scrollTo('hero')}
                    className="font-mono text-xs uppercase tracking-widest hover:text-gray-400 transition-colors"
                    aria-label="Scroll back to top of page"
                >
                    Back to Top ↑
                </button>
            </footer>
        </section>

      </main>
    </div>
  );
};

export default HeroPageExperiment;