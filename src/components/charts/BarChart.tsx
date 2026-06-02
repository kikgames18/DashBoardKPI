interface BarChartProps {
  data: { label: string; value: number }[];
  height?: number;
  color?: string;
  compact?: boolean;
}

export function BarChart({
  data,
  height = 200,
  color = '#3b82f6',
  compact = false,
}: BarChartProps) {
  if (data.length === 0) {
    return null;
  }

  const maxValue = Math.max(...data.map((item) => item.value), 0);
  const rowGapClass = compact ? 'space-y-3' : 'space-y-4';
  const itemGapClass = compact ? 'space-y-1.5' : 'space-y-2';
  const barHeightClass = compact ? 'h-8' : 'h-10';
  const barPaddingClass = compact ? 'px-3' : 'px-4';

  // Создаем градиент на основе цвета
  const getGradientId = (index: number) => `gradient-bar-${index}`;
  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? {
          r: parseInt(result[1], 16),
          g: parseInt(result[2], 16),
          b: parseInt(result[3], 16),
        }
      : null;
  };

  const hasHexColor = Boolean(hexToRgb(color));

  return (
    <div className="w-full" style={{ minHeight: height }}>
      <svg width="0" height="0" className="absolute">
        <defs>
          {data.map((_, index) => (
            <linearGradient key={index} id={getGradientId(index)} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={color} stopOpacity="1" />
              <stop offset="100%" stopColor={color} stopOpacity="0.7" />
            </linearGradient>
          ))}
        </defs>
      </svg>
      <div className={rowGapClass}>
        {data.map((item, index) => {
          const percentage = maxValue > 0 ? (item.value / maxValue) * 100 : 0;

          return (
            <div key={index} className={`${itemGapClass} group`}>
              <div className="flex justify-between items-center">
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {item.label}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-gray-700 dark:text-gray-300">
                    {typeof item.value === 'number'
                      ? item.value.toLocaleString('ru-RU')
                      : item.value}
                  </span>
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400 min-w-[40px] text-right">
                    {percentage.toFixed(0)}%
                  </span>
                </div>
              </div>
              <div
                className={`w-full bg-gray-200 dark:bg-gray-700 rounded-full ${barHeightClass} overflow-hidden shadow-inner relative`}
              >
                <div
                  className={`h-full rounded-full transition-all duration-1000 ease-out flex items-center justify-end ${barPaddingClass} relative overflow-hidden group-hover:scale-[1.02]`}
                  style={{
                    width: `${percentage}%`,
                    background: hasHexColor
                      ? `linear-gradient(90deg, ${color} 0%, ${color}dd 100%)`
                      : color,
                    boxShadow: hasHexColor ? `0 4px 12px ${color}40` : undefined,
                    animation: `fade-in 0.5s ease-out ${index * 0.1}s both`,
                  }}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer-bar"></div>
                  <span className="text-white text-xs font-bold drop-shadow-sm relative z-10">
                    {percentage.toFixed(0)}%
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
