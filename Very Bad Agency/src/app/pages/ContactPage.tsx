import React, { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { Copy, Check, ArrowRight } from 'lucide-react';
import Navbar from '../components/Navbar';

const CopyEmail = () => {
  const [copied, setCopied] = useState(false);
  const email = "lab@verybad.agency";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
    } catch (err) {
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
      <span className="block text-xl hover:text-gray-400 transition-colors">{email}</span>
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

const ContactPage = () => {
  useEffect(() => {
    document.title = "Contact Us | Very Bad Agency - Let's Work Together";
    window.scrollTo(0, 0);
  }, []);

  const scrollTo = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <Navbar onNavigate={scrollTo} />
      
      <main className="flex-1 pt-32 px-8 md:px-20 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="max-w-5xl"
        >
          <span className="font-mono text-xs text-gray-400 border border-gray-700 px-3 py-1 rounded-full">
            CONTACT — LET'S CONNECT
          </span>
          
          <h1 className="text-5xl md:text-7xl font-light leading-tight mt-12 mb-8">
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
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 font-mono text-sm mt-20">
            <div>
              <h3 className="text-gray-400 mb-4 uppercase tracking-widest text-xs">Email</h3>
              <CopyEmail />
            </div>
            
            <div>
              <h3 className="text-gray-400 mb-4 uppercase tracking-widest text-xs">Studio</h3>
              <p className="text-gray-300">
                Independent digital studio<br />
                <span className="inline-flex items-center gap-2 mt-2">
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

          <div className="mt-32 pt-12 border-t border-gray-800 grid grid-cols-1 md:grid-cols-2 gap-12">
            <div>
              <h2 className="text-2xl font-light mb-4">New Business</h2>
              <p className="text-gray-400 mb-6">
                Have a project in mind? Schedule a call to discuss your goals,
                timeline, and how we can help bring your vision to life.
              </p>
              <a 
                href="https://cal.com/verybadagency" 
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-block font-mono text-sm border border-white px-6 py-3 hover:bg-white hover:text-black transition-colors"
              >
                Book a Call →
              </a>
            </div>

            <div>
              <h2 className="text-2xl font-light mb-4">General Inquiries</h2>
              <p className="text-gray-400 mb-6">
                For general questions, partnership opportunities, or press inquiries,
                reach out via email and we'll get back to you within 24 hours.
              </p>
              <a 
                href="mailto:lab@verybad.agency"
                className="inline-block font-mono text-sm border border-white px-6 py-3 hover:bg-white hover:text-black transition-colors"
              >
                Send Email →
              </a>
            </div>
          </div>

          <div className="mt-20">
            <Link 
              to="/" 
              className="inline-flex items-center gap-2 font-mono text-xs text-gray-500 hover:text-white transition-colors"
            >
              ← Back to Home
            </Link>
          </div>
        </motion.div>
      </main>

      <footer className="px-8 md:px-20 py-8 border-t border-gray-900">
        <div className="flex justify-between items-center max-w-5xl">
          <p className="font-mono text-xs text-gray-500">© Very Bad Agency | Digital Pharmacy. All rights reserved.</p>
          <Link 
            to="/"
            className="font-mono text-xs uppercase tracking-widest hover:text-gray-400 transition-colors"
          >
            Home ↑
          </Link>
        </div>
      </footer>
    </div>
  );
};

export default ContactPage;
