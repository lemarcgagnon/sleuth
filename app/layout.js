// Root Layout - Handles locale routing
// This is the top-level layout that wraps all pages
import { locales } from '@/lib/i18n/config';
import { notFound } from 'next/navigation';

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default function RootLayout({ children }) {
  return children;
}
