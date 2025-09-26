interface ProgressBarProps {
  current: number;
  goal: number;
  className?: string;
}

export function ProgressBar({ current, goal, className = "" }: ProgressBarProps) {
  const percentage = Math.min((current / goal) * 100, 100);
  
  return (
    <div className={`w-full bg-muted rounded-full h-4 relative overflow-hidden ${className}`}>
      <div 
        className="h-full rounded-full bg-gradient-to-r from-green-500 to-green-600 transition-all duration-500 ease-out"
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
}
