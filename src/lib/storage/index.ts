import { FileStore } from '@/lib/storage/file-store';
import { PostgresStore } from '@/lib/storage/postgres-store';
import type { AppStore } from '@/lib/storage/types';

let storePromise: Promise<AppStore> | undefined;

export async function getStore(): Promise<AppStore> {
  if (!storePromise) {
    storePromise = createStore();
  }
  return storePromise;
}

async function createStore(): Promise<AppStore> {
  const store = process.env.DATABASE_URL
    ? new PostgresStore(process.env.DATABASE_URL)
    : new FileStore();
  await store.initialize();
  await store.seed();
  return store;
}
