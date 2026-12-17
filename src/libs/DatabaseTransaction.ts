export interface DatabaseTransaction {
  run<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}
