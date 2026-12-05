/**
 * The Monkey's Paw — a tiny wish-and-catch game.
 * Single-file Cloudflare Worker: serves the UI and proxies chat requests
 * to any OpenAI-compatible provider using the visitor's own API key.
 */

const HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>The Monkey's Paw</title>
<meta name="description" content="Make a wish. The Paw grants it with a catch. Ask two questions, then name the catch.">
<meta name="theme-color" content="#0e0d0b">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cg fill='%23e8b04b'%3E%3Cellipse cx='17' cy='21' rx='6' ry='8' transform='rotate(-22 17 21)'/%3E%3Cellipse cx='29' cy='14' rx='6' ry='8' transform='rotate(-8 29 14)'/%3E%3Cellipse cx='42' cy='15' rx='6' ry='8' transform='rotate(10 42 15)'/%3E%3Cellipse cx='52' cy='24' rx='6' ry='8' transform='rotate(26 52 24)'/%3E%3Cellipse cx='34' cy='44' rx='16' ry='13'/%3E%3C/g%3E%3C/svg%3E">
<style>
  :root{
    --bg:#0e0d0b; --bg2:#12100d; --panel:#171512; --panel2:#1d1a15;
    --ink:#f3ead7; --muted:#a79c86; --faint:#6f6655;
    --amber:#e8b04b; --amber2:#f6cd7a; --line:#2b261e; --line2:#3a3327;
    --good:#8fbf6f; --bad:#e07a5f;
    --radius:16px;
    --serif:Georgia,'Times New Roman',serif;
    --sans:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;
  }
  *{box-sizing:border-box}
  html,body{height:100%}
  body{
    margin:0; color:var(--ink); font-family:var(--sans);
    background:
      radial-gradient(900px 520px at 50% -140px, rgba(232,176,75,.14), transparent 70%),
      radial-gradient(700px 420px at 90% 110%, rgba(232,176,75,.05), transparent 70%),
      var(--bg);
    -webkit-font-smoothing:antialiased;
    min-height:100dvh;
  }
  body::before{
    content:""; position:fixed; inset:0; pointer-events:none; z-index:0; opacity:.35;
    background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.16'/%3E%3C/svg%3E");
  }
  .wrap{position:relative; z-index:1; width:100%; max-width:760px; margin:0 auto; padding:22px 18px 34px; display:flex; flex-direction:column; min-height:100dvh}
  header{display:flex; align-items:center; justify-content:space-between; gap:14px; padding:6px 2px 18px}
  .brand{display:flex; align-items:center; gap:13px; min-width:0}
  .brand .paw{width:44px; height:44px; flex:0 0 auto; color:var(--amber); filter:drop-shadow(0 0 14px rgba(232,176,75,.35))}
  h1{font-family:var(--serif); font-weight:400; font-size:clamp(1.35rem,5vw,1.7rem); line-height:1.05; margin:0; letter-spacing:.2px}
  .tag{color:var(--muted); font-size:.78rem; letter-spacing:.14em; text-transform:uppercase; margin:5px 0 0}
  .icon{
    appearance:none; border:1px solid var(--line2); background:var(--panel); color:var(--muted);
    width:42px; height:42px; border-radius:12px; cursor:pointer; font-size:1.05rem; display:grid; place-items:center;
    transition:border-color .18s, color .18s, transform .18s;
  }
  .icon:hover{border-color:var(--amber); color:var(--amber)}
  .icon:active{transform:scale(.96)}
  main{flex:1; display:flex; flex-direction:column}
  .hidden{display:none !important}
  .panel{
    background:linear-gradient(180deg, rgba(29,26,21,.9), rgba(19,17,14,.92));
    border:1px solid var(--line); border-radius:var(--radius); padding:22px;
    box-shadow:0 20px 60px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.03);
  }
  .panel h2{font-family:var(--serif); font-weight:400; font-size:1.35rem; margin:0 0 8px}
  .panel p.lede{color:var(--muted); line-height:1.55; font-size:.92rem; margin:0 0 18px}
  label{display:block; font-size:.72rem; letter-spacing:.12em; text-transform:uppercase; color:var(--muted); margin:0 0 7px}
  input,select,textarea{
    width:100%; font:inherit; color:var(--ink); background:var(--bg2);
    border:1px solid var(--line2); border-radius:11px; padding:12px 13px; outline:none;
    transition:border-color .16s, box-shadow .16s;
  }
  input:focus,select:focus,textarea:focus{border-color:var(--amber); box-shadow:0 0 0 3px rgba(232,176,75,.12)}
  input::placeholder,textarea::placeholder{color:var(--faint)}
  .field{margin-bottom:14px}
  .row2{display:grid; grid-template-columns:1fr 1fr; gap:12px}
  @media (max-width:520px){.row2{grid-template-columns:1fr}}
  .keywrap{position:relative}
  .keywrap input{padding-right:74px}
  .reveal-key{
    position:absolute; right:8px; top:50%; transform:translateY(-50%);
    border:0; background:transparent; color:var(--muted); font-size:.72rem; letter-spacing:.08em;
    text-transform:uppercase; cursor:pointer; padding:8px;
  }
  .reveal-key:hover{color:var(--amber)}
  details.adv{margin:2px 0 16px; border-top:1px solid var(--line); padding-top:12px}
  details.adv summary{cursor:pointer; color:var(--muted); font-size:.8rem; letter-spacing:.04em}
  details.adv[open] summary{margin-bottom:12px}
  .btn{
    appearance:none; border:1px solid transparent; border-radius:999px; cursor:pointer;
    font:inherit; font-weight:650; letter-spacing:.01em; padding:12px 20px;
    background:var(--amber); color:#1a1408; transition:transform .15s, background .15s, opacity .15s;
  }
  .btn:hover{background:var(--amber2)}
  .btn:active{transform:translateY(1px)}
  .btn:disabled{opacity:.45; cursor:not-allowed; transform:none}
  .btn.ghost{background:transparent; color:var(--muted); border-color:var(--line2); font-weight:500}
  .btn.ghost:hover{color:var(--ink); border-color:var(--amber)}
  .btn.wide{width:100%}
  .err{color:var(--bad); font-size:.85rem; min-height:1.2em; margin:10px 0 0}
  .fineprint{color:var(--faint); font-size:.72rem; line-height:1.5; margin:14px 0 0}
  .scorebar{display:flex; align-items:center; gap:10px; margin:0 0 14px; flex-wrap:wrap}
  .chip{
    display:inline-flex; align-items:center; gap:7px; font-size:.75rem; letter-spacing:.06em;
    color:var(--muted); border:1px solid var(--line); background:rgba(23,21,18,.75);
    padding:7px 12px; border-radius:999px;
  }
  .chip b{color:var(--amber); font-weight:650}
  .spacer{flex:1}
  .linkbtn{appearance:none; border:0; background:transparent; color:var(--muted); font:inherit; font-size:.78rem; cursor:pointer; padding:8px 4px}
  .linkbtn:hover{color:var(--amber)}
  .modes{display:grid; grid-template-columns:1fr 1fr; gap:8px; background:rgba(23,21,18,.8); border:1px solid var(--line); padding:5px; border-radius:14px; margin-bottom:16px}
  .mode{
    appearance:none; border:0; border-radius:10px; padding:10px 8px; cursor:pointer;
    background:transparent; color:var(--muted); font:inherit; font-size:.82rem; font-weight:600;
    transition:background .18s, color .18s;
  }
  .mode:hover{color:var(--ink)}
  .mode.active{background:var(--panel2); color:var(--amber); box-shadow:0 1px 0 rgba(255,255,255,.04) inset}
  .mode:disabled{opacity:.5; cursor:not-allowed}
  .transcript{
    flex:1; min-height:260px; max-height:52dvh; overflow-y:auto; padding:4px 2px 8px;
    display:block; scrollbar-width:thin; scrollbar-color:var(--line2) transparent;
  }
  .transcript::-webkit-scrollbar{width:6px}
  .transcript::-webkit-scrollbar-thumb{background:var(--line2); border-radius:99px}
  .row{width:100%; animation:rise .22s ease both}
  .row + .row{margin-top:14px}
  @keyframes rise{from{opacity:0; transform:translateY(6px)}to{opacity:1; transform:none}}
  .row.you{text-align:right}
  .who{display:block; font-size:.63rem; letter-spacing:.14em; text-transform:uppercase; color:var(--faint); padding:0 4px; margin:0 0 5px}
  .row.paw .who{color:var(--amber)}
  .bubble{
    display:block; width:fit-content; max-width:88%; padding:13px 15px; border-radius:14px; line-height:1.55; font-size:.95rem;
    white-space:pre-wrap; overflow-wrap:anywhere; text-align:left;
  }
  .row.paw .bubble{background:linear-gradient(180deg,#1e1a14,#191610); border:1px solid var(--line2); border-left:3px solid var(--amber); border-top-left-radius:4px; margin-right:auto}
  .row.you .bubble{background:#262117; border:1px solid #3b3324; border-top-right-radius:4px; margin-left:auto}
  .row.system{text-align:center}
  .note{display:inline-block; font-size:.76rem; color:var(--faint); letter-spacing:.02em; line-height:1.5; max-width:92%}
  .row.error{text-align:center}
  .row.error .note{color:var(--bad)}
  .dots{display:inline-flex; gap:5px; align-items:center; padding:4px 2px}
  .dots span{width:6px; height:6px; border-radius:50%; background:var(--amber); opacity:.35; animation:pulse 1.1s infinite ease-in-out}
  .dots span:nth-child(2){animation-delay:.15s}
  .dots span:nth-child(3){animation-delay:.3s}
  @keyframes pulse{0%,80%,100%{opacity:.25; transform:scale(.9)}40%{opacity:1; transform:scale(1.05)}}
  .reveal-row{align-items:stretch}
  .reveal{border-radius:14px; padding:16px 16px 15px; border:1px solid var(--line2); background:linear-gradient(180deg,#1c1913,#16140f); width:100%}
  .reveal.win{border-color:rgba(143,191,111,.45); box-shadow:0 0 0 1px rgba(143,191,111,.08) inset, 0 0 34px rgba(143,191,111,.06)}
  .reveal.lose{border-color:rgba(224,122,95,.4); box-shadow:0 0 0 1px rgba(224,122,95,.07) inset}
  .verdict{font-family:var(--serif); font-size:1.1rem; margin-bottom:10px}
  .reveal.win .verdict{color:var(--good)}
  .reveal.lose .verdict{color:var(--bad)}
  .reveal-label{font-size:.64rem; letter-spacing:.16em; text-transform:uppercase; color:var(--faint); margin-bottom:6px}
  .reveal-text{color:var(--ink); line-height:1.6; font-size:.93rem; white-space:pre-wrap}
  .composer{display:flex; gap:9px; align-items:flex-end; margin-top:12px}
  .composer textarea{flex:1 1 auto; width:auto; min-width:0; resize:none; min-height:52px; max-height:150px; line-height:1.45; padding:14px 14px}
  .composer .btn{height:52px; padding:0 20px; flex:0 0 auto}
  .subrow{display:flex; align-items:center; justify-content:space-between; gap:10px; margin-top:9px; min-height:30px}
  .hint{color:var(--faint); font-size:.74rem; letter-spacing:.03em}
  #catchBtn{font-size:.8rem}
  footer{margin-top:20px; padding-top:14px; border-top:1px solid var(--line); color:var(--faint); font-size:.7rem; line-height:1.6; text-align:center}
  .pulse-glow{animation:glow 2.6s ease-in-out infinite}
  @keyframes glow{0%,100%{filter:drop-shadow(0 0 10px rgba(232,176,75,.22))}50%{filter:drop-shadow(0 0 20px rgba(232,176,75,.5))}}
  @media (prefers-reduced-motion:reduce){*{animation:none !important; transition:none !important}}
  @media (max-width:520px){
    .wrap{padding:16px 14px 26px}
    .panel{padding:18px}
    .transcript{max-height:46dvh}
    .composer .btn{padding:0 16px}
  }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="brand">
      <svg class="paw pulse-glow" viewBox="0 0 64 64" aria-hidden="true" fill="currentColor">
        <ellipse cx="17" cy="21" rx="6" ry="8.5" transform="rotate(-22 17 21)"/>
        <ellipse cx="29" cy="14" rx="6" ry="8.5" transform="rotate(-8 29 14)"/>
        <ellipse cx="42" cy="15" rx="6" ry="8.5" transform="rotate(10 42 15)"/>
        <ellipse cx="52" cy="24" rx="6" ry="8.5" transform="rotate(26 52 24)"/>
        <ellipse cx="34" cy="44" rx="16" ry="13"/>
      </svg>
      <div>
        <h1>The Monkey's Paw</h1>
        <p class="tag">Make a wish &middot; find the catch</p>
      </div>
    </div>
    <button id="settingsBtn" class="icon" type="button" aria-label="Settings" title="Settings">&#9881;</button>
  </header>

  <main>
    <section id="setup" class="panel hidden" aria-labelledby="setupTitle">
      <h2 id="setupTitle">Give the Paw a mind</h2>
      <p class="lede">A built-in AI key is ready, so you can start right away. You can also switch to your own key below. Your own key stays in this browser and is sent only through this site's proxy to the provider you pick.</p>

      <div class="field">
        <label for="provider">Provider</label>
        <select id="provider">
          <option value="builtin" selected>Built-in (Groq) &mdash; no key needed</option>
          <option value="openai">OpenAI</option>
          <option value="openrouter">OpenRouter</option>
          <option value="groq">Groq (your own key)</option>
          <option value="custom">Custom (OpenAI-compatible)</option>
        </select>
      </div>

      <div class="field">
        <label for="apiKey">API key <span style="text-transform:none; letter-spacing:0">(optional with built-in)</span></label>
        <div class="keywrap">
          <input id="apiKey" type="password" autocomplete="off" spellcheck="false" placeholder="Leave empty to use the built-in key">
          <button id="showKey" class="reveal-key" type="button">Show</button>
        </div>
      </div>

      <details class="adv">
        <summary>Advanced &mdash; endpoint &amp; model</summary>
        <div class="field">
          <label for="baseUrl">Base URL</label>
          <input id="baseUrl" type="url" spellcheck="false" placeholder="https://api.openai.com/v1">
        </div>
        <div class="field" style="margin-bottom:0">
          <label for="model">Model</label>
          <input id="model" type="text" spellcheck="false" placeholder="gpt-4o-mini">
        </div>
      </details>

      <button id="saveBtn" class="btn wide" type="button">Begin</button>
      <p id="setupErr" class="err" role="alert"></p>
      <button id="backBtn" class="linkbtn hidden" type="button" style="margin-top:6px">&larr; Back to the game</button>
      <button id="forgetBtn" class="linkbtn hidden" type="button" style="margin-left:8px">Forget saved key</button>
      <p class="fineprint">The built-in key never reaches your browser. A personal key is stored only in this browser and is never written to the server. Use a personal key with a spending limit, and clear it when you are done on a shared computer.</p>
    </section>

    <section id="game" class="hidden" aria-label="Game">
      <div class="scorebar">
        <span class="chip">Streak <b id="streak">0</b></span>
        <span class="chip">Catches <b id="score">0 / 0</b></span>
        <span class="spacer"></span>
        <button id="newRound" class="linkbtn" type="button">New round</button>
      </div>

      <div class="modes" role="group" aria-label="Game mode">
        <button class="mode active" type="button" data-mode="i-wish">I make the wish</button>
        <button class="mode" type="button" data-mode="paw-wishes">The Paw wishes</button>
      </div>

      <div id="transcript" class="transcript" aria-live="polite" aria-relevant="additions"></div>

      <div id="promptLabel" class="hint" style="margin:14px 0 0">Make your wish.</div>

      <form id="composer" class="composer" autocomplete="off">
        <textarea id="input" rows="2" maxlength="600" placeholder="I wish for..." aria-label="Your message"></textarea>
        <button id="send" class="btn" type="submit">Send</button>
      </form>

      <div class="subrow">
        <span id="hint" class="hint"></span>
        <button id="catchBtn" class="btn ghost hidden" type="button">I know the catch &rarr;</button>
      </div>
    </section>
  </main>

  <footer>
    A tiny game of wishes and prices. Built-in AI is ready to play; a personal key stays in this browser.<br>
    Enter to send &middot; Shift+Enter for a new line
  </footer>
</div>

<script>
(function(){
  'use strict';

  var $ = function(sel){ return document.querySelector(sel); };
  var PRESETS = {
    builtin:    { base: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-20b' },
    openai:     { base: 'https://api.openai.com/v1',      model: 'gpt-4o-mini' },
    openrouter: { base: 'https://openrouter.ai/api/v1',   model: 'openai/gpt-4o-mini' },
    groq:       { base: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-20b' }
  };

  var state = {
    key: '', base: PRESETS.builtin.base, model: PRESETS.builtin.model, provider: 'builtin',
    mode: 'i-wish', phase: 'idle', hiddenCatch: '', probesLeft: 2,
    convo: [], busy: false, streak: 0, catches: 0, rounds: 0
  };

  var transcript = $('#transcript');
  var input = $('#input');
  var composer = $('#composer');
  var promptLabel = $('#promptLabel');
  var hintEl = $('#hint');
  var catchBtn = $('#catchBtn');

  var GRANT_SYS = [
    "You are THE MONKEY'S PAW: an ancient, eerie, darkly funny wish-granter in a tiny browser game.",
    "The player makes a wish. Grant it completely and literally in 1-2 vivid sentences.",
    "Attach exactly one ironic, unintended catch that follows logically from the exact wording.",
    "Then state that catch plainly in one sentence. Do not moralize, do not apologize, do not mention AI.",
    'Return ONLY valid JSON with exactly two keys: {"grant":"...","catch":"..."}'
  ].join(' ');

  var OFFER_SYS = [
    "You are THE MONKEY'S PAW: an ancient, eerie, darkly funny wish-granter in a tiny browser game.",
    "Offer the player one tempting, specific wish in 1-2 vivid sentences, as if granting it before they asked.",
    "Invent exactly one ironic catch that follows logically from the wording of the offer.",
    "Do not moralize, do not apologize, do not mention AI.",
    'Return ONLY valid JSON with exactly two keys: {"offer":"...","catch":"..."}'
  ].join(' ');

  function probeSys(hidden){
    return [
      "You are THE MONKEY'S PAW, speaking to a player who is trying to find the catch.",
      'The hidden truth (the actual catch) is: ' + hidden,
      "Answer the player's question truthfully but evasively in at most 2 short sentences.",
      "Never state the catch outright. Never lie about the mechanism: use wordplay, omission and misdirection.",
      "Stay in character as an ancient, amused paw. Plain text only. No JSON. Never mention being an AI."
    ].join(' ');
  }

  function judgeSys(hidden){
    return [
      "You are the judge in THE MONKEY'S PAW game.",
      'The hidden catch was: ' + hidden,
      "The player gives their guess. Decide whether they identified the core downside in their own words.",
      "Be fair: accept a paraphrase that captures the mechanism, reject vague or partial guesses.",
      'Return ONLY valid JSON: {"correct":true,"reveal":"1-3 vivid sentences describing exactly what the wish actually did and the price paid","verdict":"one short line spoken to the player, max 12 words"}'
    ].join(' ');
  }

  function el(tag, cls, text){
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }

  function scrollDown(){
    requestAnimationFrame(function(){ transcript.scrollTop = transcript.scrollHeight; });
  }

  function addBubble(kind, text){
    var row = el('div', 'row ' + kind);
    if (kind === 'paw' || kind === 'you') {
      row.appendChild(el('div', 'who', kind === 'paw' ? 'The Paw' : 'You'));
      row.appendChild(el('div', 'bubble', text));
    } else {
      row.appendChild(el('div', 'note', text));
    }
    transcript.appendChild(row);
    scrollDown();
  }

  function addReveal(correct, reveal, verdict){
    var card = el('div', 'reveal ' + (correct ? 'win' : 'lose'));
    card.appendChild(el('div', 'verdict', verdict || (correct ? 'You found the catch.' : 'You missed the catch.')));
    card.appendChild(el('div', 'reveal-label', correct ? 'The catch you saw' : 'The catch'));
    card.appendChild(el('div', 'reveal-text', reveal || 'The Paw keeps its secrets.'));
    var row = el('div', 'row reveal-row');
    row.appendChild(card);
    transcript.appendChild(row);
    scrollDown();
  }

  function setBusy(b){
    state.busy = b;
    var t = document.getElementById('thinking');
    if (b && !t) {
      var row = el('div', 'row paw thinking');
      row.id = 'thinking';
      row.appendChild(el('div', 'who', 'The Paw'));
      var bub = el('div', 'bubble dots');
      bub.innerHTML = '<span></span><span></span><span></span>';
      row.appendChild(bub);
      transcript.appendChild(row);
      scrollDown();
    } else if (!b && t) {
      t.remove();
    }
    render();
  }

  function render(){
    $('#streak').textContent = String(state.streak);
    $('#score').textContent = state.catches + ' / ' + state.rounds;

    var labels = {
      wish:    ['Make your wish. Be careful what you ask for.', 'I wish for...', 'Make the wish'],
      probe:   ['Ask the Paw up to ' + state.probesLeft + ' question' + (state.probesLeft === 1 ? '' : 's') + ', or name the catch.', 'Ask a question about the wish...', 'Ask'],
      guess:   ['Name the catch. What is the price?', 'The catch is...', 'Name the catch'],
      reveal:  ['Round over.', '', ''],
      idle:    ['Preparing the Paw...', '', ''],
      offer:   ['The Paw is choosing a wish for you...', '', ''],
      thinking:['The Paw is thinking...', '', ''],
      judging: ['The Paw is weighing your answer...', '', '']
    };
    var l = labels[state.phase] || labels.idle;
    promptLabel.textContent = l[0];
    input.placeholder = l[1];
    $('#send').textContent = l[2] || 'Send';

    var canType = state.phase === 'wish' || state.phase === 'probe' || state.phase === 'guess';
    input.disabled = !canType || state.busy;
    $('#send').disabled = !canType || state.busy;
    composer.classList.toggle('hidden', state.phase === 'reveal');
    catchBtn.classList.toggle('hidden', !(state.phase === 'probe' && !state.busy));
    hintEl.textContent = state.phase === 'probe'
      ? state.probesLeft + ' question' + (state.probesLeft === 1 ? '' : 's') + ' left'
      : '';

    var modes = document.querySelectorAll('.mode');
    for (var i = 0; i < modes.length; i++) {
      modes[i].classList.toggle('active', modes[i].getAttribute('data-mode') === state.mode);
      modes[i].disabled = state.busy;
    }
  }

  function parseJson(text){
    var s = String(text || '').trim();
    var a = s.indexOf('{');
    var b = s.lastIndexOf('}');
    if (a >= 0 && b > a) s = s.slice(a, b + 1);
    try {
      return JSON.parse(s);
    } catch (e) {
      throw new Error('The Paw spoke in riddles. Try again.');
    }
  }

  function friendly(err){
    var msg = String(err && err.message ? err.message : err);
    if (/HTTP 401|HTTP 403|invalid.*key|unauthor/i.test(msg)) return 'The AI provider rejected the key. Open settings and check it.';
    if (/HTTP 429|rate limit/i.test(msg)) return 'The provider is rate limiting. Wait a moment, then try again.';
    if (/HTTP 404|model/i.test(msg)) return 'The provider could not find that model. Check the model name in settings.';
    if (/HTTP 400/i.test(msg)) return 'The provider rejected the request. Check the endpoint and model in settings.';
    if (/Failed to fetch|network|Could not reach/i.test(msg)) return 'Could not reach the AI provider. Check your connection and try again.';
    return msg;
  }

  function chat(messages, jsonMode, temp){
    var headers = { 'content-type': 'application/json' };
    if (state.key) headers['x-ai-key'] = state.key;
    return fetch('/api/chat', {
      method: 'POST',
      headers: headers,
      body: JSON.stringify({
        baseUrl: state.base,
        model: state.model,
        messages: messages,
        json: !!jsonMode,
        temperature: (temp === undefined || temp === null) ? 0.8 : temp
      })
    }).then(function(res){
      return res.json().catch(function(){ throw new Error('Bad response from the proxy.'); }).then(function(data){
        if (!res.ok || data.error) throw new Error(data.error || ('HTTP ' + res.status));
        return data.text || '';
      });
    });
  }

  function chatJson(messages, temp){
    return chat(messages, true, temp).catch(function(){
      return chat(messages, false, temp);
    }).then(parseJson);
  }

  function saveStats(){
    try {
      localStorage.setItem('mp_streak', String(state.streak));
      localStorage.setItem('mp_catches', String(state.catches));
      localStorage.setItem('mp_rounds', String(state.rounds));
    } catch (e) {}
  }

  function startRound(){
    state.hiddenCatch = '';
    state.probesLeft = 2;
    state.convo = [];
    transcript.innerHTML = '';
    state.phase = state.mode === 'i-wish' ? 'wish' : 'offer';
    addBubble('system', 'Round ' + (state.rounds + 1) + ' \u00b7 ' + (state.mode === 'i-wish' ? 'You make the wish' : 'The Paw makes the wish'));
    if (state.mode === 'i-wish') {
      addBubble('system', 'Make a wish. The Paw grants it with a catch. Ask up to two questions, then name the catch.');
    }
    render();
    if (state.mode === 'paw-wishes') offerWish();
    else setTimeout(function(){ if (!input.disabled) input.focus(); }, 0);
  }

  function offerWish(){
    state.phase = 'offer';
    setBusy(true);
    chatJson([
      { role: 'system', content: OFFER_SYS },
      { role: 'user', content: 'Offer me a wish.' }
    ], 1.0).then(function(o){
      if (!o || !o.offer) throw new Error('The Paw said nothing. Try again.');
      state.hiddenCatch = o.catch || '';
      state.convo.push({ role: 'assistant', content: o.offer });
      addBubble('paw', o.offer);
      addBubble('system', 'A wish has been offered. Ask up to two questions, then name the catch.');
      state.phase = 'probe';
    }).catch(function(e){
      addBubble('error', friendly(e));
      addBubble('system', 'Tap "New round" to try again.');
      state.phase = 'idle';
    }).then(function(){ setBusy(false); });
  }

  function makeWish(wish){
    addBubble('you', wish);
    state.phase = 'thinking';
    setBusy(true);
    chatJson([
      { role: 'system', content: GRANT_SYS },
      { role: 'user', content: 'Wish: ' + wish }
    ], 0.95).then(function(o){
      if (!o || !o.grant) throw new Error('The Paw said nothing. Try again.');
      state.hiddenCatch = o.catch || '';
      state.convo.push({ role: 'assistant', content: o.grant });
      addBubble('paw', o.grant);
      addBubble('system', 'The wish is granted. Ask up to two questions to find the catch.');
      state.phase = 'probe';
    }).catch(function(e){
      addBubble('error', friendly(e));
      state.phase = 'wish';
    }).then(function(){ setBusy(false); });
  }

  function askPaw(q){
    addBubble('you', q);
    state.probesLeft--;
    state.convo.push({ role: 'user', content: q });
    setBusy(true);
    var msgs = [{ role: 'system', content: probeSys(state.hiddenCatch) }].concat(state.convo);
    chat(msgs, false, 0.85).then(function(a){
      a = String(a || '').trim();
      if (!a) a = 'The Paw only smiles.';
      state.convo.push({ role: 'assistant', content: a });
      addBubble('paw', a);
      if (state.probesLeft <= 0) {
        state.phase = 'guess';
        addBubble('system', 'No questions left. Name the catch.');
      }
    }).catch(function(e){
      addBubble('error', friendly(e));
      state.probesLeft++;
      state.convo.pop();
    }).then(function(){ setBusy(false); });
  }

  function judge(guess){
    addBubble('you', guess);
    state.convo.push({ role: 'user', content: 'My guess: ' + guess });
    state.phase = 'judging';
    setBusy(true);
    var msgs = [{ role: 'system', content: judgeSys(state.hiddenCatch) }].concat(state.convo);
    chatJson(msgs, 0.35).then(function(o){
      state.rounds++;
      var c = o && o.correct;
      var ok = c === true || c === 1 || (typeof c === 'string' && c.toLowerCase() === 'true');
      if (ok) { state.catches++; state.streak++; }
      else { state.streak = 0; }
      saveStats();
      addReveal(ok, (o && o.reveal) || '', (o && o.verdict) || '');
      state.phase = 'reveal';
    }).catch(function(e){
      addBubble('error', friendly(e));
      state.phase = 'guess';
    }).then(function(){ setBusy(false); });
  }

  composer.addEventListener('submit', function(e){
    e.preventDefault();
    if (state.busy) return;
    var v = input.value.trim();
    if (!v) return;
    input.value = '';
    if (state.phase === 'wish') makeWish(v);
    else if (state.phase === 'probe') askPaw(v);
    else if (state.phase === 'guess') judge(v);
  });

  input.addEventListener('keydown', function(e){
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (composer.requestSubmit) composer.requestSubmit();
      else composer.dispatchEvent(new Event('submit', { cancelable: true }));
    }
  });

  catchBtn.addEventListener('click', function(){
    if (state.busy) return;
    state.phase = 'guess';
    addBubble('system', 'You stop asking. Name the catch.');
    render();
    input.focus();
  });

  $('#newRound').addEventListener('click', function(){
    if (state.busy) return;
    startRound();
  });

  var modes = document.querySelectorAll('.mode');
  for (var i = 0; i < modes.length; i++) {
    modes[i].addEventListener('click', function(){
      if (state.busy) return;
      var m = this.getAttribute('data-mode');
      if (m === state.mode && state.phase !== 'reveal' && state.phase !== 'idle') return;
      state.mode = m;
      startRound();
    });
  }

  function showSetup(){
    var wasGame = !$('#game').classList.contains('hidden');
    $('#setup').classList.remove('hidden');
    $('#game').classList.add('hidden');
    $('#backBtn').classList.toggle('hidden', !wasGame);
    $('#forgetBtn').classList.toggle('hidden', !state.key);
    applyProviderUI(false);
    setTimeout(function(){ if (!wasGame) $('#apiKey').focus(); }, 0);
  }

  function showGame(){
    $('#setup').classList.add('hidden');
    $('#game').classList.remove('hidden');
  }

  $('#settingsBtn').addEventListener('click', showSetup);
  $('#backBtn').addEventListener('click', function(){
    showGame();
    render();
  });

  $('#forgetBtn').addEventListener('click', function(){
    try {
      localStorage.removeItem('mp_key');
      localStorage.removeItem('mp_base');
      localStorage.removeItem('mp_model');
      localStorage.removeItem('mp_provider');
      localStorage.removeItem('mp_streak');
      localStorage.removeItem('mp_catches');
      localStorage.removeItem('mp_rounds');
    } catch (e) {}
    state.key = '';
    state.base = PRESETS.builtin.base;
    state.model = PRESETS.builtin.model;
    state.provider = 'builtin';
    state.streak = 0;
    state.catches = 0;
    state.rounds = 0;
    $('#apiKey').value = '';
    $('#baseUrl').value = state.base;
    $('#model').value = state.model;
    $('#provider').value = 'builtin';
    applyProviderUI(false);
    $('#forgetBtn').classList.add('hidden');
    setupError('Saved key and stats removed. Built-in AI is ready.');
  });

  function applyProviderUI(resetFields){
    var p = $('#provider').value;
    var builtin = p === 'builtin';
    $('#apiKey').disabled = builtin;
    $('#apiKey').placeholder = builtin ? 'Built-in key is used automatically' : 'sk-...';
    if (resetFields && PRESETS[p]) {
      $('#baseUrl').value = PRESETS[p].base;
      $('#model').value = PRESETS[p].model;
    }
  }

  $('#provider').addEventListener('change', function(){
    applyProviderUI(true);
  });

  $('#showKey').addEventListener('click', function(){
    var k = $('#apiKey');
    var showing = k.type === 'text';
    k.type = showing ? 'password' : 'text';
    this.textContent = showing ? 'Show' : 'Hide';
  });

  function setupError(msg){ $('#setupErr').textContent = msg || ''; }

  $('#saveBtn').addEventListener('click', function(){
    setupError('');
    var provider = $('#provider').value;
    var builtin = provider === 'builtin';
    var key = $('#apiKey').value.trim();
    var base = $('#baseUrl').value.trim();
    while (base.slice(-1) === '/') base = base.slice(0, -1);
    var model = $('#model').value.trim();

    if (!builtin) {
      if (!key) { setupError('Paste an API key, or switch to the built-in key.'); return; }
      if (base.slice(0, 8) !== 'https://') { setupError('The endpoint must start with https://'); return; }
      if (!model) { setupError('A model name is required.'); return; }
    }

    state.provider = provider;
    state.key = builtin ? '' : key;
    state.base = builtin ? PRESETS.builtin.base : base;
    state.model = builtin ? PRESETS.builtin.model : model;

    try {
      if (builtin) {
        localStorage.removeItem('mp_key');
      } else {
        localStorage.setItem('mp_key', key);
      }
      localStorage.setItem('mp_base', state.base);
      localStorage.setItem('mp_model', state.model);
      localStorage.setItem('mp_provider', state.provider);
    } catch (e) {}

    showGame();
    startRound();
  });

  function load(){
    try {
      state.key = localStorage.getItem('mp_key') || '';
      state.provider = localStorage.getItem('mp_provider') || 'builtin';
      var preset = PRESETS[state.provider] || PRESETS.builtin;
      state.base = localStorage.getItem('mp_base') || preset.base;
      state.model = localStorage.getItem('mp_model') || preset.model;
      state.streak = parseInt(localStorage.getItem('mp_streak') || '0', 10) || 0;
      state.catches = parseInt(localStorage.getItem('mp_catches') || '0', 10) || 0;
      state.rounds = parseInt(localStorage.getItem('mp_rounds') || '0', 10) || 0;
    } catch (e) {
      state.provider = 'builtin';
      state.base = PRESETS.builtin.base;
      state.model = PRESETS.builtin.model;
    }

    if (state.provider === 'builtin') {
      state.base = PRESETS.builtin.base;
      state.model = PRESETS.builtin.model;
    }

    $('#apiKey').value = state.key;
    $('#baseUrl').value = state.base;
    $('#model').value = state.model;
    $('#provider').value = state.provider;
    applyProviderUI(false);

    if (state.key || state.provider === 'builtin') {
      showGame();
      startRound();
    } else {
      showSetup();
    }
    render();
  }

  load();
})();
</script>
</body>
</html>`;

const HTML_HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'content-security-policy':
    "default-src 'self'; img-src 'self' data:; style-src 'unsafe-inline'; script-src 'unsafe-inline' 'self' https://static.cloudflareinsights.com; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}

function cleanBase(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  let url;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  const host = url.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '::1' ||
    host === '[::1]' ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^0\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  ) {
    return null;
  }
  return (url.origin + url.pathname).replace(/\/+$/, '');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/chat') {
      if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: 'Invalid JSON body.' }, 400);
      }

      let key = (request.headers.get('x-ai-key') || '').trim();
      const builtin = !key;
      if (builtin) {
        key = (env && env.GROQ_API_KEY) || '';
        if (!key) return json({ error: 'Built-in AI is not configured.' }, 503);
        const origin = request.headers.get('origin') || '';
        const allowedOrigin =
          origin === 'https://m.catdevelopers.com' ||
          request.headers.get('sec-fetch-site') === 'same-origin' ||
          origin.startsWith('http://localhost:') ||
          origin.startsWith('http://127.0.0.1:');
        if (!allowedOrigin) {
          return json({ error: 'Built-in AI is only available on the game site.' }, 403);
        }
      }

      const base = builtin ? 'https://api.groq.com/openai/v1' : cleanBase(body.baseUrl);
      if (!base) return json({ error: 'Invalid endpoint. Use an https OpenAI-compatible base URL.' }, 400);

      const model = builtin
        ? 'openai/gpt-oss-20b'
        : typeof body.model === 'string'
          ? body.model.trim()
          : '';
      if (!model) return json({ error: 'Missing model name.' }, 400);

      const messages = Array.isArray(body.messages) ? body.messages : null;
      if (!messages || !messages.length) return json({ error: 'Missing messages.' }, 400);

      const payload = {
        model,
        messages: messages.slice(-30).map((m) => ({
          role: m && m.role === 'assistant' ? 'assistant' : m && m.role === 'system' ? 'system' : 'user',
          content: String((m && m.content) || '').slice(0, 8000),
        })),
        temperature:
          typeof body.temperature === 'number' && body.temperature >= 0 && body.temperature <= 2
            ? body.temperature
            : 0.8,
      };
      if (body.json) payload.response_format = { type: 'json_object' };
      if (builtin) {
        payload.max_tokens = 1200;
        payload.reasoning_effort = 'low';
      }

      let upstream;
      try {
        upstream = await fetch(base + '/chat/completions', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: 'Bearer ' + key,
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(60000),
        });
      } catch (err) {
        return json({ error: 'Could not reach the AI provider: ' + (err && err.message ? err.message : 'network error') }, 502);
      }

      const raw = await upstream.text();
      let data = null;
      try {
        data = JSON.parse(raw);
      } catch {}

      if (!upstream.ok) {
        const msg =
          (data && data.error && (data.error.message || data.error)) ||
          raw.slice(0, 300) ||
          'The AI provider returned an error.';
        return json({ error: String(msg) }, upstream.status);
      }

      const text =
        data &&
        data.choices &&
        data.choices[0] &&
        data.choices[0].message &&
        data.choices[0].message.content;
      if (!text) return json({ error: 'The AI provider returned an empty response.' }, 502);

      return json({ text: String(text) });
    }

    if (url.pathname === '/' || url.pathname === '/index.html') {
      return new Response(HTML, { headers: HTML_HEADERS });
    }

    if (url.pathname === '/favicon.ico') {
      return new Response(null, { status: 204 });
    }

    return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
  },
};
