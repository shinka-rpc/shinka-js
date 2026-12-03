import type { AdaptiveAPI } from "../types";

const api: AdaptiveAPI = [
  (meta) => {
    meta[0] += 1;
  },
  (meta) => {
    meta[1] = 1;
  },
];

export default api;
