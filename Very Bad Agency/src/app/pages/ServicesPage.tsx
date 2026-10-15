import React, { useEffect, Suspense, lazy } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import Navbar from '../components/Navbar';

const ServicesCarousel = lazy(() => import('../components/ServicesCarousel').then(module => ({ default: module.ServicesCarousel })));

const ServicesPage = () => {
  useEffect(() => {
    document.title = "Services | Very Bad Agency - UX/UI, Motion Design, Web Development";
    window.scrollTo(0, 0);
  }, []);

  const scrollTo = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const services = [
    {
      number: '01',
      title: 'Brand Identity',
      description: 'Strategic brand development, visual identity systems, and brand guidelines that establish market presence and recognition.',
      capabilities: ['Logo Design', 'Brand Strategy', 'Visual Systems', 'Brand Guidelines']
    },
    {
      number: '02',
      title: 'Motion Design',
      description: 'Dynamic animations and motion graphics that bring interfaces to life and enhance user engagement through movement.',
      capabilities: ['UI Animation', 'Explainer Videos', 'Micro-interactions', 'Motion Systems']
    },
    {
      number: '03',
      title: 'UX/UI Design',
      description: 'User-centered design that prioritizes usability, accessibility, and conversion through research-driven interfaces.',
      capabilities: ['User Research', 'Interface Design', 'Prototyping', 'Design Systems']
    },
    {
      number: '04',
      title: 'Web Development',
      description: 'High-performance web applications built with modern frameworks, optimized for speed, SEO, and scalability.',
      capabilities: ['React Development', 'Performance Optimization', 'SEO Implementation', 'Responsive Design']
    }
  ];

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
            SERVICES — WHAT WE DO
          </span>
          
          <h1 className="text-5xl md:text-7xl font-light leading-tight mt-12 mb-12 max-w-4xl">
            Full-spectrum digital services for modern brands
          </h1>

          <div className="space-y-20 mt-20">
            {services.map((service, index) => (
              <motion.div
                key={service.number}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="border-b border-gray-800 pb-12"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div>
                    <span className="font-mono text-xs text-gray-500">{service.number}</span>
                    <h2 className="text-3xl md:text-4xl font-light mt-2">{service.title}</h2>
                  </div>
                  
                  <div className="md:col-span-2 space-y-6">
                    <p className="text-gray-400 text-lg leading-relaxed">
                      {service.description}
                    </p>
                    
                    <div className="flex flex-wrap gap-3">
                      {service.capabilities.map((cap) => (
                        <span 
                          key={cap}
                          className="font-mono text-xs border border-gray-700 px-3 py-1 rounded-full text-gray-400"
                        >
                          {cap}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="mt-32">
            <Suspense fallback={
              <div className="h-96 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              </div>
            }>
              <ServicesCarousel />
            </Suspense>
          </div>

          <div className="mt-20 pt-12 border-t border-gray-800 flex gap-4">
            <Link 
              to="/works" 
              className="inline-block font-mono text-sm border border-white px-6 py-3 hover:bg-white hover:text-black transition-colors"
            >
              View Our Work →
            </Link>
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

export default ServicesPage;
