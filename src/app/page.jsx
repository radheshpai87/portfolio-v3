import Hero from '../components/Hero';
import Drift from '../components/Drift';
import Assets from '../components/Assets';
import Footer from '../components/Footer';
import ProjectIndex from './ProjectIndex';

// The whole site is one terminal session: neofetch up top, then each section as a command's output.
export default function Page() {
  return (
    <>
      <Drift />
      <Assets />
      <main>
        <Hero />
      </main>
      <Footer />
      <ProjectIndex />
    </>
  );
}
