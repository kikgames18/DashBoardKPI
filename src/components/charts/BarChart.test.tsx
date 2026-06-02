import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BarChart } from './BarChart';

describe('BarChart', () => {
  it('renders nothing when data is empty', () => {
    const { container } = render(<BarChart data={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders bars for each data item', () => {
    const data = [
      { label: 'Пн', value: 10 },
      { label: 'Вт', value: 20 },
      { label: 'Ср', value: 15 },
    ];
    render(<BarChart data={data} />);
    expect(screen.getByText('Пн')).toBeInTheDocument();
    expect(screen.getByText('Вт')).toBeInTheDocument();
    expect(screen.getByText('Ср')).toBeInTheDocument();
  });

  it('displays percentage relative to max value', () => {
    const data = [
      { label: 'A', value: 50 },
      { label: 'B', value: 100 },
    ];
    render(<BarChart data={data} />);
    expect(screen.getAllByText('50%')).toHaveLength(2);
    expect(screen.getAllByText('100%')).toHaveLength(2);
  });

  it('handles single data point (100%)', () => {
    const data = [{ label: 'Единственный', value: 42 }];
    render(<BarChart data={data} />);
    expect(screen.getByText('Единственный')).toBeInTheDocument();
    expect(screen.getAllByText('100%')).toHaveLength(2); // inside bar + percentage label
  });

  it('handles zero values gracefully', () => {
    const data = [
      { label: 'Zero', value: 0 },
      { label: 'Ten', value: 10 },
    ];
    render(<BarChart data={data} />);
    expect(screen.getByText('Zero')).toBeInTheDocument();
    expect(screen.getByText('Ten')).toBeInTheDocument();
  });
});
