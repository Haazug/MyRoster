import PushAccountGuard from '@/components/PushAccountGuard'
import {LEGAL} from '@/lib/legal'
import GlobeDiscovery from '@/components/GlobeDiscovery'
import NavigationHistory from '@/components/NavigationHistory'
import GlobeInteraction from '@/components/GlobeInteraction'
import AppContent from '@/components/AppContent'
import type { Metadata, Viewport } from 'next'
import './globals.css'
import FlightCompanion from '@/components/FlightCompanion'
import GlobeBackground from '@/components/GlobeBackground'
import BottomNav from '@/components/BottomNav'
import SpottersNav from '@/components/SpottersNav'
import BackgroundMusic from '@/components/BackgroundMusic'
import CookieBanner from '@/components/CookieBanner'
import PlnDrop from '@/components/PlnDrop'
import JingleOnClick from '@/components/JingleOnClick'
import ExternalOpen from '@/components/ExternalOpen'
import LanguageGate from '@/components/LanguageGate'
import LegalFooter from '@/components/LegalFooter'
import {APP_RELEASE} from '@/lib/release'
import LogoCorner from '@/components/LogoCorner'
import StandbyClock from '@/components/StandbyClock'
import OnboardingPopups from '@/components/OnboardingPopups'
import ThemedToaster from '@/components/ThemedToaster'
import { THEME_SCRIPT } from '@/lib/theme-core'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL||`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL||process.env.VERCEL_URL||LEGAL.url}`),
  manifest: '/manifest-v223-fix.webmanifest',
  other:{'myroster-release':APP_RELEASE},
  applicationName: 'MyRoster',
  openGraph: {title:'MyRoster',description:'Explore airline networks and plan your next flight.',images:[{url:'/brand/myroster-icon-512-v223-fix.png',width:512,height:512,alt:'MyRoster'}]},
  twitter: {card:'summary',title:'MyRoster',images:['/brand/myroster-icon-512-v223-fix.png']},
  icons: {
    icon: [
      { url: '/brand/myroster-favicon-v223-fix.png', sizes: '32x32', type: 'image/png' },
      { url: '/brand/myroster-icon-192-v223-fix.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/brand/myroster-v223-fix.ico',
    apple: [{ url: '/brand/myroster-apple-icon-v223-fix.png', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: { capable: true, title: 'MyRoster', statusBarStyle: 'black-translucent' },
  title: 'MyRoster — Flight planning, simplified',
  description: 'Explore airline networks and routes around the world.',
}
export const viewport: Viewport = { themeColor: '#0a0a0a', colorScheme: 'dark light', width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /></head>
      <body className="overflow-x-hidden bg-[#0a0a0a] text-white antialiased" suppressHydrationWarning>
        <GlobeBackground />
        <LogoCorner />
        <AppContent>{children}<LegalFooter /></AppContent>
        <NavigationHistory />
        <GlobeInteraction />
        <GlobeDiscovery />
        <BottomNav />
        <SpottersNav />
        <StandbyClock />
        <OnboardingPopups />
        <FlightCompanion />
        <PushAccountGuard />
         <BackgroundMusic />
        <LanguageGate />
        <PlnDrop />
        <JingleOnClick />
        <ExternalOpen />
        <CookieBanner />
        <ThemedToaster />
      </body>
    </html>
  )
}
