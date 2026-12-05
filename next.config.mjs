/**
 * @type {import('next').NextConfig}
 */
const nextConfig = {
  // Since Next 16.5, loading @formspree/react as an external package gives it a
  // different React instance than the page, and prerendering /join and /contact
  // fails with "Cannot read properties of null (reading 'useState')".
  // Bundling it makes it share the page's React.
  transpilePackages: ['@formspree/react'],
};

export default nextConfig;
