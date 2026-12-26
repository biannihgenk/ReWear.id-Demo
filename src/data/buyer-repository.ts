import type { Commerce } from "@/domain/commerce";
import { restoreBuyer, type Buyer } from "@/domain/buyer";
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
    const transaction = db.transaction(store, edit ? "readwrite" : "readonly");
    const profiles = transaction.objectStore(store);
    const read = profiles.get("buyer");
    let result: Buyer;
    read.onsuccess = () => {
      const state = restoreBuyer(read.result);
      // Keep unknown or damaged records intact. The UI falls back to a temporary session.
      if (!state) {
        transaction.abort();
        return;
      }
      result = edit ? edit(state) : state;
      if (edit && result !== state) profiles.put(result, "buyer");
    };
    transaction.oncomplete = () => resolve(result);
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
    tx.objectStore(store).delete("buyer");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}
