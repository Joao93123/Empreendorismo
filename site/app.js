{
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- menu ---------- */
const burger = $('#burger'), links = $('#links');
burger.addEventListener('click', () => {
  const open = links.classList.toggle('open');
  burger.setAttribute('aria-expanded', open);
});
links.addEventListener('click', e => {
  if (e.target.tagName === 'A') { links.classList.remove('open'); burger.setAttribute('aria-expanded', false); }
});

/* ---------- demo da chamada ---------- */
const LEVELS = [
  {n:'112', c:'var(--red)'},
  {n:'Urgente', c:'var(--orange)'},
  {n:'Consulta', c:'var(--yellow)'},
  {n:'Em casa', c:'var(--green)'},
  {n:'Não clínico', c:'var(--slate)'}
];
const KEYS = ['Utente', 'Queixa', 'Início', 'Sinais de alarme'];
const HELLO = 'Linha de saúde, olá. Sou o assistente virtual. Qual é o motivo da chamada?';

const SCEN = [
  {name:'Dor no peito', steps:[
    {s:'ai', t:HELLO},
    {s:'u', t:'É o meu pai, tem 67 anos. Está com uma dor muito forte no peito há uns vinte minutos.', f:{'Utente':'Homem, 67 anos', 'Queixa':'Dor no peito intensa', 'Início':'Há 20 minutos'}},
    {s:'ai', t:'Obrigado. A dor espalha-se para o braço, o pescoço ou as costas? Ele tem falta de ar ou está a suar?'},
    {s:'u', t:'Diz que lhe dói o braço esquerdo e está todo suado.', f:{'Sinais de alarme':'Dor no braço esquerdo, suores'}, lvl:0},
    {s:'ai', t:'Isto pode ser grave. Vou transferir já a chamada para o 112 e um enfermeiro fica em linha consigo. Não desligue.'},
    {s:'sys', t:'Sinal de alarme detetado · transferência imediata'}
  ], route:'Transferido para o 112, com enfermeiro em linha'},
  {name:'Febre numa criança', steps:[
    {s:'ai', t:HELLO},
    {s:'u', t:'A minha filha tem febre desde ontem, 39 graus.', f:{'Queixa':'Febre de 39 °C', 'Início':'Há cerca de 24 horas'}},
    {s:'ai', t:'Que idade tem? Tem dificuldade em respirar ou manchas na pele?'},
    {s:'u', t:'Tem 4 anos. Não, só está muito cansada.', f:{'Utente':'Criança, 4 anos', 'Sinais de alarme':'Nenhum · muito cansada'}, lvl:2},
    {s:'ai', t:'Obrigado. Vou passar a chamada a um enfermeiro, que já vai ter estas informações à frente. Aguarde só uns segundos.'},
    {s:'sys', t:'Resumo enviado ao enfermeiro para validação'}
  ], route:'Enfermeiro com resumo pronto · prioridade sugerida pelo protocolo'},
  {name:'Pedido não clínico', steps:[
    {s:'ai', t:HELLO},
    {s:'u', t:'Bom dia. Só queria saber como peço a renovação da receita da minha medicação para a tensão.', f:{'Utente':'Adulto', 'Queixa':'Renovação de receita', 'Início':'—', 'Sinais de alarme':'Não aplicável'}, lvl:4},
    {s:'ai', t:'Pode pedir a renovação da medicação habitual ao seu médico de família pela app SNS 24 ou no seu centro de saúde. Quer que lhe envie os passos por SMS?'},
    {s:'u', t:'Sim, por favor. Obrigado!'},
    {s:'ai', t:'Está enviado. Se tiver algum sintoma novo, ligue de novo a qualquer hora. Bom dia!'},
    {s:'sys', t:'Resolvido sem ocupar um enfermeiro'}
  ], route:'Resolvido pela IA · instruções enviadas por SMS'}
];

const wave = $('#wave'), lines = $('#lines'), who = $('#who'), fields = $('#fields'),
      meter = $('#meter'), route = $('#route'), clock = $('#clock'), scen = $('#scen');

wave.innerHTML = Array.from({length:36}, () => `<i style="--h:${(.35 + Math.random() * .65).toFixed(2)};animation-delay:-${(Math.random()).toFixed(2)}s"></i>`).join('');
meter.innerHTML = LEVELS.map(l => `<span style="--c:${l.c}">${l.n}</span>`).join('');
scen.innerHTML = SCEN.map((s, i) => `<button type="button" role="tab" id="sc-${i}" aria-selected="false">${s.name}</button>`).join('');

let run = 0, cur = 0, touched = false, t0 = 0, tick;

function reset() {
  lines.innerHTML = '';
  fields.innerHTML = KEYS.map(k => `<div><dt>${k}</dt><dd class="wait" data-k="${k}"></dd></div>`).join('');
  meter.querySelectorAll('span').forEach(s => s.classList.remove('on'));
  route.className = 'route';
  route.style.removeProperty('--c');
  route.innerHTML = '<span>Encaminhamento</span><b>A avaliar…</b>';
  wave.className = 'wave';
  who.textContent = 'A ligar…';
  clock.textContent = '00:00';
}

function setFields(f) {
  for (const k in f) {
    const dd = fields.querySelector(`[data-k="${k}"]`);
    if (dd) { dd.className = 'fill'; dd.textContent = f[k]; }
  }
}
function setLevel(i) {
  meter.querySelectorAll('span').forEach((s, j) => s.classList.toggle('on', j === i));
  route.style.setProperty('--c', LEVELS[i].c);
}

async function play(i) {
  const id = ++run;
  cur = i;
  scen.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-selected', j === i));
  reset();
  const sc = SCEN[i];
  clearInterval(tick);
  t0 = performance.now();
  if (!calm) tick = setInterval(() => {
    const s = Math.floor((performance.now() - t0) / 1000);
    clock.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }, 250);
  await sleep(calm ? 0 : 500);

  for (const st of sc.steps) {
    if (id !== run) return;
    const li = document.createElement('li');
    li.className = st.s;
    if (st.s === 'sys') {
      li.textContent = st.t;
      lines.append(li);
    } else {
      const label = st.s === 'ai' ? 'TriagemAI' : 'Utente';
      li.innerHTML = `<small>${label}</small><span></span>`;
      lines.append(li);
      const span = li.lastChild;
      wave.className = 'wave ' + st.s;
      who.textContent = st.s === 'ai' ? 'A IA está a falar' : 'O utente está a falar · a transcrever';
      if (calm) span.textContent = st.t;
      else {
        const words = st.t.split(' ');
        for (let w = 0; w < words.length; w++) {
          if (id !== run) return;
          span.textContent = words.slice(0, w + 1).join(' ');
          lines.scrollTop = lines.scrollHeight;
          await sleep(st.s === 'ai' ? 70 : 95);
        }
      }
      wave.className = 'wave';
      who.textContent = st.s === 'u' ? 'A analisar a resposta…' : 'À escuta…';
    }
    lines.scrollTop = lines.scrollHeight;
    if (st.f) setFields(st.f);
    if (st.lvl !== undefined) setLevel(st.lvl);
    await sleep(calm ? 0 : 650);
  }
  if (id !== run) return;
  clearInterval(tick);
  route.classList.add('done');
  route.innerHTML = `<span>Encaminhamento · classificado em ${clock.textContent}</span><b>${esc(sc.route)}</b>`;
  who.textContent = 'Chamada encaminhada';
  if (!calm && !touched) {
    await sleep(6000);
    if (id === run && !touched) play((i + 1) % SCEN.length);
  }
}

scen.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  touched = true;
  play(+b.id.split('-')[1]);
});
$('#replay').addEventListener('click', () => { touched = true; play(cur); });
play(0);

