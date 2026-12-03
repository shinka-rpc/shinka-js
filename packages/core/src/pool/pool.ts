import type { IBus, ClientProps, BusProps, IBusAgg } from "../types";
import type { ManageEventListener } from "../listeners/types";
import type { ShinkaOnRequest, ShinkaOnDataEvent } from "../shinka";
import { Hub } from "../hub";
import { defaultSerializerRoot } from "../defaults";
import { setupHandlerRegistries } from "../shinka";
import { BusProxy } from "./bus-proxy";
import { busProxyFR } from "./const";
import type { AbstractScheduler, IScheduler, PoolEntry } from "./types";

export type PoolProps<SO, TO, TC> = ClientProps<SO, TO, TC> & {
  scheduler: AbstractScheduler<any>; // any is used for practical reason
};

type PoolVars = {
  actual: number;
  target: number;
};

const { freeze: objectFreeze, defineProperties: objectDefineProperties } =
    Object,
  { isSafeInteger: numberIsSafeInteger } = Number;

const reconnectImmediately = (bus: IBus<any, any>) => bus.start().catch();

const makeEntry = <SO, TO>(
  scheduler: IScheduler<SO, TO>,
  acquired: Map<IBus<SO, TO>, () => void>,
  bus: IBus<SO, TO>,
) => {
  const entry: PoolEntry<SO, TO> = [bus, null as any];
  const dispose = () => {
    acquired.delete(bus);
    scheduler.add(entry);
  };
  // @ts-expect-error: 2540: mutation before freezing
  entry[1] = dispose;
  return objectFreeze(entry);
};

const onBroken = <SO, TO>(
  broken: Set<IBus<SO, TO>>,
  acquired: Map<IBus<SO, TO>, () => void>,
  bus: IBus<SO, TO>,
) => {
  broken.add(bus);
  acquired.get(bus)?.();
};

export type PoolSize = {
  target: number; // set by user
  ready: number; // how many buses are able to be acquired
  actual: number; // transitional, tends to target
  acquired: number;
};

export class Pool<SO = any, TO = any, TC = any> implements IBusAgg<SO, TO> {
  #hub: Hub<SO, TO, TC>;
  #connectProps: BusProps<SO, TO, TC>;
  #scheduler: IScheduler<SO, TO>;
  #vars: PoolVars;
  #makeEntry: (bus: IBus<SO, TO>) => PoolEntry<SO, TO>;
  #brokenHandle: [(bus: IBus<SO, TO>) => void, (bus: IBus<SO, TO>) => void];
  #acquired: Map<IBus<SO, TO>, () => void>;

  public onRequest: ShinkaOnRequest<SO, TO, IBus<SO, TO>>;
  public onDataEvent: ShinkaOnDataEvent<IBus<SO, TO>>;
  public addEventListener: ManageEventListener<IBus<SO, TO>>;
  public removeEventListener: ManageEventListener<IBus<SO, TO>>;
  public size: PoolSize;

  public extra: Record<string | symbol, any>;

  constructor({
    outscope,
    transport,
    scheduler,
    serializer = defaultSerializerRoot,
    limon = null,
    lock,
    responseTimeout,
    complete,
  }: PoolProps<SO, TO, TC>) {
    this.#hub = new Hub();
    this.#scheduler = scheduler;
    const vars: PoolVars = { actual: 0, target: 0 };
    const broken = new Set<IBus<SO, TO>>();
    const acquired = new Map<IBus<SO, TO>, () => void>();
    this.#acquired = acquired;
    this.#vars = vars;
    this.#makeEntry = (makeEntry<SO, TO>).bind(0, scheduler, acquired);
    this.#brokenHandle = [
      (onBroken<SO, TO>).bind(0, broken, acquired),
      broken.delete.bind(broken),
    ];

    this.#connectProps = {
      outscope,
      lock,
      responseTimeout,
      limon: limon && setupHandlerRegistries(limon),
      transport: setupHandlerRegistries(transport),
      serializer: setupHandlerRegistries(serializer),
      complete,
    };

    this.onDataEvent = this.#hub.onDataEvent;
    this.onRequest = this.#hub.onRequest;
    this.addEventListener = this.#hub.addEventListener;
    this.removeEventListener = this.#hub.removeEventListener;
    this.extra = this.#hub.extra;

    this.size = objectDefineProperties({} as any as PoolSize, {
      target: {
        get: () => vars.target,
        set: (newSize: number) => {
          if (!numberIsSafeInteger(newSize) || newSize < 0)
            throw new Error("Invalid size");
          const diff = newSize - vars.target;
          if (diff === 0) return;
          vars.target = newSize;
          diff > 0 ? this.#grow(diff) : this.#shrink(-diff);
        },
      },
      ready: {
        get: () => vars.actual - broken.size - acquired.size,
      },
      actual: {
        get: () => vars.actual,
      },
      acquired: {
        get: () => acquired.size,
      },
    });

    objectFreeze(this.size);
    objectFreeze(this);
  }

  #grow = (diff: number) => {
    const { 0: brokenAdd, 1: brokenDelete } = this.#brokenHandle;
    for (let i = 0; i < diff; i++) {
      const bus = this.#hub.create(this.#connectProps);
      const entry = this.#makeEntry(bus);
      const busAddEventListener = bus.addEventListener;
      busAddEventListener("disconnected", reconnectImmediately);
      busAddEventListener("disconnected", brokenAdd);
      busAddEventListener("disconnecting", brokenAdd);
      busAddEventListener("connecting", brokenAdd);
      busAddEventListener("connected", brokenDelete);
      brokenAdd(bus);
      this.#scheduler.new(entry);
      reconnectImmediately(bus);
      this.#vars.actual++;
    }
  };

  #onKilled = ({ 0: bus }: PoolEntry<any, any>) => {
    const { 0: brokenAdd, 1: brokenDelete } = this.#brokenHandle;
    const busRemoveEventListener = bus.removeEventListener;
    busRemoveEventListener("disconnected", reconnectImmediately);
    busRemoveEventListener("disconnected", brokenAdd);
    busRemoveEventListener("disconnecting", brokenAdd);
    busRemoveEventListener("connecting", brokenAdd);
    busRemoveEventListener("connected", brokenDelete);
    brokenDelete(bus);
    this.#vars.actual--;
    bus.stop();
  };

  #shrink = (diff: number) => {
    for (let i = 0; i < diff; i++) this.#scheduler.kill().then(this.#onKilled);
  };

  acquire = async () => {
    const { 0: bus, 1: dispose } = await this.#scheduler.get();
    const proxy = new BusProxy(bus, dispose);
    busProxyFR.register(proxy, proxy.dispose);
    this.#acquired.set(bus, proxy.dispose);
    return proxy;
  };
}
