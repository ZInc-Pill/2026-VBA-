import React, { useEffect } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import Navbar from '../components/Navbar';

const AboutPage = () => {
  useEffect(() => {
    document.title = "About Us | Very Bad Agency - Digital Pharmacy";
    window.scrollTo(0, 0);
  }, []);

  const scrollTo = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar onNavigate={scrollTo} />
      
      <main className="pt-32 px-8 md:px-20 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <span className="font-mono text-xs text-gray-400 border border-gray-700 px-3 py-1 rounded-full">
            ABOUT — THE VISION
          </span>
          
          <h1 className="text-5xl md:text-7xl font-light leading-tight mt-12 mb-12 max-w-5xl">
            We craft digital experiences that exist at the intersection of{' '}
            <span className="font-bold">function</span> and{' '}
            <span className="font-mono italic text-gray-400">aesthetic precision</span>.
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 max-w-5xl mt-20">
            <div>
              <h2 className="text-2xl font-light mb-6">Philosophy</h2>
              <p className="text-gray-400 leading-relaxed">
                Very Bad Agency is a Digital Pharmacy. We cure bad design through strategic
                UX/UI, motion design, and web development. Our work prioritizes clarity,
                speed, and conversion over decoration.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-light mb-6">Approach</h2>
              <p className="text-gray-400 leading-relaxed">
                We focus on removing friction, not chasing trends. Every project is built
                with SEO-friendly structure, semantic hierarchy, fast performance, and
                content clarity from the ground up.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-light mb-6">Location</h2>
              <p className="text-gray-400 leading-relaxed">
                Independent digital studio based remotely. We serve clients globally,
                with a focus on the Georgian, European, and US markets.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-light mb-6">Capabilities</h2>
              <ul className="text-gray-400 leading-relaxed space-y-2">
                <li>• Brand Identity & Strategy</li>
                <li>• Motion Design & Animation</li>
                <li>• UX/UI Design</li>
                <li>• Web Development</li>
              </ul>
            </div>
          </div>

          <div className="mt-20 pt-12 border-t border-gray-800">
            <Link 
              to="/contact" 
              className="inline-block font-mono text-sm border border-white px-6 py-3 hover:bg-white hover:text-black transition-colors"
            >
              Schedule a Meeting →
            </Link>
          </div>
        </motion.div>
      </main>
    </div>
  );
};

export default AboutPage;
