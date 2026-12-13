'use client';

interface VegMarkProps {
  veg: boolean;
  hasEgg?: boolean;
}

export function VegMark({ veg, hasEgg }: VegMarkProps) {
  const color = veg ? '#1BA672' : hasEgg ? '#D97706' : '#E43B4F';
  return (
    <span
      title={veg ? 'Veg' : hasEgg ? 'Contains Egg' : 'Non-Veg'}
      className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border-[1.5px] bg-white"
      style={{ borderColor: color }}
    >
      {veg ? (
        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
      ) : (
        <span
          className="h-0 w-0 border-x-[3.5px] border-b-[6px] border-x-transparent"
          style={{ borderBottomColor: color }}
        />
      )}
    </span>
  );
}
