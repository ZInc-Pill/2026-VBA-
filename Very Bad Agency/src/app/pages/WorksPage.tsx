import React, { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import Navbar from '../components/Navbar';
import { fetchWorksData, type WorkProject } from '../../utils/fetchWorksData';

const WorksPage = () => {
  const [projects, setProjects] = useState<WorkProject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Our Work | Very Bad Agency - Portfolio & Case Studies";
    window.scrollTo(0, 0);

    // Fetch all works data (no limitations)
    const loadAllWorks = async () => {
      setLoading(true);
      const data = await fetchWorksData();
      setProjects(data); // Show ALL works without slice
      setLoading(false);
    };
    loadAllWorks();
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

      <main className="pt-32 px-6 md:px-20 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <span className="font-mono text-xs text-gray-400 border border-gray-700 px-3 py-1 rounded-full">
            WORKS — ALL PROJECTS
          </span>

          <h1 className="text-4xl md:text-7xl font-light leading-tight mt-12 mb-8 max-w-4xl">
            Digital experiences that deliver results
          </h1>

          <p className="text-lg md:text-xl text-gray-400 max-w-3xl mb-16 md:mb-20">
            A curated selection of our recent projects showcasing strategic design,
            technical excellence, and measurable business impact.
          </p>

          {/* Grid Layout for All Works */}
          {loading ? (
            <div className="flex items-center justify-center min-h-[50vh]">
              <div className="flex flex-col items-center gap-4">
                <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span className="font-mono text-xs text-gray-400">LOADING ALL WORKS...</span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-12">
              {projects.map((project, index) => (
              <motion.div
                key={`${project.project_name}-${project.website_url}-${index}`}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                viewport={{ once: true }}
                className="group"
              >
                <a
                  href={project.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <div className="aspect-[4/5] bg-gray-900 mb-6 overflow-hidden relative">
                    <div className="absolute inset-0 bg-gray-800 transition-transform duration-700 group-hover:scale-105">
                      <img
                        src={project.image_url}
                        alt={`${project.project_name} - ${project.category} Project by Very Bad Agency`}
                        className="w-full h-full object-cover opacity-80"
                      />
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <span className="font-mono text-sm md:text-base tracking-widest uppercase border border-white/20 bg-black/50 backdrop-blur-md px-4 py-2 md:px-6 md:py-3">
                        View Project
                      </span>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-2xl md:text-3xl font-medium mb-2 group-hover:text-gray-300 transition-colors">
                      {project.project_name}
                    </h3>
                    <p className="font-mono text-xs md:text-sm text-gray-500 mb-2">
                      {project.category}
                    </p>
                    {project.description && (
                      <p className="text-sm text-gray-600 line-clamp-2">
                        {project.description}
                      </p>
                    )}
                  </div>
                </a>
              </motion.div>
              ))}
            </div>
          )}

          <div className="mt-20 pt-12 border-t border-gray-800">
            <h2 className="text-2xl md:text-3xl font-light mb-8">Ready to start your project?</h2>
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

export default WorksPage;
