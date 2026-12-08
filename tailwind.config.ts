import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        teak: {
          950: "#2b1a12",
          900: "#422719",
          800: "#5C3828",
          700: "#795039",
          600: "#966545",
          500: "#B98558",
          300: "#D1A77C",
          100: "#EBD8BF"
        }
      }
    }
  },
  plugins: []
};

export default config;