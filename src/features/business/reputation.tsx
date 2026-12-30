import { makerById, designById } from "@/data/catalog";
import { Art } from "../buyer/shared";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/controls";
import {
  primaryMaker,
  primaryBuyer,
  rating,
  type Order,
} from "@/domain/commerce";
import { reply } from "@/domain/business";
import { makerOrders } from "@/domain/partner";
import { dateLabel, useCommerce } from "../commerce/common";
import { path, titleOf } from "../partner/shared";
import { useStudio } from "./shared";
import { Star } from "../buyer/icons";

function Review({ o, partner }: { o: Order; partner: boolean }) {
  const { commit } = useCommerce();
  const [text, set] = useState("");
  const r = o.review!;
  return (
    <article className="testimonial">
      <strong>
        <Star weight="fill" />
        {r.stars}/5 ·{" "}
        {o.buyerId === primaryBuyer && !partner
          ? "Ulasanmu"
          : o.buyerName || "Buyer"}
      </strong>
      <small>
        {titleOf(o)} · {dateLabel(r.at)}
      </small>
      <p>{r.comment}</p>
      {r.reply ? (
        <blockquote>Balasan mitra · {r.reply}</blockquote>
      ) : (
        partner && (
          <details>
            <summary>Balas ulasan</summary>
            <label className="field">
              Balasan
              <textarea
                rows={2}
                maxLength={400}
                value={text}
                onChange={(e) => set(e.target.value)}
              />
            </label>
            <Button
              disabled={!text.trim()}
              onClick={() =>
                commit((data) => reply(data, o.id, text, Date.now()))
              }
            >
              Kirim balasan
            </Button>
          </details>
        )
      )}
      {partner && (
        <Link className="text-action" href={path("order", o.id)}>
          Buka pesanan
        </Link>
      )}
    </article>
  );
}
export function Reviews({
  makerId = primaryMaker,
  partner = false,
}: {
  makerId?: string;
  partner?: boolean;
}) {
  const { c } = useCommerce();
  const maker = useStudio();
  const stats = rating(maker, c);
  const archive = makerById(makerId)?.reviews ?? [];
  const orders = makerOrders(c, makerId)
    .filter((o) => o.review)
    .sort((a, b) => b.review!.at - a.review!.at);
  return (
    <>
      {partner && (
        <div className="p-cover">
          <Art id="handle" />
          <div>
            <small>{stats.count} ulasan terverifikasi · Demo</small>
            <h2>{stats.value} / 5</h2>
            <p>
              {orders.filter((o) => o.review!.stars === 5).length} pelanggan
              memberi 5 bintang
            </p>
          </div>
        </div>
      )}
      {orders.map((o) => (
        <Review key={o.id} o={o} partner={partner} />
      ))}
      {archive.map((r) => (
        <article className="testimonial" key={r.design}>
          <strong>
            <Star weight="fill" />
            {r.stars}/5 · {r.buyer}
          </strong>
          <small>{designById(r.design)?.title} · Ulasan demo</small>
          <p>{r.comment}</p>
        </article>
      ))}
      {!orders.length && !archive.length && (
        <p className="hint">Belum ada ulasan.</p>
      )}
    </>
  );
}
