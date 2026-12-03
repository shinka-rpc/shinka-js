import type { AdaptiveAPI } from "../types";

const performanceNow = performance.now.bind(performance);

const api: AdaptiveAPI = [
  (meta) => {
    meta[0] += performanceNow() - meta[1]!;
  },
  (meta) => {
    meta[1] = performanceNow();
  },
];

export default api;
