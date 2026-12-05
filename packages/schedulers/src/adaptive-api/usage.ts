import type { AdaptiveAPI } from "../adaptive";

const api: AdaptiveAPI = [
  (meta) => {
    meta[1] = 1;
  },
  (meta) => {
    meta[0] += 1;
  },
];

export default api;
