import type { IScheduler, PoolEntry } from "@shinka-rpc/core";
import type { Asynq } from "@shinka-rpc/concurrency";

const { freeze: objectFreeze } = Object;

export const queueBased = <SO, TO>(q: Asynq<PoolEntry<SO, TO>>) => {
  const enqueued = new WeakSet<PoolEntry<SO, TO>>();
  const recycleMap = new WeakMap<PoolEntry<SO, TO>[0], () => void>();
  const { push: qPush, pop: qPop } = q;
  const add = (entry: PoolEntry<SO, TO>) => {
    if (enqueued.has(entry)) return;
    enqueued.add(entry);
    qPush(entry);
  };
  const getBase = async () => {
    const entry = await qPop();
    enqueued.delete(entry);
    return entry;
  };
  const get = async () => {
    let entry: PoolEntry<SO, TO>;
    while (1) {
      entry = await getBase();
      if (entry[0].alive) return entry;
    }
  };
  const new_ = (entry: PoolEntry<SO, TO>) => {
    const { 0: bus } = entry;
    const recycle = add.bind(0, entry);
    recycleMap.set(bus, recycle);
    bus.addEventListener("connected", recycle);
  };
  const kill = async () => {
    const entry = await getBase();
    const { 0: bus } = entry;
    const recycle = recycleMap.get(bus)!;
    recycleMap.delete(bus);
    bus.removeEventListener("connected", recycle);
    return entry;
  };
  return objectFreeze({ new: new_, kill, add, get }) as IScheduler<SO, TO>;
};