/* ---------- comparação ---------- */
const CMP = [
  ['Atende de imediato nos picos', ['m','Só com mais contratações'], ['m','Atende, mas a fila continua'], ['y','Sim, todas as chamadas']],
  ['Conversa natural, sem menus', ['y','Sim'], ['n','Não, só teclas'], ['y','Sim, em português de Portugal']],
  ['Recolhe e resume os sintomas', ['m','Sim, ocupando o operador'], ['n','Não'], ['y','Sim, antes do enfermeiro']],
  ['Classifica a urgência', ['y','Sim'], ['n','Não'], ['y','Sim, validado pelo enfermeiro']],
  ['Resolve pedidos não clínicos', ['m','Sim, ocupando o operador'], ['m','Só os mais simples'], ['y','Sim']],
  ['Custo de cada chamada a mais', ['n','Alto'], ['y','Baixo'], ['y','Baixo']],
  ['Disponível 24 horas', ['m','Com turnos noturnos'], ['y','Sim'], ['y','Sim']]
];
$('#cmp').innerHTML = CMP.map(([k, ...c]) =>
  `<tr><td>${k}</td>${c.map(([v, t], i) => `<td${i === 2 ? ' class="hl"' : ''}><span class="${v}" aria-hidden="true"></span>${t}</td>`).join('')}</tr>`
).join('');

