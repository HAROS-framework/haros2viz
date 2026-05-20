import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import SourceLocation from '../SourceLocation';

describe('SourceLocation', () => {
  beforeEach(() => {
    if (!navigator.clipboard) {
      Object.assign(navigator, {
        clipboard: {
          writeText: async () => {},
        },
      });
    }
  });

  it('shows fallback when source is undefined', () => {
    render(<SourceLocation />);
    expect(screen.getByText('unknown location')).toBeInTheDocument();
  });

  it('renders file and line and copies to clipboard on click', async () => {
    const user = userEvent.setup();
    const source = { file_path: 'src/camera.cpp', line_start: 45 } as const;
    render(<SourceLocation source={source} />);

    expect(screen.getByText('src/camera.cpp:45')).toBeInTheDocument();

    const writeTextSpy = vi
      .spyOn(navigator.clipboard, 'writeText')
      .mockResolvedValue(undefined);

    await user.click(screen.getByRole('button'));
    expect(writeTextSpy).toHaveBeenCalledWith('src/camera.cpp:45');
    expect(await screen.findByText('copied!')).toBeInTheDocument();
  });
});
