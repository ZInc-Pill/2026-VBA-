const SitemapXML = () => {
  // Return XML content directly
  const xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://verybad.agency/</loc>
    <lastmod>2026-01-25</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://verybad.agency/about</loc>
    <lastmod>2026-01-25</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://verybad.agency/services</loc>
    <lastmod>2026-01-25</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://verybad.agency/works</loc>
    <lastmod>2026-01-25</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://verybad.agency/contact</loc>
    <lastmod>2026-01-25</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.9</priority>
  </url>
</urlset>`;

  return (
    <pre style={{ 
      margin: 0, 
      padding: '20px', 
      fontFamily: 'monospace', 
      fontSize: '14px',
      whiteSpace: 'pre-wrap',
      color: '#333',
      backgroundColor: '#f5f5f5'
    }}>
      {xmlContent}
    </pre>
  );
};

export default SitemapXML;
