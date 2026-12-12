/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(process.env.CF_BUILD === '1' ? {
    webpack(config, { webpack }) {
      config.plugins.push(new webpack.NormalModuleReplacementPlugin(
        /[/]crm[/]image-codec(\.ts)?$/,
        new URL('./src/lib/crm/cloudflare-images.ts', import.meta.url).pathname
      ))
      Object.assign(config.resolve.alias, {
        '@libsql/client$': '@libsql/client/web',
        'drizzle-orm/libsql$': 'drizzle-orm/libsql/web',
      })
      return config
    },
  } : {}),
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
