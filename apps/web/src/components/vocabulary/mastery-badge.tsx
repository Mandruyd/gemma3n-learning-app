import { cn } from '@/lib/utils';
import { MasteryLevel, MASTERY_LABELS, getMasteryColor } from '@/types/vocabulary';

interface MasteryBadgeProps {
  level: MasteryLevel;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export function MasteryBadge({ 
  level, 
  size = 'md', 
  showLabel = true,
  className 
}: MasteryBadgeProps) {
  const color = getMasteryColor(level);
  const label = MASTERY_LABELS[level];

  const sizeClasses = {
    sm: 'h-2 w-2',
    md: 'h-3 w-3',
    lg: 'h-4 w-4'
  };

  const textSizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base'
  };

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="flex items-center gap-1">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className={cn(
              'rounded-full transition-all duration-300',
              sizeClasses[size],
              i <= level 
                ? 'opacity-100' 
                : 'opacity-20'
            )}
            style={{
              backgroundColor: i <= level ? color : '#9CA3AF'
            }}
          />
        ))}
      </div>
      {showLabel && (
        <span 
          className={cn(
            'font-medium',
            textSizeClasses[size]
          )}
          style={{ color }}
        >
          {label}
        </span>
      )}
    </div>
  );
}
