import { Inter, Poppins } from "next/font/google";

// next/font self-hosts these (no render-blocking third-party CSS); `swap` + automatic size-adjusted fallback avoid CLS.
// Shared by the site root layout and the admin root layout.
export const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
export const poppins = Poppins({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-poppins", display: "swap" });
