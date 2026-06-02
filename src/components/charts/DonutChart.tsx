interface DonutChartProps {
  data: { label: string; value: number; color: string }[];
  size?: number;
  centerLabel?: string;
  centerValue?: string;
}

export function DonutChart({ data, size = 200, centerLabel, centerValue }: DonutChartProps) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const strokeWidth = 32;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let currentOffset = 0;

  const segments = data.map((item, index) => {
    const ratio = total > 0 ? item.value / total : 0;
    const percentage = ratio * 100;
    const segmentLength = ratio * circumference;
    const offset = currentOffset;
    currentOffset += segmentLength;

    return {
      ...item,
      percentage: percentage.toFixed(1),
      segmentLength,
      offset,
      index,
    };
  });

  // Создаем градиенты для каждого сегмента
  return (
    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6 w-full">
      <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="transform -rotate-90 drop-shadow-lg">
          <defs>
            {segments.map((segment, index) => {
              const gradientId = `gradient-donut-${index}`;
              const baseColor = segment.color;
              return (
                <linearGradient key={index} id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={baseColor} stopOpacity="1" />
                  <stop offset="100%" stopColor={baseColor} stopOpacity="0.7" />
                </linearGradient>
              );
            })}
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(229, 231, 235, 0.3)"
            strokeWidth={strokeWidth}
            className="dark:stroke-gray-700"
          />
          {segments.map((segment, index) => (
            <circle
              key={index}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={`url(#gradient-donut-${index})`}
              strokeWidth={strokeWidth}
              strokeDasharray={`${segment.segmentLength} ${circumference}`}
              strokeDashoffset={-segment.offset}
              strokeLinecap="round"
              className="transition-all duration-500 hover:opacity-90 hover:scale-105"
              style={{
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))',
                animation: `fade-in 0.5s ease-out ${index * 0.1}s both`,
              }}
            />
          ))}
        </svg>
        {(centerLabel || centerValue) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            {centerValue && (
              <div className="text-3xl font-bold text-gray-900 dark:text-white drop-shadow-sm">
                {centerValue}
              </div>
            )}
            {centerLabel && (
              <div className="text-sm font-medium text-gray-600 dark:text-gray-400 mt-1">
                {centerLabel}
              </div>
            )}
          </div>
        )}
      </div>
      <div className="space-y-3 flex-1">
        {segments.map((segment, index) => (
          <div
            key={index}
            className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors group"
          >
            <div
              className="w-5 h-5 rounded-md shadow-sm group-hover:scale-110 transition-transform"
              style={{
                backgroundColor: segment.color,
                boxShadow: `0 2px 8px ${segment.color}40`,
              }}
            />
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {segment.label}
                </span>
                <span className="text-sm font-bold text-gray-700 dark:text-gray-300">
                  {segment.value}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <div className="flex-1 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${segment.percentage}%`,
                      backgroundColor: segment.color,
                    }}
                  />
                </div>
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400 min-w-[45px] text-right">
                  {segment.percentage}%
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
