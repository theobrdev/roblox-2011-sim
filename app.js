/* =========================================================
   Código compartilhado por todas as páginas
   - contas e sessão (localStorage)
   - skin aleatória por conta (avatars/avatar1 ... avatar22)
   - toast, alerta estilo iOS, relógio, escala da tela
   ========================================================= */
const Rbx = (function () {
  const ACCOUNTS = "rbx2011_accounts";   // todas as contas criadas neste navegador
  const CURRENT  = "rbx2011_current";    // conta logada agora

  // ---- skins ----
  const AVATAR_COUNT = 22;                                   // avatar1 ... avatar22
  const AVATAR_EXTS  = ["png", "jpg", "jpeg", "webp", "gif"]; // tenta nessa ordem até achar o arquivo

  const FRIENDS = [
    { n: "tbloper",         src: "avatars/avatar11.png", on: true  },
    { n: "Builderman",      img: "builderman.png",      on: true  },
    { n: "Telamon",         img: "telamon.png",         on: true  },
    { n: "Roblox",          img: "roblox.png",          on: true  },
    { n: "Shedletsky",      img: "shed.png",            on: false },
    { n: "Stickmasterluke", img: "stickmasterluke.png", on: false },
    { n: "Noob123",         img: "noob123.png",         on: false }
  ];

  const welcomeMsg = () => ({ id: 4, from: "tbloper", sub: "Welcome!", body: "Welcome to the simulator!", unread: true });
  const defaultMsgs = () => [
    welcomeMsg(),
    { id: 1, from: "Builderman", sub: "Welcome!", body: "Welcome to ROBLOX for iPhone! You can read messages, check your friends and see your balance from here.", unread: true },
    { id: 2, from: "Telamon", sub: "Join me later", body: "I'll be online on my PC in 10 minutes. Want to build something together?", unread: true },
    { id: 3, from: "Noob123", sub: "Trade?", body: "Hey, want to trade hats?", unread: false }
  ];

  // Easter egg: quem usa o username de um amigo (tbloper, builderman, telamon, roblox, shedletsky,
  // stickmasterluke, noob123) ganha SEMPRE a mesma skin que esse amigo tem na lista de Friends.
  const fixedAvatar = key => {
    const f = FRIENDS.find(x => x.n.toLowerCase() === key);
    return f ? (f.src || "textures/" + f.img) : null;
  };

  // ---- armazenamento (com fallback em memória se o navegador bloquear) ----
  const mem = {};
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return mem[k] || null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { mem[k] = v; } };
  const del = k => { try { localStorage.removeItem(k); } catch (e) { delete mem[k]; } };

  function accounts() { try { return JSON.parse(get(ACCOUNTS)) || {}; } catch (e) { return {}; } }
  function me() { const k = get(CURRENT); return k ? (accounts()[k] || null) : null; }
  function save(acc) { const all = accounts(); all[acc.key] = acc; set(ACCOUNTS, JSON.stringify(all)); }

  // Alguns navegadores NÃO compartilham o localStorage entre páginas (ex.: abrir os .html direto do
  // computador, no Firefox). Para funcionar mesmo assim, a sessão viaja junto na URL (#rbx=...)
  // a cada navegação e é adotada pela página seguinte. Onde o storage é compartilhado, é inofensivo.
  function carry() {
    let c = null; try { c = get(CURRENT); } catch (e) {}
    return "#rbx=" + encodeURIComponent(JSON.stringify({ c, a: accounts() }));
  }
  function go(url, replace) {
    const target = url.split("#")[0] + carry();
    if (replace) location.replace(target); else location.href = target;
  }
  (function adopt() {
    if (location.hash.indexOf("#rbx=") !== 0) return;
    try {
      const d = JSON.parse(decodeURIComponent(location.hash.slice(5)));
      set(ACCOUNTS, JSON.stringify(d.a || {}));
      if (d.c) set(CURRENT, d.c); else del(CURRENT);
    } catch (e) {}
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { location.hash = ""; }
  })();

  // Entrar: se o nome ainda não existe, cria a conta e sorteia uma skin (1..22)
  function login(name) {
    name = name.trim();
    const key = name.toLowerCase();
    const all = accounts();
    let acc = all[key];
    if (!acc) {
      acc = { key, name, avatar: 1 + Math.floor(Math.random() * AVATAR_COUNT),
              robux: 120, tix: 3450, club: "OBC", msgs: defaultMsgs(), welcomed: true, avatarSrc: fixedAvatar(key) };
      all[key] = acc;
      set(ACCOUNTS, JSON.stringify(all));
    }
    set(CURRENT, key);
    return acc;
  }
  function logout() { del(CURRENT); }

  // Páginas internas: sem conta logada, volta pro login
  function need() {
    const a = me();
    if (!a) { go("index.html?out=1", true); throw new Error("not logged in"); }   // out=1 = trava anti-loop
    // contas criadas antes desta mensagem existir também recebem a boas-vindas (uma única vez)
    if (!a.welcomed) { a.msgs.unshift(welcomeMsg()); a.welcomed = true; save(a); }
    // contas já criadas com um desses nomes também passam a ter a skin fixa
    const fx = fixedAvatar(a.key);
    if (fx && a.avatarSrc !== fx) { a.avatarSrc = fx; save(a); }
    return a;
  }
  const unread = acc => acc.msgs.filter(m => m.unread).length;

  // ---- skin: tenta avatars/avatarN.png, depois .jpg, .jpeg, .webp, .gif ----
  function setAvatar(img, n) {
    const exts = AVATAR_EXTS.slice();
    img.dataset.chain = "1";
    const next = () => {
      const ext = exts.shift();
      if (!ext) { img.style.visibility = "hidden"; return; }
      img.style.visibility = "visible";
      img.src = "avatars/avatar" + n + "." + ext;
    };
    img.onerror = next;
    next();
  }

  // ---- interface ----
  const phone = () => document.getElementById("phone");
  function toast(t) {
    let el = document.getElementById("toast");
    if (!el) { el = document.createElement("div"); el.id = "toast"; phone().appendChild(el); }
    el.textContent = t; el.style.display = "block";
    clearTimeout(toast.t); toast.t = setTimeout(() => el.style.display = "none", 1800);
  }
  function dialog(title, msg, btns) {
    let el = document.getElementById("alert");
    if (!el) {
      el = document.createElement("div"); el.id = "alert";
      el.innerHTML = '<div class="abox"><h4 id="at"></h4><p id="am"></p><div class="abtns" id="ab"></div></div>';
      phone().appendChild(el);
    }
    document.getElementById("at").textContent = title;
    document.getElementById("am").textContent = msg;
    const box = document.getElementById("ab"); box.innerHTML = "";
    btns.forEach(b => {
      const d = document.createElement("div"); d.textContent = b.t; if (b.pri) d.className = "pri";
      d.onclick = () => { el.style.display = "none"; if (b.cb) b.cb(); };
      box.appendChild(d);
    });
    el.style.display = "flex";
  }

  // links entre páginas levam a sessão junto (ver carry); o href é refeito a cada clique, sem estado velho
  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.dataset.manual) return;
    const base = a.getAttribute("href").split("#")[0];
    if (/^[\w.-]+\.html(\?.*)?$/.test(base)) a.setAttribute("href", base + carry());
  }, true);

  // imagem faltando: some sem quebrar o layout (a cadeia de skins cuida de si mesma)
  document.addEventListener("error", e => {
    if (e.target.tagName === "IMG" && !e.target.dataset.chain) e.target.style.visibility = "hidden";
  }, true);

  function tick() {
    const t = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    document.querySelectorAll(".clock").forEach(c => c.textContent = t);
  }
  function fit() {
    const p = phone(), w = innerWidth, h = innerHeight;
    // celular = tela de toque (ponteiro "coarse") ou lado menor pequeno; não depende de um número exato
    let coarse = false; try { coarse = matchMedia("(pointer: coarse)").matches; } catch (e) {}
    const mobile = coarse || Math.min(w, h) <= 600;
    let k;
    if (mobile && w <= h) {            // celular em pé: ocupa a tela toda (escala pela largura e estica a altura)
      k = w / 320;
      p.style.height = (h / k) + "px"; p.style.boxShadow = "none";
    } else if (mobile) {               // celular deitado: cabe pela altura
      k = h / 480;
      p.style.height = "480px"; p.style.boxShadow = "none";
    } else {                           // computador: moldura de iPhone no meio
      k = Math.min(1.3, h / 520);
      p.style.height = "480px"; p.style.boxShadow = "";
    }
    p.style.transform = "scale(" + k + ")";
  }
  tick(); setInterval(tick, 30000);
  fit(); addEventListener("resize", fit);

  return { AVATAR_COUNT, FRIENDS, accounts, me, save, login, logout, need, unread, setAvatar, toast, dialog, go };
})();
