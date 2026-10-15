import React, { useState } from 'react';
import { Menu, X, Copy, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import svgPaths from "../imports/svg-cat69p34gy";
import { imgGroup } from "../imports/svg-7kf1t";

function Button({ onClick }: { onClick?: () => void }) {
  return (
    <div onClick={onClick} className="relative shrink-0 cursor-pointer hover:opacity-80 transition-opacity" data-name="Button">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex gap-[10px] items-center justify-center relative">
        <div className="relative shrink-0 size-[20px]" data-name="Final logo - Golden ration">
          <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 20 20">
            <path clipRule="evenodd" d={svgPaths.p27159880} fill="var(--fill-0, white)" fillRule="evenodd" id="Final logo - Golden ration" />
          </svg>
        </div>
        <p className="font-['Inconsolata',sans-serif] font-normal leading-[20px] relative shrink-0 text-[14px] text-center text-nowrap text-white tracking-[1.4px]" style={{ fontVariationSettings: "'wdth' 100" }}>
          Very bad agency
        </p>
      </div>
    </div>
  );
}

function Button1({ onClick }: { onClick?: () => void }) {
  return (
    <div onClick={onClick} className="h-[20px] relative shrink-0 w-[58.805px] cursor-pointer hover:opacity-80 transition-opacity hidden md:block" data-name="Button">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid relative size-full">
        <p className="absolute font-['Inconsolata',sans-serif] font-normal leading-[20px] left-[30px] text-[14px] text-center text-nowrap text-white top-0 tracking-[1.4px] translate-x-[-50%]" style={{ fontVariationSettings: "'wdth' 100" }}>
          Projects
        </p>
      </div>
    </div>
  );
}

function Button2() {
  return (
    <a href="https://blog.verybad.agency/" target="_blank" rel="noopener noreferrer" className="h-[20px] relative shrink-0 w-[58.805px] cursor-pointer hover:opacity-80 transition-opacity hidden md:block" data-name="Button">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid relative size-full">
        <p className="absolute font-['Inconsolata',sans-serif] font-normal leading-[20px] left-[30.5px] text-[14px] text-center text-nowrap text-white top-0 tracking-[1.4px] translate-x-[-50%]" style={{ fontVariationSettings: "'wdth' 100" }}>
          Blog
        </p>
      </div>
    </a>
  );
}

function Button3({ onClick }: { onClick?: () => void }) {
  return (
    <div onClick={onClick} className="h-[20px] relative shrink-0 w-[58.805px] cursor-pointer hover:opacity-80 transition-opacity hidden md:block" data-name="Button">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid relative size-full">
        <p className="absolute font-['Inconsolata',sans-serif] font-normal leading-[20px] left-[30px] text-[14px] text-center text-nowrap text-white top-0 tracking-[1.4px] translate-x-[-50%]" style={{ fontVariationSettings: "'wdth' 100" }}>
          Contact
        </p>
      </div>
    </div>
  );
}

function Container({ onNavigate }: { onNavigate: (id: string) => void }) {
  return (
    <div className="relative shrink-0" data-name="Container">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex gap-[16px] items-center relative">
        <Button onClick={() => onNavigate('hero')} />
        <div className="hidden md:flex h-[13px] items-center justify-center relative shrink-0 w-0" style={{ "--transform-inner-width": "0", "--transform-inner-height": "0" } as React.CSSProperties}>
          <div className="flex-none rotate-[90deg]">
            <div className="h-0 relative w-[13px]">
              <div className="absolute inset-[-1px_0_0_0]">
                <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 13 1">
                  <line id="Line 1" stroke="var(--stroke-0, #6A7282)" x2="13" y1="0.5" y2="0.5" />
                </svg>
              </div>
            </div>
          </div>
        </div>
        <Button1 onClick={() => onNavigate('works')} />
        <Button2 />
        <Button3 onClick={() => onNavigate('contact')} />
      </div>
    </div>
  );
}

function RiDribbbleFill() {
  return (
    <div className="relative shrink-0 size-[20px]" data-name="ri:dribbble-fill">
      <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 20 20">
        <g id="ri:dribbble-fill">
          <path d={svgPaths.p1b5c6400} fill="var(--fill-0, #818182)" id="Vector" />
        </g>
      </svg>
    </div>
  );
}

function Group() {
  return (
    <div className="absolute inset-[4.69%_0] mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-position-[0px_-0.937px] mask-size-[20px_20px]" data-name="Group" style={{ maskImage: `url('${imgGroup}')` }}>
      <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 20 18.1257">
        <g id="Group">
          <path d={svgPaths.p824c100} fill="var(--fill-0, #818182)" id="Vector" />
        </g>
      </svg>
    </div>
  );
}

function ClipPathGroup() {
  return (
    <div className="absolute contents inset-0" data-name="Clip path group">
      <Group />
    </div>
  );
}

function Group1() {
  return (
    <div className="absolute contents inset-0" data-name="Group">
      <ClipPathGroup />
    </div>
  );
}

function PrimeTwitter() {
  return (
    <div className="relative shrink-0 size-[20px]" data-name="prime:twitter">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid overflow-clip relative rounded-[inherit] size-full">
        <Group1 />
      </div>
    </div>
  );
}

function GardenLinkedinStroke() {
  return (
    <div className="relative shrink-0 size-[20px]" data-name="garden:linkedin-stroke-16">
      <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 20 20">
        <g clipPath="url(#clip0_6107_752)" id="garden:linkedin-stroke-16">
          <path d={svgPaths.p25ab5bf0} fill="var(--fill-0, #818182)" id="Vector" />
        </g>
        <defs>
          <clipPath id="clip0_6107_752">
            <rect fill="white" height="20" width="20" />
          </clipPath>
        </defs>
      </svg>
    </div>
  );
}

function Icon() {
  return (
    <div className="relative shrink-0 size-[20px]" data-name="Icon">
      <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 20 20">
        <g clipPath="url(#clip0_6107_736)" id="Icon" opacity="0.5">
          <path d={svgPaths.p4b98700} id="Vector" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.66667" />
          <path d={svgPaths.p23b6e380} id="Vector_2" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.66667" />
          <path d="M14.5833 5.41667H14.5917" id="Vector_3" stroke="var(--stroke-0, white)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.66667" />
        </g>
        <defs>
          <clipPath id="clip0_6107_736">
            <rect fill="white" height="20" width="20" />
          </clipPath>
        </defs>
      </svg>
    </div>
  );
}

function Container1() {
  return (
    <div className="h-[20px] relative shrink-0 hidden md:block" data-name="Container">
      <div className="bg-clip-padding border-0 border-[transparent] border-solid content-stretch flex gap-[16px] h-full items-center justify-end relative">
        <a href="https://dribbble.com/Verybadagency" target="_blank" rel="noopener noreferrer" className="hover:opacity-80 transition-opacity">
            <RiDribbbleFill />
        </a>
        <a href="https://x.com/VeryBadAgency" target="_blank" rel="noopener noreferrer" className="hover:opacity-80 transition-opacity">
            <PrimeTwitter />
        </a>
        <a href="https://www.linkedin.com/company/verybadagency" target="_blank" rel="noopener noreferrer" className="hover:opacity-80 transition-opacity">
            <GardenLinkedinStroke />
        </a>
        <a href="https://www.instagram.com/verybad.agency/" target="_blank" rel="noopener noreferrer" className="hover:opacity-80 transition-opacity">
            <Icon />
        </a>
      </div>
    </div>
  );
}

const CopyEmailMobile = () => {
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
      className="group cursor-pointer w-fit"
    >
        <div className="flex items-center gap-3">
            <span className="text-xl font-light hover:text-gray-400 transition-colors">{email}</span>
            {copied ? (
                <Check className="w-4 h-4 text-green-500" />
            ) : (
                <Copy className="w-4 h-4 text-gray-500 opacity-50" />
            )}
        </div>
        {copied && <span className="text-xs text-green-500 font-mono mt-1 block">Copied to clipboard</span>}
    </div>
  );
};

