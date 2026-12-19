import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { commitDb, useStore } from '@/app/store';
import { changeOrderStatus } from '@/features/orders/orderService';
import { DELIVERY_LABELS, ORDER_STATUSES, ORDER_STATUS_LABELS, type OrderStatus } from '@/entities/order/model';
import { formatPrice } from '@/shared/lib/money';
import { Button, Notice, PageTitle, SelectField, TextField } from '@/shared/ui/primitives';
import { buildOrdersCsv } from '@/features/admin/ordersCsv';

export function AdminOrdersPage() {
  const { db } = useStore();
  const [params, setParams] = useSearchParams();
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const q = (params.get('q') ?? '').trim();
  const statusFilter = params.get('status') ?? '';

  const orders = useMemo(
    () =>
      db.orders.filter((o) => {
        if (statusFilter && o.status !== statusFilter) return false;
        if (q && !o.orderNumber.toLowerCase().includes(q.toLowerCase())) return false;
        return true;
      }),
    [db.orders, q, statusFilter],
  );

  const selected = db.orders.find((o) => o.id === (selectedId ?? orders[0]?.id ?? null)) ?? null;

  const downloadCsv = () => {
    const blob = new Blob([buildOrdersCsv(orders)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'orders.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageTitle lead="Изменения статуса сразу видны покупателю в личном кабинете.">Заказы</PageTitle>
        <Button variant="secondary" onClick={downloadCsv}>Скачать CSV</Button>
      </div>
      {notice ? <div className="mb-4"><Notice tone={notice.tone === 'success' ? 'success' : 'error'}>{notice.text}</Notice></div> : null}

      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_220px]">
        <TextField
          label="Поиск по номеру"
          value={q}
          onChange={(e) => setParams((p) => { const n = new URLSearchParams(p); const v = e.currentTarget.value; if (v) n.set('q', v); else n.delete('q'); return n; }, { replace: true })}
          placeholder="FM-20260110-0001"
        />
        <SelectField
          label="Статус"
          value={statusFilter}
          onChange={(e) => setParams((p) => { const n = new URLSearchParams(p); const v = e.currentTarget.value; if (v) n.set('status', v); else n.delete('status'); return n; }, { replace: true })}
        >
          <option value="">Все статусы</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABELS[s]}</option>)}
        </SelectField>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          {orders.length === 0 ? (
            <p className="p-6 text-muted">Заказов по фильтру нет.</p>
          ) : (
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="border-b border-line text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Номер</th>
                  <th scope="col" className="px-4 py-3 font-medium">Клиент</th>
                  <th scope="col" className="px-4 py-3 font-medium">Статус</th>
                  <th scope="col" className="px-4 py-3 font-medium">Сумма</th>
                  <th scope="col" className="px-4 py-3 font-medium"><span className="sr-only">Открыть</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.map((o) => (
                  <tr key={o.id} className={selected?.id === o.id ? 'bg-paper' : ''}>
                    <td className="px-4 py-3 font-medium">{o.orderNumber}</td>
                    <td className="px-4 py-3">{o.customerName}</td>
                    <td className="px-4 py-3">{ORDER_STATUS_LABELS[o.status]}</td>
                    <td className="px-4 py-3">{formatPrice(o.total)}</td>
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => setSelectedId(o.id)} className="min-h-11 text-olive underline">Открыть</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {selected ? (
          <OrderDetails
            key={selected.id}
            order={selected}
            onChangeStatus={(to) => {
              const result = commitDb((d) => changeOrderStatus(d, selected.id, to));
              setNotice(result.ok
                ? { tone: 'success', text: `Статус изменён: ${ORDER_STATUS_LABELS[to]}` }
                : { tone: 'error', text: result.error.message });
            }}
          />
        ) : null}
      </div>
    </>
  );
}

function OrderDetails({ order, onChangeStatus }: { order: import('@/entities/order/model').Order; onChangeStatus: (to: OrderStatus) => void }) {
  const [to, setTo] = useState<OrderStatus>(order.status);
  // После изменения статуса выбор снова совпадает с текущим: следующий переход можно выбрать сразу.
  useEffect(() => {
    setTo(order.status);
  }, [order.status]);
  return (
    <aside aria-label="Детали заказа" className="flex h-fit flex-col gap-5 rounded-2xl border border-line bg-surface p-5 text-sm">
      <div>
        <h2 className="font-display text-xl">{order.orderNumber}</h2>
        <p className="text-muted">{new Date(order.createdAt).toLocaleString('ru-RU')}</p>
      </div>
      <div>
        <p>{order.customerName}</p>
        <p className="text-muted">{order.customerPhone} · {order.customerEmail}</p>
        <p className="mt-2">{DELIVERY_LABELS[order.deliveryMethod]}: {order.deliveryAddress}</p>
        {order.comment ? <p className="mt-2 text-muted">Комментарий: {order.comment}</p> : null}
      </div>
      <ul className="flex flex-col gap-2 border-t border-line pt-3">
        {order.items.map((item) => (
          <li key={`${item.productId}-${item.variantId}`} className="flex justify-between gap-2">
            <span>{item.name} · {item.variantLabel} × {item.quantity}</span>
            <span>{formatPrice(item.unitPrice * item.quantity)}</span>
          </li>
        ))}
        <li className="flex justify-between border-t border-line pt-2 font-semibold"><span>Итого</span><span>{formatPrice(order.total)}</span></li>
      </ul>
      <div className="flex flex-col gap-3 border-t border-line pt-4">
        <SelectField label="Новый статус" value={to} onChange={(e) => setTo(e.currentTarget.value as OrderStatus)}>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABELS[s]}</option>)}
        </SelectField>
        <button
          type="button"
          disabled={to === order.status}
          onClick={() => onChangeStatus(to)}
          className="min-h-11 rounded-full bg-olive px-5 font-medium text-white disabled:opacity-50"
        >
          Изменить статус
        </button>
      </div>
      <details>
        <summary className="cursor-pointer text-muted">История статусов</summary>
        <ol className="mt-2 flex flex-col gap-1">
          {order.statusHistory.map((h, i) => (
            <li key={`${h.status}-${i}`}>{ORDER_STATUS_LABELS[h.status]} — {new Date(h.at).toLocaleString('ru-RU')}</li>
          ))}
        </ol>
      </details>
    </aside>
  );
}

