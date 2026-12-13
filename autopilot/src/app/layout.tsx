import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Swiggy Autopilot — Student Food Agent',
  description:
    'Mess Backup, Budget Guard & Squad Dineout powered by Claude tool use and Swiggy MCP.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F2F3F5] text-[#1C1E24]">{children}</body>
    </html>
  );
}
