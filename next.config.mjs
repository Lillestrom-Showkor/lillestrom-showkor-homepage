/**
 * @type {import('next').NextConfig}
 */
const nextConfig = {
  compiler: {
    define: {
      // The year the site was built, for the footer's copyright. Replaced once at build so the prerendered
      // HTML and the browser agree, instead of each calling new Date() and differing over New Year.
      // src/components/CopyrightYear.tsx then shows the current year once the page has loaded.
      'process.env.BUILD_YEAR': String(new Date().getFullYear()),
    },
  },
  // The main page, the events page and each event's page are generated again on the server once a day (ISR, see
  // `revalidate` in them). They then read the posts, events and images' sizes from disk. Make sure those files
  // are deployed with them.
  outputFileTracingIncludes: {
    '/': ['./data/posts/**/*', './data/events/**/*', './public/images/**/*'],
    '/arrangementer': ['./data/posts/**/*', './data/events/**/*', './public/images/**/*'],
    '/arrangementer/\\[slug\\]': ['./data/posts/**/*', './data/events/**/*', './public/images/**/*'],
  },
  // The pages moved to Norwegian addresses in December 2026. Keep these so old links and search results work.
  async redirects() {
    return [
      { source: '/join', destination: '/opptak', permanent: true },
      { source: '/contact', destination: '/kontakt', permanent: true },
      { source: '/blog', destination: '/aktuelt', permanent: true },
      // The first page of posts is /aktuelt itself, so it has one address.
      { source: '/aktuelt/side/1', destination: '/aktuelt', permanent: true },
      // Posts renamed after they were published: when their date changed, or to keep the address to plain letters.
      // They go straight to the new address under /aktuelt, so before the rule for all of /posts below.
      {
        source: '/posts/2026-12-05-julekonserten',
        destination: '/aktuelt/2026-12-06-julekonserten',
        permanent: true,
      },
      {
        // Matched against the address as browsers send it, with ø percent-encoded.
        source: '/posts/2024-05-30-byfesten-lillestr%C3%B8m',
        destination: '/aktuelt/2024-05-30-byfesten-lillestrom',
        permanent: true,
      },
      // The routes' own names, with the brackets percent-encoded as browsers send them. Next answered these with a
      // 500 (it loops on them) and the post previews once put them in every page's data, so search engines
      // found them. Send them to the list rather than leave Search Console reporting server errors.
      { source: '/aktuelt/%5Bslug%5D', destination: '/aktuelt', permanent: true },
      { source: '/aktuelt/side/%5Bpage%5D', destination: '/aktuelt', permanent: true },
      { source: '/arrangementer/%5Bslug%5D', destination: '/arrangementer', permanent: true },
      { source: '/posts/%5Bslug%5D', destination: '/aktuelt', permanent: true },
      // Posts were under /posts until December 2026.
      { source: '/posts/:slug', destination: '/aktuelt/:slug', permanent: true },
      { source: '/posts', destination: '/aktuelt', permanent: true },
    ];
  },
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
