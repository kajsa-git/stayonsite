/** @type {import('next').NextConfig} */
const nextConfig = {
  // Removed 'output: export' to support CRM API routes and Server Components.
  // Vercel handles SSR Next.js apps natively; existing generateStaticParams() pages still pre-render.
  trailingSlash: false,
  // Språkroten saknar egen startsida: skicka /en och /pl till respektive huvudsida i stället för 404.
  async redirects() {
    return [
      { source: '/en', destination: '/en/corporate-housing-sweden', permanent: false },
      { source: '/pl', destination: '/pl/zakwaterowanie-firmowe', permanent: false },
    ];
  },
}
export default nextConfig
