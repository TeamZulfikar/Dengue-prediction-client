import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Dengue Outbreak Forecasting — 64 Districts",
    short_name: "Dengue Forecast",
    description: "1-week-ahead district dengue forecasting dashboard for Bangladesh.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b1120",
    theme_color: "#0ea5e9",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
