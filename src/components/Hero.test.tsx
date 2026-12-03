import { render, screen } from '@testing-library/react';
import { Hero } from './Hero.tsx';

describe('Hero', () => {
  it('renders the parish eyebrow and title', () => {
    render(<Hero />);
    expect(screen.getByText(/Vietnamese Martyrs Parish/)).toBeInTheDocument();
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toHaveTextContent(/Forming Minds/);
    expect(h1).toHaveTextContent(/Hearts To Serve/);
    // The <br/> contributes no whitespace, matching the original static HTML.
    expect(h1.textContent).toBe('Forming Minds &Hearts To Serve');
  });

  it('marks the crests decorative', () => {
    const { container } = render(<Hero />);
    expect(container.querySelectorAll('.crest[aria-hidden="true"]')).toHaveLength(2);
  });
});
