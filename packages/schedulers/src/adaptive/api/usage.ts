import type { AdaptiveAPI } from "../types";

const api: AdaptiveAPI = {
  pop: (meta) => {
    meta[1] = 1;
  },
  push: (meta) => {
    meta[0] += 1;
  },
};

export default api;
