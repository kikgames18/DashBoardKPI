import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DonutChart } from './DonutChart';

describe('DonutChart', () => {
  it('renders empty container without crashing', () => {
    const { container } = render(<DonutChart data={[]} />);
    expect(container.firstChild).toBeInTheDocument();
  });

  it('renders segments for each data item', () => {
    const data = [
      { label: 'Компьютеры', value: 40, color: '#3b82f6' },
      { label: 'Ноутбуки', value: 35, color: '#10b981' },
      { label: 'Телефоны', value: 25, color: '#f59e0b' },
    ];
    render(<DonutChart data={data} />);
    expect(screen.getByText('Компьютеры')).toBeInTheDocument();
    expect(screen.getByText('Ноутбуки')).toBeInTheDocument();
    expect(screen.getByText('Телефоны')).toBeInTheDocument();
  });

  it('shows total value in the center', () => {
    const data = [
      { label: 'A', value: 30, color: '#3b82f6' },
      { label: 'B', value: 70, color: '#10b981' },
    ];
    render(<DonutChart data={data} centerLabel="Всего" centerValue="100" />);
    expect(screen.getByText('Всего')).toBeInTheDocument();
    expect(screen.getByText('100')).toBeInTheDocument();
  });

  it('renders single segment as full circle', () => {
    const data = [{ label: 'Единственный', value: 50, color: '#3b82f6' }];
    render(<DonutChart data={data} />);
    expect(screen.getByText('Единственный')).toBeInTheDocument();
  });
});
