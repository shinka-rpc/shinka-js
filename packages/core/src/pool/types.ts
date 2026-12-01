import type { IBus } from "../types";
import type { DisposeContext } from "@shinka-rpc/util";

export type DisposeCb = () => void;

export type DisposableIBus<SO, TO> = IBus<SO, TO> & DisposeContext;

export type PoolEntry<SO, TO> = readonly [
  bus: IBus<SO, TO>,
  dispose: () => void,
];

export type AbstractScheduler<T> = {
  new: (value: T) => void; // once per bus
  kill: () => Promise<T>; // once per bus
  get: () => Promise<T>; // runtime
  add: (value: T) => void; // runtime
};

export type IScheduler<SO, TO> = AbstractScheduler<PoolEntry<SO, TO>>;
