const pages = process.env.GITHUB_PAGES === "1";
const basePath = pages ? "/el-naranjo" : "";

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  images: { unoptimized: true },
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    NEXT_PUBLIC_SITE_ORIGIN: pages ? "https://krodas7.github.io" : "http://localhost:3000",
  },
  ...(pages
    ? {
        output: "export",
        basePath,
        trailingSlash: true,
      }
    : {}),
  experimental: {
    serverActions: { bodySizeLimit: "20mb" },
  },
};

export default nextConfig;
