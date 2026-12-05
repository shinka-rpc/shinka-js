export type AdaptiveMeta = [accumulator: number, pending: number | null];

export type Comparator = (a: AdaptiveMeta, b: AdaptiveMeta) => number;

type AdaptiveOn = (meta: AdaptiveMeta) => void;

export type AdaptiveAPI = [onAcquire: AdaptiveOn, onRelease: AdaptiveOn];