/* ---------- calculadora ---------- */
const nf = new Intl.NumberFormat('pt-PT', {maximumFractionDigits:0});
const nf1 = new Intl.NumberFormat('pt-PT', {maximumFractionDigits:1});
const eurf = new Intl.NumberFormat('pt-PT', {style:'currency', currency:'EUR', notation:'compact', maximumFractionDigits:1});
const IDS = ['calls', 'share', 'dur', 'save', 'cost'];
const DEF = {calls:19200, share:20, dur:8, save:1, cost:8};
const FEE = 0.60;
const FMT = {
  calls: v => nf.format(v),
  share: v => v + '%',
  dur: v => nf1.format(v) + ' min',
  save: v => nf1.format(v) + ' min',
  cost: v => nf1.format(v) + ' €'
};
const inp = Object.fromEntries(IDS.map(k => [k, $('#c-' + k)]));
try {
  const saved = JSON.parse(localStorage.getItem('triagemai-calc2') || '{}');
  for (const k of IDS) if (saved[k] != null) inp[k].value = saved[k];
} catch (e) {}

function calc() {
  const v = Object.fromEntries(IDS.map(k => [k, +inp[k].value]));
  for (const k of IDS) {
    $('#o-' + k).textContent = FMT[k](v[k]);
    const el = inp[k];
    el.style.setProperty('--p', ((v[k] - el.min) / (el.max - el.min) * 100) + '%');
  }
  const sh = v.share / 100;
  const now = v.calls * v.dur;
  const ai = v.calls * (1 - sh) * Math.max(v.dur - v.save, 0);
  const hours = (now - ai) / 60;
  $('#r-hours').textContent = nf.format(hours);
  const yearCalls = v.calls * 365;
  const fee = yearCalls * FEE;
  const saved = now ? (now - ai) / now * yearCalls * v.cost : 0;
  $('#r-year').textContent = nf.format(v.calls * sh * 365);
  $('#r-fee').textContent = eurf.format(fee);
  $('#r-eur').textContent = eurf.format(saved - fee);
  $('#b-now').style.width = '100%';
  $('#b-ai').style.width = (now ? ai / now * 100 : 0) + '%';
  $('#t-now').textContent = nf.format(now);
  $('#t-ai').textContent = nf.format(ai);
  try { localStorage.setItem('triagemai-calc2', JSON.stringify(v)); } catch (e) {}
}
$('#calc').addEventListener('input', calc);
$('#c-reset').addEventListener('click', () => { for (const k of IDS) inp[k].value = DEF[k]; calc(); });
calc();

