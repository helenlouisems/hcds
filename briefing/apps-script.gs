/**
 * Hellou · recebimento do briefing (hcdstudio.com.br/briefing)
 *
 * O que faz, a cada briefing enviado:
 *  1. grava uma linha na planilha "Briefing Hellou (respostas)" (aba Respostas);
 *  2. cria a pasta do cliente em Hellou/Clientes com as 6 subpastas, se ainda não existir;
 *  3. salva as imagens de referência e um documento com todas as respostas em "02 Briefing e Materiais";
 *  4. copia o contrato-modelo para "01 Proposta e Contrato", com o nome do cliente preenchido;
 *  5. manda um e-mail para você com os links.
 * Enquanto o cliente responde, guarda o rascunho (aba Rascunhos) para ele continuar de outro aparelho.
 *
 * COMO INSTALAR (uma vez, uns 10 minutos):
 *  a) Crie uma planilha vazia no Drive chamada "Briefing Hellou (respostas)".
 *  b) Nela: Extensões > Apps Script. Apague o que estiver lá e cole este arquivo inteiro.
 *  c) Preencha PASTA_CLIENTES_ID abaixo com o ID da pasta Hellou/Clientes (o trecho da URL depois de /folders/).
 *  d) Implantar > Nova implantação > tipo "App da Web". Executar como: Eu. Quem pode acessar: Qualquer pessoa.
 *  e) Autorize o acesso quando o Google pedir. Copie a URL que termina em /exec.
 *  f) No arquivo briefing/index.html do site, cole essa URL em ENDPOINT e publique.
 * Para mudar o script depois: Implantar > Gerenciar implantações > editar > Nova versão (a URL continua a mesma).
 */
const PASTA_CLIENTES_ID = 'COLE_AQUI_O_ID_DA_PASTA_Hellou_Clientes';
const CONTRATO_MODELO_ID = '17RYcTVPhTweiOngvC01ATh_Z26iG6yHJAviyyQj53eQ';
const SUBPASTAS = ['01 Proposta e Contrato', '02 Briefing e Materiais', '03 Estratégia', '04 Criação', '05 Entrega Final', '06 Financeiro'];
const EMAIL_AVISO = ''; // vazio = o e-mail da conta que publicou o script

