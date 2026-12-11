import { ReusablePromise } from "@shinka-rpc/concurrency";
import type { IBus } from "@shinka-rpc/core";

export const readinessBarrier = <SO, TO>(bus: IBus<SO, TO>) => {
  const rPromise = new ReusablePromise<void>(),
    { reset } = rPromise;

  bus.addEventListener("connected", () => rPromise.resolve());
  bus.addEventListener("connecting", reset);
  bus.addEventListener("disconnecting", reset);
  bus.addEventListener("disconnected", reset);

  return rPromise;
};
