/**
 * ready-notice.js — Aviso de "pedido pronto" pelo WhatsApp
 *
 * Quando o pedido vai para "Pronto p/ entrega" (Concluído), abre a mensagem já
 * escrita: nº do pedido, produto, onde retirar e, se faltar pagar, o saldo com
 * a chave Pix. Registra no pedido `readyNoticeAt` e uma linha no histórico.
 */
import DB from './db.js';
import { fmtBRL, docNo } from './utils.js';
import Payments from './payments.js';
import WaMessage, { waPhone } from './wa-message.js';
import Pix from './pix.js';

/** Funções compartilhadas pelos avisos ligados a um pedido. */
export const orderOf = (orderId) => (DB.get('orders') || []).find(o => String(o.id) === String(orderId));
export const customerOf = (o) => (DB.get('customers') || []).find(x => String(x.id) === String(o?.customerId));
export const phoneOf = (o) => waPhone(o?.phone) || waPhone(customerOf(o)?.phone);
export const firstName = (o) => String(customerOf(o)?.name || o?.customerName || '').trim().split(/\s+/)[0] || '';
export const shortProduct = (o, max = 90) => {
    const p = String(o?.productName || '').trim();
    return p.length > max ? `${p.slice(0, max - 3)}…` : p;
};
export const fmtWhen = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '');

/** Grava um campo de data no pedido + linha no histórico. */
export const stampOrder = (orderId, field, text) => {
    const list = DB.get('orders') || [];
    const i = list.findIndex(o => String(o.id) === String(orderId));
    if (i === -1) return;
    const at = new Date().toISOString();
    list[i] = { ...list[i], [field]: at, history: [...(list[i].history || []), { at, text }] };
    DB.save('orders', list);
};

/**
 * Modelo padrão do aviso. Editável em Configurações → Perfil da gráfica →
 * Mensagens do WhatsApp (campo `readyMsgTemplate` do shop_profile).
 */
export const DEFAULT_READY_TEMPLATE = [
    'Oi, {nome}! 🎉',
    'Seu pedido Nº {pedido} ({produto}) ficou pronto!',
    '',
    '📍 Pode retirar aqui: {endereco}',
    '',
    '{pagamento}',
    '',
    'Se preferir que a gente entregue, é só me avisar. Obrigado pela preferência! 😊',
    '— {grafica}'
].join('\n');

/** Variáveis aceitas no modelo (mostradas como atalhos em Configurações). */
export const READY_TEMPLATE_VARS = [
    ['nome', 'Primeiro nome do cliente'],
    ['pedido', 'Número do pedido'],
    ['produto', 'Produto'],
    ['endereco', 'Endereço da gráfica'],
    ['saldo', 'Valor que falta pagar'],
    ['pagamento', 'Falta pagar + Pix copia e cola (some se já foi pago)'],
    ['grafica', 'Nome da gráfica']
];

/**
 * Preenche o modelo. Variável vazia some junto com a vírgula/parênteses em volta
 * ("Oi, {nome}!" → "Oi!") e a linha some se ficar só com o rótulo
 * ("📍 Pode retirar aqui:" sem endereço). Linhas em branco repetidas viram uma.
 */
export const fillTemplate = (tpl, vals) => {
    const out = [];
    for (const line of String(tpl || '').split('\n')) {
        let hadEmpty = false;
        const filled = line
            .replace(/[ \t]*[,(]?[ \t]*\{(\w+)\}\)?/g, (m, k) => {
                if (!(k in vals)) return m;
                const v = String(vals[k] ?? '');
                if (v) return m.replace(`{${k}}`, v);
                hadEmpty = true;
                return '';
            });
        let text = filled;
        if (hadEmpty && /:\s*$/.test(text)) {
            // Rótulo ficou sem valor: corta só o rótulo se antes dele há uma frase completa
            const cut = text.search(/[.!?…](?=[^.!?…]*:\s*$)/);
            if (cut === -1) continue;
            text = text.slice(0, cut + 1);
        }
        if (hadEmpty && !/[\p{L}\p{N}]/u.test(text)) continue;
        out.push(text.replace(/[ \t]+$/, ''));
    }
    return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
};

const ReadyNotice = {
    message: (o) => {
        const shop = DB.get('shop_profile') || {};
        const bal = Payments.balance(o);
        const owes = bal > 0.009;
        const pagamento = owes ? [`💰 Falta pagar: ${fmtBRL(bal)}`, ...Pix.messageLines(bal, `PED${docNo(o)}`)].join('\n') : '';
        return fillTemplate(String(shop.readyMsgTemplate || '').trim() || DEFAULT_READY_TEMPLATE, {
            nome: firstName(o),
            pedido: docNo(o),
            produto: shortProduct(o),
            endereco: shop.address || '',
            saldo: owes ? fmtBRL(bal) : '',
            pagamento,
            grafica: shop.name || ''
        });
    },

    open: (orderId, { auto = false, onDone } = {}) => {
        const o = orderOf(orderId);
        if (!o) return;
        const when = fmtWhen(o.readyNoticeAt);
        WaMessage.open({
            title: `Avisar que o pedido Nº ${docNo(o)} ficou pronto`,
            subtitle: `${o.customerName || ''}${when ? ` · já avisado em ${when}` : ''}`,
            icon: 'notifications_active',
            message: ReadyNotice.message(o),
            phone: phoneOf(o),
            hint: `Pode editar o texto antes de enviar. Para mudar o texto de todos os avisos: <a href="#" onclick="event.preventDefault(); window.ggpEditReadyTemplate()" style="color:#075E54; font-weight:700; text-decoration:underline;">editar modelo da mensagem</a>.`,
            auto,
            onSent: () => { stampOrder(orderId, 'readyNoticeAt', 'Cliente avisado que o pedido ficou pronto (WhatsApp)'); onDone?.(); }
        });
    }
};

/** Link "editar modelo" do aviso: fecha a janela e abre Configurações no campo do modelo. */
window.ggpEditReadyTemplate = async () => {
    document.getElementById('ggp-wa-modal')?.remove();
    const [{ default: App }, { default: Settings }] = await Promise.all([import('./app.js'), import('./pages/settings.js')]);
    Settings.currentTab = 'profile';
    App.navigateTo('configuracoes');
    for (let i = 0; i < 40; i++) {
        const ta = document.getElementById('ready-msg-template');
        if (ta) { ta.scrollIntoView({ behavior: 'smooth', block: 'center' }); ta.focus({ preventScroll: true }); return; }
        await new Promise(r => setTimeout(r, 100));
    }
};

export default ReadyNotice;
