import { AlgoError } from './errors';
import type { AlgoValue } from './values';

export interface Binding {
  name: string;
  value: AlgoValue;
  isConst?: boolean;
  ref?: { get: () => AlgoValue; set: (v: AlgoValue) => void };
}

export interface VariableSnapshot {
  name: string;
  value: AlgoValue;
  scope: string;
  isConst: boolean;
}

export class Environment {
  public readonly name: string;
  public readonly parent?: Environment;
  private readonly bindings = new Map<string, Binding>();

  constructor(name: string, parent?: Environment) {
    this.name = name;
    this.parent = parent;
  }

  define(name: string, value: AlgoValue, isConst = false): void {
    this.bindings.set(name.toLowerCase(), { name, value, isConst });
  }

  defineRef(name: string, get: () => AlgoValue, set: (v: AlgoValue) => void): void {
    this.bindings.set(name.toLowerCase(), { name, value: get(), ref: { get, set } });
  }

  getBinding(name: string): Binding | undefined {
    const key = name.toLowerCase();
    const local = this.bindings.get(key);
    if (local) return local;
    return this.parent?.getBinding(name);
  }

  hasLocal(name: string): boolean {
    return this.bindings.has(name.toLowerCase());
  }

  get(name: string, line: number): AlgoValue {
    const b = this.getBinding(name);
    if (!b) {
      throw new AlgoError('Exécution', `Variable '${name}' non déclarée.`, line);
    }
    return b.ref ? b.ref.get() : b.value;
  }

  set(name: string, value: AlgoValue, line: number): void {
    const b = this.getBinding(name);
    if (!b) {
      throw new AlgoError('Exécution', `Variable '${name}' non déclarée.`, line);
    }
    if (b.isConst) {
      throw new AlgoError('Exécution', `Impossible de modifier la constante '${name}'.`, line);
    }
    if (b.ref) {
      b.ref.set(value);
      b.value = value;
    } else {
      b.value = value;
    }
  }

  snapshot(): VariableSnapshot[] {
    const items: VariableSnapshot[] = [];
    for (const b of this.bindings.values()) {
      items.push({
        name: b.name,
        value: b.ref ? b.ref.get() : b.value,
        scope: this.name,
        isConst: Boolean(b.isConst),
      });
    }
    return items;
  }
}
