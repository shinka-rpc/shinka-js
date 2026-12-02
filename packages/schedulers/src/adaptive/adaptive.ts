import { BTree } from "@tylerbu/sorted-btree-es6";

import type { IScheduler, PoolEntry, IBus } from "@shinka-rpc/core";
import type { IQueue } from "@shinka-rpc/collections";
import { Asynq, type MaybeConstructor } from "@shinka-rpc/concurrency";

import type { AdaptiveMeta, Comparator, AdaptiveAPI } from "./types";
import { SortedQueue } from "./sorted-queue";

const { freeze: objectFreeze, assign: objectAssign } = Object;

type Handler<SO, TO> = (bus: IBus<SO, TO>) => void;
type Handlers<SO, TO> = [Handler<SO, TO>, Handler<SO, TO>];

export const adaptive = <SO, TO>(
  comparator: Comparator,
  waiters: MaybeConstructor<IQueue<any>>,
  { push, pop }: AdaptiveAPI,
) => {
  const metaMap = new WeakMap<PoolEntry<SO, TO>, AdaptiveMeta>();
  const handlerMap = new WeakMap<PoolEntry<SO, TO>, Handlers<SO, TO>>();
  const comparatorEntry = (a: PoolEntry<SO, TO>, b: PoolEntry<SO, TO>) =>
    comparator(metaMap.get(a)!, metaMap.get(b)!);
  const btree = new BTree(undefined, comparatorEntry);
  const items = new SortedQueue(btree);
  const asynq = new Asynq({ items, waiters });
  const add = (entry: PoolEntry<SO, TO>) => {
    const meta = metaMap.get(entry)!;
    if (meta[1] !== null) {
      push(meta);
      meta[1] = null;
      asynq.push(entry);
    }
  };
  const new_ = (entry: PoolEntry<SO, TO>) => {
    const meta: AdaptiveMeta = [0, null];
    const addHandler = asynq.push.bind(asynq, entry);
    const rmHandler = () => {
      btree.delete(entry);
      objectAssign(meta, [0, null]);
    };
    const busAddEventListener = entry[0].addEventListener;
    metaMap.set(entry, meta);
    handlerMap.set(entry, [addHandler, rmHandler]);
    busAddEventListener("connected", addHandler);
    busAddEventListener("connecting", rmHandler);
    busAddEventListener("disconnecting", rmHandler);
    busAddEventListener("disconnected", rmHandler);
  };
  const get = async () => {
    const entry = await asynq.pop();
    pop(metaMap.get(entry)!);
    return entry;
  };
  const kill = async () => {
    const entry = await asynq.pop();
    const { 0: addHandler, 1: rmHandler } = handlerMap.get(entry)!;
    const busRemoveEventListener = entry[0].removeEventListener;
    busRemoveEventListener("connected", addHandler);
    busRemoveEventListener("connecting", rmHandler);
    busRemoveEventListener("disconnecting", rmHandler);
    busRemoveEventListener("disconnected", rmHandler);
    metaMap.delete(entry);
    handlerMap.delete(entry);
    return entry;
  };
  return objectFreeze({ new: new_, kill, get, add }) as IScheduler<SO, TO>;
};
