interface PieChartProps {
  data: { label: string; value: number; color: string }[];
  size?: number;
}

export function PieChart({ data, size = 200 }: PieChartProps) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  let currentAngle = -90;

  const slices = data.map((item, index) => {
    const percentage = (item.value / total) * 100;
    const angle = (item.value / total) * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + angle;
    currentAngle = endAngle;

    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;

    const x1 = size / 2 + (size / 2) * Math.cos(startRad);
    const y1 = size / 2 + (size / 2) * Math.sin(startRad);
    const x2 = size / 2 + (size / 2) * Math.cos(endRad);
    const y2 = size / 2 + (size / 2) * Math.sin(endRad);

    const largeArc = angle > 180 ? 1 : 0;

    const pathData = [
      `M ${size / 2} ${size / 2}`,
      `L ${x1} ${y1}`,
      `A ${size / 2} ${size / 2} 0 ${largeArc} 1 ${x2} ${y2}`,
      'Z',
    ].join(' ');

    return {
      path: pathData,
      color: item.color,
      label: item.label,
      value: item.value,
      percentage: percentage.toFixed(1),
      index,
    };
  });

  return (
    <div className="flex flex-row items-start gap-6 w-full">
      <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="drop-shadow-lg">
          <defs>
            {slices.map((slice, index) => {
              const gradientId = `gradient-pie-${index}`;
              return (
                <linearGradient key={index} id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={slice.color} stopOpacity="1" />
                  <stop offset="100%" stopColor={slice.color} stopOpacity="0.75" />
                </linearGradient>
              );
            })}
            <filter id="pie-glow">
              <feGaussianBlur stdDeviation="2" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {slices.map((slice, index) => (
            <path
              key={index}
              d={slice.path}
              fill={`url(#gradient-pie-${index})`}
              className="transition-all duration-300 hover:opacity-90 cursor-pointer"
              style={{
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.15))',
                animation: `fade-in 0.5s ease-out ${index * 0.1}s both`,
                transformOrigin: `${size / 2}px ${size / 2}px`,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'scale(1.05)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
              }}
            />
          ))}
        </svg>
      </div>
      <div className="space-y-3 flex-1">
        {slices.map((slice, index) => (
          <div
            key={index}
            className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors group"
          >
            <div
              className="w-5 h-5 rounded-md shadow-sm group-hover:scale-110 transition-transform"
              style={{
                backgroundColor: slice.color,
                boxShadow: `0 2px 8px ${slice.color}40`,
              }}
            />
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {slice.label}
                </span>
                <span className="text-sm font-bold text-gray-700 dark:text-gray-300">
                  {slice.value}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <div className="flex-1 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${slice.percentage}%`,
                      backgroundColor: slice.color,
                    }}
                  />
                </div>
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400 min-w-[45px] text-right">
                  {slice.percentage}%
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
