import { Card, CardHeader } from '../common/Card';

export function ChartCard({ title, subtitle, action, height = 260, children }) {
  return (
    <Card>
      <CardHeader title={title} subtitle={subtitle} action={action} />
      <div style={{ width: '100%', height }}>{children}</div>
    </Card>
  );
}
