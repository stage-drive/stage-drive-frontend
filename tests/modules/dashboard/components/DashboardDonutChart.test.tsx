import { render, screen } from '../../../test-utils';
import { DashboardDonutChart } from '@/modules/dashboard/components/DashboardDonutChart';

describe('DashboardDonutChart', () => {
  it('renders center total and legend labels', () => {
    render(
      <DashboardDonutChart
        items={[
          { label: 'Активні', value: 8, color: '#52C41A' },
          { label: 'Запрошені', value: 2, color: '#0052FF' },
        ]}
      />,
    );

    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('Активні')).toBeInTheDocument();
    expect(screen.getByText('Запрошені')).toBeInTheDocument();
  });
});
