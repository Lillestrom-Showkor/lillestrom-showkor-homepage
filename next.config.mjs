/**
 * @type {import('next').NextConfig}
 */
const nextConfig = {
  // Since Next 16.5, loading @formspree/react as an external package gives it a
  // different React instance than the page, and prerendering /join and /contact
  // fails with "Cannot read properties of null (reading 'useState')".
  // Bundling it makes it share the page's React.
  transpilePackages: ['@formspree/react'],
  // The CMS is a static page in public/admin. Next doesn't serve index.html for a folder path.
  async rewrites() {
    return [
      { source: '/admin', destination: '/admin/index.html' },
      // Browsers and crawlers ask for /favicon.ico even when the page links another icon.
      { source: '/favicon.ico', destination: '/favicon/favicon.ico' },
    ];
  },
};

export default nextConfig;
