/**
 * quick-sale.js — Venda avulsa (balcão), sem cadastro de cliente.
 *
 * Registra direto um pedido em "orders" com customerId null e walkIn: true.
 * Por padrão já sai pago e entregue (venda de balcão); dá para desmarcar e
 * mandar para a produção ou deixar o valor a receber.
 */
import DB from './db.js';
import { esc, fmtBRL, isoDate, nextNumber } from './utils.js';
import Payments, { METHODS } from './payments.js';

const round = (v) => Math.round((Number(v) || 0) * 100) / 100;
const num = (v) => parseFloat(String(v ?? '').replace(',', '.')) || 0;
const app = () => import('./app.js').then(m => m.default);

const QuickSale = {
    /** Abre a janela de venda avulsa. onSaved(order) é chamado depois de salvar. */
    open: (onSaved) => {
        document.getElementById('ggp-quick-sale')?.remove();
        const el = document.createElement('div');
        el.id = 'ggp-quick-sale';
        el.className = 'fixed inset-0 z-[120] flex items-center justify-center p-4';
        el.style.cssText = 'background:rgba(10,10,20,0.5); backdrop-filter:blur(8px);';

        const rowHtml = () => `
            <div data-qs-row class="grid grid-cols-[1fr_70px_110px_32px] gap-2 items-center">
                <input data-qs-name type="text" placeholder="Ex.: Chaveiro acrílico, xerox, adesivo…">
                <input data-qs-qty type="number" min="1" step="1" value="1" inputmode="numeric" title="Quantidade">
                <input data-qs-price type="number" min="0" step="0.01" inputmode="decimal" placeholder="Valor un." title="Valor unitário (R$)">
                <button type="button" data-qs-remove class="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500" title="Remover item">
                    <span class="material-symbols-outlined" style="font-size:18px;">delete</span>
                </button>
            </div>`;

        el.innerHTML = `
            <div class="w-full max-w-xl rounded-2xl bg-white shadow-2xl flex flex-col max-h-[90vh]">
                <div class="flex items-center justify-between px-6 py-4 border-b" style="border-color:var(--border);">
                    <div>
                        <h3 class="text-lg font-black" style="color:var(--text-main);">Venda avulsa</h3>
                        <p class="text-xs" style="color:var(--text-faint);">Venda rápida de balcão, sem cadastrar o cliente</p>
                    </div>
                    <button type="button" data-close class="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100" style="color:var(--text-faint);">
                        <span class="material-symbols-outlined" style="font-size:18px;">close</span>
                    </button>
                </div>

                <div class="overflow-y-auto px-6 py-5 space-y-5">
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label>Nome do cliente <span style="color:var(--text-faint);font-weight:500;">(opcional)</span></label>
                            <input id="qs-customer" type="text" placeholder="Cliente avulso" autocomplete="off">
                        </div>
                        <div>
                            <label>WhatsApp <span style="color:var(--text-faint);font-weight:500;">(opcional)</span></label>
                            <input id="qs-phone" type="text" placeholder="(00) 00000-0000" autocomplete="off">
                        </div>
                    </div>

                    <div>
                        <div class="grid grid-cols-[1fr_70px_110px_32px] gap-2 mb-1">
                            <p class="label-caps">Item</p><p class="label-caps">Qtd</p><p class="label-caps">Valor un.</p><span></span>
                        </div>
                        <div id="qs-rows" class="space-y-2">${rowHtml()}</div>
                        <button type="button" id="qs-add" class="mt-2 text-xs font-bold flex items-center gap-1" style="color:var(--primary);">
                            <span class="material-symbols-outlined" style="font-size:16px;">add</span> Adicionar item
                        </button>
                    </div>

                    <div class="flex items-center justify-between rounded-xl px-4 py-3" style="background:var(--bg-main);">
                        <span class="label-caps">Total</span>
                        <span id="qs-total" class="text-2xl font-black" style="color:var(--primary);">R$ 0,00</span>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label>Forma de pagamento</label>
                            <select id="qs-method">${METHODS.map(m => `<option>${esc(m)}</option>`).join('')}</select>
                        </div>
                        <div class="flex flex-col justify-end gap-2 pb-1">
                            <label class="!mb-0 flex items-center gap-2 cursor-pointer font-semibold text-sm"><input id="qs-paid" type="checkbox" checked class="!w-4 !h-4"> Já recebido (valor total)</label>
                            <label class="!mb-0 flex items-center gap-2 cursor-pointer font-semibold text-sm"><input id="qs-delivered" type="checkbox" checked class="!w-4 !h-4"> Entregue agora</label>
                        </div>
                    </div>
                    <p id="qs-hint" class="text-xs" style="color:var(--text-faint);"></p>

                    <div>
                        <label>Observações <span style="color:var(--text-faint);font-weight:500;">(opcional)</span></label>
                        <textarea id="qs-notes" rows="2" placeholder="Ex.: pagou em dinheiro, troco de R$ 5,00"></textarea>
                    </div>
                </div>

                <div class="flex justify-end gap-2 px-6 py-4 border-t" style="border-color:var(--border);">
                    <button type="button" data-close class="btn-ghost">Cancelar</button>
                    <button type="button" id="qs-save" class="btn-primary flex items-center gap-2">
                        <span class="material-symbols-outlined" style="font-size:18px;">point_of_sale</span> Registrar venda
                    </button>
                </div>
            </div>`;

        const rowsEl = el.querySelector('#qs-rows');
        const readItems = () => [...rowsEl.querySelectorAll('[data-qs-row]')].map((r, i) => {
            const qty = Math.max(1, Math.round(num(r.querySelector('[data-qs-qty]').value)) || 1);
            const unit = round(num(r.querySelector('[data-qs-price]').value));
            return {
                id: Date.now() + i,
                name: r.querySelector('[data-qs-name]').value.trim(),
                category: 'Avulso',
                unitPrice: unit,
                price: round(unit * qty),
                quantity: qty,
                material: '-', colors: '-', finish: '-', deadline: '-'
            };
        });

        const sync = () => {
            const total = round(readItems().reduce((n, i) => n + i.price, 0));
            el.querySelector('#qs-total').textContent = fmtBRL(total);
            const paid = el.querySelector('#qs-paid').checked;
            const delivered = el.querySelector('#qs-delivered').checked;
            el.querySelector('#qs-hint').textContent = [
                paid ? 'Entra como PAGO no financeiro.' : 'Fica A RECEBER — registre o pagamento depois em Vendas.',
                delivered ? 'Vai direto para "Concluídos".' : 'Vai para a Produção (Aguardando Arte).'
            ].join(' ');
            return total;
        };

        const close = () => { el.remove(); document.removeEventListener('keydown', onKey); };
        const onKey = (e) => { if (e.key === 'Escape') close(); };
        document.addEventListener('keydown', onKey);

        el.addEventListener('click', (e) => {
            if (e.target === el || e.target.closest('[data-close]')) return close();
            const rm = e.target.closest('[data-qs-remove]');
            if (rm) {
                if (rowsEl.querySelectorAll('[data-qs-row]').length > 1) rm.closest('[data-qs-row]').remove();
                else rm.closest('[data-qs-row]').querySelectorAll('input').forEach(i => { i.value = i.matches('[data-qs-qty]') ? '1' : ''; });
                sync();
            }
        });
        el.addEventListener('input', sync);
        el.addEventListener('change', sync);
        el.querySelector('#qs-add').addEventListener('click', () => {
            rowsEl.insertAdjacentHTML('beforeend', rowHtml());
            rowsEl.lastElementChild.querySelector('[data-qs-name]').focus();
        });

        el.querySelector('#qs-save').addEventListener('click', async () => {
            const App = await app();
            const items = readItems().filter(i => i.name || i.price > 0);
            if (!items.length) return App.toast('Adicione pelo menos um item', 'error');
            if (items.some(i => !i.name)) return App.toast('Dê um nome a cada item', 'error');
            const total = round(items.reduce((n, i) => n + i.price, 0));
            if (total <= 0) return App.toast('Informe o valor da venda', 'error');

            const today = isoDate(new Date());
            const method = el.querySelector('#qs-method').value;
            const paid = el.querySelector('#qs-paid').checked;
            const delivered = el.querySelector('#qs-delivered').checked;
            const pay = paid ? Payments.entry({ amount: total, method }) : null;
            const orders = DB.get('orders') || [];

            const order = {
                id: `ORD-${Date.now().toString(36).toUpperCase()}`,
                date: today,
                number: nextNumber(orders),
                customerId: null,
                customerName: el.querySelector('#qs-customer').value.trim() || 'Cliente avulso',
                phone: el.querySelector('#qs-phone').value.trim(),
                walkIn: true,                                    // venda avulsa (sem cadastro)
                productName: items.map(i => i.name).join(', '),
                options: [],
                items,
                value: total, subtotal: total,
                discount: 0, discountPct: 0, freight: 0, urgency: 0, art: 0,
                deadlineDays: 0,
                dueDate: today,
                notes: el.querySelector('#qs-notes').value.trim(),
                payments: pay ? [pay] : [],
                status: delivered ? 'Entregue' : 'Aguardando Arte',
                ...(delivered ? { deliveredAt: today, deliveryMethod: 'Retirada na loja' } : {}),
                history: [{ at: new Date().toISOString(), text: `Venda avulsa registrada${pay ? ` · recebido ${fmtBRL(total)} (${method})` : ''}` }]
            };

            orders.unshift(order);
            DB.save('orders', orders);
            close();
            App.toast(`Venda avulsa Nº ${String(order.number).padStart(3, '0')} registrada · ${fmtBRL(total)}`, 'success');
            onSaved?.(order);
        });

        document.body.appendChild(el);
        sync();
        el.querySelector('[data-qs-name]').focus();
    }
};

export default QuickSale;
