import { Hero } from './components/Hero.tsx';

/**
 * Stage 1 of the React port: the scaffold renders the banner only, which is
 * enough to prove the CSS, the asset pipeline and React itself all work.
 * Panels, roster, events and modals land in the following stages.
 */
export function App() {
  return (
    <>
      <Hero />
    </>
  );
}
