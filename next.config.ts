import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    reactStrictMode: true,
    devIndicators: false, // the dev-only 'N' badge covers text in screenshots
    // the startup page used to live at /swarvani
    async redirects() {
        return [
            { source: '/swarvani', destination: '/startup', permanent: true },
            { source: '/llm.txt', destination: '/llms.txt', permanent: true },
            // the old address sends every page to the same page on the real domain
            {
                source: '/:path*',
                has: [{ type: 'host', value: 'kirtan-portfolio-sigma.vercel.app' }],
                destination: 'https://www.kirtanugreja.me/:path*',
                permanent: true,
            },
        ];
    },
};

export default nextConfig;
