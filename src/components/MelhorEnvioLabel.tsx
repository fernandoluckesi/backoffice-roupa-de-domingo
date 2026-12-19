import { useState } from "react";
import { ordersService } from "@/services/orders";
import { extractError } from "@/services/http";
import { ConfirmDialog } from "./ConfirmDialog";
import { InlineError } from "./StateViews";
import { formatDateTime, formatMoney } from "@/utils/format";
import type { OrderDetail } from "@/types";

/** Status do envio no Melhor Envio, em portugues */
const STATUS_LABEL: Record<string, string> = {
  pending: "No carrinho (não paga)",
  released: "Paga e gerada",
  generated: "Paga e gerada",
  posted: "Postada",
  delivered: "Entregue",
  canceled: "Cancelada",
  cancelled: "Cancelada",
  expired: "Expirada",
  undelivered: "Não entregue",
};

const PURCHASED = ["released", "generated", "posted", "delivered"];

/** Etiqueta dos Correios comprada pelo Melhor Envio: gerar, imprimir, cancelar e atualizar rastreio. */
export function MelhorEnvioLabel({ order, onUpdated }: { order: OrderDetail; onUpdated: (order: OrderDetail) => void }) {
  const f = order.fulfillment;
  const [busy, setBusy] = useState<"buy" | "print" | "cancel" | "sync" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  if (!f) return null;
  const status = f.melhorEnvioStatus;
  const purchased = PURCHASED.includes(status ?? "");
  const cancellable = !!f.melhorEnvioOrderId && !["posted", "delivered", "canceled", "cancelled"].includes(status ?? "");
  const canBuy = ["PAID", "IN_PRODUCTION", "SHIPPED"].includes(order.status) && !purchased;

  async function run<T>(kind: NonNullable<typeof busy>, fn: () => Promise<T>, fallback: string): Promise<T | null> {
    setBusy(kind);
    setError(null);
    setInfo(null);
    try {
      return await fn();
    } catch (e) {
      setError(extractError(e, fallback));
      // O backend grava o erro na expedicao: recarrega para mostrar o estado atual
      onUpdated(await ordersService.get(order.number).catch(() => order));
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function buy() {
    const updated = await run("buy", () => ordersService.purchaseMelhorEnvioLabel(order.number), "Não foi possível gerar a etiqueta.");
    if (updated) onUpdated(updated);
  }

  async function print() {
    // Abre a aba antes da chamada: navegador bloqueia popup aberto depois de um await
    const tab = window.open("", "_blank");
    const res = await run("print", () => ordersService.printMelhorEnvioLabel(order.number), "Não foi possível abrir a etiqueta.");
    if (res && tab) tab.location.href = res.url;
    else tab?.close();
    if (res) onUpdated(await ordersService.get(order.number));
  }

  async function cancel() {
    const updated = await run("cancel", () => ordersService.cancelMelhorEnvioLabel(order.number), "Não foi possível cancelar a etiqueta.");
    setConfirmCancel(false);
    if (updated) {
      onUpdated(updated);
      setInfo("Etiqueta cancelada. O valor volta para a carteira do Melhor Envio.");
    }
  }

  async function sync() {
    const res = await run("sync", () => ordersService.syncTracking(), "Não foi possível consultar o rastreio.");
    if (res) {
      onUpdated(await ordersService.get(order.number));
      setInfo(`Rastreio consultado: ${res.checked} etiqueta(s), ${res.shipped} postada(s), ${res.delivered} entregue(s).`);
    }
  }

  return (
    <div className="actions-box">
      <h3 className="card__subtitle">Etiqueta Melhor Envio</h3>
      {f.melhorEnvioOrderId ? (
        <p className="small">
          Status: <strong>{STATUS_LABEL[status ?? ""] ?? status ?? "—"}</strong>
          {f.labelCostCents != null && <> · Custo: {formatMoney(f.labelCostCents)}</>}
          {f.labelPurchasedAt && <> · Comprada em {formatDateTime(f.labelPurchasedAt)}</>}
          {f.trackingSyncedAt && <> · Rastreio consultado em {formatDateTime(f.trackingSyncedAt)}</>}
        </p>
      ) : (
        <p className="muted small">
          A etiqueta é comprada sozinha quando o pagamento é aprovado. Se não aparecer aqui, gere manualmente.
        </p>
      )}
      {f.labelError && !purchased && (
        <div className="alert alert--danger small" role="alert">
          Última tentativa falhou: {f.labelError}
        </div>
      )}
      <div className="button-row">
        {canBuy && (
          <button type="button" className="btn btn--primary btn--sm" disabled={busy !== null} onClick={() => void buy()}>
            {busy === "buy" ? "Gerando…" : status === "pending" ? "Pagar e gerar etiqueta" : "Gerar etiqueta"}
          </button>
        )}
        {purchased && (
          <button type="button" className="btn btn--primary btn--sm" disabled={busy !== null} onClick={() => void print()}>
            {busy === "print" ? "Abrindo…" : "Imprimir etiqueta (PDF)"}
          </button>
        )}
        {purchased && !["posted", "delivered"].includes(status ?? "") && (
          <button type="button" className="btn btn--secondary btn--sm" disabled={busy !== null} onClick={() => void sync()}>
            {busy === "sync" ? "Consultando…" : "Atualizar rastreio"}
          </button>
        )}
        {cancellable && (
          <button type="button" className="btn btn--secondary btn--sm" disabled={busy !== null} onClick={() => setConfirmCancel(true)}>
            Cancelar etiqueta
          </button>
        )}
      </div>
      <InlineError message={error} />
      {info && <p className="saved small">{info}</p>}

      <ConfirmDialog
        open={confirmCancel}
        title="Cancelar etiqueta?"
        confirmLabel="Cancelar etiqueta"
        danger
        busy={busy === "cancel"}
        onConfirm={() => void cancel()}
        onCancel={() => setConfirmCancel(false)}
      >
        <p>
          A etiqueta do pedido {order.number} deixa de valer e o valor volta para a carteira do Melhor Envio. Só
          funciona antes da postagem.
        </p>
      </ConfirmDialog>
    </div>
  );
}
