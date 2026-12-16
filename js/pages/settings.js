import DB from '../db.js';
import { esc } from '../utils.js';
import Files from '../files.js';
import { DEFAULT_READY_TEMPLATE, READY_TEMPLATE_VARS } from '../ready-notice.js';

const Settings = {
    currentTab: 'profile',

    render: (container) => {
        const DEFAULT_PROFILE = {
            name: '', cnpj: '', phone: '', email: '', instagram: '', address: '', googleReview: '',
            terms: 'Validade da proposta: 15 dias.\nInício da produção mediante aprovação final da arte e pagamento de 50% de sinal.\nVariação de cor de até 10% é considerada normal no processo gráfico.',
            paymentConditions: 'Pix ou cartão (taxas do cartão por conta do cliente)',
            pixKey: '', pixKeyType: '', pixName: '', pixCity: '', depositPct: '50', validityDays: '15', defaultDeadline: '5',
            logo: '', brandColor: '#6C2BFF', brandColor2: ''
        };
        const profile = { ...DEFAULT_PROFILE, ...(DB.get('shop_profile') || {}) };

        const me = DB.get('user') || {};
        const isAdmin = me.role === 'admin';

        container.innerHTML = `
            <div class="max-w-6xl mx-auto flex flex-col gap-8 pb-12 animate-in fade-in duration-500">
                
                <!-- Header -->
                <div class="flex flex-col md:flex-row justify-between items-end gap-4">
                    <div>
                        <h2 class="text-3xl font-black text-slate-800">Configurações</h2>
                        <p class="text-slate-500 font-medium">Gerencie os dados da sua empresa e acessos da equipe.</p>
                    </div>
                    <div class="flex gap-2 p-1 bg-slate-100 rounded-xl">
                        <button class="px-4 py-2 rounded-lg text-xs font-black transition-all ${Settings.currentTab === 'profile' ? 'bg-white text-primary shadow-sm' : 'text-slate-500 hover:text-slate-700'}" onclick="window.setSettingsTab('profile')">PERFIL DA GRÁFICA</button>
                        <button class="px-4 py-2 rounded-lg text-xs font-black transition-all ${Settings.currentTab === 'users' ? 'bg-white text-primary shadow-sm' : 'text-slate-500 hover:text-slate-700'}" onclick="window.setSettingsTab('users')">EQUIPE E ACESSOS</button>
                    </div>
                </div>

                ${Settings.currentTab === 'profile' ? `
                    <!-- PROFILE TAB (BENTO STYLE) -->
                    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        <!-- Left Column -->
                        <div class="lg:col-span-4 flex flex-col gap-6">
                            <!-- Logo Card -->
                            <div class="bg-white rounded-3xl p-8 shadow-sm border border-slate-200 flex flex-col items-center text-center relative overflow-hidden group">
                                <h3 class="text-lg font-black w-full text-left mb-6 text-slate-800">Identidade Visual</h3>
                                <div class="relative mb-6">
                                    <div id="logo-drop" class="w-36 h-36 rounded-3xl border-4 border-white shadow-xl overflow-hidden bg-slate-50 flex items-center justify-center p-3 cursor-pointer" title="Clique ou arraste sua logo">
                                        ${profile.logo
                                            ? `<img id="profile-logo-preview" alt="Logo" class="w-full h-full object-contain" src="${esc(profile.logo)}">`
                                            : `<span id="profile-logo-preview" class="material-symbols-outlined text-5xl text-slate-300">add_photo_alternate</span>`}
                                    </div>
                                    <button type="button" id="btn-logo-upload" class="absolute -bottom-2 -right-2 w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform border-4 border-white" title="Enviar logo">
                                        <span class="material-symbols-outlined text-[20px]">upload</span>
                                    </button>
                                    <input type="file" id="logo-file" accept="image/png,image/jpeg,image/webp" class="hidden">
                                </div>
                                <div class="w-full flex justify-center gap-2 -mt-2 mb-5">
                                    ${profile.logo ? `<button type="button" id="btn-logo-remove" class="text-[11px] font-bold text-slate-400 hover:text-red-500">Remover logo</button>` : `<p class="text-[11px] text-slate-400">PNG com fundo transparente fica melhor no PDF</p>`}
                                </div>
                                <div class="w-full text-left">
                                    ${[['brandColor', 'Cor principal', profile.brandColor || '#6C2BFF'], ['brandColor2', 'Cor de destaque', profile.brandColor2 || '']].map(([key, title, val]) => `
                                    <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 mt-4 first:mt-0">${title}</p>
                                    <div class="flex gap-2 flex-wrap items-center" data-swatches="${key}">
                                        ${['#6C2BFF', '#00A3E0', '#EC0C7C', '#E11D48', '#EA580C', '#059669', '#111827'].map(c => `
                                            <button type="button" data-color="${c}" class="w-8 h-8 rounded-full shadow-sm transition-all ${val.toLowerCase() === c.toLowerCase() ? 'ring-2 ring-offset-2 ring-slate-400' : ''}" style="background:${c}" title="${c}"></button>`).join('')}
                                        <label class="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 cursor-pointer !mb-0 relative overflow-hidden" title="Escolher outra cor">
                                            <span class="material-symbols-outlined text-[16px]">colorize</span>
                                            <input type="color" data-custom="${key}" value="${esc(val || '#EC0C7C')}" class="absolute inset-0 opacity-0 cursor-pointer">
                                        </label>
                                        <span data-label="${key}" class="text-xs font-bold text-slate-500 ml-1">${esc(val || 'igual à principal')}</span>
                                    </div>`).join('')}
                                    ${profile.logo ? `
                                    <button type="button" id="btn-detect-colors" class="mt-4 w-full btn-ghost !py-2 text-xs justify-center">
                                        <span class="material-symbols-outlined !text-sm">auto_awesome</span>
                                        Pegar cores da minha logo
                                    </button>` : ''}
                                </div>
                            </div>
                            
                            <!-- Success Card -->
                            <div class="bg-indigo-50/50 rounded-3xl p-6 border border-indigo-100/50">
                                <div class="flex items-start gap-4">
                                    <span class="material-symbols-outlined text-primary mt-1">info</span>
                                    <div>
                                        <h4 class="text-sm font-bold text-slate-800">Dica de Sucesso</h4>
                                        <p class="text-xs text-slate-600 mt-1 leading-relaxed">Sua logo e cores primárias serão utilizadas em todos os orçamentos e faturas enviadas aos clientes. Mantenha-os atualizados para transmitir profissionalismo.</p>
                                    </div>
                                </div>
                            </div>

                            <!-- Backup -->
                            <div class="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
                                <h3 class="text-lg font-black mb-2 flex items-center gap-2 text-slate-800">
                                    <span class="material-symbols-outlined text-primary">backup</span>
                                    Cópia de segurança
                                </h3>
                                <p class="text-xs text-slate-500 leading-relaxed mb-4">Baixa um arquivo com clientes, produtos, orçamentos, pedidos, financeiro, estoque, recibos, encomendas e o perfil da gráfica. Guarde no Google Drive ou num pendrive.</p>
                                ${(() => {
                                    const last = localStorage.getItem('ggp__last_backup');
                                    if (!last) return `<p class="text-[11px] font-bold mb-3" style="color:#B45309;">Nenhuma cópia baixada neste aparelho ainda.</p>`;
                                    const days = Math.floor((Date.now() - new Date(last)) / 86400000);
                                    const when = new Date(last).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
                                    return `<p class="text-[11px] font-bold mb-3" style="color:${days > 30 ? '#B45309' : '#047857'};">Última cópia neste aparelho: ${when}${days > 30 ? ` (há ${days} dias, vale baixar outra)` : ''}</p>`;
                                })()}
                                <button type="button" id="btn-backup" class="btn-primary w-full justify-center py-3 rounded-2xl">
                                    <span class="material-symbols-outlined">download</span>
                                    Baixar backup
                                </button>
                                <p class="text-[11px] text-slate-400 mt-3">Fotos e arquivos de corte continuam na nuvem; o backup guarda só os nomes e links deles.</p>
                            </div>
                        </div>

                        <!-- Right Column: Forms -->
                        <div class="lg:col-span-8 flex flex-col gap-6">
                            <!-- Company Details -->
                            <div class="bg-white rounded-3xl p-8 shadow-sm border border-slate-200">
                                <h3 class="text-lg font-black mb-6 flex items-center gap-2 text-slate-800">
                                    <span class="material-symbols-outlined text-primary">storefront</span>
                                    Dados Cadastrais
                                </h3>
                                <form id="form-shop-profile" class="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div class="col-span-1 md:col-span-2">
                                        <label class="text-xs font-black text-slate-400 uppercase mb-1 block">Nome da Gráfica</label>
                                        <input type="text" name="name" value="${esc(profile.name)}" placeholder="Ex: Gráfica Arteflix" class="w-full">
                                    </div>
                                    <div>
                                        <label class="text-xs font-black text-slate-400 uppercase mb-1 block">CNPJ</label>
                                        <input type="text" name="cnpj" value="${esc(profile.cnpj)}" class="w-full">
                                    </div>
                                    <div>
                                        <label class="text-xs font-black text-slate-400 uppercase mb-1 block">WhatsApp</label>
                                        <input type="text" name="phone" value="${esc(profile.phone)}" class="w-full">
                                    </div>
                                    <div>
                                        <label class="text-xs font-black text-slate-400 uppercase mb-1 block">E-mail de Contato</label>
                                        <input type="email" name="email" value="${esc(profile.email)}" class="w-full">
                                    </div>
                                    <div>
                                        <label class="text-xs font-black text-slate-400 uppercase mb-1 block">Instagram</label>
                                        <input type="text" name="instagram" value="${esc(profile.instagram)}" class="w-full">
                                    </div>
                                    <div class="col-span-1 md:col-span-2">
                                        <label class="text-xs font-black text-slate-400 uppercase mb-1 block">Endereço Completo</label>
                                        <input type="text" name="address" value="${esc(profile.address)}" class="w-full">
                                    </div>
                                    <div class="col-span-1 md:col-span-2">
                                        <label class="text-xs font-black text-slate-400 uppercase mb-1 block">Link de avaliação no Google</label>
                                        <input type="url" name="googleReview" value="${esc(profile.googleReview || 'https://g.page/r/CTE2y9jOOEIuEBM/review')}" placeholder="https://g.page/r/..." class="w-full">
                                        <p class="text-[11px] text-slate-400 mt-1">No Google Meu Negócio: <b>Pedir avaliações</b> → copiar link. Usado na mensagem enviada depois de cada entrega.</p>
                                    </div>

                                    <div class="col-span-1 md:col-span-2 pt-6 mt-6 border-t border-dashed border-slate-200">
                                        <h3 class="text-lg font-black mb-6 flex items-center gap-2 text-slate-800">
                                            <span class="material-symbols-outlined text-primary">request_quote</span>
                                            Dados para Orçamento
                                        </h3>
                                        <div class="space-y-5">
                                            <div>
                                                <label class="text-xs font-black text-slate-400 uppercase mb-1 block">Termos & Condições Padrão</label>
                                                <textarea name="terms" class="w-full h-32 resize-none">${esc(profile.terms)}</textarea>
                                            </div>
                                            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                                                <div>
                                                    <label class="text-xs font-black text-slate-400 uppercase mb-1 block">Condições de Pagamento</label>
                                                    <input type="text" name="paymentConditions" value="${esc(profile.paymentConditions)}" class="w-full">
                                                </div>
                                                <div>
                                                    <label class="text-xs font-black text-slate-400 uppercase mb-1 block">Prazo Padrão (Dias Úteis)</label>
                                                    <input type="number" name="defaultDeadline" value="${esc(profile.defaultDeadline)}" min="1" class="w-full">
                                                </div>
                                                <div>
                                                    <label class="text-xs font-black text-slate-400 uppercase mb-1 block">Chave Pix (aparece no PDF)</label>
                                                    <input type="text" name="pixKey" value="${esc(profile.pixKey)}" placeholder="CNPJ, e-mail, telefone ou aleatória" class="w-full">
                                                </div>
                                                <div>
                                                    <label class="text-xs font-black text-slate-400 uppercase mb-1 block">Tipo da chave Pix</label>
                                                    <select name="pixKeyType" class="w-full">
                                                        ${[['', 'Detectar automaticamente'], ['phone', 'Celular'], ['cnpj', 'CNPJ'], ['cpf', 'CPF'], ['email', 'E-mail'], ['evp', 'Aleatória']].map(([v, l]) => `<option value="${v}" ${profile.pixKeyType === v ? 'selected' : ''}>${l}</option>`).join('')}
                                                    </select>
                                                    <p class="text-[11px] text-slate-400 mt-1">Usado no Pix copia e cola das mensagens. Celular e CPF têm 11 dígitos: escolha o tipo certo.</p>
                                                </div>
                                                <div>
                                                    <label class="text-xs font-black text-slate-400 uppercase mb-1 block">Nome do recebedor (Pix)</label>
                                                    <input type="text" name="pixName" value="${esc(profile.pixName)}" placeholder="Igual ao do banco (até 25 letras)" maxlength="25" class="w-full">
                                                </div>
                                                <div>
                                                    <label class="text-xs font-black text-slate-400 uppercase mb-1 block">Cidade (Pix)</label>
                                                    <input type="text" name="pixCity" value="${esc(profile.pixCity)}" placeholder="Maceió" maxlength="15" class="w-full">
                                                </div>
                                                <div>
                                                    <label class="text-xs font-black text-slate-400 uppercase mb-1 block">Sinal para confirmar (%)</label>
                                                    <input type="number" name="depositPct" value="${esc(profile.depositPct)}" min="0" max="100" step="1" class="w-full">
                                                    <p class="text-[11px] text-slate-400 mt-1">Vai como Pix copia e cola na mensagem do orçamento. 0 = não mandar.</p>
                                                </div>
                                                <div>
                                                    <label class="text-xs font-black text-slate-400 uppercase mb-1 block">Validade do Orçamento (dias)</label>
                                                    <input type="number" name="validityDays" value="${esc(profile.validityDays)}" min="1" class="w-full">
                                                </div>
                                                <div class="md:col-span-2">
                                                    <label class="text-xs font-black text-slate-400 uppercase mb-1 block">Página de aprovação do orçamento (link para o cliente)</label>
                                                    <input type="url" name="approvalUrl" value="${esc(profile.approvalUrl || '')}" placeholder="https://ericleyalves.github.io/Gestor-Gr-fica-Pro/aprovar.html" class="w-full">
                                                    <p class="text-[11px] mt-1 text-slate-400">Deixe em branco para usar o endereço padrão.</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div class="col-span-1 md:col-span-2 pt-6 mt-6 border-t border-dashed border-slate-200">
                                        <h3 class="text-lg font-black mb-2 flex items-center gap-2 text-slate-800">
                                            <span class="material-symbols-outlined text-primary">chat</span>
                                            Mensagens do WhatsApp
                                        </h3>
                                        <p class="text-xs text-slate-500 mb-5">O texto que abre quando você avisa o cliente. Ainda dá para mexer em cada mensagem antes de enviar.</p>
                                        <div class="flex items-center justify-between gap-2 mb-1">
                                            <label for="ready-msg-template" class="text-xs font-black text-slate-400 uppercase block !mb-0">Aviso de pedido pronto</label>
                                            <button type="button" id="btn-ready-tpl-reset" class="text-[11px] font-bold text-slate-400 hover:text-primary">Voltar ao texto padrão</button>
                                        </div>
                                        <textarea id="ready-msg-template" name="readyMsgTemplate" spellcheck="false" class="w-full h-64 resize-y" style="font-size:14px; line-height:1.5;">${esc(String(profile.readyMsgTemplate || '').trim() || DEFAULT_READY_TEMPLATE)}</textarea>
                                        <p class="text-[11px] text-slate-400 mt-2 mb-2">Clique para inserir onde está o cursor. O que estiver vazio some sozinho (sem endereço, a linha do endereço não vai; pedido já pago, o Pix não vai).</p>
                                        <div class="flex flex-wrap gap-2">
                                            ${READY_TEMPLATE_VARS.map(([k, label]) => `
                                                <button type="button" data-tpl-var="${k}" title="${esc(label)}" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-primary text-xs font-bold text-slate-600">{${k}} <span class="font-medium text-slate-400">${esc(label.split(' (')[0])}</span></button>`).join('')}
                                        </div>
                                    </div>

                                    <div class="col-span-1 md:col-span-2 pt-8 flex justify-end">
                                        <button type="submit" class="btn-primary px-12 py-3 rounded-2xl shadow-lg shadow-indigo-200">
                                            Salvar Alterações
                                            <span class="material-symbols-outlined">check_circle</span>
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                ` : `
                    <!-- USERS TAB -->
                    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div class="lg:col-span-2 section-card">
                            <div class="section-header">
                                <div class="section-icon"><span class="material-symbols-outlined">manage_accounts</span></div>
                                <h4 class="section-title">Equipe e Acessos</h4>
                            </div>
                            <div id="team-list" class="space-y-3 mt-6">
                                <p class="text-sm text-slate-400 italic">Carregando equipe...</p>
                            </div>
                        </div>

                        <div class="flex flex-col gap-8">
                            ${isAdmin ? `
                            <div class="section-card bg-slate-50/50">
                                <div class="section-header">
                                    <div class="section-icon"><span class="material-symbols-outlined">person_add</span></div>
                                    <h4 class="section-title">Convidar Membro</h4>
                                </div>
                                <form id="form-new-user" class="space-y-4 mt-6">
                                    <div>
                                        <label class="text-xs font-black text-slate-400 uppercase mb-1 block">Nome Completo</label>
                                        <input type="text" id="u-name" required placeholder="Ex: João Silva">
                                    </div>
                                    <div>
                                        <label class="text-xs font-black text-slate-400 uppercase mb-1 block">E-mail</label>
                                        <input type="email" id="u-email" required placeholder="joao@grafica.com">
                                    </div>
                                    <div>
                                        <label class="text-xs font-black text-slate-400 uppercase mb-1 block">Senha inicial (mín. 8)</label>
                                        <input type="password" id="u-pass" minlength="8" autocomplete="new-password" placeholder="Deixe vazio se a conta já existe">
                                    </div>
                                    <div>
                                        <label class="text-xs font-black text-slate-400 uppercase mb-1 block">Acesso</label>
                                        <select id="u-role">
                                            <option value="user">Vendedor</option>
                                            <option value="admin">Admin</option>
                                        </select>
                                    </div>
                                    <button type="submit" class="btn-primary w-full py-3 mt-4">Liberar Acesso</button>
                                    <p class="text-[11px] text-slate-400">O membro recebe um e-mail para confirmar a conta antes do primeiro login.</p>
                                </form>
                            </div>` : ''}

                            <div class="section-card">
                                <div class="section-header">
                                    <div class="section-icon"><span class="material-symbols-outlined">key</span></div>
                                    <h4 class="section-title">Alterar Minha Senha</h4>
                                </div>
                                <form id="form-change-pass" class="space-y-4 mt-6">
                                    <div>
                                        <label class="text-xs font-black text-slate-400 uppercase mb-1 block">Nova senha (mín. 8)</label>
                                        <input type="password" id="new-pass" minlength="8" required autocomplete="new-password">
                                    </div>
                                    <div>
                                        <label class="text-xs font-black text-slate-400 uppercase mb-1 block">Repita a nova senha</label>
                                        <input type="password" id="new-pass2" minlength="8" required autocomplete="new-password">
                                    </div>
                                    <button type="submit" class="btn-primary w-full py-3">Salvar Nova Senha</button>
                                </form>
                            </div>
                        </div>
                    </div>
                `}
            </div>
        `;

        Settings.initEvents(container);
    },

    initEvents: (container) => {
        // Tab switching
        window.setSettingsTab = (tab) => {
            Settings.currentTab = tab;
            Settings.render(container);
        };

        // ---- Identidade visual (logo + cor) — salvam na hora, sem precisar do botão Salvar ----
        const toastMsg = (msg, type) => import('../app.js').then(m => m.default.toast(msg, type));
        const saveProfilePatch = (patch) => DB.save('shop_profile', { ...(DB.get('shop_profile') || {}), ...patch });

        const logoFile = document.getElementById('logo-file');
        const uploadLogo = async (file) => {
            if (!file) return;
            const preview = document.getElementById('logo-drop');
            const old = (DB.get('shop_profile') || {}).logo;
            preview.innerHTML = `<span class="material-symbols-outlined animate-spin text-4xl text-primary">progress_activity</span>`;
            try {
                // Lado maior 800px: nítido no PDF e leve. PNG/WEBP mantêm a transparência.
                const blob = await Files.resizeImage(file, 800);
                const url = await DB.uploadImage('brand', blob);
                saveProfilePatch({ logo: url });
                if (old && old !== url) DB.removeImage(old);
                // Se a cor ainda é a padrão do sistema, já aplica a paleta da logo
                const cur = DB.get('shop_profile') || {};
                const isDefault = !cur.brandColor || cur.brandColor.toLowerCase() === '#6c2bff';
                let applied = '';
                if (isDefault) {
                    try {
                        const [c1, c2] = await Files.dominantColors(url);
                        if (c1) { saveProfilePatch({ brandColor: c1, brandColor2: c2 || c1 }); applied = ' Cores da marca aplicadas.'; }
                    } catch (e) { console.warn('Não foi possível ler as cores da logo:', e); }
                }
                toastMsg('Logo atualizada!' + applied);
            } catch (e) {
                console.error(e);
                toastMsg('Falha ao enviar a logo: ' + (e.message || 'erro na nuvem'), 'error');
            }
            Settings.render(container);
        };
        const drop = document.getElementById('logo-drop');
        document.getElementById('btn-logo-upload')?.addEventListener('click', () => logoFile.click());
        drop?.addEventListener('click', () => logoFile.click());
        drop?.addEventListener('dragover', (e) => e.preventDefault());
        drop?.addEventListener('drop', (e) => { e.preventDefault(); uploadLogo(e.dataTransfer.files[0]); });
        logoFile?.addEventListener('change', () => { uploadLogo(logoFile.files[0]); logoFile.value = ''; });
        document.getElementById('btn-logo-remove')?.addEventListener('click', () => {
            const old = (DB.get('shop_profile') || {}).logo;
            saveProfilePatch({ logo: '' });
            if (old) DB.removeImage(old);
            Settings.render(container);
        });

        /** key: 'brandColor' (principal) | 'brandColor2' (destaque) */
        const setBrandColor = (key, c, silent) => {
            saveProfilePatch({ [key]: c });
            document.querySelectorAll(`[data-swatches="${key}"] [data-color]`).forEach(b => {
                const on = b.dataset.color.toLowerCase() === c.toLowerCase();
                ['ring-2', 'ring-offset-2', 'ring-slate-400'].forEach(k => b.classList.toggle(k, on));
            });
            const lbl = document.querySelector(`[data-label="${key}"]`);
            if (lbl) lbl.textContent = c;
            if (!silent) toastMsg('Cor salva');
        };
        document.querySelectorAll('[data-swatches]').forEach(group => {
            const key = group.dataset.swatches;
            group.querySelectorAll('[data-color]').forEach(b => b.addEventListener('click', () => setBrandColor(key, b.dataset.color)));
            group.querySelector('[data-custom]')?.addEventListener('change', (e) => setBrandColor(key, e.target.value));
        });

        document.getElementById('btn-detect-colors')?.addEventListener('click', async () => {
            try {
                const [c1, c2] = await Files.dominantColors((DB.get('shop_profile') || {}).logo);
                if (!c1) return toastMsg('Não encontrei cores marcantes na logo.', 'error');
                setBrandColor('brandColor', c1, true);
                setBrandColor('brandColor2', c2 || c1, true);
                toastMsg(`Cores aplicadas: ${c1}${c2 ? ' + ' + c2 : ''}`);
            } catch (e) {
                console.error(e);
                toastMsg('Não foi possível ler as cores da logo.', 'error');
            }
        });

        // Cópia de segurança: baixa um .json com tudo
        document.getElementById('btn-backup')?.addEventListener('click', async (e) => {
            const btn = e.currentTarget;
            const label = btn.innerHTML;
            btn.disabled = true;
            btn.innerHTML = `<span class="material-symbols-outlined animate-spin">progress_activity</span> Preparando...`;
            try {
                const data = await DB.exportAll();
                const stamp = new Date().toLocaleDateString('sv-SE');   // AAAA-MM-DD
                const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = `Backup Gestor Grafico ${stamp}.json`;
                document.body.appendChild(a); a.click(); a.remove();
                setTimeout(() => URL.revokeObjectURL(a.href), 10000);
                localStorage.setItem('ggp__last_backup', data.exportedAt);
                const c = data.counts;
                toastMsg(`Backup baixado: ${c.customers} clientes, ${c.orders} pedidos, ${c.quotes} orçamentos, ${c.products} produtos.`, 'success');
                Settings.render(container);
            } catch (err) {
                console.error(err);
                toastMsg('Não foi possível gerar o backup: ' + (err.message || 'erro'), 'error');
                btn.disabled = false;
                btn.innerHTML = label;
            }
        });

        // Modelo do aviso de pedido pronto: atalhos de variáveis + voltar ao padrão
        const tplArea = document.getElementById('ready-msg-template');
        document.querySelectorAll('[data-tpl-var]').forEach(b => b.addEventListener('click', () => {
            const ins = `{${b.dataset.tplVar}}`;
            const { selectionStart: s, selectionEnd: f, value } = tplArea;
            tplArea.value = value.slice(0, s) + ins + value.slice(f);
            tplArea.focus();
            tplArea.selectionStart = tplArea.selectionEnd = s + ins.length;
        }));
        document.getElementById('btn-ready-tpl-reset')?.addEventListener('click', () => {
            tplArea.value = DEFAULT_READY_TEMPLATE;
            tplArea.focus();
            toastMsg('Texto padrão de volta. Clique em Salvar Alterações para guardar.');
        });

        // Profile Form
        const formProfile = document.getElementById('form-shop-profile');
        if (formProfile) {
            formProfile.onsubmit = (e) => {
                e.preventDefault();
                const formData = new FormData(formProfile);
                const data = Object.fromEntries(formData.entries());
                // Igual ao padrão (ou vazio) = guarda vazio, para seguir o padrão do sistema
                const tpl = String(data.readyMsgTemplate || '').replace(/\r\n/g, '\n').trim();
                data.readyMsgTemplate = tpl === DEFAULT_READY_TEMPLATE ? '' : tpl;

                // Keep the existing logo link for now
                const currentProfile = DB.get('shop_profile') || {};
                const updatedProfile = { ...currentProfile, ...data };
                
                DB.save('shop_profile', updatedProfile);
                import('../app.js').then(m => m.default.toast('Configurações da gráfica salvas!', 'success'));
            };
        }

        if (Settings.currentTab === 'users') Settings.loadTeam(container);

        const toast = (msg, type) => import('../app.js').then(m => m.default.toast(msg, type));

        // Liberar novo membro (somente admin; o banco também bloqueia via RLS)
        const formUser = document.getElementById('form-new-user');
        if (formUser) {
            formUser.onsubmit = async (e) => {
                e.preventDefault();
                const btn = formUser.querySelector('button[type="submit"]');
                btn.disabled = true;
                const { error, partial } = await DB.addMember({
                    name: document.getElementById('u-name').value.trim(),
                    email: document.getElementById('u-email').value,
                    password: document.getElementById('u-pass').value,
                    role: document.getElementById('u-role').value
                });
                btn.disabled = false;
                if (error) {
                    toast(partial ? `Acesso liberado, mas a conta não foi criada: ${error.message}` : 'Não foi possível liberar o acesso (apenas admins podem).', 'error');
                } else {
                    toast('Acesso liberado! Peça para o membro confirmar o e-mail.');
                    formUser.reset();
                }
                Settings.loadTeam(container);
            };
        }

        // Trocar a própria senha
        const formPass = document.getElementById('form-change-pass');
        if (formPass) {
            formPass.onsubmit = async (e) => {
                e.preventDefault();
                const p1 = document.getElementById('new-pass').value;
                const p2 = document.getElementById('new-pass2').value;
                if (p1 !== p2) return toast('As senhas não conferem.', 'error');
                const { error } = await DB.changePassword(p1);
                if (error) return toast(`Erro ao alterar senha: ${error.message}`, 'error');
                formPass.reset();
                toast('Senha alterada com sucesso!');
            };
        }

        // Remover membro
        window.deleteUser = (email) => {
            import('../app.js').then(m => {
                m.default.confirm({
                    title: 'Remover Membro?',
                    message: 'Este usuário não poderá mais acessar o painel.',
                    type: 'danger',
                    onConfirm: async () => {
                        const { error } = await DB.removeMember(email);
                        m.default.toast(error ? 'Não foi possível remover.' : 'Membro removido.', error ? 'error' : 'success');
                        Settings.loadTeam(container);
                    }
                });
            });
        };
    },

    loadTeam: async (container) => {
        const list = container.querySelector('#team-list');
        if (!list) return;
        const me = DB.get('user') || {};
        if (!DB.ready()) { list.innerHTML = '<p class="text-sm text-red-500">Sem conexão com o servidor.</p>'; return; }
        const { data, error } = await DB.listTeam();
        if (error) { list.innerHTML = '<p class="text-sm text-red-500">Não foi possível carregar a equipe.</p>'; return; }
        list.innerHTML = data.map(u => `
            <div class="flex items-center justify-between p-4 rounded-2xl border border-slate-100 bg-slate-50/50">
                <div class="flex items-center gap-4">
                    <div class="w-12 h-12 rounded-full flex items-center justify-center text-white font-black text-sm" style="background:linear-gradient(135deg,var(--primary),#4B1FD1);">
                        ${esc((u.name || u.email).substring(0, 2).toUpperCase())}
                    </div>
                    <div>
                        <p class="text-sm font-black text-slate-800">${esc(u.name || '—')}</p>
                        <p class="text-xs font-bold text-slate-400">${esc(u.email)}</p>
                    </div>
                </div>
                <div class="flex items-center gap-4">
                    <span class="badge ${u.role === 'admin' ? 'badge-purple' : 'badge-green'}">${u.role === 'admin' ? 'Admin' : 'Vendedor'}</span>
                    ${me.role === 'admin' && u.email !== me.email ? `<button data-email="${esc(u.email)}" class="btn-del-member text-slate-300 hover:text-red-500 transition-colors"><span class="material-symbols-outlined">delete</span></button>` : ''}
                </div>
            </div>
        `).join('') || '<p class="text-sm text-slate-400 italic">Nenhum membro.</p>';
        list.querySelectorAll('.btn-del-member').forEach(b => b.onclick = () => window.deleteUser(b.dataset.email));
    }
};

export default Settings;
