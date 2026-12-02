import type { NextConfig } from "next";

// Storage can be changed in the admin panel (Integrations → File storage),
// so any S3 bucket / CloudFront URL is allowed, plus extra hosts (custom CDN
// domain, R2, Spaces) listed in NEXT_PUBLIC_MEDIA_HOSTS, comma separated.
const mediaHosts = (process.env.NEXT_PUBLIC_MEDIA_HOSTS || "")
  .split(",")
  .map((h) => h.trim())
  .filter(Boolean)
  .map((hostname) => ({ protocol: "https" as const, hostname, pathname: "/**" }));

const nextConfig: NextConfig = {
  /* config options here */
  images:{
    remotePatterns:[
      { protocol: "https", hostname: "*.s3.*.amazonaws.com", pathname: "/**" },
      { protocol: "https", hostname: "*.s3.amazonaws.com", pathname: "/**" },
      { protocol: "https", hostname: "*.cloudfront.net", pathname: "/**" },
      ...mediaHosts,
      {
        protocol: "https",
        hostname: "soul-space-s3-bucket.s3.ap-south-1.amazonaws.com",
        pathname: "/**",
      },
      {
        protocol: 'https',
        hostname: 'soulspacebackend.coderbangla.com',
        pathname: '/uploads/**',
      },
      {
        protocol:"https",
        hostname:"images.pexels.com"
      },
      {
        protocol:"https",
        hostname:"i.ibb.co"
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        pathname: "/**",
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'localhost',
        pathname: '/**',
      },
    ]
  }
};

export default nextConfig;
