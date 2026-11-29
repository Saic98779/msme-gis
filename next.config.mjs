/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: { ignoreBuildErrors: true },
  images: { unoptimized: true },
  // API access goes through the route handler at app/msme-api/[...path]/route.ts,
  // which strips the browser Origin (avoids the upstream "Invalid CORS request")
  // and forwards the bearer token.
}

export default nextConfig
