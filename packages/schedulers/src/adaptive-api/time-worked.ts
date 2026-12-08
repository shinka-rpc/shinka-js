import type { AdaptiveAPI } from "../adaptive";

const performanceNow = performance.now.bind(performance);

const api: AdaptiveAPI = [
  (meta) => {
    meta[1] = performanceNow();
  },
  (meta) => {
    meta[0] += performanceNow() - meta[1]!;
  },
];

export default api;
