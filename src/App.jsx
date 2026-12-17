import { Analytics } from '@vercel/analytics/react';
import Hero from './components/Hero';
import Footer from './components/Footer';

// The whole site is one terminal session: neofetch up top, then each section
// prints below the last as you scroll.
export default function App() {
  return (
    <>
      <main>
        <Hero />
      </main>
      <Footer />
      {__ON_VERCEL__ && <Analytics />}
    </>
  );
}