export default function Navbar({ onNavigate }: { onNavigate: (id: string) => void }) {
  const [isOpen, setIsOpen] = useState(false);

  const handleNavigate = (id: string) => {
    onNavigate(id);
    setIsOpen(false);
  };

  return (
    <div className="fixed top-0 left-0 w-full z-50 pointer-events-none" data-name="Navbar">
      <div className="flex flex-row items-center size-full p-8 bg-black/50 backdrop-blur-md pointer-events-auto md:pointer-events-none md:bg-transparent md:backdrop-blur-none md:mix-blend-difference text-white transition-all duration-300">
        <div className="content-stretch flex items-center justify-between relative size-full pointer-events-auto">
          <Container onNavigate={onNavigate} />
          
          <Container1 />

          {/* Mobile Hamburger */}
          <button 
            className="md:hidden text-white" 
            onClick={() => setIsOpen(true)}
          >
            <Menu size={24} />
          </button>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="fixed inset-0 bg-black/95 backdrop-blur-xl z-[60] pointer-events-auto flex flex-col p-8 text-white md:hidden"
          >
            {/* Header */}
            <div className="flex justify-between items-center mb-16">
              <Button onClick={() => handleNavigate('hero')} />
              <button onClick={() => setIsOpen(false)} className="text-white">
                <X size={24} />
              </button>
            </div>

            {/* Links */}
            <div className="flex flex-col gap-6 text-2xl font-light font-mono mb-12">
              <button onClick={() => handleNavigate('works')} className="text-left hover:opacity-70 transition-opacity">Projects</button>
              <a href="https://blog.verybad.agency/" target="_blank" rel="noopener noreferrer" className="text-left hover:opacity-70 transition-opacity text-[24px]">Blog</a>
              <button onClick={() => handleNavigate('contact')} className="text-left hover:opacity-70 transition-opacity">Contact</button>
            </div>

            {/* Footer Info */}
            <div className="mt-auto">
               <div className="mb-8">
                  <p className="font-mono text-xs text-gray-500 uppercase tracking-widest mb-2">Email</p>
                  <CopyEmailMobile />
               </div>

               <a 
                  href="https://cal.com/verybadagency" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="block w-full bg-white text-black font-mono text-sm uppercase tracking-widest py-4 rounded-full mb-8 hover:bg-gray-200 transition-colors text-center"
               >
                  Schedule a meeting
               </a>

               {/* Socials - Reusing components */}
               <div className="flex gap-8 items-center justify-start">
                  <a href="https://dribbble.com/Verybadagency" target="_blank" rel="noopener noreferrer">
                      <RiDribbbleFill />
                  </a>
                  <a href="https://x.com/VeryBadAgency" target="_blank" rel="noopener noreferrer">
                      <PrimeTwitter />
                  </a>
                  <a href="https://www.linkedin.com/company/verybadagency" target="_blank" rel="noopener noreferrer">
                      <GardenLinkedinStroke />
                  </a>
                  <a href="https://www.instagram.com/verybad.agency/" target="_blank" rel="noopener noreferrer">
                      <Icon />
                  </a>
               </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}