// Monta o e-mail do mini diagnóstico a partir dos dados gerados (JSON) e do pedido.
import {esc} from './_sanity.js';

const MONO = "font-family:'Courier New',monospace;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#8C162C;";
const SERIF = "font-family:Georgia,'Times New Roman',serif;font-weight:normal;";
const LINHA = 'border-bottom:1px solid #C98A95;';
const SELO = {
  bom: ['BOM', '#C7B73E', '#1E1E1E'],
  atencao: ['ATENÇÃO', '#FBB94B', '#1E1E1E'],
  prioridade: ['PRIORIDADE', '#F8B6B8', '#8C162C'],
};
const WA = 'https://wa.me/5531995448017?text=' + encodeURIComponent('Oi, Helen! Recebi o mini diagnóstico e quero conversar sobre a análise completa.');

export function dataHoje() {
  return new Date().toLocaleDateString('pt-BR', {day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Sao_Paulo'});
}

export function relatorioHTML(r, p) {
  const nome = (p.nome || '').trim().split(/\s+/)[0] || '';
  const placar = (r.placar || []).slice(0, 4).map((x) => {
    const [t, bg, cor] = SELO[x.nivel] || SELO.atencao;
    return `<tr><td style="padding:14px 0;${LINHA}"><strong>${esc(x.criterio)}</strong><br><span style="color:#333333;">${esc(x.leitura)}</span></td><td align="right" style="padding:14px 0 14px 12px;${LINHA}white-space:nowrap;"><span style="background:${bg};color:${cor};padding:5px 10px;font-family:'Courier New',monospace;font-size:11px;font-weight:bold;letter-spacing:.1em;">${t}</span></td></tr>`;
  }).join('');
  const conc = (r.concorrentes || []).slice(0, 3);
  const cab = ['Você', ...conc.map((c) => c.nome || '')];
  const linhas = (r.comparacao || []).slice(0, 5).map((l) => {
    const vals = [l.voce, ...(l.concorrentes || [])].slice(0, cab.length);
    return `<tr><td style="padding:10px 8px;border-top:1px solid #C98A95;">${esc(l.criterio)}</td>${vals.map((v, i) => `<td style="padding:10px 8px;border-top:1px solid #C98A95;${i === 0 ? 'font-weight:bold;' : ''}">${esc(v)}</td>`).join('')}</tr>`;
  }).join('');
  const tabela = conc.length ? `
  <tr><td style="padding:28px 32px 8px;">
    <p style="margin:0 0 12px;${MONO}">02 · Você e ${conc.length === 1 ? 'um concorrente' : conc.length + ' concorrentes'}</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;border:1px solid #000000;">
      <tr style="background:#F8B6B8;color:#8C162C;"><td style="padding:10px 8px;"></td>${cab.map((c, i) => `<td style="padding:10px 8px;${i === 0 ? 'font-weight:bold;' : ''}">${esc(c)}</td>`).join('')}</tr>
      ${linhas}
    </table>
    ${conc.some((c) => c.link) ? `<p style="margin:10px 0 0;font-size:12px;color:#333333;">${conc.filter((c) => c.link).map((c) => `${esc(c.nome)}: ${esc(c.link)}`).join(' · ')}</p>` : ''}
  </td></tr>` : '';
  const achados = (r.achados || []).slice(0, 3).map((a, i) =>
    `<tr><td valign="top" style="padding:16px 14px 16px 0;${LINHA}${SERIF}font-size:30px;color:#F37521;width:36px;">${i + 1}</td><td style="padding:16px 0;${LINHA}"><strong>${esc(a.titulo)}</strong> ${esc(a.texto)}</td></tr>`).join('');
  const local = [p.negocio, p.cidade].filter(Boolean).join(' · ');

  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Seu mini diagnóstico · Hellou</title></head>
<body style="margin:0;padding:0;background:#EAE2B1;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EAE2B1;"><tr><td align="center" style="padding:32px 12px;">
<table role="presentation" width="640" cellpadding="0" cellspacing="0" style="width:100%;max-width:640px;background:#FDFBF4;border:1px solid #000000;font-family:Arial,Helvetica,sans-serif;color:#1E1E1E;">
  <tr><td style="padding:22px 32px;border-bottom:1px solid #000000;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
    <td style="${SERIF}font-size:26px;letter-spacing:.02em;color:#8C162C;text-transform:uppercase;">Hellou</td>
    <td align="right" style="${MONO}">Mini diagnóstico · ${dataHoje()}</td></tr></table></td></tr>
  <tr><td style="padding:40px 32px 8px;">
    <p style="margin:0;${MONO}">${esc(local)}</p>
    <h1 style="margin:14px 0 0;${SERIF}font-size:36px;line-height:1.05;text-transform:uppercase;color:#8C162C;">Oi${nome ? ', ' + esc(nome) : ''}. Aqui está a leitura do seu negócio on-line.</h1>
    <p style="margin:22px 0 0;font-size:17px;line-height:1.6;">Em uma frase: <strong>${esc(r.resumo)}</strong></p>
  </td></tr>
  <tr><td style="padding:28px 32px 8px;">
    <p style="margin:0 0 12px;${MONO}">01 · Como você aparece hoje</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #C98A95;font-size:15px;">${placar}</table>
  </td></tr>
  ${tabela}
  <tr><td style="padding:28px 32px 8px;">
    <p style="margin:0 0 4px;${MONO}">03 · Três achados</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:16px;line-height:1.55;">${achados}</table>
  </td></tr>
  <tr><td style="padding:28px 32px 8px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FBB94B;border:1px solid #000000;"><tr><td style="padding:22px 24px;">
    <p style="margin:0;${MONO}">04 · Uma ação para esta semana</p>
    <p style="margin:10px 0 0;font-size:17px;line-height:1.55;color:#1E1E1E;"><strong>${esc(r.acao?.titulo)}</strong> ${esc(r.acao?.texto)}</p>
  </td></tr></table></td></tr>
  <tr><td style="padding:36px 32px 40px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#8C162C;"><tr><td style="padding:32px 28px;">
    <p style="margin:0;${SERIF}font-size:28px;line-height:1.1;text-transform:uppercase;color:#F9FAF5;">Quer saber como resolver isso no seu negócio?</p>
    <p style="margin:14px 0 0;font-size:16px;line-height:1.55;color:#F8F4D1;">Este foi um retrato rápido. Na análise completa, eu olho com você os dados que só você tem, converso sobre o seu momento e monto um plano de ação para a marca e o site.</p>
    <p style="margin:22px 0 0;"><a href="${WA}" style="display:inline-block;background:#F9FAF5;color:#8C162C;font-family:'Courier New',monospace;font-size:12px;font-weight:bold;letter-spacing:.14em;text-transform:uppercase;text-decoration:none;padding:16px 20px;">Quero a análise completa →</a></p>
    <p style="margin:16px 0 0;font-size:14px;color:#F8B6B8;">Helen Louise · Fundadora da Hellou</p>
  </td></tr></table></td></tr>
  <tr><td style="padding:20px 32px;border-top:1px solid #000000;background:#C7B73E;color:#8C162C;font-size:12px;line-height:1.6;">
    Leitura automática feita com dados públicos ${esc(r.fontes || 'da internet')}, sem revisão humana. Pode conter imprecisões.<br>
    Hellou Creative Design Studio · Belo Horizonte, MG · <a href="https://hcdstudio.com.br" style="color:#8C162C;">hcdstudio.com.br</a>
  </td></tr>
</table></td></tr></table></body></html>`;
}

export function relatorioTexto(r) {
  const l = [`Em uma frase: ${r.resumo}`, '', 'Como você aparece hoje:'];
  (r.placar || []).forEach((x) => l.push(`- ${x.criterio}: ${(SELO[x.nivel] || SELO.atencao)[0]}. ${x.leitura}`));
  l.push('', 'Três achados:');
  (r.achados || []).forEach((a, i) => l.push(`${i + 1}. ${a.titulo} ${a.texto}`));
  l.push('', `Uma ação para esta semana: ${r.acao?.titulo} ${r.acao?.texto}`, '', `Quer a análise completa? ${WA}`, '', 'Leitura automática feita com dados públicos, sem revisão humana.');
  return l.join('\n');
}

export function leadHTML(p, extra) {
  const campos = [['Nome', p.nome], ['E-mail', p.email], ['WhatsApp', p.whatsapp], ['Negócio', p.negocio], ['Cidade', p.cidade], ['Site', p.site], ['Instagram', p.instagram], ['Segmento', p.segmento], ['Desafio', p.desafio], ['Concorrentes citados', p.concorrentes], ['Origem', [p.utm_source, p.utm_medium, p.utm_campaign].filter(Boolean).join(' / ')]];
  const wa = (p.whatsapp || '').replace(/\D/g, '');
  return `<div style="font-family:Arial,sans-serif;font-size:14px;color:#1E1E1E;max-width:640px;margin:0 auto;padding:20px;">
  <p style="${MONO}">Novo pedido de mini diagnóstico</p>
  ${extra ? `<p style="background:#F8B6B8;padding:12px;border:1px solid #000;">${esc(extra)}</p>` : ''}
  <table cellpadding="6" style="border-collapse:collapse;width:100%;">${campos.filter(([, v]) => v).map(([k, v]) => `<tr><td style="border-bottom:1px solid #ddd;color:#8C162C;white-space:nowrap;">${k}</td><td style="border-bottom:1px solid #ddd;">${esc(v)}</td></tr>`).join('')}</table>
  ${wa ? `<p><a href="https://wa.me/55${wa.replace(/^55/, '')}" style="color:#8C162C;">Abrir conversa no WhatsApp</a></p>` : ''}
  <p style="color:#666;">O relatório enviado ao lead vem logo abaixo.</p><hr></div>`;
}
