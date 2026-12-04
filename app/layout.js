import "./globals.css";
import { Fraunces, Outfit } from "next/font/google";

const serif = Fraunces({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-serif",
});

const sans = Outfit({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

export const metadata = {
  title: "Finca El Naranjo · Specialty coffee · Huehuetenango",
  description:
    "Café de especialidad cultivado bajo sombra en la aldea Chivacabé, Huehuetenango, Guatemala. Finca El Naranjo, desde 2010. Specialty coffee from El Naranjo Farm.",
  openGraph: {
    title: "Finca El Naranjo · Specialty coffee · Huehuetenango",
    description:
      "Café de altura en Chivacabé, Huehuetenango. Cosecha a mano y proceso tradicional en la propia finca.",
    images: ["/media/path.jpg"],
    locale: "es_GT",
  },
};

export const viewport = {
  themeColor: "#10140f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
