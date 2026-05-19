import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DeclarationSection from '../DeclarationSection';

describe('DeclarationSection', () => {
  it('starts expanded when count > 0 and toggles', async () => {
    const user = userEvent.setup();
    render(
      <DeclarationSection title="Publishers" count={2} defaultExpanded={true}>
        <div>child</div>
      </DeclarationSection>
    );

    const btn = screen.getByRole('button', { name: /Publishers/i });
    expect(btn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('child')).toBeInTheDocument();

    await user.click(btn);
    expect(btn).toHaveAttribute('aria-expanded', 'false');
  });

  it('starts collapsed when count === 0', () => {
    render(<DeclarationSection title="Subscribers" count={0} />);
    const btn = screen.getByRole('button', { name: /Subscribers/i });
    expect(btn).toHaveAttribute('aria-expanded', 'false');
  });
});
