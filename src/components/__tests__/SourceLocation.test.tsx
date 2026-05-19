import { render, screen, fireEvent } from '@testing-library/react';
import SourceLocation from '../SourceLocation';
import { vi } from 'vitest';

describe('SourceLocation', () => {
  beforeEach(() => {
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn(),
      },
    });
  });

  it('shows fallback when source is undefined', () => {
    render(<SourceLocation />);
    expect(screen.getByText('unknown location')).toBeInTheDocument();
  });

  it('renders file and line and copies to clipboard on click', async () => {
    const source = { file_path: 'src/camera.cpp', line_start: 45 } as const;
    render(<SourceLocation source={source} />);

    const btn = screen.getByRole('button');
    expect(screen.getByText('src/camera.cpp:45')).toBeInTheDocument();

    await fireEvent.click(btn);
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('src/camera.cpp:45');

    // copied! feedback should appear
    expect(await screen.findByText('copied!')).toBeInTheDocument();
  });
});
