import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Face Spoofing Detection',
  description: 'Detect face spoofing attacks using AI',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
