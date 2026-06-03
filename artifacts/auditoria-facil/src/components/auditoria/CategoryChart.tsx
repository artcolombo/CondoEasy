import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { CATEGORIAS_DISPLAY, formatCurrency } from "@/lib/constants";

interface CategoryData {
  categoria: string;
  total: number;
  count: number;
  percentual: number;
}

const COLORS = [
  '#0f172a', // slate-950
  '#334155', // slate-700
  '#475569', // slate-600
  '#64748b', // slate-500
  '#94a3b8', // slate-400
  '#cbd5e1', // slate-300
  '#2563eb', // blue-600
  '#3b82f6', // blue-500
  '#60a5fa', // blue-400
  '#93c5fd', // blue-300
];

export function CategoryChart({ data }: { data: CategoryData[] }) {
  if (!data || data.length === 0) {
    return (
      <div className="h-[300px] flex items-center justify-center text-muted-foreground">
        Sem dados para exibir
      </div>
    );
  }

  // Filter out zero values and prepare data for pie chart
  const chartData = data
    .filter(item => item.total > 0)
    .sort((a, b) => b.total - a.total)
    .map(item => ({
      name: CATEGORIAS_DISPLAY[item.categoria] || item.categoria,
      value: item.total,
      percentual: item.percentual
    }));

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={2}
            dataKey="value"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip 
            formatter={(value: number) => formatCurrency(value)}
            contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0' }}
          />
          <Legend layout="vertical" verticalAlign="middle" align="right" />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
