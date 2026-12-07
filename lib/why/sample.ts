// docs/PRD.md: any rate or comparison built on fewer than 10 events carries a "small sample" flag.
export const MIN_EVENTS = 10;

// Flag when ANY underlying count is below the minimum in either period. Conservative on purpose.
export const isSmallSample = (counts: number[]): boolean => counts.some((n) => n < MIN_EVENTS);
