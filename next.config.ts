import type { NextConfig } from "next";

const config: NextConfig = {
  // The Why screen used to live at "/"; saved month links must still reach it.
  async redirects() {
    return [{ source: "/", has: [{ type: "query", key: "month" }], destination: "/why", permanent: false }];
  },
};
export default config;
