import './globals.css';
import './brand.css';
import './feedback.css';
import './workspace-style.css';
import './ui-system.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'NMU · Program workspace', description: 'Week 6 interactive onboarding prototype. Fictional, browser-local demo data.' };
export default function Layout({children}: Readonly<{children: React.ReactNode}>) { return <html lang="en"><body>{children}</body></html>; }
