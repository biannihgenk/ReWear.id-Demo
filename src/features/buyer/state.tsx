"use client";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { buyerTransaction, syncChannel } from "@/data/buyer-repository";
import { ecosystem } from "@/data/ecosystem";
import { type Buyer } from "@/domain/buyer";

type Edit = (state: Buyer) => Buyer;
type Store = {
  state: Buyer;
  update: (edit: Edit) => Promise<Buyer>;
  notify: (text: string) => void;
};
const BuyerContext = createContext<Store | null>(null);
export function useBuyer() {
  const store = useContext(BuyerContext);
  if (!store) throw Error("BuyerProvider required");
  return store;
}
export function BuyerProvider({
  children,
  loading = "Menyiapkan koleksimu…",
}: {
  children: ReactNode;
  loading?: string;
}) {
  const [state, setState] = useState<Buyer | null>(null);
  const fallback = useRef<Buyer | null>(null);
  const [temporary, setTemporary] = useState(false);
  const [message, notify] = useState("");
  useEffect(() => {
    let active = true;
    function refresh() {
      if (fallback.current) return;
      buyerTransaction()
        .then((data) => {
          if (active) setState(data);
        })
        .catch(() => {
          if (!active) return;
          setTemporary(true);
          fallback.current = ecosystem(undefined, Date.now())!;
          setState(fallback.current);
        });
    }
    refresh();
    const channel =
      typeof BroadcastChannel === "undefined"
        ? null
        : new BroadcastChannel(syncChannel);
    channel?.addEventListener("message", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      channel?.close();
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, []);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => notify(""), 2200);
    return () => clearTimeout(timer);
  }, [message]);
  if (!state)
    return (
      <p className="py-16 text-center text-muted" role="status">
        {loading}
      </p>
    );
  async function update(edit: Edit) {
    if (!fallback.current) {
      try {
        const data = await buyerTransaction(edit);
        setState(data);
        return data;
      } catch {
        setTemporary(true);
        fallback.current = state;
      }
    }
    const next = edit(fallback.current ?? ecosystem(undefined, Date.now())!);
    fallback.current = next;
    setState(next);
    return next;
  }
  return (
    <BuyerContext.Provider value={{ state, update, notify }}>
      {temporary && (
        <p className="bg-honey p-3 text-caption text-warning" role="alert">
          Penyimpanan gagal. Perubahan hanya berlaku selama halaman ini terbuka.
        </p>
      )}
      {children}
      {message && (
        <div className="feedback" role="status">
          {message}
        </div>
      )}
    </BuyerContext.Provider>
  );
}