function doGet(e) {
  const id = String((e && e.parameter && e.parameter.id) || '');
  if (!id) return json_({ ok: false, erro: 'sem id' });
  const sh = aba_('Rascunhos', ['id', 'atualizado', 'etapa', 'respostas']);
  const row = linhaDoId_(sh, id);
  if (!row) return json_({ ok: true, respostas: null });
  const v = sh.getRange(row, 1, 1, 4).getValues()[0];
  return json_({ ok: true, etapa: v[2], respostas: JSON.parse(v[3] || '{}') });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.tipo === 'rascunho') return json_(salvarRascunho_(d));
    if (d.tipo === 'final') return json_(receberFinal_(d));
    return json_({ ok: false, erro: 'tipo desconhecido' });
  } catch (err) {
    return json_({ ok: false, erro: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function salvarRascunho_(d) {
  if (!d.id) return { ok: false, erro: 'sem id' };
  const sh = aba_('Rascunhos', ['id', 'atualizado', 'etapa', 'respostas']);
  const valores = [d.id, new Date(), d.etapa || '', JSON.stringify(d.respostas || {})];
  const row = linhaDoId_(sh, d.id);
  if (row) sh.getRange(row, 1, 1, 4).setValues([valores]); else sh.appendRow(valores);
  return { ok: true };
}

function receberFinal_(d) {
  const conf = (d.respostas && d.respostas.confirma) || {};
  const marca = String(conf.marca || 'Novo cliente').trim();
  const nome = String(conf.nome || marca).trim();

  // 1. planilha: uma coluna por pergunta, na ordem do briefing
  const cab = ['Recebido em', 'ID do projeto', 'Serviços', 'Minutos'].concat((d.resumo || []).map(r => r.pergunta)).concat(['JSON completo']);
  const sh = aba_('Respostas', cab);
  if (sh.getLastColumn() < cab.length) sh.getRange(1, 1, 1, cab.length).setValues([cab]);
  const minutos = d.inicio ? Math.round((new Date(d.fim) - new Date(d.inicio)) / 60000) : '';
  sh.appendRow([new Date(), d.id || '', (d.servicos || []).join(', '), minutos].concat((d.resumo || []).map(r => r.resposta)).concat([JSON.stringify(d.respostas)]));

  // 2. pasta do cliente
  const raiz = DriveApp.getFolderById(PASTA_CLIENTES_ID);
  const it = raiz.getFoldersByName(marca);
  const pasta = it.hasNext() ? it.next() : raiz.createFolder(marca);
  SUBPASTAS.forEach(n => { if (!pasta.getFoldersByName(n).hasNext()) pasta.createFolder(n); });
  const sub = n => pasta.getFoldersByName(n).next();

  // 3. imagens e documento com as respostas
  const materiais = sub(SUBPASTAS[1]);
  (d.arquivos || []).forEach((f, i) => {
    const blob = Utilities.newBlob(Utilities.base64Decode(f.b64), 'image/jpeg', (i + 1) + ' - ' + (f.nome || 'referencia.jpg'));
    materiais.createFile(blob);
  });
  const doc = DocumentApp.create('Briefing - ' + marca);
  const body = doc.getBody();
  body.appendParagraph('Briefing · ' + marca).setHeading(DocumentApp.ParagraphHeading.TITLE);
  body.appendParagraph('Recebido em ' + Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'dd/MM/yyyy HH:mm') + (minutos ? ' · respondido em ' + minutos + ' min' : ''));
  let cap = '';
  (d.resumo || []).forEach(r => {
    if (r.capitulo !== cap) { cap = r.capitulo; body.appendParagraph(cap).setHeading(DocumentApp.ParagraphHeading.HEADING1); }
    body.appendParagraph(r.pergunta).setHeading(DocumentApp.ParagraphHeading.HEADING3);
    body.appendParagraph(r.resposta || '(sem resposta)');
  });
  doc.saveAndClose();
  DriveApp.getFileById(doc.getId()).moveTo(materiais);

  // 4. contrato a partir do modelo (só na primeira vez)
  const contratos = sub(SUBPASTAS[0]);
  let contratoUrl = '';
  if (!contratos.getFilesByName('Contrato - ' + marca).hasNext()) {
    const copia = DriveApp.getFileById(CONTRATO_MODELO_ID).makeCopy('Contrato - ' + marca, contratos);
    const cb = DocumentApp.openById(copia.getId()).getBody();
    cb.replaceText('\\[NOME DO CONTRATANTE\\]', nome);
    cb.replaceText('\\[NOME/RAZÃO SOCIAL DO CONTRATANTE\\]', marca);
    cb.replaceText('\\[ANO\\]', String(new Date().getFullYear()));
    contratoUrl = copia.getUrl();
  }

  // 5. aviso por e-mail
  const para = EMAIL_AVISO || Session.getEffectiveUser().getEmail();
  MailApp.sendEmail(para, 'Hellou · briefing recebido: ' + marca,
    nome + ' enviou o briefing' + (minutos ? ' em ' + minutos + ' minutos' : '') + '.\n\n' +
    'Respostas: ' + doc.getUrl() + '\nPasta: ' + pasta.getUrl() +
    (contratoUrl ? '\nContrato para revisar: ' + contratoUrl : '') +
    ((d.arquivos || []).length ? '\nImagens de referência: ' + d.arquivos.length : ''));

  // limpa o rascunho
  const rs = aba_('Rascunhos', ['id', 'atualizado', 'etapa', 'respostas']);
  const row = d.id ? linhaDoId_(rs, d.id) : 0;
  if (row) rs.deleteRow(row);
  return { ok: true, pasta: pasta.getUrl() };
}

function aba_(nome, cab) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(nome);
  if (!sh) { sh = ss.insertSheet(nome); sh.appendRow(cab); sh.setFrozenRows(1); }
  return sh;
}
function linhaDoId_(sh, id) {
  const n = sh.getLastRow();
  if (n < 2) return 0;
  const ids = sh.getRange(2, 1, n - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return 0;
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
