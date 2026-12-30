import type { Commerce } from "@/domain/commerce";
import { ecosystem } from "./ecosystem";
import { type Buyer } from "@/domain/buyer";
type Edit = (state: Buyer) => Buyer;
const store = "profiles";
let database: Promise<IDBDatabase> | undefined;
function connect() {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("rewear.demo.buyer", 1);
    request.onupgradeneeded = () => request.result.createObjectStore(store);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
  return database;
}
// Read, apply and commit in one transaction, including the credit debit and photo blobs.
export async function buyerTransaction(edit?: Edit) {
  const db = await connect();
  return new Promise<Buyer>((resolve, reject) => {
    const transaction = db.transaction(store, "readwrite");
    const profiles = transaction.objectStore(store);
    const read = profiles.get("buyer");
    let result: Buyer;
    read.onsuccess = () => {
      const state = ecosystem(read.result, Date.now());
      // Keep unknown or damaged records intact. The UI falls back to a temporary session.
      if (!state) {
        transaction.abort();
        return;
      }
      result = edit ? edit(state) : state;
      if (
        read.result?.commerce?.platform?.catalogEdition !== 7 ||
        !read.result?.commerce?.communicationVersion ||
        result !== state
      )
        profiles.put(result, "buyer");
    };
    transaction.oncomplete = () => {
      if (edit) broadcast();
      resolve(result);
    };
    transaction.onabort = () => reject(transaction.error);
  });
}
// Partner and Admin adapters can use the same atomic snapshot without the Buyer UI.
export async function commerceTransaction(
  edit?: (commerce: Commerce) => Commerce,
) {
  const data = await buyerTransaction(
    edit
      ? (state) => ({ ...state, commerce: edit(state.commerce) })
      : undefined,
  );
  return data.commerce;
}
export async function resetBuyer() {
  const db = await connect();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    tx.objectStore(store).put(ecosystem(undefined, Date.now()), "buyer");
    tx.oncomplete = () => {
      broadcast();
      resolve();
    };
    tx.onabort = () => reject(tx.error);
  });
}

export const syncChannel = "rewear-ecosystem-v1";
function broadcast() {
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel(syncChannel);
  channel.postMessage("refresh");
  channel.close();
}
