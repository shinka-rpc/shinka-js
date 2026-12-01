import type { AdaptiveAPI } from "../types";

const performanceNow = performance.now.bind(performance);

const api: AdaptiveAPI = {
  pop: (meta) => {
    meta[1] = performanceNow();
  },
  push: (meta) => {
    meta[0] += performanceNow() - meta[1]!;
  },
};

export default api;