/* ---------- plataforma ---------- */
const SECT = [
  {n:'SNS 24', tag:'Produto inicial', d:'Triagem inicial de todas as chamadas da linha SNS 24, com os protocolos clínicos nacionais.', a:'“Tenho febre desde ontem e dores no corpo todo.”', w:'SPMS e operador do centro de contacto', p:'Muitas chamadas e longos tempos de espera'},
  {n:'Linhas privadas de saúde', tag:'Piloto 2027', d:'A mesma IA, com os protocolos e a marca de cada cliente.', a:'“O meu filho caiu e bateu com a cabeça. Preciso de ir à urgência?”', w:'Seguradoras e hospitais privados', p:'Custo elevado do atendimento telefónico'},
  {n:'Clínicas veterinárias', tag:'Expansão', d:'Triagem por telefone dos pedidos sobre animais de companhia.', a:'“O meu cão comeu chocolate há meia hora.”', w:'Clínicas e hospitais veterinários', p:'Linhas de atendimento ocupadas'},
  {n:'Consulta de stock', tag:'Novo setor', d:'Pergunta-se por voz ou por chat e a IA consulta o sistema.', a:'“Quantas unidades temos do produto X?”', w:'Lojas, armazéns e distribuidores', p:'Perda de tempo a procurar no sistema'},
  {n:'Apoio ao cliente', tag:'Novo setor', d:'Primeira linha de atendimento telefónico, em qualquer setor.', a:'“Quero saber o estado da minha encomenda.”', w:'Empresas com centros de contacto', p:'Filas de espera e custo por chamada'}
];
const sectors = $('#sectors');
sectors.innerHTML = SECT.map((s, i) => `<button type="button" role="tab" id="se-${i}" aria-selected="false">${s.n}<small>${s.tag}</small></button>`).join('');
function sector(i) {
  const s = SECT[i];
  sectors.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-selected', j === i));
  $('#kb-title').textContent = 'Base de conhecimento: ' + s.n;
  $('#kb-desc').textContent = s.d;
  $('#kb-ask').textContent = s.a;
  $('#kb-who').textContent = s.w;
  $('#kb-pain').textContent = s.p;
}
sectors.addEventListener('click', e => { const b = e.target.closest('button'); if (b) sector(+b.id.split('-')[1]); });
sector(0);

/* ---------- roadmap ---------- */
const ROAD = [
  {t:'Hoje', h:'Conceito validado', now:true, i:['Problema validado com dados públicos', 'TPM, proposta de valor e análise estratégica', 'Modelo de negócio e plano financeiro']},
  {t:'Junho de 2027', h:'Primeiro protótipo', i:['Testado com casos simulados', 'Validado por enfermeiros']},
  {t:'Fim de 2027', h:'Piloto numa seguradora', i:['Provar a segurança e gerar resultados', 'Primeira receita, cerca de 47 mil €']},
  {t:'2028', h:'Certificação e clientes privados', i:['Dispositivo médico com marcação CE e cumprimento do AI Act (agosto)', 'Primeiros clientes privados e eventos de saúde digital']},
  {t:'2029', h:'Entrada no SNS 24', i:['Concurso público, em parceria com o operador', 'Primeiro ano com lucro', 'Objetivo: 20% das chamadas resolvidas sem enfermeiro']},
  {t:'2030 e depois', h:'Expansão', i:['Outras linhas de saúde e países de língua portuguesa', '30% da faturação fora do SNS 24', 'Novos setores, como stock e apoio ao cliente']}
];
$('#road').innerHTML = ROAD.map(r => `<li${r.now ? ' class="now"' : ''}><time>${r.t}</time><h3>${r.h}</h3><ul>${r.i.map(x => `<li>${x}</li>`).join('')}</ul></li>`).join('');

/* ---------- investidores ---------- */
const FIN = [
  {y:2027, v:47, g:183, r:-136, cl:1, co:4},
  {y:2028, v:128, g:356, r:-228, cl:3, co:7},
  {y:2029, v:690, g:576, r:114, cl:5, co:11},
  {y:2030, v:1161, g:802, r:359, cl:7, co:14},
  {y:2031, v:1429, g:974, r:455, cl:9, co:16}
];
const kf = n => nf.format(n) + ' k€';
const max = Math.max(...FIN.flatMap(f => [f.v, f.g]));
$('#chart').innerHTML = FIN.map(f => `<div class="yr"><em class="${f.r < 0 ? 'neg' : 'pos'}">${f.r > 0 ? '+' : '−'}${kf(Math.abs(f.r))}</em><div class="pair" style="height:78%"><i style="height:${f.v / max * 100}%" title="Vendas ${kf(f.v)}"></i><i class="c" style="height:${f.g / max * 100}%" title="Gastos ${kf(f.g)}"></i></div></div>`).join('');
$('#years').innerHTML = FIN.map(f => `<div><b>${f.y}</b>${f.cl} ${f.cl === 1 ? 'cliente' : 'clientes'} · ${f.co} pessoas</div>`).join('');
const FUND = [['Ronda seed', 250], ['Business angels', 150], ['Empréstimo', 100], ['Apoio', 50], ['Sócios', 30]];
$('#fund').innerHTML = FUND.map(([n, k]) => `<li><span>${n}</span><em>${nf.format(k)} mil €</em><i style="width:${k / 250 * 100}%"></i></li>`).join('');

