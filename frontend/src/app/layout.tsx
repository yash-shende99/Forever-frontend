import type { Metadata } from 'next';
import { Inter, Space_Mono, Orbitron } from 'next/font/google';
import './globals.css';

const inter = Inter({ 
  subsets: ['latin'], 
  variable: '--font-inter' 
});

const spaceMono = Space_Mono({ 
  subsets: ['latin'], 
  weight: ['400', '700'], 
  variable: '--font-mono' 
});

const orbitron = Orbitron({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  variable: '--font-orbitron'
});

export const metadata: Metadata = {
  title: 'OrbitGuardian V1.0',
  description: 'Neural Mission Classifier Engine',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceMono.variable} ${orbitron.variable}`}>
      <body className={`antialiased min-h-screen ${inter.className} bg-[#05070f] text-gray-300`}>
        {children}
      </body>
    </html>
  );
}
