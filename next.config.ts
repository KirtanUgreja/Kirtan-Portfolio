import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    reactStrictMode: true,
    devIndicators: false, // the dev-only 'N' badge covers text in screenshots
    // the startup page used to live at /swarvani
    async redirects() {
        return [{ source: '/swarvani', destination: '/startup', permanent: true }];
    },
};

export default nextConfig;