/* ---------- equipa ---------- */
const TEAM = ['Diogo Dias', 'João Gonçalves', 'Ricardo Faustino', 'Guilherme Monteiro', 'Guilherme Pereira', 'João Janeiro'];
const COLS = ['var(--co)', 'var(--navy)', '#2a9d8f', '#14564f', '#3e6a7a', '#0b9e8e'];
$('#team').innerHTML = TEAM.map((n, i) => {
  const ini = n.split(' ').map(p => p[0]).join('');
  return `<li><span class="av" style="--c:${COLS[i]}" aria-hidden="true">${ini}</span><b>${n}<span>Eng. Eletrónica Industrial e Computadores</span></b></li>`;
}).join('');

/* ---------- FAQ ---------- */
const FAQ = [
  ['A IA substitui os enfermeiros?', 'Não. O TriagemAI trata da primeira parte da chamada: atende, recolhe os dados e sugere uma prioridade segundo o protocolo. A classificação final é sempre feita pelo enfermeiro. O objetivo é libertá-lo para os casos que precisam dele.'],
  ['Em que é diferente da IA que o SNS 24 já usa?', 'A IA atual do SNS 24 só cobre sintomas respiratórios. O TriagemAI faz a triagem de todas as chamadas, incluindo os pedidos não clínicos que hoje ocupam enfermeiros, e entra como parceiro do operador atual, não como rival.'],
  ['E se a IA se enganar num caso grave?', 'Perante sinais de alarme, a IA não continua o questionário: encaminha de imediato. Em caso de dúvida, sobe o nível de urgência em vez de o baixar. A triagem é controlada pelo operador, o que reduz o risco clínico.'],
  ['O que acontece aos dados de quem liga?', 'Os dados são tratados de acordo com as leis de proteção de dados, com acesso restrito e acordos de confidencialidade. Quando as chamadas ajudam a melhorar o sistema, cada nova versão só é usada depois de validada por profissionais de saúde.'],
  ['Funciona com pessoas idosas?', 'Sim, e é aí que faz mais diferença: não há menus nem teclas, basta falar normalmente. O sistema foi pensado para o português de Portugal.'],
  ['Como se liga à central do SNS 24?', 'O sistema liga-se à central telefónica existente, em parceria com o operador do centro de contacto. Não é preciso mudar o número nem a forma como os utentes ligam.'],
  ['Serve para outras linhas além do SNS 24?', 'Sim. A IA está separada da base de conhecimento, por isso basta trocar a base e as regras para servir seguradoras, hospitais privados, clínicas veterinárias ou até outros setores.'],
  ['Quanto custa?', '0,60 € por chamada triada. Os clientes privados pagam ainda uma licença anual de 20 mil €, com os seus próprios protocolos, e todos pagam uma implementação única entre 15 e 120 mil €, consoante a integração com a central telefónica.'],
  ['Quando está disponível?', 'O primeiro protótipo está previsto para junho de 2027, com um piloto numa seguradora de saúde até ao fim desse ano. A certificação deve chegar em agosto de 2028 e a entrada no SNS 24 em 2029, através do concurso público.']
];
$('#faqs').innerHTML = FAQ.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${q}</summary><p>${a}</p></details>`).join('');

/* ---------- formulário (Netlify Forms) ---------- */
const form = $('#form'), msg = $('#fmsg'), send = $('#f-send');
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (!form.reportValidity()) return;
  send.disabled = true;
  msg.className = 'fmsg';
  msg.textContent = 'A enviar…';
  try {
    const data = Object.fromEntries(new FormData(form));
    data.replyto = data.email;
    const r = await fetch('https://api.web3forms.com/submit', {
      method:'POST',
      headers:{'Content-Type':'application/json', 'Accept':'application/json'},
      body:JSON.stringify(data)
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.success) throw new Error(j.message || r.status);
    form.reset();
    msg.className = 'fmsg ok';
    msg.textContent = 'Obrigado! Entraremos em contacto em breve.';
  } catch (err) {
    msg.className = 'fmsg err';
    msg.textContent = 'Não foi possível enviar agora (' + (err.message || 'erro de rede') + '). Tente de novo ou escreva-nos diretamente.';
  } finally {
    send.disabled = false;
  }
});

$('#yr').textContent = new Date().getFullYear();
}
