import React, { useEffect } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';

const NotFound = () => {
  useEffect(() => {
    document.title = "404 - Page Not Found | Very Bad Agency";
  }, []);

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center px-8">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="text-center max-w-2xl"
      >
        <h1 className="text-9xl font-light mb-8">404</h1>
        <h2 className="text-3xl md:text-5xl font-light mb-6">Page Not Found</h2>
        <p className="text-gray-400 mb-12 text-lg">
          The page you're looking for doesn't exist or has been moved.
        </p>
        
        <div className="flex gap-4 justify-center">
          <Link 
            to="/" 
            className="inline-block font-mono text-sm border border-white px-6 py-3 hover:bg-white hover:text-black transition-colors"
          >
            Back to Home
          </Link>
          <Link 
            to="/contact" 
            className="inline-block font-mono text-sm border border-white px-6 py-3 hover:bg-white hover:text-black transition-colors"
          >
            Contact Us
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default NotFound;
