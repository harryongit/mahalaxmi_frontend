/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/temple-frames/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/online-puja",
        destination: "/rituals",
        permanent: true,
      },
      {
        source: "/puja",
        destination: "/rituals",
        permanent: true,
      },
      {
        source: "/vip-darshan",
        destination: "/darshan-timings",
        permanent: true,
      },
      {
        source: "/aarti-timings",
        destination: "/darshan-timings",
        permanent: true,
      },
      {
        source: "/kirnotsav",
        destination: "/festivals",
        permanent: true,
      },
      {
        source: "/donation",
        destination: "/donate",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;