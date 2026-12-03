/** @type {import('next').NextConfig} */
const nextConfig = {
  // The portal has no server: every page is prerendered and state lives in the browser.
  output: 'export',
  reactStrictMode: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
      },
    },
  },
};

export default nextConfig;
