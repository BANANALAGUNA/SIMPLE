chrome.action.onClicked.addListener(function (tab) {
    saveTab(tab);
});
chrome.runtime.onInstalled.addListener(function () {
    chrome.contextMenus.create({
        id: 'save-mht',
        title: 'Save as .mht...',
        contexts: ['all'],
    });
});
chrome.contextMenus.onClicked.addListener(function (info, tab) {
    if (info.menuItemId == 'save-mht') {
        saveTab(tab);
    }
});
chrome.commands.onCommand.addListener(function (command) {
    if (command !== 'save-page') return;
    chrome.tabs.query({ active: true, currentWindow: true }).then(function (tabs) {
        const tab = tabs && tabs[0];
        if (!tab || /^file:\/\/\/.*\.mht(ml)?$/i.test(tab.url || '')) return;
        saveTab(tab);
    }).catch(function (error) {
        console.error('SaveAsMHT: keyboard save failed', error);
    });
});

chrome.runtime.onMessage.addListener(function (message) {
    if (!message || message.type !== 'MHT_SAVE_ACTIVE_TAB' || !message.tab || message.tab.id == null) return;
    saveTab(message.tab);
});
// === MHT save error report (patch MhtReadRetry) ===
// A failed capture is reported once (service worker console + a "!" on the icon of the tab) instead of an uncaught rejection.
async function saveTab(tab) {
    try {
        await mhtSaveTabCore(tab);
    } catch (e) {
        console.error('SaveAsMHT: saving the page failed', e);
        try {
            await chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: '#bb1919' });
            await chrome.action.setBadgeText({ tabId: tab.id, text: '!' });
            setTimeout(function () { try { chrome.action.setBadgeText({ tabId: tab.id, text: '' }); } catch (e2) { } }, 8000);
        } catch (e3) { }
    }
}
async function mhtSaveTabCore(tab) {
    // PATCH FixScrollRead v1: await download + blob-url for large files (NotReadableError fix)
    const mhtUrl = await captureTabWithLink(tab);
    let mhtDlUrl = mhtUrl;
    let mhtBlobUrl = '';
    try {
        if (typeof mhtUrl === 'string' && mhtUrl.indexOf('data:') === 0 && mhtUrl.length > 2000000) {
            try {
                const mhtResp = await fetch(mhtUrl);
                const mhtBlob = await mhtResp.blob();
                mhtBlobUrl = URL.createObjectURL(mhtBlob);
                mhtDlUrl = mhtBlobUrl;
            } catch (e) { console.warn('SaveAsMHT: blob url fallback failed, using data url', e); }
        }
    } catch (e) { }
    try {
        await chrome.downloads.download({
            conflictAction: 'prompt',
            filename: `${sanitizeFilename(tab.title)}.mht`,
            saveAs: true,
            url: mhtDlUrl,
        });
    } catch (e) {
        if (mhtBlobUrl && mhtDlUrl === mhtBlobUrl && mhtUrl !== mhtDlUrl) {
            console.warn('SaveAsMHT: download via blob url failed, retrying via data url', e);
            await chrome.downloads.download({
                conflictAction: 'prompt',
                filename: `${sanitizeFilename(tab.title)}.mht`,
                saveAs: true,
                url: mhtUrl,
            });
        } else {
            throw e;
        }
    } finally {
        if (mhtBlobUrl) { setTimeout(function () { try { URL.revokeObjectURL(mhtBlobUrl); } catch (e) { } }, 60000); }
    }
}
// --- Source URL link: added to the page only for the capture (patch AddSourceLink) ---
async function captureTabWithLink(tab) {
    mhtTickReset(); try {
        await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: injectSourceLink,
            args: [tab.url],
        });
    }
    catch (e) {
        console.warn('SaveAsMHT: could not add source link to this page', e);
    }
    try {
        
        await mhtInputLock(tab.id, 'on'); await mhtGuard(tab.id); await Promise.all([mhtLoopSample(tab.id), mhtMqSample(tab.id)]); await mhtMotionTime(tab.id); mhtTick('motionTime'); await mhtTrigInstall(tab.id); await mhtVsStart(tab.id); await mhtGhostSlots(tab.id); await mhtAnimState(tab.id); mhtTick('animState'); await mhtExpandVirtualRows(tab.id); mhtTick('linkAndVirtualRows');   await mhtChildFrames(tab.id); mhtTick('childFrames'); await mhtExpandAbsLists(tab.id); mhtTick('fillLists'); await mhtExpandSpacers(tab.id);
    mhtTick('spacers'); await mhtWinRows(tab.id);  await mhtVsRestore(tab.id); await mhtFreezeHidden(tab.id);
        mhtTick('freezeHidden'); await mhtShadowStyles(tab.id);
        mhtTick('shadowStyles'); await mhtLazyThumbs(tab.id);
        mhtTick('lazyThumbs'); await mhtKeepControlColors(tab.id); mhtTick('controlColors'); await mhtMarkNested(tab.id);
        mhtTick('markNested'); await mhtSettleDom(tab.id); mhtTick('settle'); await mhtMotionApply(tab.id); mhtTick('motion'); await mhtTfsApply(tab.id); mhtTick('virtualScroll'); await mhtAutoApply(tab.id); await mhtViewTriggerApply(tab.id); mhtTick('autoMotion'); await mhtMqApply(tab.id); await mhtChildFramesDedupe(tab.id); await mhtVsFinish(tab.id); await mhtOverflowFix(tab.id); const nLate = await mhtLateWait(tab.id); await mhtLinkify(tab.id, tab.url); await mhtLinkify2(tab.id, tab.url); await mhtLateRows(tab.id, tab.url, nLate); await mhtRelinkMark(tab.id); await mhtTailTrim(tab.id); mhtTick('links'); return await mhtCaptureWithFrames(tab.id, tab.url);
    }
    finally {
        try {
            mhtTick('captureTotal'); mhtTickReport(); await mhtVsCleanup(tab.id); await mhtInputLock(tab.id, 'scrollOff'); await mhtLinkifyCleanup(tab.id); await mhtOverflowFixCleanup(tab.id); await mhtMqCleanup(tab.id); await mhtAutoCleanup(tab.id); await mhtViewTriggerCleanup(tab.id); await mhtTfsCleanup(tab.id); await mhtAnimStateCleanup(tab.id); await mhtMotionCleanup(tab.id); await mhtExpandSpacersCleanup(tab.id); await mhtChildFramesCleanup(tab.id); await mhtWinRowsCleanup(tab.id); await mhtTailTrimCleanup(tab.id); await mhtNestCleanup(tab.id); await mhtVideoFramesCleanup(tab.id); await mhtCanvasFramesCleanup(tab.id); await mhtLazyThumbsCleanup(tab.id);
            await mhtShadowStylesCleanup(tab.id);
            await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                func: removeSourceLink,
            });
        }
        catch (e) { } try { await mhtInputLock(tab.id, 'off'); } catch (e) { }
    }
}
// Runs inside the page
function injectSourceLink(url) {
    const id = '__save_as_mht_source_link__';
    document.getElementById(id)?.remove();
    const a = document.createElement('a');
    a.id = id;
    a.href = url;
    a.target = '_blank';
    a.rel = 'opener';
    a.title = url;
    a.textContent = 'PROCESSING';
    a.style.cssText = [
        'all:initial!important',
        'display:block!important',
        'position:fixed!important',
        'top:8px!important',
        'left:8px!important',
        'z-index:2147483647!important',
        'box-sizing:border-box!important',
        'width:max-content!important', 'inline-size:max-content!important', 'max-width:none!important',
        'padding:7px 18px!important', 'padding-block:7px!important', 'padding-inline:18px!important', 'text-align:center!important',
        'background:#bb1919!important',
        'color:#ffffff!important',
        'border:0!important',
        'border-radius:9999px!important', 'border-start-start-radius:9999px!important', 'border-start-end-radius:9999px!important', 'border-end-start-radius:9999px!important', 'border-end-end-radius:9999px!important',
        'box-shadow:0 2px 10px rgba(0,0,0,.4)!important',
        'font:700 15px/1.4 Arial,Helvetica,sans-serif!important',
        'text-decoration:none!important',
        'white-space:nowrap!important', 'text-transform:uppercase!important',
        'cursor:pointer!important',
        'pointer-events:auto!important',
        'opacity:1!important',
        'visibility:visible!important',
    ].join(';');
    document.documentElement.appendChild(a);
}
// Runs inside the page
function removeSourceLink() {
    document.getElementById('__save_as_mht_source_link__')?.remove();
document.querySelectorAll('[data-save-as-mht-injected]').forEach(function (el) { el.remove(); });
document.querySelectorAll('[data-save-as-mht-vl-style]').forEach(function (el) {
    const v = el.getAttribute('data-save-as-mht-vl-style') || '';
    if (v.charAt(0) === 'S') el.setAttribute('style', v.slice(1)); else el.removeAttribute('style');
    el.removeAttribute('data-save-as-mht-vl-style');
});
    const mhtCs = document.getElementById('__save_as_mht_controls_style__');
    if (mhtCs) mhtCs.remove();
    document.querySelectorAll('[data-save-as-mht-ctl]').forEach(function (el) { el.removeAttribute('data-save-as-mht-ctl'); });
    ;
    document.querySelectorAll('[data-save-as-mht-prev-style]').forEach(function (el) {
        const v = el.getAttribute('data-save-as-mht-prev-style') || '';
        if (v.charAt(0) === 'S') el.setAttribute('style', v.slice(1)); else el.removeAttribute('style');
        el.removeAttribute('data-save-as-mht-prev-style');
    });
}
/* === MHT marquee fill (patch MhtMarqueeFill) ===
   A saved .mht has no scripts, so a text strip that a script moves (a marquee / ticker) stays frozen.
   The old endless-motion pass finds the loop period only from a wrap-around that it has seen or from two equal
   child elements. A strip that is ONE text node with the same phrase repeated has neither, so it stayed static.
   Here the period (the boundary of the strip) is taken from the geometry: the distance between the first word
   of the first copy and the first word of the second copy. The speed and the direction are measured from the live
   page without any scrolling. When the strip is too short to cover the screen, copies of the phrase are added for
   the time of the capture (the strip is filled). The motion is written as a CSS animation of the translate property
   (linear, infinite) in em, so it does not depend on the window or the font size of the saved page.
   Everything is put back after the capture. Set MHT_MARQUEE_FILL to false to switch the patch off. */
const MHT_MARQUEE_FILL = true;
const MHT_MQ_SAMPLE_MS = 900;
const MHT_MQ_MAX = 8;

/* Runs inside the page (every frame): finds repeated-text strips and measures their motion */
async function mhtMqSampleInPage(opts) {
  const W = window;
  const KEY = '__saveAsMhtMq';
  const rep = { cand: 0, moving: 0 };
  try {
    if (W[KEY] && W[KEY].undo) {
      W[KEY].undo.forEach(function (u) { if (u.node.isConnected) u.node.data = u.data; });
    }
  } catch (e) { }
  const st = { items: [], undo: [] };
  W[KEY] = st;
  const body = document.body;
  if (!body) return rep;
  const skipTag = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, TEXTAREA: 1, TITLE: 1, HEAD: 1 };
  const rangeAt = function (node, off, len) {
    const r = document.createRange();
    r.setStart(node, off);
    r.setEnd(node, off + len);
    return r.getBoundingClientRect();
  };
  const cands = [];
  const tw = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  let node = null;
  let scanned = 0;
  while ((node = tw.nextNode()) !== null && scanned < 30000 && cands.length < opts.max * 4) {
    scanned++;
    const d = node.data;
    if (!d || d.length < 6 || d.length > 6000) continue;
    const p = node.parentElement;
    if (!p || skipTag[p.tagName] || p.closest('[data-save-as-mht-injected]')) continue;
    const words = [];
    const offs = [];
    const re = /\S+/g;
    let m = null;
    while ((m = re.exec(d)) !== null) {
      words.push(m[0]);
      offs.push(m.index);
      if (words.length > 800) break;
    }
    if (words.length < 2 || words.length > 800) continue;
    let k = 0;
    for (let q = 1; q <= (words.length >> 1); q++) {
      let ok = true;
      for (let i = q; i < words.length; i++) {
        if (words[i] !== words[i - q]) { ok = false; break; }
      }
      if (ok) { k = q; break; }
    }
    if (!k) continue;
    const last = words.length - 1;
    const r0 = rangeAt(node, offs[0], words[0].length);
    const rk = rangeAt(node, offs[k], words[k].length);
    const rl = rangeAt(node, offs[last], words[last].length);
    if (!(r0.width > 0) || !(rk.width > 0) || !(rl.width > 0)) continue;
    if (Math.abs(rk.top - r0.top) > 3 || Math.abs(rl.top - r0.top) > 3) continue;
    const P = rk.left - r0.left;
    if (!(P > 20)) continue;
    cands.push({
      node: node, el: p, data: d, P: P,
      off0: offs[0], len0: words[0].length,
      offK: offs[k], lenK: words[k].length,
      offL: offs[last], lenL: words[last].length,
      unit: words.slice(0, k).join(' '),
      xs: [], ts: [], bad: false
    });
  }
  rep.cand = cands.length;
  if (!cands.length) return rep;
  const t0 = performance.now();
  const take = function () {
    const t = (performance.now() - t0) / 1000;
    cands.forEach(function (c) {
      if (c.bad) return;
      try {
        c.xs.push(rangeAt(c.node, c.off0, c.len0).left);
        c.ts.push(t);
      } catch (e) { c.bad = true; }
    });
  };
  take();
  while (performance.now() - t0 < opts.ms) {
    await new Promise(function (res) { setTimeout(res, 120); });
    take();
  }
  cands.forEach(function (c) {
    if (c.bad || c.xs.length < 4 || st.items.length >= opts.max) return;
    const ys = [0];
    let acc = 0;
    for (let i = 1; i < c.xs.length; i++) {
      let dx = c.xs[i] - c.xs[i - 1];
      dx -= c.P * Math.round(dx / c.P);
      acc += dx;
      ys.push(acc);
    }
    const n = ys.length;
    let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
    for (let i = 0; i < n; i++) {
      sx += c.ts[i]; sy += ys[i];
      sxx += c.ts[i] * c.ts[i]; sxy += c.ts[i] * ys[i]; syy += ys[i] * ys[i];
    }
    const vt = n * sxx - sx * sx;
    const vy = n * syy - sy * sy;
    const cv = n * sxy - sx * sy;
    if (!(vt > 0) || !(vy > 0)) return;
    const v = cv / vt;
    const r2 = (cv * cv) / (vt * vy);
    if (!(Math.abs(v) >= 4) || r2 < 0.97) return;
    c.v = v;
    st.items.push(c);
  });
  rep.moving = st.items.length;
  return rep;
}

/* Runs inside the page (every frame): fills the strip and writes the endless motion as CSS */
function mhtMqApplyInPage() {
  const W = window;
  const KEY = '__saveAsMhtMq';
  const ATTR = 'data-save-as-mht-mq';
  const st = W[KEY];
  const rep = { applied: 0, filled: 0, neutral: 0, skipped: 0 };
  if (!st || !st.items || !st.items.length) return rep;
  const vwMax = Math.max(W.innerWidth || 0, document.documentElement.clientWidth || 0, (W.screen && W.screen.width) || 0, 1);
  const rangeAt = function (node, off, len) {
    const r = document.createRange();
    r.setStart(node, off);
    r.setEnd(node, off + len);
    return r.getBoundingClientRect();
  };
  const num = function (x) { return Math.round(x * 10000) / 10000; };
  let anims = [];
  try { anims = document.getAnimations ? document.getAnimations() : []; } catch (e) { }
  const busy = function (el, textLen) {
    return anims.some(function (a) {
      try {
        const t = a.effect && a.effect.target;
        if (!t || typeof a.animationName !== 'string' || a.playState !== 'running') return false;
        const related = (t === el) || el.contains(t) ||
          (t !== document.body && t !== document.documentElement && t.contains(el) && (t.textContent || '').length <= textLen * 2 + 100);
        if (!related) return false;
        const props = {};
        a.effect.getKeyframes().forEach(function (kf) { Object.keys(kf).forEach(function (pn) { props[pn] = 1; }); });
        return !!(props.transform || props.translate);
      } catch (e) { return false; }
    });
  };
  const jobs = [];
  let seq = 0;
  st.items.forEach(function (it) {
    try {
      const node = it.node;
      const el = it.el;
      if (!node.isConnected || !el.isConnected || node.data !== it.data) { rep.skipped++; return; }
      if (el.closest('[data-save-as-mht-lp]') || el.querySelector('[data-save-as-mht-lp]') || busy(el, it.data.length)) { rep.skipped++; return; }
      let mv = null;
      for (let q = el, i = 0; q && q !== document.body && q !== document.documentElement && i < 6; q = q.parentElement, i++) {
        const sa = q.style;
        if (sa && ((sa.transform && sa.transform !== 'none') || (sa.translate && sa.translate !== 'none'))) { mv = q; break; }
      }
      if (mv && (mv.textContent || '').length > it.data.length * 2 + 100) mv = null;
      let kind = 'x';
      let tgt = el;
      let ty = 0;
      if (mv) {
        const cs = getComputedStyle(mv);
        if (mv.style.translate && mv.style.translate !== 'none') {
          const parts = String(cs.translate).split(/\s+/);
          if (/px$/.test(parts[0]) && (parts.length < 2 || /px$/.test(parts[1]))) {
            kind = 'b';
            tgt = mv;
            ty = parts.length > 1 ? parseFloat(parts[1]) : 0;
          }
        } else if (cs.transform && cs.transform !== 'none') {
          const mt = new DOMMatrix(cs.transform);
          if (Math.abs(mt.a - 1) < 0.001 && Math.abs(mt.d - 1) < 0.001 && Math.abs(mt.b) < 0.001 && Math.abs(mt.c) < 0.001) {
            kind = 'a';
            tgt = mv;
            ty = mt.m42;
          }
        }
      }
      if (tgt.hasAttribute(ATTR)) { rep.skipped++; return; }
      const id = ++seq;
      tgt.setAttribute(ATTR, String(id));
      jobs.push({ it: it, id: id, kind: kind, tgt: tgt, ty: ty || 0 });
    } catch (e) { rep.skipped++; }
  });
  if (!jobs.length) return rep;
  const neutralRule = function (j) {
    const sel = '[' + ATTR + '="' + j.id + '"]';
    if (j.kind === 'a') return sel + '{transform:translate3d(0px,' + num(j.ty) + 'px,0px)!important}';
    if (j.kind === 'b') return sel + '{translate:0px ' + num(j.ty) + 'px!important}';
    return '';
  };
  const style = document.createElement('style');
  style.setAttribute('data-save-as-mht-injected', '1');
  style.setAttribute('data-save-as-mht-mq-style', '1');
  style.textContent = jobs.map(neutralRule).join('\n');
  (document.head || document.documentElement).appendChild(style);
  const frames = [];
  const rules = [];
  jobs.forEach(function (j) {
    try {
      const it = j.it;
      const node = it.node;
      const r0 = rangeAt(node, it.off0, it.len0);
      const rk = rangeAt(node, it.offK, it.lenK);
      const P = rk.left - r0.left;
      if (!(P > 20)) { rep.skipped++; return; }
      const fs = parseFloat(getComputedStyle(j.tgt).fontSize);
      if (!(fs > 0)) { rep.skipped++; return; }
      const s = it.v < 0 ? -1 : 1;
      const neutral = j.kind !== 'x';
      const margin = neutral ? 0 : Math.min(Math.abs(it.v) * 8, 2 * P);
      const L = r0.left;
      const rl = rangeAt(node, it.offL, it.lenL);
      const totalW = rl.right - r0.left;
      const need = vwMax + 2 * P + 2 * margin;
      if (totalW < need) {
        const copies = Math.ceil((need - totalW) / P);
        if (copies > 80) { rep.skipped++; return; }
        st.undo.push({ node: node, data: node.data });
        let add = '';
        for (let c = 0; c < copies; c++) add += ' ' + it.unit;
        node.data = node.data + add;
        rep.filled++;
      }
      const xHi = s < 0 ? 0 : -P - margin;
      const kk = Math.ceil((L - xHi) / P - 0.000001);
      const d0 = -kk * P;
      const dur = Math.min(3600, Math.max(0.5, P / Math.abs(it.v)));
      const from = num(d0 / fs);
      const to = num((d0 + s * P) / fs);
      const yv = j.kind === 'b' ? (num(j.ty) + 'px') : '0';
      const name = '__mht_mq' + j.id;
      frames.push('@keyframes ' + name + '{from{translate:' + from + 'em ' + yv + '}to{translate:' + to + 'em ' + yv + '}}');
      rules.push('[' + ATTR + '="' + j.id + '"]{animation:' + name + ' ' + num(dur) + 's linear infinite!important}');
      if (j.kind === 'a') rules.push(neutralRule(j));
      if (neutral) rep.neutral++;
      rep.applied++;
    } catch (e) { rep.skipped++; }
  });
  if (!rules.length) {
    style.remove();
    jobs.forEach(function (j) { j.tgt.removeAttribute(ATTR); });
    return rep;
  }
  style.textContent = frames.join('\n') + '\n' + rules.join('\n');
  return rep;
}

/* Runs inside the page (every frame): puts everything of this patch back */
function mhtMqCleanupInPage() {
  const W = window;
  const KEY = '__saveAsMhtMq';
  const st = W[KEY];
  try {
    document.querySelectorAll('style[data-save-as-mht-mq-style]').forEach(function (s) { s.remove(); });
    document.querySelectorAll('[data-save-as-mht-mq]').forEach(function (e) { e.removeAttribute('data-save-as-mht-mq'); });
  } catch (e) { }
  try {
    if (st && st.undo) {
      st.undo.forEach(function (u) { if (u.node.isConnected) u.node.data = u.data; });
    }
  } catch (e) { }
  try { delete W[KEY]; } catch (e) { W[KEY] = null; }
}

async function mhtMqSample(tabId) {
  if (!MHT_MARQUEE_FILL) return;
  try {
    const res = await chrome.scripting.executeScript({
      target: { tabId: tabId, allFrames: true },
      func: mhtMqSampleInPage,
      args: [{ ms: MHT_MQ_SAMPLE_MS, max: MHT_MQ_MAX }],
    });
    let n = 0;
    (res || []).forEach(function (r) { n += (r && r.result && r.result.moving) || 0; });
    console.log('SaveAsMHT: moving repeated-text strips found:', n);
  } catch (e) {
    console.warn('SaveAsMHT: marquee sampling failed', e);
  }
}

async function mhtMqApply(tabId) {
  if (!MHT_MARQUEE_FILL) return;
  try {
    const res = await chrome.scripting.executeScript({
      target: { tabId: tabId, allFrames: true },
      func: mhtMqApplyInPage,
    });
    const out = [];
    (res || []).forEach(function (r) {
      if (r && r.result && (r.result.applied || r.result.skipped)) out.push(JSON.stringify(r.result));
    });
    if (out.length) console.log('SaveAsMHT: marquee strips made endless:', out.join(' '));
  } catch (e) {
    console.warn('SaveAsMHT: marquee apply failed', e);
  }
}

async function mhtMqCleanup(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tabId, allFrames: true },
      func: mhtMqCleanupInPage,
    });
  } catch (e) { }
}
/* === END MhtMarqueeFill === */
// === MHT overflow fix (patch MhtOverflowFix) ===
// The temporary changes that the other patches make for the capture (marquee strips filled with extra copies,
// a transform-scroll block turned into a native one, endless loops) can make the live page wider than the screen.
// A saved .mht then shows a horizontal scroll bar that the original site does not have (the original clips
// the overflow in a way that is lost, or the overflow is hidden by a lock that a patch removes for the capture).
// This step runs last, right before the capture. It measures the real horizontal scroll extent of the viewport,
// finds the elements that stick out of the screen and are not clipped by anybody, and clips them at the boundary
// of the nearest full-width, not moving container (overflow-x: clip: no scroll container is created, the strip
// stays filled and keeps moving, sticky / fixed blocks keep working). If a bar is still possible, the horizontal
// axis of the viewport itself is clipped. Only data-save-as-mht-ox / -oxroot attributes and one helper style are used,
// they are removed right after the capture. Set MHT_OVERFLOW_FIX to false to switch the patch off.
const MHT_OVERFLOW_FIX = true;
const MHT_OVERFLOW_MAX_ELEMENTS = 30000;

// Runs inside the page (every frame)
function mhtOverflowFixInPage(maxElements) {
  const A = 'data-save-as-mht-ox';
  const AR = 'data-save-as-mht-oxroot';
  const XHTML = 'http://www.w3.org/1999/xhtml';
  const rep = { frame: location.href, before: 0, cw: 0, sw: 0, culprits: 0, clipped: 0, root: '', after: 0 };
  const de = document.documentElement;
  const body = document.body;
  if (!de || !body) return rep;
  const se = document.scrollingElement || de;
  try {
    document.querySelectorAll('style[data-save-as-mht-oxstyle]').forEach(function (s) { s.remove(); });
    document.querySelectorAll('[' + A + '],[' + AR + ']').forEach(function (e) { e.removeAttribute(A); e.removeAttribute(AR); });
  } catch (e) { }

  // which overflow-x really rules the viewport (body takes over only when html is fully visible)
  const viewportX = function () {
    const d = getComputedStyle(de);
    if (d.overflowX === 'visible' && d.overflowY === 'visible') return getComputedStyle(body).overflowX;
    return d.overflowX;
  };
  // true when the viewport would show a horizontal scroll bar
  const overflowing = function () {
    const x = viewportX();
    if (x !== 'visible' && x !== 'auto') return false;
    return se.scrollWidth > se.clientWidth + 1;
  };
  if (!overflowing()) return rep;
  const cw = se.clientWidth;
  rep.before = 1;
  rep.cw = cw;
  rep.sw = se.scrollWidth;

  const st = document.createElement('style');
  st.setAttribute('data-save-as-mht-injected', '1');
  st.setAttribute('data-save-as-mht-oxstyle', '1');
  st.textContent =
    '[' + A + '][' + A + '][' + A + ']{overflow-x:clip!important}\n' +
    '[' + AR + '][' + AR + '][' + AR + ']{overflow-x:clip!important}\n';
  (document.head || de).appendChild(st);

  const info = new Map();
  const infoOf = function (el) {
    let r = info.get(el);
    if (r) return r;
    const cs = getComputedStyle(el);
    const cn = cs.contain || '';
    const wc = cs.willChange || '';
    r = {
      pos: cs.position,
      ox: cs.overflowX,
      disp: cs.display,
      cb: cs.position !== 'static' || cs.transform !== 'none' ||
        (!!cs.perspective && cs.perspective !== 'none') || (!!cs.filter && cs.filter !== 'none') ||
        /layout|paint|strict|content/.test(cn) || /transform|perspective/.test(wc),
      moving: (!!cs.animationName && cs.animationName !== 'none') || cs.transform !== 'none' ||
        (!!cs.translate && cs.translate !== 'none' && cs.translate !== '0px') ||
        (!!cs.rotate && cs.rotate !== 'none') || (!!cs.scale && cs.scale !== 'none')
    };
    info.set(el, r);
    return r;
  };

  // true when something between the element and the viewport already clips it (or it is fixed: it does not scroll the page)
  const contained = function (el) {
    let pos = infoOf(el).pos;
    if (pos === 'fixed') return true;
    for (let p = el.parentElement; p && p !== body && p !== de; p = p.parentElement) {
      const pi = infoOf(p);
      if (pos === 'fixed') return true;
      if (pos === 'absolute' && !pi.cb) continue;
      if (pi.ox !== 'visible') return true;
      pos = pi.pos;
    }
    return false;
  };

  // a container that can be clipped without changing what is seen: full width of the screen, not moving, overflow visible
  const okTarget = function (p) {
    const pi = infoOf(p);
    if (pi.disp === 'inline' || pi.disp === 'contents' || /^table(-row|-row-group|-header-group|-footer-group|-column|-column-group)?$/.test(pi.disp)) return false;
    if (pi.moving || pi.ox !== 'visible') return false;
    const r = p.getBoundingClientRect();
    return r.width >= cw * 0.98 - 1 && r.left >= -1 && r.right <= cw + 1;
  };
  const targetFor = function (el) {
    let pos = infoOf(el).pos;
    for (let p = el.parentElement; p && p !== body && p !== de; p = p.parentElement) {
      const pi = infoOf(p);
      if (pos === 'absolute' && !pi.cb) continue;
      if (okTarget(p)) return p;
      pos = pi.pos;
    }
    return null;
  };

  // 1) elements that stick out of the screen and are not clipped
  const skipTag = { SCRIPT: 1, STYLE: 1, LINK: 1, META: 1, TITLE: 1, BASE: 1, HEAD: 1, TEMPLATE: 1, NOSCRIPT: 1 };
  const culprits = [];
  const all = body.getElementsByTagName('*');
  const lim = Math.min(all.length, maxElements || 30000);
  for (let i = 0; i < lim && culprits.length < 400; i++) {
    const el = all[i];
    try {
      if (skipTag[el.tagName]) continue;
      if (el.namespaceURI !== XHTML && el.tagName !== 'svg') continue;
      if ((el.id && el.id.indexOf('__save_as_mht') === 0) || el.hasAttribute('data-save-as-mht-injected')) continue;
      const r = el.getBoundingClientRect();
      let reach = r.right;
      if (infoOf(el).ox === 'visible') {
        const cl = el.clientWidth;
        const sw = el.scrollWidth;
        // the text / content of the element itself is wider than its box (a nowrap strip)
        if (cl > 0 && sw > cl + 1) reach = Math.max(reach, r.left + sw);
      }
      if (!(reach > cw + 1)) continue;
      if (contained(el)) continue;
      culprits.push(el);
    } catch (e) { }
  }
  rep.culprits = culprits.length;

  // 2) clip them at the boundary of the nearest suitable container
  const targets = new Set();
  culprits.forEach(function (el) {
    try {
      const t = targetFor(el);
      if (t) targets.add(t);
    } catch (e) { }
  });
  targets.forEach(function (t) { t.setAttribute(A, '1'); });
  rep.clipped = targets.size;

  // 3) the bar is still possible: clip the horizontal axis of the viewport itself
  if (overflowing()) {
    const d = getComputedStyle(de);
    const viaBody = d.overflowX === 'visible' && d.overflowY === 'visible';
    (viaBody ? body : de).setAttribute(AR, '1');
    rep.root = viaBody ? 'body' : 'html';
  }
  rep.after = overflowing() ? 1 : 0;
  return rep;
}

// Runs inside the page (every frame): puts everything of this patch back
function mhtOverflowFixCleanupInPage() {
  try {
    document.querySelectorAll('style[data-save-as-mht-oxstyle]').forEach(function (s) { s.remove(); });
    document.querySelectorAll('[data-save-as-mht-ox],[data-save-as-mht-oxroot]').forEach(function (e) {
      e.removeAttribute('data-save-as-mht-ox');
      e.removeAttribute('data-save-as-mht-oxroot');
    });
  } catch (e) { }
}

async function mhtOverflowFix(tabId) {
  if (!MHT_OVERFLOW_FIX) return;
  try {
    const res = await chrome.scripting.executeScript({
      target: { tabId: tabId, allFrames: true },
      func: mhtOverflowFixInPage,
      args: [MHT_OVERFLOW_MAX_ELEMENTS],
    });
    const out = [];
    (res || []).forEach(function (r) {
      const x = r && r.result;
      if (x && x.before) out.push(JSON.stringify(x));
    });
    if (out.length) console.log('SaveAsMHT: horizontal scroll bar prevented:', out.join(' '));
  } catch (e) {
    console.warn('SaveAsMHT: overflow fix failed', e);
  }
}

async function mhtOverflowFixCleanup(tabId) {
  if (!MHT_OVERFLOW_FIX) return;
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tabId, allFrames: true },
      func: mhtOverflowFixCleanupInPage,
    });
  } catch (e) { }
}
// === END MhtOverflowFix ===
function sanitizeFilename(filename) {
    // (patch MhtFeedFill2) Chrome refuses the whole download ('Invalid filename': no save dialog at all) when the name has a
    // control or format character (e.g. the zero width joiner inside some emoji) or starts with a space / dot
    let s = String(filename == null ? '' : filename).replace(/[<>:"/\\|?*\x00-\x1F~]/g, '_');
    try { s = s.replace(/[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Zl}\p{Zp}]/gu, ''); } catch (e) { s = s.replace(/[\x7F-\x9F\u00AD\u061C\u200B-\u200F\u202A-\u202E\u2028\u2029\u2060-\u2064\u2066-\u206F\uFEFF]/g, ''); }
    s = s.replace(/\s+/g, ' ').replace(/^[\s.]+|[\s.]+$/g, '');
    if (/^(?:con|prn|aux|nul|com\d|lpt\d)$/i.test(s)) s = '_' + s;
    return s || 'page';
}
// === MHT capture read retry (patch MhtReadRetry) ===
// chrome.pageCapture.saveAsMHTML gives a file-backed Blob. Reading it can fail with NotReadableError (the temporary file is
// locked by an antivirus / the disk, or the file is too big to be read in one piece). The capture was lost and the error
// stayed uncaught. Now the Blob is read in pieces when one read fails, and the whole capture is repeated a few times.
const MHT_READ_RETRIES = 3;
const MHT_READ_CHUNK = 8 * 1024 * 1024;
function mhtIsReadError(e) {
    const m = String((e && ((e.name || '') + ' ' + (e.message || ''))) || e);
    return /NotReadableError|could not be read|NotFoundError/i.test(m);
}
async function mhtBlobToText(blob) {
    // PATCH FixScrollRead v1: per-chunk retry (NotReadableError fix)
    try {
        return await blob.text();
    } catch (e1) {
        console.warn('SaveAsMHT: reading the captured file in one piece failed (' + (blob && blob.size) + ' bytes), reading it in pieces', e1);
        const dec = new TextDecoder('utf-8');
        let out = '';
        for (let off = 0; off < blob.size; off += MHT_READ_CHUNK) {
            const end = Math.min(off + MHT_READ_CHUNK, blob.size);
            let buf = null;
            let lastErr = null;
            for (let attempt = 1; attempt <= 3; attempt++) {
                try { buf = await blob.slice(off, end).arrayBuffer(); lastErr = null; break; }
                catch (e2) { lastErr = e2; console.warn('SaveAsMHT: reading chunk ' + off + ' failed, attempt ' + attempt, e2); await new Promise(function (r) { setTimeout(r, 300 * attempt); }); }
            }
            if (lastErr) throw lastErr;
            out += dec.decode(new Uint8Array(buf), { stream: end < blob.size });
        }
        return out;
    }
}
async function captureTabToDataUrl(tabId, pageUrl) {
    let lastError = null;
    for (let attempt = 1; attempt <= MHT_READ_RETRIES; attempt++) {
        try {
            return await mhtCaptureTabToDataUrlOnce(tabId, pageUrl);
        } catch (e) {
            lastError = e;
            if (!mhtIsReadError(e) || attempt === MHT_READ_RETRIES) break;
            console.warn('SaveAsMHT: the captured file could not be read, capturing again (' + attempt + ')', e);
            await new Promise(function (r) { setTimeout(r, 500 * attempt); });
        }
    }
    throw lastError;
}
async function mhtCaptureTabToDataUrlOnce(tabId, pageUrl) {
    const tabText = await new Promise(function (resolve, reject) {
        chrome.pageCapture.saveAsMHTML({ tabId }, function (mhtmlData) {
            return mhtmlData
                ? resolve(mhtBlobToText(mhtmlData))
                : reject(new Error(chrome.runtime.lastError.message));
        });
    });
    mhtTick('saveAsMHTML'); const withFonts = await appendFontParts(mhtFixCidFontUrls(mhtFixSavedLinks(mhtLinkFrameParts(mhtDenestParts(tabText))), pageUrl), pageUrl, tabId);
    mhtTick('fonts'); const withImages = await mhtAppendMissingImages(withFonts, pageUrl, tabId);
    mhtTick('images');  const withCookies = await appendCookiesPart(withImages, pageUrl);
    return `data:multipart/related;base64,${btoa(withCookies)}`;
}
chrome.tabs.onUpdated.addListener(function (tabId, changeInfo, tab) {
    if (changeInfo.status != 'loading') {
        return;
    }
    setPopup(tabId, tab.url);
});
chrome.tabs.query({}).then(function (tabs) {
    tabs.forEach(function (tab) {
        setPopup(tab.id, tab.url);
    });
});
async function setPopup(tabId, url) {
    if (!/^file:\/\/\/.*\.mht(ml)?$/i.test(url || '')) {
        try { await chrome.action.setPopup({ tabId, popup: 'popup.html' }); } catch (e) { }
        try { await chrome.action.setBadgeText({ tabId, text: '' }); } catch (e) { }
        return;
    }
    if (!/^file:\/\/\/.*\.mht(ml)?$/i.test(url)) {
        return;
    }
    const { text, popup } = (await chrome.permissions.contains({ origins: ['file:///*'] }))
        ? { text: '🛈', popup: 'mht-info.html' }
        : { text: '⚠', popup: 'file-permission.html' };
    chrome.action.setBadgeText({ tabId, text });
    chrome.action.setPopup({ tabId, popup });
}

// === MHT session cookies (patch MhtSessionCookies) ===
const MHT_COOKIES_LOCATION = 'urn:saveasmht:cookies';
const MHT_SAVE_COOKIES_KEY = 'mhtSaveCookiesEnabled';
function mhtUtf8ToB64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
}
function mhtB64ToUtf8(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
}
async function appendCookiesPart(mhtmlText, pageUrl) {
    try {
        const cookiePref = await chrome.storage.local.get({ [MHT_SAVE_COOKIES_KEY]: true });
        if (cookiePref[MHT_SAVE_COOKIES_KEY] === false) {
            try { await chrome.storage.local.remove('mhtCookies:' + pageUrl); } catch (e) { }
            return mhtmlText;
        }
        if (!/^https?:/i.test(pageUrl || '')) return mhtmlText;
        const cookies = await chrome.cookies.getAll({ url: pageUrl });
        const payload = JSON.stringify({ url: pageUrl, savedAt: new Date().toISOString(), cookies: cookies });
        try { await chrome.storage.local.set({ ['mhtCookies:' + pageUrl]: payload }); } catch (e) { }
        const bm = mhtmlText.slice(0, 4096).match(/boundary="([^"]+)"/);
        if (!bm) return mhtmlText;
        const pos = mhtmlText.lastIndexOf('--' + bm[1] + '--');
        if (pos < 0) return mhtmlText;
        const b64 = mhtUtf8ToB64(payload).replace(/(.{76})/g, '$1\r\n');
        const part = '--' + bm[1] + '\r\n' +
            'Content-Type: application/json\r\n' +
            'Content-Transfer-Encoding: base64\r\n' +
            'Content-Location: ' + MHT_COOKIES_LOCATION + '\r\n\r\n' +
            b64 + '\r\n';
        return mhtmlText.slice(0, pos) + part + mhtmlText.slice(pos);
    } catch (e) {
        console.warn('SaveAsMHT: cookie capture failed', e);
        return mhtmlText;
    }
}
function extractSavedCookies(mhtText) {
    const m = mhtText.match(/Content-Location: urn:saveasmht:cookies\r?\n\r?\n([A-Za-z0-9+/=\r\n]+)/);
    if (!m) return null;
    try { return JSON.parse(mhtB64ToUtf8(m[1].replace(/\s+/g, ''))); } catch (e) { return null; }
}
async function restoreSavedCookies(list) {
    let ok = 0, fail = 0;
    const now = Date.now() / 1000;
    for (const c of list || []) {
        try {
            if (c.expirationDate && c.expirationDate < now) continue;
            const host = (c.domain || '').replace(/^\./, '');
            if (!host || !c.name) { fail++; continue; }
            const details = {
                url: (c.secure ? 'https://' : 'http://') + host + (c.path || '/'),
                name: c.name,
                value: c.value || '',
                path: c.path || '/',
                secure: !!c.secure,
                httpOnly: !!c.httpOnly,
            };
            if (!c.hostOnly && c.domain) details.domain = c.domain;
            if (c.sameSite) details.sameSite = c.sameSite;
            if (c.expirationDate) details.expirationDate = c.expirationDate;
            if (c.partitionKey) details.partitionKey = c.partitionKey;
            const r = await chrome.cookies.set(details);
            if (r) ok++; else fail++;
        } catch (e) { fail++; }
    }
    console.log('SaveAsMHT: session cookies restored:', ok, 'failed:', fail);
    return ok;
}
function mhtSameOrigin(a, b) {
    try { return new URL(a).origin === new URL(b).origin; } catch (e) { return false; }
}
function waitTabHttpUrl(tabId) {
    return new Promise(function (resolve) {
        const timer = setTimeout(function () { cleanup(); resolve(''); }, 15000);
        function onUpd(id, info, t) {
            const u = (t && t.url) || info.url || '';
            if (id === tabId && /^https?:/i.test(u)) { cleanup(); resolve(u); }
        }
        function cleanup() { clearTimeout(timer); chrome.tabs.onUpdated.removeListener(onUpd); }
        chrome.tabs.onUpdated.addListener(onUpd);
    });
}
const mhtRestoreBusy = new Set();
async function handleMhtLinkTab(tab) {
    if (!tab || tab.id == null || mhtRestoreBusy.has(tab.id)) return;
    let url = tab.pendingUrl || tab.url || '';
    let opener = null;
    try {
        if (tab.openerTabId != null) opener = await chrome.tabs.get(tab.openerTabId).catch(function () { return null; });
        if (!opener && tab.windowId != null) {
            const act = await chrome.tabs.query({ windowId: tab.windowId, active: true });
            if (act && act[0] && act[0].id !== tab.id) opener = act[0];
        }
        if (!opener || !/^file:\/\/\/.*\.mht(ml)?$/i.test(opener.url || '')) return;
        mhtRestoreBusy.add(tab.id);
        if (!/^https?:/i.test(url)) url = await waitTabHttpUrl(tab.id);
        if (!/^https?:/i.test(url)) return;
        let saved = null;
        try {
            const res = await fetch(opener.url);
            saved = extractSavedCookies(await res.text());
        } catch (e) { }
        if (saved && saved.url && !mhtSameOrigin(url, saved.url)) saved = null;
        if (!saved) {
            try {
                const key = 'mhtCookies:' + url;
                const obj = await chrome.storage.local.get(key);
                if (obj && obj[key]) saved = JSON.parse(obj[key]);
            } catch (e) { }
        }
        if (saved && saved.cookies && saved.cookies.length) {
            const ok = await restoreSavedCookies(saved.cookies);
            if (ok > 0) chrome.tabs.reload(tab.id);
        }
    } catch (e) {
        console.warn('SaveAsMHT: session restore failed', e);
    } finally {
        if (mhtRestoreBusy.has(tab.id)) setTimeout(function () { mhtRestoreBusy.delete(tab.id); }, 5000);
    }
}
chrome.tabs.onCreated.addListener(handleMhtLinkTab);

// === MHT open comment (patch MhtOpenComment) ===
// A comment link of a saved YouTube page (Reply, Read more, N replies: watch?v=...&lc=<comment id>) opens the video page,
// which starts the video and shows the comment far below. When such a tab is opened FROM a saved .mht file, the video is
// paused (until the user clicks or presses a key in that tab) and the page is scrolled to that comment (until the user
// scrolls himself). Other YouTube tabs are not touched. Set MHT_OPEN_COMMENT to false to switch it off.
const MHT_OPEN_COMMENT = true;
// Runs inside the opened YouTube page
function mhtOpenCommentInPage(lc) {
    const K = '__saveAsMhtOpenComment';
    if (window[K]) return 'running';
    window[K] = 1;
    const t0 = Date.now();
    let userPlay = false;
    let userScroll = false;
    let scrolls = 0;
    let lastScroll = 0;
    const onKey = function (e) { if (e.isTrusted) { userPlay = true; userScroll = true; } };
    const onWheel = function (e) { if (e.isTrusted) userScroll = true; };
    const pause = function () {
        if (userPlay) return;
        document.querySelectorAll('video').forEach(function (v) { try { if (!v.paused) v.pause(); } catch (e) { } });
    };
    const ids = [lc];
    if (lc.indexOf('.') > 0) ids.push(lc.split('.')[0]);
    const find = function () {
        const as = document.querySelectorAll('#comments a[href*="lc="]');
        for (let k = 0; k < ids.length; k++) {
            for (let i = 0; i < as.length; i++) {
                let v = '';
                try { v = new URL(as[i].href).searchParams.get('lc') || ''; } catch (e) { }
                if (v === ids[k]) return as[i].closest('ytd-comment-view-model,ytd-comment-renderer,ytd-comment-thread-renderer') || as[i];
            }
        }
        return null;
    };
    addEventListener('pointerdown', onKey, true);
    addEventListener('keydown', onKey, true);
    addEventListener('wheel', onWheel, { capture: true, passive: true });
    addEventListener('touchstart', onWheel, { capture: true, passive: true });
    document.addEventListener('play', pause, true);
    document.addEventListener('playing', pause, true);
    const timer = setInterval(function () {
        pause();
        if (!userScroll && scrolls < 3) {
            const c = find();
            if (c) {
                // scrolled again twice: the player and the comments above may still change their size
                if (Date.now() - lastScroll > 1200) { c.scrollIntoView({ block: 'center' }); scrolls++; lastScroll = Date.now(); }
            } else {
                // the comments are loaded only when their section comes close to the screen
                const cm = document.querySelector('ytd-comments#comments') || document.getElementById('comments');
                if (cm) cm.scrollIntoView({ block: 'start' });
            }
        }
        if (Date.now() - t0 > 30000) {
            clearInterval(timer);
            removeEventListener('pointerdown', onKey, true);
            removeEventListener('keydown', onKey, true);
            removeEventListener('wheel', onWheel, true);
            removeEventListener('touchstart', onWheel, true);
            document.removeEventListener('play', pause, true);
            document.removeEventListener('playing', pause, true);
        }
    }, 300);
    pause();
    return 'started';
}
const mhtOpenWait = new Map();
async function mhtOpenCommentRun(tabId) {
    const w = mhtOpenWait.get(tabId);
    if (!w || Date.now() - w.t > 60000) { mhtOpenWait.delete(tabId); return; }
    try { await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtOpenCommentInPage, args: [w.lc] }); } catch (e) { }
}
chrome.tabs.onCreated.addListener(async function (tab) {
    if (!MHT_OPEN_COMMENT || !tab || tab.id == null) return;
    try {
        let opener = null;
        if (tab.openerTabId != null) opener = await chrome.tabs.get(tab.openerTabId).catch(function () { return null; });
        if (!opener && tab.windowId != null) {
            const act = await chrome.tabs.query({ windowId: tab.windowId, active: true });
            if (act && act[0] && act[0].id !== tab.id) opener = act[0];
        }
        if (!opener || !/^file:\/\/\/.*\.mht(ml)?$/i.test(opener.url || '')) return;
        let url = tab.pendingUrl || tab.url || '';
        if (!/^https?:/i.test(url)) url = await waitTabHttpUrl(tab.id);
        const u = new URL(url);
        const lc = u.searchParams.get('lc');
        if (!lc || !/(^|\.)youtube\.com$/i.test(u.hostname) || u.pathname !== '/watch') return;
        mhtOpenWait.set(tab.id, { lc: lc, t: Date.now() });
        const t = await chrome.tabs.get(tab.id).catch(function () { return null; });
        if (t && t.status === 'complete') mhtOpenCommentRun(tab.id);
    } catch (e) { }
});
chrome.tabs.onUpdated.addListener(function (tabId, info) {
    if (info.status === 'complete' && mhtOpenWait.has(tabId)) mhtOpenCommentRun(tabId);
});
chrome.tabs.onRemoved.addListener(function (tabId) { mhtOpenWait.delete(tabId); });
// === END MhtOpenComment ===

// === MHT embed images (patch MhtEmbedImages) ===
// Chrome does not always put every image that the page shows into the .mht. After the capture the
// worker asks the page for every image it displays (img, video poster, svg image, CSS backgrounds
// of rendered elements) and adds the ones that are missing in the .mht as extra MIME parts.
const MHT_EMBED_IMAGES = true;
const MHT_IMG_MAX_ONE = 25 * 1024 * 1024;
const MHT_IMG_MAX_TOTAL = 120 * 1024 * 1024;
const MHT_IMG_MAX_COUNT = 1000;
// Runs inside the page
function mhtCollectImageUrlsInPage(limit) {
    const out = [];
    const seen = {};
    const t0 = Date.now();
    const add = function (u) {
        if (!u || out.length >= limit || !/^https?:/i.test(u)) return;
        const k = u.split('#')[0];
        if (seen[k]) return;
        seen[k] = 1;
        out.push(k);
    };
    // image that the browser has not picked a source for yet (never loaded): take every candidate
    const addSet = function (set) {
        if (!set) return;
        set.split(',').forEach(function (c) {
            const u = c.trim().split(/\s+/)[0];
            if (!u) return;
            try { add(new URL(u, document.baseURI).href); } catch (e) { }
        });
    };
    const urlsIn = function (v) {
        const r = [];
        if (!v || v === 'none') return r;
        const re = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]+))\s*\)/gi;
        let m;
        while ((m = re.exec(v)) !== null) r.push(m[1] || m[2] || m[3] || '');
        return r;
    };
    const skip = { SCRIPT: 1, STYLE: 1, LINK: 1, META: 1, TITLE: 1, BASE: 1, HEAD: 1, TEMPLATE: 1, NOSCRIPT: 1 };
    const props = ['backgroundImage', 'borderImageSource', 'listStyleImage', 'webkitMaskImage', 'maskImage'];
    const readStyle = function (cs) {
        for (let k = 0; k < props.length; k++) {
            urlsIn(cs[props[k]]).forEach(add);
        }
    };
    const all = [];
    const mhtGatherEls = function (root) {
        root.querySelectorAll('*').forEach(function (node) {
            all.push(node);
            let sr = null;
            try {
                sr = (chrome.dom && chrome.dom.openOrClosedShadowRoot) ? chrome.dom.openOrClosedShadowRoot(node) : node.shadowRoot;
            } catch (ex) { sr = node.shadowRoot; }
            if (sr) mhtGatherEls(sr);
        });
    };
    mhtGatherEls(document);
    for (let i = 0; i < all.length && Date.now() - t0 < 15000; i++) {
        const el = all[i];
        if (el.namespaceURI === 'http://www.w3.org/2000/svg' && el.tagName !== 'svg' && el.tagName !== 'image') continue; if (skip[el.tagName] || (el.getClientRects().length === 0 && !el.closest('[data-save-as-mht-injected]'))) continue;
        if (el.tagName === 'IMG') {
            const b = el.getBoundingClientRect();
            if (b.width * b.height >= 16 || el.closest('[data-save-as-mht-injected]')) {
                if (el.currentSrc) {
                    add(el.currentSrc); add(el.src); /* Chrome drops srcset in .mht, the saved <img> keeps src */
                } else {
                    add(el.src); if (!el.src) addSet(el.srcset);
                    const pic = el.parentElement;
                    if (pic && pic.tagName === 'PICTURE') {
                        pic.querySelectorAll('source').forEach(function (s) { addSet(s.srcset); });
                    }
                }
            }
        } else if (el.tagName === 'VIDEO') {
            add(el.poster);
        } else if (el.tagName === 'INPUT' && el.type === 'image') {
            add(el.src);
        } else if (el.tagName.toLowerCase() === 'image' && el.href && el.href.baseVal) {
            try { add(new URL(el.href.baseVal, document.baseURI).href); } catch (e) { }
        }
        readStyle(getComputedStyle(el));
        const pb = getComputedStyle(el, '::before');
        if (pb.content !== 'none' && pb.content !== 'normal') readStyle(pb);
        const pa = getComputedStyle(el, '::after');
        if (pa.content !== 'none' && pa.content !== 'normal') readStyle(pa);
    }
    return out;
}
function mhtImageMime(b64, headerType) {
    const ht = (headerType || '').split(';')[0].trim().toLowerCase();
    if (/^image\//.test(ht)) return ht;
    let s = '';
    try { s = atob(b64.slice(0, 400)); } catch (e) { return null; }
    if (s.slice(0, 3) === '\xFF\xD8\xFF') return 'image/jpeg';
    if (s.slice(1, 4) === 'PNG') return 'image/png';
    if (s.slice(0, 4) === 'GIF8') return 'image/gif';
    if (s.slice(0, 4) === 'RIFF' && s.slice(8, 12) === 'WEBP') return 'image/webp';
    if (s.slice(4, 8) === 'ftyp') return 'image/avif';
    if (s.slice(0, 2) === 'BM') return 'image/bmp';
    if (s.indexOf('<svg') >= 0) return 'image/svg+xml';
    return null;
}
async function mhtFetchImage(url) {
    const ctl = new AbortController(); const timer = setTimeout(function () { ctl.abort(); }, 15000); try { const r = await fetch(url, { credentials: 'omit', cache: 'force-cache', signal: ctl.signal }); if (!r.ok) return null; const buf = await r.arrayBuffer(); if (!buf.byteLength || buf.byteLength > MHT_IMG_MAX_ONE) return null;
        const b64 = mhtBufToB64(buf);
        const mime = mhtImageMime(b64, r.headers.get('content-type'));
        return mime ? { b64: b64, mime: mime } : null;
    } catch (e) {
        return null;
    } finally {
        clearTimeout(timer);
    }
}
async function mhtAppendMissingImages(mhtmlText, pageUrl, tabId) {
    if (!MHT_EMBED_IMAGES) return mhtmlText;
    try {
        const info = mhtListParts(mhtmlText);
        if (!info) return mhtmlText;
        const have = new Set();
        info.parts.forEach(function (p) { if (p.loc) have.add(mhtNormUrl(p.loc).split('#')[0]); });
        const inj = await chrome.scripting.executeScript({
            target: { tabId: tabId },
            func: mhtCollectImageUrlsInPage,
            args: [MHT_IMG_MAX_COUNT],
        });
        const urls = (inj && inj[0] && inj[0].result) || [];
        const todo = [];
        urls.forEach(function (u) {
            const n = mhtNormUrl(u).split('#')[0];
            if (!have.has(n) && todo.indexOf(n) < 0) todo.push(n);
        });
        if (!todo.length) return mhtmlText;
        const got = new Map();
        const imgDeadline = Date.now() + MHT_IMG_BUDGET_MS; const res = await mhtMapLimit(todo, MHT_IMG_CONCURRENCY, function (u) { if (Date.now() > imgDeadline) return Promise.resolve(undefined); const startedAt = Date.now(); return mhtFetchImage(u).then(function (r) { return (r === null && Date.now() - startedAt >= 14000) ? undefined : r; }); }); todo.forEach(function (u, i) { if (res[i]) got.set(u, res[i]); }); const missing = todo.filter(function (u, i) { return res[i] === null; });
        if (missing.length) {
            try {
                const inj2 = await chrome.scripting.executeScript({
                    target: { tabId: tabId },
                    func: mhtFetchManyInPage, args: [missing, MHT_IMG_MAX_ONE, 8, 15000, 40000],
                });
                const list = (inj2 && inj2[0] && inj2[0].result) || [];
                list.forEach(function (it) {
                    const mime = it && it.b64 ? mhtImageMime(it.b64, '') : null;
                    if (mime) got.set(it.url, { b64: it.b64, mime: mime });
                });
            } catch (e) {
                console.warn('SaveAsMHT: in-page image fetch failed', e);
            }
        }
        const pos = mhtmlText.lastIndexOf('--' + info.boundary + '--');
        if (pos < 0) return mhtmlText;
        let total = 0;
        let added = 0;
        let out = '';
        got.forEach(function (img, url) {
            if (total + img.b64.length > MHT_IMG_MAX_TOTAL) return;
            total += img.b64.length;
            added++;
            out += '--' + info.boundary + '\r\n' +
                'Content-Type: ' + img.mime + '\r\n' +
                'Content-Transfer-Encoding: base64\r\n' +
                'Content-Location: ' + url + '\r\n\r\n' +
                (img.b64.match(/.{1,76}/g) || []).join('\r\n') + '\r\n';
        });
        console.log('SaveAsMHT: images missing in the capture:', todo.length, ', embedded:', added);
        return mhtmlText.slice(0, pos) + out + mhtmlText.slice(pos);
    } catch (e) {
        console.warn('SaveAsMHT: image embedding failed', e);
        return mhtmlText;
    }
}

// === MHT page state (patch MhtPageState) ===
// 1) (image loading by scrolling was removed, images are embedded by patch MhtEmbedImages)
// 2) Chrome shows every form control (button, input, ...) of a saved .mht as :disabled, so controls
//    without an author color get the grey disabled text color. The live text color of every enabled
//    control is written into a temporary low-priority <style> that is captured with the page.
// Set the constants to false to switch a feature off.


const MHT_KEEP_CONTROL_COLORS = true;

// Runs inside the page
function mhtKeepControlColorsInPage() {
    const A = 'data-save-as-mht-ctl';
    let css = '';
    let n = 0;
    document.querySelectorAll('button, input, select, textarea').forEach(function (el) {
        if (el.matches(':disabled')) return;
        el.setAttribute(A, String(n));
        css += ':where([' + A + '="' + n + '"]){color:' + getComputedStyle(el).color + '}\n';
        // (patch MhtCanvasFrames2) the site's own look of a disabled control (grey background, faded, other border) is
        // undone too: what changes when the control is disabled is written back with the live value for :disabled
        if (el !== document.activeElement) {
            try {
                const P = ['color', 'background-color', 'background-image', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'opacity', 'box-shadow', 'filter', 'cursor', '-webkit-text-fill-color'];
                const cs = getComputedStyle(el);
                const tr = [el.style.getPropertyValue('transition'), el.style.getPropertyPriority('transition')];
                el.style.setProperty('transition', 'none', 'important');
                const on = P.map(function (p) { return cs.getPropertyValue(p); });
                el.disabled = true;
                const off = P.map(function (p) { return cs.getPropertyValue(p); });
                el.disabled = false;
                cs.getPropertyValue('color');
                if (tr[0]) el.style.setProperty('transition', tr[0], tr[1]); else el.style.removeProperty('transition');
                if (el.getAttribute('style') === '') el.removeAttribute('style');
                let d = '';
                P.forEach(function (p, i) { if (on[i] !== off[i]) d += p + ':' + on[i] + ';'; });
                const s = '[' + A + '="' + n + '"]';
                if (d) css += s + s + s + ':disabled{' + d + '}\n';
            } catch (e) { }
        }
        n++;
    });
    if (n) {
        const st = document.createElement('style');
        st.id = '__save_as_mht_controls_style__';
        st.textContent = css;
        (document.head || document.documentElement).appendChild(st);
    }
    return n;
}

async function mhtKeepControlColors(tabId) {
    if (!MHT_KEEP_CONTROL_COLORS) return;
    try {
        await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtKeepControlColorsInPage });
    } catch (e) {
        console.warn('SaveAsMHT: keeping control colors failed', e);
    }
}

// === MHT shadow styles (patch MhtShadowStyles) ===
// Chrome's pageCapture does not save the styles of a shadow tree: <style> elements inside a shadow
// root, rules added through the CSSOM and adoptedStyleSheets are dropped, only the markup is kept.
// Pages that build a part of the UI in shadow DOM (cookie banners, Dynamic Yield banners, web
// components) look unstyled in the saved .mht and the broken blocks push the rest of the page around.
// Before the capture the worker copies the CSS of every shadow root (open or closed, every frame) and
// of document.adoptedStyleSheets into temporary <link rel="stylesheet" href="data:..."> elements,
// which pageCapture keeps. They are removed from the page right after the capture.
// Set MHT_SHADOW_STYLES to false to switch the feature off.
const MHT_SHADOW_STYLES = true;
// Runs inside the page (in every frame)
function mhtShadowStylesInPage() {
    const MARK = 'data-save-as-mht-sr';
    const CTL = 'data-save-as-mht-sr-ctl';
    const rep = { frame: location.href, roots: 0, styles: 0, adopted: 0, controls: 0, links: 0, unreadable: 0 };
    const shadowOf = function (el) {
        try {
            if (chrome.dom && chrome.dom.openOrClosedShadowRoot) return chrome.dom.openOrClosedShadowRoot(el) || null;
        } catch (e) { }
        return el.shadowRoot || null;
    };
    const roots = [];
    const walk = function (root) {
        roots.push(root);
        const all = root.querySelectorAll('*');
        for (let i = 0; i < all.length; i++) {
            const sr = shadowOf(all[i]);
            if (sr) walk(sr);
        }
    };
    walk(document);
    // leftovers of an earlier capture that did not finish
    roots.forEach(function (root) {
        root.querySelectorAll('[' + MARK + ']').forEach(function (el) { el.remove(); });
        root.querySelectorAll('[' + CTL + ']').forEach(function (el) { el.removeAttribute(CTL); });
    });
    const base = document.baseURI;
    // relative url() would resolve against the data: URL of the <link>, make them absolute
    const absUrls = function (css, from) {
        return css.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]+))\s*\)/gi, function (m, a, b, c) {
            const raw = (a || b || c || '').trim();
            if (!raw || /^(data|https?|file|blob|about|chrome-extension):/i.test(raw) || raw.charAt(0) === '#') return m;
            try { return 'url("' + new URL(raw, from).href + '")'; } catch (e) { return m; }
        });
    };
    // text of one stylesheet, null when its rules can not be read (cross-origin <link> without CORS)
    const sheetCss = function (sheet, from, depth) {
        let rules = null;
        try { rules = sheet.cssRules; } catch (e) { return null; }
        if (!rules) return null;
        let css = '';
        for (let i = 0; i < rules.length; i++) {
            const r = rules[i];
            if (r.type === 3 && r.styleSheet && depth < 5) {
                const sub = sheetCss(r.styleSheet, r.styleSheet.href || from, depth + 1);
                if (sub === null) { css += r.cssText + '\n'; continue; }
                const mm = r.media && r.media.mediaText;
                css += (mm && mm !== 'all') ? '@media ' + mm + '{\n' + sub + '}\n' : sub;
            } else {
                css += r.cssText + '\n';
            }
        }
        return absUrls(css, from);
    };
    const withMedia = function (sheet, css) {
        let m = '';
        try { m = sheet.media ? sheet.media.mediaText : ''; } catch (e) { }
        return (m && m !== 'all') ? '@media ' + m + '{\n' + css + '}\n' : css;
    };
    const makeLink = function (css) {
        const bytes = new TextEncoder().encode(css);
        let bin = '';
        for (let i = 0; i < bytes.length; i += 0x8000) {
            bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        }
        const l = document.createElement('link');
        l.setAttribute('rel', 'stylesheet');
        l.setAttribute('href', 'data:text/css;charset=utf-8;base64,' + btoa(bin));
        l.setAttribute(MARK, '1');
        return l;
    };
    let n = 0;
    roots.forEach(function (root) {
        const isDoc = root === document;
        if (!isDoc) rep.roots++;
        // 1) <style> / <link rel=stylesheet> of a shadow tree: a <link> with the same CSS right after each
        //    of them (pageCapture drops the <style> and keeps the <link> in its place, so :nth-child etc. still match)
        if (!isDoc) {
            const els = root.querySelectorAll('style, link');
            for (let i = 0; i < els.length; i++) {
                const el = els[i];
                if (el.tagName === 'LINK' && (el.getAttribute('rel') || '').toLowerCase().split(/\s+/).indexOf('stylesheet') < 0) continue;
                const sheet = el.sheet;
                if (!sheet || sheet.disabled) continue;
                const css = sheetCss(sheet, sheet.href || base, 0);
                if (css === null) { rep.unreadable++; continue; }
                el.parentNode.insertBefore(makeLink(withMedia(sheet, css)), el.nextSibling);
                rep.styles++;
            }
        }
        // 2) adoptedStyleSheets: one <link> at the end of the root (they come after all other sheets)
        let css = '';
        let ad = [];
        try { ad = Array.prototype.slice.call(root.adoptedStyleSheets || []); } catch (e) { }
        ad.forEach(function (sheet) {
            if (!sheet || sheet.disabled) return;
            const t = sheetCss(sheet, base, 0);
            if (t === null) { rep.unreadable++; return; }
            css += withMedia(sheet, t);
            rep.adopted++;
        });
        // 3) text color of the controls inside a shadow tree (shadow twin of patch MhtPageState)
        if (!isDoc) {
            root.querySelectorAll('button, input, select, textarea').forEach(function (el) {
                if (el.matches(':disabled')) return;
                el.setAttribute(CTL, String(n));
                css += ':where([' + CTL + '="' + n + '"]){color:' + getComputedStyle(el).color + '}\n';
                n++;
                rep.controls++;
            });
        }
        if (css) {
            const link = makeLink(css);
            if (isDoc) (document.head || document.documentElement).appendChild(link); else root.appendChild(link);
            rep.links++;
        }
    });
    return rep;
}
// Runs inside the page (in every frame): removes everything that mhtShadowStylesInPage added
function mhtShadowStylesCleanupInPage() {
    const MARK = 'data-save-as-mht-sr';
    const CTL = 'data-save-as-mht-sr-ctl';
    const shadowOf = function (el) {
        try {
            if (chrome.dom && chrome.dom.openOrClosedShadowRoot) return chrome.dom.openOrClosedShadowRoot(el) || null;
        } catch (e) { }
        return el.shadowRoot || null;
    };
    const walk = function (root) {
        root.querySelectorAll('[' + MARK + ']').forEach(function (el) { el.remove(); });
        root.querySelectorAll('[' + CTL + ']').forEach(function (el) { el.removeAttribute(CTL); });
        const all = root.querySelectorAll('*');
        for (let i = 0; i < all.length; i++) {
            const sr = shadowOf(all[i]);
            if (sr) walk(sr);
        }
    };
    walk(document);
}
async function mhtShadowStyles(tabId) {
    if (!MHT_SHADOW_STYLES) return;
    try {
        const res = await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: mhtShadowStylesInPage });
        console.log('SaveAsMHT: shadow styles:', JSON.stringify((res || []).map(function (r) { return r.result; }).filter(Boolean)));
    } catch (e) {
        console.warn('SaveAsMHT: copying shadow styles failed', e);
    }
}
async function mhtShadowStylesCleanup(tabId) {
    if (!MHT_SHADOW_STYLES) return;
    try {
        await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: mhtShadowStylesCleanupInPage });
    } catch (e) { }
}

// === MHT lazy thumbnails (patch MhtLazyThumbs) ===
// YouTube creates the <img> of a video thumbnail without src and fills it (and adds the class
// ytCoreImageLoaded, CSS: .ytCoreImageHost{visibility:hidden}) only when the card gets close to the
// viewport. The cards that are already rendered below the part the user has looked at stay empty and
// the saved .mht shows empty frames there. Nothing is scrolled: before the capture the worker gives
// every empty thumbnail of a rendered card the URL i.ytimg.com/vi/<video id>/..., waits until it is
// loaded and marks it as loaded the way YouTube does; the images are embedded by patch MhtEmbedImages.
// The end of the rendered cards is the scroll limit (YouTube renders cards only while the user scrolls).
// Everything is removed from the page right after the capture. Only youtube.com pages are touched.
// MHT_LAZY_THUMBS_AHEAD: 0 = every rendered card, N = only cards up to N screens below the visible part.
const MHT_LAZY_THUMBS = true;
const MHT_LAZY_THUMBS_AHEAD = 0;
// Runs inside the page
async function mhtLazyThumbsInPage(ahead) {
    const MARK = 'data-save-as-mht-lazy';
    const CLS_MARK = 'data-save-as-mht-lazy-cls';
    const LOADED = 'ytCoreImageLoaded';
    const rep = { lazy: 0, filled: 0, failed: 0, noId: 0, farAway: 0, avatars: 0 };
    if (!/(^|\.)youtube\.com$/i.test(location.hostname)) return rep;
    const t0 = Date.now();
    const todo = [];
    const imgs = document.querySelectorAll('img.ytCoreImageHost');
    for (let i = 0; i < imgs.length; i++) {
        const img = imgs[i];
        if (img.getAttribute('src') || img.getAttribute('srcset')) continue;
        if (img.getClientRects().length === 0) continue;
        if ((img.getAttribute('class') || '').indexOf('AvatarShape') >= 0) { rep.avatars++; continue; }
        const a = img.closest('a[href]');
        const href = a ? a.href : '';
        let id = '';
        let isShort = false;
        let m = /[?&]v=([\w-]{11})(?![\w-])/.exec(href);
        if (m) {
            id = m[1];
        } else {
            m = /\/(shorts|live)\/([\w-]{11})(?![\w-])/.exec(href);
            if (m) {
                id = m[2];
                isShort = m[1] === 'shorts';
            } else {
                const c = img.closest('[class*="content-id-"]');
                m = c ? /content-id-([\w-]{11})(?![\w-])/.exec(c.getAttribute('class') || '') : null;
                if (m) id = m[1];
            }
        }
        if (!id) { rep.noId++; continue; }
        if (ahead > 0 && img.getBoundingClientRect().top > window.innerHeight * (1 + ahead)) { rep.farAway++; continue; }
        todo.push({ img: img, id: id, isShort: isShort });
    }
    rep.lazy = todo.length;
    const tryLoad = function (img, url) {
        return new Promise(function (resolve) {
            let done = false;
            let timer = 0;
            const fin = function (ok) {
                if (done) return;
                done = true;
                clearTimeout(timer);
                img.removeEventListener('load', onLoad);
                img.removeEventListener('error', onError);
                resolve(ok);
            };
            // i.ytimg.com answers a missing size with a 120x90 placeholder
            const onLoad = function () { fin(img.naturalWidth > 120); };
            const onError = function () { fin(false); };
            timer = setTimeout(function () { fin(false); }, 8000);
            img.addEventListener('load', onLoad);
            img.addEventListener('error', onError);
            img.setAttribute('src', url);
        });
    };
    const fill = async function (it) {
        const img = it.img;
        const names = it.isShort ? ['oardefault.jpg', 'hq720.jpg', 'hqdefault.jpg', 'mqdefault.jpg'] : ['hq720.jpg', 'hqdefault.jpg', 'mqdefault.jpg'];
        for (let k = 0; k < names.length && Date.now() - t0 < 20000; k++) {
            const url = 'https://i.ytimg.com/vi/' + it.id + '/' + names[k];
            img.setAttribute(MARK, url);
            if (await tryLoad(img, url)) {
                if (!img.classList.contains(LOADED)) {
                    img.classList.add(LOADED);
                    img.setAttribute(CLS_MARK, '1');
                }
                rep.filled++;
                return;
            }
        }
        if (img.getAttribute('src') === img.getAttribute(MARK)) img.removeAttribute('src');
        img.removeAttribute(MARK);
        rep.failed++;
    };
    let next = 0;
    const run = async function () {
        while (next < todo.length) {
            const it = todo[next++];
            try { await fill(it); } catch (e) { rep.failed++; }
        }
    };
    const workers = [];
    for (let k = 0; k < Math.min(6, todo.length); k++) workers.push(run());
    await Promise.all(workers);
    return rep;
}
// Runs inside the page: puts the thumbnails back to the state they had before the capture
function mhtLazyThumbsCleanupInPage() {
    const MARK = 'data-save-as-mht-lazy';
    const CLS_MARK = 'data-save-as-mht-lazy-cls';
    document.querySelectorAll('[' + MARK + ']').forEach(function (img) {
        // only when the site has not put its own image there in the meantime
        if (img.getAttribute('src') === img.getAttribute(MARK)) {
            img.removeAttribute('src');
            if (img.getAttribute(CLS_MARK) === '1') img.classList.remove('ytCoreImageLoaded');
        }
        img.removeAttribute(MARK);
        img.removeAttribute(CLS_MARK);
    });
}
async function mhtLazyThumbs(tabId) {
    if (!MHT_LAZY_THUMBS) return;
    try {
        const res = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtLazyThumbsInPage, args: [MHT_LAZY_THUMBS_AHEAD] });
        const r = res && res[0] && res[0].result;
        if (r && (r.lazy || r.avatars)) console.log('SaveAsMHT: lazy thumbnails:', JSON.stringify(r));
        await mhtYtAvatars(tabId); // patch MhtFeedFill3
    } catch (e) {
        console.warn('SaveAsMHT: loading lazy thumbnails failed', e);
    }
}
async function mhtLazyThumbsCleanup(tabId) {
    if (!MHT_LAZY_THUMBS) return;
    try {
        await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtLazyThumbsCleanupInPage });
        await mhtYtAvatarsCleanup(tabId); // patch MhtFeedFill3
    } catch (e) { }
}

// === MHT YouTube avatars (patch MhtFeedFill3) ===
// Why the last comments of a YouTube video had no avatars: the picture of a <yt-img-shadow> (the avatar of a comment, of a
// reply, the heart of the author) gets its address only when it comes close to the screen; until then it is an <img> without
// src (class "empty"). The address is already in the data of the element (property thumbnail of yt-img-shadow, or the data of
// the comment around it), so before the capture the worker puts it into the picture, waits until it is loaded and marks it as
// loaded the way YouTube does. Runs in the MAIN world of the page (the data is not seen from the isolated world).
// Everything is put back right after the capture. Only youtube.com pages are touched.
const MHT_YT_AVATARS = true;
// Runs inside the page (MAIN world)
async function mhtYtAvatarsInPage() {
    const MARK = 'data-save-as-mht-ava';
    const HOST = 'data-save-as-mht-ava-host';
    const rep = { empty: 0, filled: 0, failed: 0, noUrl: 0, hidden: 0 };
    if (!/(^|\.)youtube\.com$/i.test(location.hostname)) return rep;
    const t0 = Date.now();
    const IMG = /^(?:https?:)?\/\/(?:yt\d*\.ggpht\.com|yt\d*\.googleusercontent\.com|lh\d*\.googleusercontent\.com|i\d*\.ytimg\.com)\//i;
    const base = function (u) { return String(u).replace(/^https?:/i, '').replace(/=[swh]\d+[^/]*$/i, ''); };
    const abs = function (u) { return /^\/\//.test(u) ? 'https:' + u : u; };
    // the address of the size closest to (and not below) the wanted one
    const pick = function (list, want) {
        let best = null;
        let bw = 0;
        for (let i = 0; i < list.length && i < 50; i++) {
            const t = list[i];
            if (!t || typeof t.url !== 'string' || !IMG.test(t.url)) continue;
            const w = +t.width || 0;
            if (!best || (bw < want ? w > bw : (w >= want && w < bw))) { best = t.url; bw = w; }
        }
        return best ? abs(best) : '';
    };
    const fromThumb = function (th, want) {
        if (!th || typeof th !== 'object') return '';
        if (Array.isArray(th.thumbnails)) return pick(th.thumbnails, want);
        if (Array.isArray(th.sources)) return pick(th.sources, want);
        if (Array.isArray(th)) return pick(th, want);
        if (th.image && Array.isArray(th.image.sources)) return pick(th.image.sources, want);
        return '';
    };
    // all picture addresses in the data of a component (bounded walk); the key path tells whose picture it is
    const scan = function (root) {
        const found = [];
        const seen = new Set();
        const q = [{ o: root, p: '', d: 0 }];
        let visited = 0;
        while (q.length && visited < 4000 && found.length < 40) {
            const it = q.shift();
            const o = it.o;
            if (!o || typeof o !== 'object' || seen.has(o)) continue;
            if (typeof Node !== 'undefined' && o instanceof Node) continue;
            if (typeof Window !== 'undefined' && o instanceof Window) continue;
            seen.add(o);
            visited++;
            let keys;
            try { keys = Object.keys(o); } catch (e) { continue; }
            for (let i = 0; i < keys.length && i < 200; i++) {
                let v;
                try { v = o[keys[i]]; } catch (e) { continue; }
                const p = it.p + '.' + keys[i];
                if (typeof v === 'string') { if (IMG.test(v)) found.push({ url: abs(v), path: p }); }
                else if (v && typeof v === 'object' && it.d < 7) q.push({ o: v, p: p, d: it.d + 1 });
            }
        }
        return found;
    };
    const one = function (list, want) {
        if (!list.length) return '';
        const by = function (arr) {
            const b = new Map();
            arr.forEach(function (f) { b.set(base(f.url), f.url); });
            return b;
        };
        let b = by(list);
        if (b.size > 1) b = by(list.filter(function (f) { return /author|avatar|channel/i.test(f.path) && !/heart|creator|owner|badge|emoji|sticker/i.test(f.path); }));
        if (b.size !== 1) return '';
        const u = b.values().next().value;
        // yt3.ggpht.com: the size is a part of the address
        return /\.ggpht\.com\/|googleusercontent\.com\//i.test(u) ? u.replace(/=s\d+(-[^/]*)?$/i, '=s' + want + '-c-k-c0x00ffffff-no-rj') : u;
    };
    const urlOf = function (host, want) {
        let u = '';
        const props = ['thumbnail', 'image', 'data'];
        for (let i = 0; i < props.length && !u; i++) {
            try { u = fromThumb(host[props[i]], want); } catch (e) { }
            try { if (!u && host.__data) u = fromThumb(host.__data[props[i]], want); } catch (e) { }
        }
        if (u) return u;
        // the comment (or other component) around the picture; not for the small pictures inside a comment (the heart of
        // the author, a badge, an emoji): the data of the comment would give them the avatar of the commenter
        const small = /heart|badge|emoji|sticker|reaction/i;
        if (small.test(host.id || '')) return '';
        let c = host.parentElement;
        for (let k = 0; k < 8 && c && !u; k++, c = c.parentElement) {
            if (small.test(c.tagName) || small.test(c.id || '')) return '';
            if (c.tagName.indexOf('-') < 0 || c.tagName === 'YT-IMG-SHADOW') continue;
            const roots = [];
            try { if (c.data) roots.push(c.data); } catch (e) { }
            try { if (c.__data && c.__data.data && c.__data.data !== c.data) roots.push(c.__data.data); } catch (e) { }
            try { if (c.viewModel) roots.push(c.viewModel); } catch (e) { }
            for (let j = 0; j < roots.length && !u; j++) u = one(scan(roots[j]), want);
            if (roots.length && /COMMENT|THREAD|RENDERER$/.test(c.tagName)) break;
        }
        return u;
    };
    const todo = [];
    const hosts = document.querySelectorAll('yt-img-shadow');
    for (let i = 0; i < hosts.length && todo.length < 800; i++) {
        const host = hosts[i];
        const img = host.querySelector('img');
        if (!img || img.hasAttribute(MARK)) continue;
        const src = img.getAttribute('src') || '';
        if ((src && !/^data:/i.test(src)) || img.getAttribute('srcset')) continue;
        rep.empty++;
        if (!host.getClientRects().length) { rep.hidden++; continue; }
        const want = Math.max(48, Math.min(176, 2 * (parseInt(host.getAttribute('width'), 10) || host.offsetWidth || 40)));
        const u = urlOf(host, want);
        if (!u) {
            rep.noUrl++;
            // what the element has (goes into the report of the saved file, to see where the address could be)
            if (!rep.sample) {
                try {
                    rep.sample = { cls: (host.getAttribute('class') || '').slice(0, 80), thumb: typeof host.thumbnail, data: typeof host.__data,
                        keys: Object.keys(host).slice(0, 30).join(','), dataKeys: host.__data ? Object.keys(host.__data).slice(0, 30).join(',') : '' };
                } catch (e) { }
            }
            continue;
        }
        todo.push({ host: host, img: img, url: u, src: src });
    }
    const load = function (img, url) {
        return new Promise(function (resolve) {
            let done = false;
            let timer = 0;
            const fin = function (ok) {
                if (done) return;
                done = true;
                clearTimeout(timer);
                img.removeEventListener('load', onLoad);
                img.removeEventListener('error', onError);
                resolve(ok);
            };
            const onLoad = function () { fin(img.naturalWidth > 1); };
            const onError = function () { fin(false); };
            timer = setTimeout(function () { fin(false); }, 8000);
            img.addEventListener('load', onLoad);
            img.addEventListener('error', onError);
            img.setAttribute('src', url);
        });
    };
    const fill = async function (it) {
        const img = it.img;
        const host = it.host;
        img.setAttribute(MARK, it.src ? 'S' + it.src : 'N');
        if (Date.now() - t0 < 20000 && await load(img, it.url)) {
            // what was changed on the host: E = class empty removed, L = attribute loaded added
            let h = '';
            if (host.classList.contains('empty')) { host.classList.remove('empty'); h += 'E'; }
            if (!host.hasAttribute('loaded')) { host.setAttribute('loaded', ''); h += 'L'; }
            host.setAttribute(HOST, h || '-');
            img.setAttribute(MARK + '-url', it.url);
            rep.filled++;
            return;
        }
        if (img.getAttribute('src') === it.url) { if (it.src) img.setAttribute('src', it.src); else img.removeAttribute('src'); }
        img.removeAttribute(MARK);
        rep.failed++;
    };
    let next = 0;
    const run = async function () {
        while (next < todo.length) {
            const it = todo[next++];
            try { await fill(it); } catch (e) { rep.failed++; }
        }
    };
    const workers = [];
    for (let k = 0; k < Math.min(6, todo.length); k++) workers.push(run());
    await Promise.all(workers);
    // the report goes into the saved file (removed from the page right after the capture with the other injected elements)
    try {
        if (document.head && rep.empty) {
            const m = document.createElement('meta');
            m.setAttribute('name', 'save-as-mht-avatars');
            m.setAttribute('content', JSON.stringify(rep));
            m.setAttribute('data-save-as-mht-injected', '1');
            document.head.appendChild(m);
        }
    } catch (e) { }
    return rep;
}
// Runs inside the page: the pictures get back the state they had before the capture
function mhtYtAvatarsCleanupInPage() {
    const MARK = 'data-save-as-mht-ava';
    const HOST = 'data-save-as-mht-ava-host';
    document.querySelectorAll('img[' + MARK + ']').forEach(function (img) {
        const was = img.getAttribute(MARK) || 'N';
        const url = img.getAttribute(MARK + '-url');
        const host = img.closest('yt-img-shadow');
        // only when the site has not put its own picture there in the meantime
        if (url && img.getAttribute('src') === url) {
            if (was.charAt(0) === 'S') img.setAttribute('src', was.slice(1)); else img.removeAttribute('src');
            const h = host ? host.getAttribute(HOST) || '' : '';
            if (h.indexOf('E') >= 0) host.classList.add('empty');
            if (h.indexOf('L') >= 0) host.removeAttribute('loaded');
        }
        if (host) host.removeAttribute(HOST);
        img.removeAttribute(MARK);
        img.removeAttribute(MARK + '-url');
    });
    document.querySelectorAll('[' + HOST + ']').forEach(function (h) { h.removeAttribute(HOST); });
    document.querySelectorAll('meta[name="save-as-mht-avatars"]').forEach(function (m) { m.remove(); });
}
async function mhtYtAvatars(tabId) {
    if (!MHT_YT_AVATARS) return;
    try {
        const res = await chrome.scripting.executeScript({ target: { tabId: tabId }, world: 'MAIN', func: mhtYtAvatarsInPage });
        const r = res && res[0] && res[0].result;
        if (r && r.empty) console.log('SaveAsMHT: YouTube avatars:', JSON.stringify(r));
    } catch (e) {
        console.warn('SaveAsMHT: YouTube avatars failed', e);
    }
}
async function mhtYtAvatarsCleanup(tabId) {
    if (!MHT_YT_AVATARS) return;
    try {
        await chrome.scripting.executeScript({ target: { tabId: tabId }, world: 'MAIN', func: mhtYtAvatarsCleanupInPage });
    } catch (e) { }
}
// === END MhtYtAvatars ===

// === MHT virtual rows (patch MhtVirtualRows) ===
// Some sites (for example grok.com) keep in the DOM only the rows near the viewport (virtual list),
// the other rows live only in the page's memory, so pageCapture can not see them and the saved
// .mht has an empty space instead of the rest of the chat. No scrolling is done: the worker makes
// the scroll viewport as tall as the whole list, so the site itself mounts every row, copies the
// rows, restores the viewport and puts the copies back into the DOM only for the time of the capture.
// Set MHT_VIRTUAL_ROWS to false to switch the feature off. MHT_VIRTUAL_SCROLL_FALLBACK (off by default)
// allows a quick scroll through the list when the viewport trick did not mount every row.
const MHT_VIRTUAL_ROWS = true;
const MHT_VIRTUAL_SCROLL_FALLBACK = false;
// Runs inside the page
async function mhtExpandVirtualRowsInPage(allowScroll) {
    const ROW = '[data-plane-row]';
    const KEY = 'data-plane-row';
    const INJ = 'data-save-as-mht-injected';
    const SAVED = 'data-save-as-mht-vl-style';
    const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    const yOf = function (el) {
        const m = /translate(?:Y|3d)?\(\s*(?:[^,)]*,\s*)?(-?[\d.]+)px/i.exec(el.getAttribute('style') || '');
        if (m) return parseFloat(m[1]);
        const t = /(?:^|;)\s*top\s*:\s*(-?[\d.]+)px/i.exec(el.getAttribute('style') || '');
        return t ? parseFloat(t[1]) : 0;
    };
    const rowsOf = function (box) {
        return Array.prototype.filter.call(box.children, function (el) {
            return el.hasAttribute(KEY) && !el.hasAttribute(INJ);
        });
    };
    const findScroller = function (box) {
        for (let p = box.parentElement; p && p !== document.documentElement && p !== document.body; p = p.parentElement) {
            const oy = getComputedStyle(p).overflowY;
            if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && p.scrollHeight > p.clientHeight + 1) return p;
        }
        return null;
    };
    const restoreStyle = function (el) {
        const v = el.getAttribute(SAVED);
        if (v === null) return;
        if (v.charAt(0) === 'S') el.setAttribute('style', v.slice(1)); else el.removeAttribute('style');
        el.removeAttribute(SAVED);
    };
    const boxes = [];
    document.querySelectorAll(ROW).forEach(function (el) {
        if (el.parentElement && boxes.indexOf(el.parentElement) < 0) boxes.push(el.parentElement);
    });
    const report = [];
    for (let b = 0; b < boxes.length; b++) {
        const box = boxes[b];
        const info = { mountedBefore: rowsOf(box).length, mountedExpanded: 0, copied: 0, injected: 0, covered: false, scroller: false };
        report.push(info);
        const scroller = findScroller(box);
        if (!scroller) continue;
        info.scroller = true;
        const total = function () { return parseFloat(box.style.height) || box.offsetHeight || 0; };
        const covered = function () {
            let bottom = 0;
            rowsOf(box).forEach(function (el) { bottom = Math.max(bottom, yOf(el) + el.offsetHeight); });
            return bottom >= total() - 500;
        };
        const store = {};
        const snap = function (overwrite) {
            rowsOf(box).forEach(function (el) {
                const k = el.getAttribute(KEY);
                if (overwrite || !(k in store)) store[k] = el.cloneNode(true);
            });
        };
        const top0 = scroller.scrollTop;
        try {
            // 1) make the viewport as tall as the list: the site mounts every row by itself
            const prev = scroller.getAttribute('style');
            scroller.setAttribute(SAVED, prev === null ? 'N' : 'S' + prev);
            const need = Math.max(scroller.scrollHeight, box.scrollHeight, total()) + 400;
            scroller.style.setProperty('height', need + 'px', 'important');
            scroller.style.setProperty('max-height', 'none', 'important');
            scroller.style.setProperty('min-height', '0', 'important');
            scroller.style.setProperty('flex', 'none', 'important');
            let last = -1, same = 0;
            for (let t = 0; t < 50 && !(same >= 4 && covered()); t++) {
                await sleep(100);
                const n = rowsOf(box).length;
                snap(false);
                if (n === last) same++; else { same = 0; last = n; }
            }
            snap(true);
            info.mountedExpanded = rowsOf(box).length;
            info.covered = covered();
        } finally {
            restoreStyle(scroller);
            scroller.scrollTop = top0;
        }
        // 2) optional quick scroll through the list (off by default)
        if (allowScroll && !info.covered) {
            const step = Math.max(200, scroller.clientHeight * 0.8);
            for (let pos = 0; pos < scroller.scrollHeight; pos += step) {
                scroller.scrollTop = pos;
                await sleep(150);
                snap(false);
            }
            scroller.scrollTop = top0;
        }
        info.copied = Object.keys(store).length;
        // 3) wait until the site drops the rows that are far from the viewport again
        let last2 = -1, same2 = 0;
        for (let t = 0; t < 30 && same2 < 3; t++) {
            await sleep(100);
            const n = rowsOf(box).length;
            if (n === last2) same2++; else { same2 = 0; last2 = n; }
        }
        // 4) put back the copies of the rows that are not in the DOM now (removed after the capture)
        const present = {};
        rowsOf(box).forEach(function (el) { present[el.getAttribute(KEY)] = 1; });
        Object.keys(store).forEach(function (k) {
            if (present[k]) return;
            const node = store[k];
            node.setAttribute(INJ, '1');
            const y = yOf(node);
            let ref = null;
            const sib = Array.prototype.filter.call(box.children, function (el) { return el.hasAttribute(KEY); });
            for (let i = 0; i < sib.length; i++) {
                if (yOf(sib[i]) > y) { ref = sib[i]; break; }
            }
            box.insertBefore(node, ref);
            info.injected++;
        });
    }
    return report;
}
async function mhtExpandVirtualRows(tabId) {
    if (!MHT_VIRTUAL_ROWS) return;
    try {
        const r = await chrome.scripting.executeScript({
            target: { tabId: tabId },
            func: mhtExpandVirtualRowsInPage,
            args: [MHT_VIRTUAL_SCROLL_FALLBACK],
        });
        const res = r && r[0] && r[0].result;
        if (res && res.length) console.log('SaveAsMHT: virtual rows:', JSON.stringify(res));
    } catch (e) {
        console.warn('SaveAsMHT: virtual rows expansion failed', e);
    }
}
// === MHT freeze hidden (patch MhtFreezeHidden) ===
// Elements that are hidden in the live page by something outside the page's own CSS (ad blocker
// cosmetic filters, other extensions) are not hidden in the saved .mht, because that CSS is not saved.
// Set to false to keep the old behaviour.
const MHT_FREEZE_HIDDEN = true;
// Runs inside the page: marks the topmost display:none elements with an inline display:none !important
function mhtFreezeHiddenInPage() {
    const A = 'data-save-as-mht-prev-style';
    const skip = { SCRIPT: 1, STYLE: 1, LINK: 1, META: 1, TITLE: 1, BASE: 1, HEAD: 1, TEMPLATE: 1, NOSCRIPT: 1, DATALIST: 1, AREA: 1, PARAM: 1, SOURCE: 1, TRACK: 1 };
    const walk = function (el) {
        for (let c = el.firstElementChild; c; c = c.nextElementSibling) {
            if (skip[c.tagName] || c.id === '__save_as_mht_source_link__') continue;
            if (getComputedStyle(c).display === 'none') {
                const prev = c.getAttribute('style');
                c.setAttribute(A, prev === null ? 'N' : 'S' + prev);
                c.style.setProperty('display', 'none', 'important');
            } else {
                walk(c);
            }
        }
    };
    if (document.body) walk(document.body);
}
async function mhtFreezeHidden(tabId) {
    if (!MHT_FREEZE_HIDDEN) return;
    try {
        await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtFreezeHiddenInPage });
    } catch (e) {
        console.warn('SaveAsMHT: freezing hidden elements failed', e);
    }
}

// === MHT font URLs (patch MhtFontUrls) ===
// Chrome stores inline <style> as "cid:" parts but leaves relative url() in @font-face untouched,
// and those resolve against "cid:", not against the site, so the embedded fonts never load.
// Rewrite such url() to absolute ones (before the fonts are fetched/embedded).
function mhtAbsFontUrls(css, baseUrl) {
    return css.replace(/@font-face\s*\{[^}]*\}/gi, function (block) {
        return block.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]+))\s*\)/gi, function (m, a, b, c) {
            const raw = (a || b || c || '').trim();
            if (!raw || /^(data|https?|file|blob):/i.test(raw) || raw.charAt(0) === '#') return m;
            try { return 'url("' + new URL(raw, baseUrl).href + '")'; } catch (e) { return m; }
        });
    });
}
function mhtFixCidFontUrls(mhtmlText, pageUrl) {
    try {
        const bm = mhtmlText.slice(0, 4096).match(/boundary="([^"]+)"/);
        if (!bm) return mhtmlText;
        const sep = '--' + bm[1];
        const chunks = mhtmlText.split(sep);
        const info = function (c) {
            const e = c.indexOf('\r\n\r\n');
            if (e < 0) return null;
            const raw = c.slice(0, e);
            const head = raw.replace(/\r\n[ \t]+/g, '');
            const get = function (name) {
                const m = head.match(new RegExp('^' + name + ':[ \\t]*(.*)$', 'im'));
                return m ? m[1].trim() : '';
            };
            return { raw: raw, type: get('Content-Type').toLowerCase(), enc: get('Content-Transfer-Encoding').toLowerCase(), loc: get('Content-Location'), body: c.slice(e + 4) };
        };
        const main = chunks.length > 1 ? info(chunks[1]) : null;
        let docUrl = main && /^https?:/i.test(main.loc) ? main.loc : (pageUrl || '');
        if (!/^https?:/i.test(docUrl)) return mhtmlText;
        if (main && main.type === 'text/html') {
            const bh = mhtDecodeText(main).match(/<base\s[^>]*?href\s*=\s*["']([^"']+)["']/i);
            if (bh) { try { docUrl = new URL(bh[1], docUrl).href; } catch (e) { } }
        }
        let fixed = 0;
        for (let i = 1; i < chunks.length; i++) {
            if (chunks[i].slice(0, 2) === '--') break;
            const p = info(chunks[i]);
            if (!p || p.type !== 'text/css' || /^(https?|file):/i.test(p.loc)) continue;
            const text = mhtDecodeText(p);
            if (text.indexOf('@font-face') < 0) continue;
            const abs = mhtAbsFontUrls(text, docUrl);
            if (abs === text) continue;
            const b64 = p.enc ? btoa(abs) : mhtUtf8ToB64(abs);
            const head = /^Content-Transfer-Encoding:/im.test(p.raw)
                ? p.raw.replace(/^Content-Transfer-Encoding:.*$/im, 'Content-Transfer-Encoding: base64')
                : p.raw + '\r\nContent-Transfer-Encoding: base64';
            chunks[i] = head + '\r\n\r\n' + (b64.match(/.{1,76}/g) || []).join('\r\n') + '\r\n';
            fixed++;
        }
        if (!fixed) return mhtmlText;
        console.log('SaveAsMHT: relative font URLs fixed in', fixed, 'inline stylesheet(s)');
        return chunks.join(sep);
    } catch (e) {
        console.warn('SaveAsMHT: font URL fix failed', e);
        return mhtmlText;
    }
}

// === MHT fonts (patch MhtFonts) ===
// Chrome's pageCapture drops web fonts, so offline the page falls back to system fonts.
// After the capture we fetch every font declared in @font-face and append it as an MHT part.
const MHT_FONT_MAX_ONE = 15 * 1024 * 1024;
const MHT_FONT_MAX_TOTAL = 60 * 1024 * 1024;
const MHT_FONT_FORMATS = ['woff2', 'woff', 'truetype', 'opentype', 'collection', 'woff2-variations', 'woff-variations', 'truetype-variations', 'opentype-variations'];
function mhtQpDecode(s) {
    return s.replace(/=\r?\n/g, '').replace(/=([0-9A-Fa-f]{2})/g, function (m, h) { return String.fromCharCode(parseInt(h, 16)); });
}
function mhtListParts(text) {
    const bm = text.slice(0, 4096).match(/boundary="([^"]+)"/);
    if (!bm) return null;
    const chunks = text.split('--' + bm[1]);
    const parts = [];
    for (let i = 1; i < chunks.length; i++) {
        const c = chunks[i];
        if (c.slice(0, 2) === '--') break;
        const hEnd = c.indexOf('\r\n\r\n');
        if (hEnd < 0) continue;
        const head = c.slice(0, hEnd).replace(/\r\n[ \t]+/g, '');
        const get = function (name) {
            const m = head.match(new RegExp('^' + name + ':[ \\t]*(.*)$', 'im'));
            return m ? m[1].trim() : '';
        };
        parts.push({
            type: get('Content-Type').toLowerCase(),
            enc: get('Content-Transfer-Encoding').toLowerCase(),
            loc: get('Content-Location'),
            body: c.slice(hEnd + 4),
        });
    }
    return { boundary: bm[1], parts: parts };
}
function mhtDecodeText(part) {
    try {
        if (part.enc === 'quoted-printable') return mhtQpDecode(part.body);
        if (part.enc === 'base64') return atob(part.body.replace(/\s+/g, ''));
    } catch (e) { return ''; }
    return part.body;
}
function mhtNormUrl(u) {
    try { return new URL(u).href; } catch (e) { return u; }
}
// Adds to "out" the URL of the font that Chrome would pick for each @font-face (first supported src)
function mhtCollectFontUrls(css, baseUrl, out) {
    const faceRe = /@font-face\s*\{([^}]*)\}/gi;
    const urlRe = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]+))\s*\)\s*(?:format\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]+))\s*\))?/gi;
    let fm;
    while ((fm = faceRe.exec(css)) !== null) {
        const block = fm[1];
        let um;
        urlRe.lastIndex = 0;
        while ((um = urlRe.exec(block)) !== null) {
            const raw = (um[1] || um[2] || um[3] || '').trim();
            const fmt = (um[4] || um[5] || um[6] || '').trim().toLowerCase();
            if (!raw) continue;
            if (fmt && MHT_FONT_FORMATS.indexOf(fmt) < 0) continue;
            if (!/^data:/i.test(raw)) {
                try {
                    const abs = new URL(raw, baseUrl).href;
                    if (/^https?:/i.test(abs)) out.push(abs);
                } catch (e) { }
            }
            break;
        }
    }
}
function mhtBufToB64(buf) {
    const bytes = new Uint8Array(buf);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
        bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
}
function mhtFontMime(b64) {
    let sig = '';
    try { sig = atob(b64.slice(0, 8)); } catch (e) { }
    const s4 = sig.slice(0, 4);
    if (s4 === 'wOF2') return 'font/woff2';
    if (s4 === 'wOFF') return 'font/woff';
    if (s4 === 'OTTO') return 'font/otf';
    if (s4 === 'ttcf') return 'font/collection';
    return 'font/ttf';
}
async function mhtFetchFont(url) {
    const ctl = new AbortController();
    const timer = setTimeout(function () { ctl.abort(); }, 30000);
    try {
        const r = await fetch(url, { credentials: 'omit', signal: ctl.signal });
        if (!r.ok) return null;
        const buf = await r.arrayBuffer();
        if (!buf.byteLength || buf.byteLength > MHT_FONT_MAX_ONE) return null;
        return mhtBufToB64(buf);
    } catch (e) {
        return null;
    } finally {
        clearTimeout(timer);
    }
}
// Runs inside the page: fallback for fonts the worker could not download (Referer/cookies checks)
async function mhtFetchFontsInPage(urls, maxOne) {
    const out = [];
    for (const u of urls) {
        try {
            const r = await fetch(u);
            if (!r.ok) continue;
            const buf = await r.arrayBuffer();
            if (!buf.byteLength || buf.byteLength > maxOne) continue;
            const bytes = new Uint8Array(buf);
            let bin = '';
            for (let i = 0; i < bytes.length; i += 0x8000) {
                bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
            }
            out.push({ url: u, b64: btoa(bin) });
        } catch (e) { }
    }
    return out;
}
async function mhtMapLimit(items, limit, fn) {
    const res = new Array(items.length);
    let next = 0;
    async function run() {
        while (next < items.length) {
            const i = next++;
            res[i] = await fn(items[i]);
        }
    }
    const workers = [];
    for (let k = 0; k < Math.min(limit, items.length); k++) workers.push(run());
    await Promise.all(workers);
    return res;
}
async function appendFontParts(mhtmlText, pageUrl, tabId) {
    try {
        const info = mhtListParts(mhtmlText);
        if (!info) return mhtmlText;
        const have = new Set();
        info.parts.forEach(function (p) { if (p.loc) have.add(mhtNormUrl(p.loc)); });
        const first = info.parts[0];
        const docUrl = first && /^https?:/i.test(first.loc) ? first.loc : (pageUrl || '');
        const found = [];
        info.parts.forEach(function (p) {
            if (p.type !== 'text/css' && p.type !== 'text/html') return;
            const text = mhtDecodeText(p);
            if (text.indexOf('@font-face') < 0) return;
            const base = /^(https?|file):/i.test(p.loc) ? p.loc : docUrl;
            mhtCollectFontUrls(text, base, found);
        });
        const todo = [];
        found.forEach(function (u) { if (!have.has(u) && todo.indexOf(u) < 0) todo.push(u); });
        if (!todo.length) return mhtmlText;
        const got = new Map();
        const res = await mhtMapLimit(todo, 6, mhtFetchFont);
        todo.forEach(function (u, i) { if (res[i]) got.set(u, res[i]); });
        const missing = todo.filter(function (u) { return !got.has(u); });
        if (missing.length && tabId != null) {
            try {
                const inj = await chrome.scripting.executeScript({
                    target: { tabId: tabId },
                    func: mhtFetchManyInPage, args: [missing, MHT_FONT_MAX_ONE, 8, 15000, 40000],
                });
                const list = (inj && inj[0] && inj[0].result) || [];
                list.forEach(function (it) { if (it && it.b64) got.set(it.url, it.b64); });
            } catch (e) {
                console.warn('SaveAsMHT: in-page font fetch failed', e);
            }
        }
        const pos = mhtmlText.lastIndexOf('--' + info.boundary + '--');
        if (pos < 0) return mhtmlText;
        let total = 0;
        let added = 0;
        let out = '';
        got.forEach(function (b64, url) {
            if (total + b64.length > MHT_FONT_MAX_TOTAL) return;
            total += b64.length;
            added++;
            out += '--' + info.boundary + '\r\n' +
                'Content-Type: ' + mhtFontMime(b64) + '\r\n' +
                'Content-Transfer-Encoding: base64\r\n' +
                'Content-Location: ' + url + '\r\n\r\n' +
                b64.match(/.{1,76}/g).join('\r\n') + '\r\n';
        });
        console.log('SaveAsMHT: fonts embedded:', added, 'of', todo.length);
        return mhtmlText.slice(0, pos) + out + mhtmlText.slice(pos);
    } catch (e) {
        console.warn('SaveAsMHT: font embedding failed', e);
        return mhtmlText;
    }
}
export {};

// === MHT nested interactive (patch MhtNestedInteractive) ===
// The HTML parser can not rebuild the DOM of a page that nests elements which HTML forbids inside each
// other, although a script can create them: <button> inside <button> (the YouTube player badges),
// <a> inside <a>, <form> inside <form>, a block element inside <p>. Chrome writes the DOM into the .mht
// as it is. When the .mht is opened the parser closes the outer element at the inner start tag, and every
// following </div> then closes one container too many: the player column collapses, the sidebar falls
// below the page, the comments move aside. Before the capture the worker marks the inner element of every
// such pair with a temporary attribute (it also stores the look the element had). After the capture the
// marked start and end tags in the saved HTML are renamed to a neutral element (mht-nested-button, ...)
// that can be nested anywhere, and the stored look is written into its style attribute. The live page is
// only touched by the temporary attribute, which is removed right after the capture.
// Set MHT_FIX_NESTED to false to switch the feature off.
const MHT_FIX_NESTED = true;
const MHT_NEST_PREFIX = 'mht-nested-';
// Runs inside the page (in every frame)
function mhtMarkNestedInPage() {
    const A = 'data-save-as-mht-nest';
    const AS = 'data-save-as-mht-nest-style';
    const HTML = 'http://www.w3.org/1999/xhtml';
    const SVG = 'http://www.w3.org/2000/svg';
    const MATH = 'http://www.w3.org/1998/Math/MathML';
    const rep = { frame: location.href, button: 0, a: 0, form: 0, p: 0 };
    const shadowOf = function (el) {
        try {
            const dom = chrome.dom;
            if (dom && dom.openOrClosedShadowRoot)
                return dom.openOrClosedShadowRoot(el) || null;
        }
        catch (e) { }
        return el.shadowRoot || null;
    };
    // elements that stop the parser's search for an open element (button scope / active formatting elements)
    const SCOPE = { applet: 1, caption: 1, html: 1, table: 1, td: 1, th: 1, marquee: 1, object: 1, template: 1 };
    const SCOPE_BTN = { applet: 1, caption: 1, html: 1, table: 1, td: 1, th: 1, marquee: 1, object: 1, template: 1, button: 1 };
    const MARKERS = { applet: 1, caption: 1, object: 1, marquee: 1, template: 1, td: 1, th: 1 };
    const TPL = { template: 1 };
    const BLOCKS = 'address,article,aside,blockquote,center,details,dialog,dir,div,dl,fieldset,figcaption,figure,footer,header,hgroup,main,menu,nav,ol,p,search,section,summary,ul,pre,listing,form,li,dd,dt,h1,h2,h3,h4,h5,h6,hr,table,xmp';
    // the defaults of the original tag that the renamed element would lose
    const BTN_PROPS = ['display', 'box-sizing', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
        'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
        'border-top-width', 'border-top-style', 'border-top-color', 'border-right-width', 'border-right-style', 'border-right-color',
        'border-bottom-width', 'border-bottom-style', 'border-bottom-color', 'border-left-width', 'border-left-style', 'border-left-color',
        'background-color', 'color', 'cursor', 'text-align', 'text-indent', 'text-transform', 'text-shadow', 'letter-spacing', 'word-spacing',
        'font-family', 'font-size', 'font-weight', 'font-style', 'font-stretch', 'font-variant-caps', 'line-height', 'text-rendering', 'white-space'];
    const A_PROPS = ['display', 'color', 'text-decoration-line', 'text-decoration-style', 'text-decoration-color', 'cursor'];
    const FORM_PROPS = ['display', 'margin-top'];
    const P_PROPS = ['display', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left'];
    // the open <name> element above el that the parser still sees at the start tag of el (null when none)
    const openAbove = function (el, name, stops) {
        for (let p = el.parentNode; p && p.nodeType === 1; p = p.parentNode) {
            const ln = p.localName;
            if (p.namespaceURI === HTML) {
                if (ln === name)
                    return p;
                if (stops[ln])
                    return null;
            }
            else if ((p.namespaceURI === SVG && (ln === 'foreignObject' || ln === 'desc' || ln === 'title')) ||
                (p.namespaceURI === MATH && (ln === 'mi' || ln === 'mo' || ln === 'mn' || ln === 'ms' || ln === 'mtext' || ln === 'annotation-xml'))) {
                return null;
            }
        }
        return null;
    };
    const mark = function (el, tag, props) {
        if (el.namespaceURI !== HTML || el.hasAttribute(A))
            return;
        const cs = getComputedStyle(el);
        let s = '';
        for (let k = 0; k < props.length; k++) {
            const v = cs.getPropertyValue(props[k]);
            if (v)
                s += props[k] + ':' + v + ';';
        }
        el.setAttribute(A, tag);
        el.setAttribute(AS, s);
        rep[tag]++;
    };
    const roots = [];
    const walk = function (root) {
        roots.push(root);
        const all = root.querySelectorAll('*');
        for (let i = 0; i < all.length; i++) {
            const sr = shadowOf(all[i]);
            if (sr)
                walk(sr);
        }
    };
    walk(document);
    roots.forEach(function (root) {
        // leftovers of an earlier capture that did not finish
        root.querySelectorAll('[' + A + ']').forEach(function (el) { el.removeAttribute(A); el.removeAttribute(AS); });
        root.querySelectorAll('button').forEach(function (el) {
            if (openAbove(el, 'button', SCOPE))
                mark(el, 'button', BTN_PROPS);
        });
        root.querySelectorAll('a').forEach(function (el) {
            if (el.namespaceURI === HTML && openAbove(el, 'a', MARKERS))
                mark(el, 'a', A_PROPS);
        });
        root.querySelectorAll('form').forEach(function (el) {
            if (openAbove(el, 'form', TPL))
                mark(el, 'form', FORM_PROPS);
        });
        // a block element start tag closes an open <p>: the <p> that holds such an element is renamed
        root.querySelectorAll('p').forEach(function (p) {
            if (p.namespaceURI !== HTML || !p.querySelector(BLOCKS))
                return;
            const blocks = p.querySelectorAll(BLOCKS);
            for (let i = 0; i < blocks.length; i++) {
                if (blocks[i].namespaceURI === HTML && openAbove(blocks[i], 'p', SCOPE_BTN) === p) {
                    mark(p, 'p', P_PROPS);
                    break;
                }
            }
        });
    });
    return rep;
}
// Runs inside the page (in every frame): removes the temporary attributes of mhtMarkNestedInPage
function mhtNestCleanupInPage() {
    const A = 'data-save-as-mht-nest';
    const AS = 'data-save-as-mht-nest-style';
    const shadowOf = function (el) {
        try {
            const dom = chrome.dom;
            if (dom && dom.openOrClosedShadowRoot)
                return dom.openOrClosedShadowRoot(el) || null;
        }
        catch (e) { }
        return el.shadowRoot || null;
    };
    const walk = function (root) {
        root.querySelectorAll('[' + A + ']').forEach(function (el) { el.removeAttribute(A); el.removeAttribute(AS); });
        const all = root.querySelectorAll('*');
        for (let i = 0; i < all.length; i++) {
            const sr = shadowOf(all[i]);
            if (sr)
                walk(sr);
        }
    };
    walk(document);
}
async function mhtMarkNested(tabId) {
    if (!MHT_FIX_NESTED)
        return;
    try {
        const res = await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: mhtMarkNestedInPage });
        const list = (res || []).map(function (r) { return r.result; }).filter(function (r) { return r && (r.button || r.a || r.form || r.p); });
        if (list.length)
            console.log('SaveAsMHT: nested elements marked:', JSON.stringify(list));
    }
    catch (e) {
        console.warn('SaveAsMHT: marking nested elements failed', e);
    }
}
async function mhtNestCleanup(tabId) {
    if (!MHT_FIX_NESTED)
        return;
    try {
        await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: mhtNestCleanupInPage });
    }
    catch (e) { }
}
// end of the start tag (the index of its ">"), quoted attribute values may contain ">"
function mhtTagEnd(s, from) {
    let q = '';
    for (let k = from; k < s.length; k++) {
        const ch = s.charAt(k);
        if (q) {
            if (ch === q)
                q = '';
        }
        else if (ch === '"' || ch === "'") {
            q = ch;
        }
        else if (ch === '>') {
            return k;
        }
    }
    return -1;
}
// <button data-save-as-mht-nest="button" data-save-as-mht-nest-style="..." ...> -> <mht-nested-button style="..." ...>
function mhtRenameNestedTag(tag, from, to) {
    const sm = /\sdata-save-as-mht-nest-style="([^"]*)"/.exec(tag);
    const snap = sm ? sm[1] : '';
    let t = tag.replace(/\sdata-save-as-mht-nest-style="[^"]*"/, '').replace(/\sdata-save-as-mht-nest="[^"]*"/, '');
    t = '<' + to + ' data-mht-nested="' + from + '"' + t.slice(1 + from.length);
    if (snap) {
        if (/\sstyle="/.test(t)) {
            t = t.replace(/(\sstyle=")/, function (m, a) { return a + snap; });
        }
        else {
            t = t.replace(/\s*\/?>$/, function (m) { return ' style="' + snap + '"' + m; });
        }
    }
    return t;
}
// Renames the marked start tags and their end tags in one HTML document (a string of bytes or characters)
function mhtDenestHtml(html) {
    const RAW = { script: 1, style: 1, textarea: 1, title: 1, xmp: 1, iframe: 1, noembed: 1, noframes: 1, noscript: 1 };
    const VOID = { area: 1, base: 1, br: 1, col: 1, embed: 1, hr: 1, img: 1, input: 1, link: 1, meta: 1, param: 1, source: 1, track: 1, wbr: 1 };
    const n = html.length;
    const edits = [];
    const stack = [];
    let i = 0;
    while (i < n) {
        const lt = html.indexOf('<', i);
        if (lt < 0)
            break;
        const c1 = html.charAt(lt + 1);
        if (c1 === '!' || c1 === '?') {
            if (html.substr(lt, 4) === '<!--') {
                const ce = html.indexOf('-->', lt + 4);
                i = ce < 0 ? n : ce + 3;
            }
            else {
                const ge = html.indexOf('>', lt + 2);
                i = ge < 0 ? n : ge + 1;
            }
            continue;
        }
        const closing = c1 === '/';
        const nameAt = lt + (closing ? 2 : 1);
        const nm = /^[A-Za-z][^\s\/>]*/.exec(html.substr(nameAt, 64));
        if (!nm) {
            i = lt + 1;
            continue;
        }
        const name = nm[0].toLowerCase();
        const te = mhtTagEnd(html, nameAt + nm[0].length);
        if (te < 0)
            break;
        i = te + 1;
        if (closing) {
            for (let k = stack.length - 1; k >= 0; k--) {
                if (stack[k].tag !== name)
                    continue;
                const it = stack[k];
                if (it.to) {
                    edits.push({ s: it.s, e: it.e, t: it.t });
                    edits.push({ s: lt, e: te + 1, t: '</' + it.to + '>' });
                }
                stack.length = k;
                break;
            }
            continue;
        }
        let to = '';
        let startText = '';
        const tagText = html.slice(lt, te + 1);
        if (tagText.indexOf('data-save-as-mht-nest') > 0) {
            const mk = /\sdata-save-as-mht-nest="([a-z]+)"/.exec(tagText);
            if (mk && mk[1] === name) {
                to = MHT_NEST_PREFIX + name;
                startText = mhtRenameNestedTag(tagText, name, to);
            }
        }
        if (!VOID[name])
            stack.push({ tag: name, to: to, s: lt, e: te + 1, t: startText });
        if (RAW[name]) {
            // the text up to the matching end tag is not markup
            const re = new RegExp('</' + name + '[\\s/>]', 'ig');
            re.lastIndex = i;
            const m = re.exec(html);
            i = m ? m.index : n;
        }
    }
    if (!edits.length)
        return { html: html, fixed: 0 };
    edits.sort(function (a, b) { return a.s - b.s; });
    let out = '';
    let last = 0;
    for (let k = 0; k < edits.length; k++) {
        out += html.slice(last, edits[k].s) + edits[k].t;
        last = edits[k].e;
    }
    out += html.slice(last);
    return { html: out, fixed: edits.length / 2 };
}
// Applies mhtDenestHtml to every text/html part of the captured .mht
function mhtDenestParts(mhtmlText) {
    if (!MHT_FIX_NESTED)
        return mhtmlText;
    try {
        const bm = mhtmlText.slice(0, 4096).match(/boundary="([^"]+)"/);
        if (!bm)
            return mhtmlText;
        const sep = '--' + bm[1];
        const chunks = mhtmlText.split(sep);
        let fixed = 0;
        for (let i = 1; i < chunks.length; i++) {
            const c = chunks[i];
            if (c.slice(0, 2) === '--')
                break;
            const e = c.indexOf('\r\n\r\n');
            if (e < 0)
                continue;
            const raw = c.slice(0, e);
            const head = raw.replace(/\r\n[ \t]+/g, '');
            const get = function (name) {
                const m = head.match(new RegExp('^' + name + ':[ \\t]*(.*)$', 'im'));
                return m ? m[1].trim() : '';
            };
            if (get('Content-Type').toLowerCase().split(';')[0].trim() !== 'text/html')
                continue;
            const enc = get('Content-Transfer-Encoding').toLowerCase();
            const text = mhtDecodeText({ type: 'text/html', enc: enc, loc: get('Content-Location'), body: c.slice(e + 4) });
            if (text.indexOf('data-save-as-mht-nest') < 0)
                continue;
            const r = mhtDenestHtml(text);
            if (!r.fixed)
                continue;
            const b64 = (enc === 'quoted-printable' || enc === 'base64') ? btoa(r.html) : mhtUtf8ToB64(r.html);
            const newHead = /^Content-Transfer-Encoding:/im.test(raw)
                ? raw.replace(/^Content-Transfer-Encoding:.*$/im, 'Content-Transfer-Encoding: base64')
                : raw + '\r\nContent-Transfer-Encoding: base64';
            chunks[i] = newHead + '\r\n\r\n' + (b64.match(/.{1,76}/g) || []).join('\r\n') + '\r\n';
            fixed += r.fixed;
        }
        if (!fixed)
            return mhtmlText;
        console.log('SaveAsMHT: nested elements renamed in the saved HTML:', fixed);
        return chunks.join(sep);
    }
    catch (e) {
        console.warn('SaveAsMHT: renaming nested elements failed', e);
        return mhtmlText;
    }
}

// === MHT video frame (patch MhtVideoFrame) ===
// The picture of a <video> is not part of the DOM: a saved page shows a black box in its place, because the
// video source (a blob: or a stream) does not exist when the .mht is opened. Right before the capture the
// worker draws the frame that is on the screen now into a canvas in every frame of the tab (also inside
// shadow roots) and puts it into the poster attribute of that <video>. A poster is drawn in the same box
// as the video, with the same size, position and object-fit, so the frame appears exactly in the player.
// The old poster value is kept in a temporary attribute and is restored right after the capture.
// A page without scripts (an opened .mht) makes the browser show its own controls on every <video>, so a
// temporary style hides them on videos that have no controls attribute, as on the live page.
// Not possible: video of another origin that the page may not read (the canvas is blocked), and protected
// (DRM) video, which gives a black frame; such a video keeps its own poster, if it has one.
// Set MHT_VIDEO_FRAMES to false to switch the feature off.
const MHT_VIDEO_FRAMES = true;
const MHT_VIDEO_FRAMES_MAX = 400;
const MHT_VIDEO_FRAMES_QUALITY = 0.95;
// Runs inside the page (in every frame)
function mhtVideoFramesInPage(quality, max) {
    const P = 'data-save-as-mht-prev-poster';
    const SA = 'data-save-as-mht-video-style';
    const rep = { frame: location.href, videos: 0, set: 0, skipped: 0 };
    const shadowOf = function (el) {
        try {
            const dom = chrome.dom;
            if (dom && dom.openOrClosedShadowRoot)
                return dom.openOrClosedShadowRoot(el) || null;
        }
        catch (e) { }
        return el.shadowRoot || null;
    };
    const roots = [];
    const walk = function (root) {
        roots.push(root);
        const all = root.querySelectorAll('*');
        for (let i = 0; i < all.length; i++) {
            const sr = shadowOf(all[i]);
            if (sr)
                walk(sr);
        }
    };
    walk(document);
    // true when the picture is completely black (a protected video or a video that has not started)
    const isBlack = function (src) {
        const s = document.createElement('canvas');
        s.width = 16;
        s.height = 16;
        const g = s.getContext('2d');
        if (!g)
            return false;
        g.drawImage(src, 0, 0, 16, 16);
        const d = g.getImageData(0, 0, 16, 16).data;
        for (let i = 0; i < d.length; i += 4) {
            if (d[i] > 6 || d[i + 1] > 6 || d[i + 2] > 6)
                return false;
        }
        return true;
    };
    roots.forEach(function (root) {
        // leftovers of an earlier capture that did not finish
        root.querySelectorAll('video[' + P + ']').forEach(function (v) {
            const old = v.getAttribute(P) || '';
            if (old.charAt(0) === 'S')
                v.setAttribute('poster', old.slice(1));
            else
                v.removeAttribute('poster');
            v.removeAttribute(P);
        });
        root.querySelectorAll('style[' + SA + ']').forEach(function (s) { s.remove(); });
        const before = rep.set;
        root.querySelectorAll('video').forEach(function (v) {
            rep.videos++;
            if (rep.set >= max) {
                rep.skipped++;
                return;
            }
            try {
                // a video that is hidden, or has no picture yet, has nothing to show
                if (v.readyState < 2 || !v.videoWidth || !v.videoHeight || !v.getClientRects().length) {
                    rep.skipped++;
                    return;
                }
                const c = document.createElement('canvas');
                c.width = v.videoWidth;
                c.height = v.videoHeight;
                const g = c.getContext('2d');
                if (!g) {
                    rep.skipped++;
                    return;
                }
                g.drawImage(v, 0, 0, c.width, c.height);
                const had = v.hasAttribute('poster');
                if (had && isBlack(c)) {
                    rep.skipped++;
                    return;
                }
                const url = c.toDataURL('image/jpeg', quality);
                if (!url || url.length < 200) {
                    rep.skipped++;
                    return;
                }
                v.setAttribute(P, had ? 'S' + (v.getAttribute('poster') || '') : '');
                v.setAttribute('poster', url);
                rep.set++;
            }
            catch (e) {
                // a canvas that the page may not read (video of another origin)
                rep.skipped++;
                rep.error = String((e && e.name) || e);
            }
        });
        if (rep.set > before || root.querySelector('video:not([controls])')) {
            // the browser's own controls are shown on a video when a page has no scripts: hide them where the live page shows none
            const st = document.createElement('style');
            st.setAttribute(SA, '1');
            st.textContent = 'video:not([controls])::-webkit-media-controls,video:not([controls])::-webkit-media-controls-enclosure,video:not([controls])::-webkit-media-controls-panel{display:none!important}';
            (root.nodeType === 9 ? (root.head || root.documentElement) : root).appendChild(st);
        }
    });
    return rep;
}
// Runs inside the page (in every frame): puts the old poster values back
function mhtVideoFramesCleanupInPage() {
    const P = 'data-save-as-mht-prev-poster';
    const SA = 'data-save-as-mht-video-style';
    const shadowOf = function (el) {
        try {
            const dom = chrome.dom;
            if (dom && dom.openOrClosedShadowRoot)
                return dom.openOrClosedShadowRoot(el) || null;
        }
        catch (e) { }
        return el.shadowRoot || null;
    };
    const walk = function (root) {
        root.querySelectorAll('video[' + P + ']').forEach(function (v) {
            const old = v.getAttribute(P) || '';
            if (old.charAt(0) === 'S')
                v.setAttribute('poster', old.slice(1));
            else
                v.removeAttribute('poster');
            v.removeAttribute(P);
        });
        root.querySelectorAll('style[' + SA + ']').forEach(function (s) { s.remove(); });
        const all = root.querySelectorAll('*');
        for (let i = 0; i < all.length; i++) {
            const sr = shadowOf(all[i]);
            if (sr)
                walk(sr);
        }
    };
    walk(document);
}
async function mhtVideoFrames(tabId) {
    if (!MHT_VIDEO_FRAMES)
        return;
    try {
        const res = await chrome.scripting.executeScript({
            target: { tabId: tabId, allFrames: true },
            func: mhtVideoFramesInPage,
            args: [MHT_VIDEO_FRAMES_QUALITY, MHT_VIDEO_FRAMES_MAX],
        });
        const list = (res || []).map(function (r) { return r.result; }).filter(function (r) { return r && r.videos; });
        if (list.length)
            console.log('SaveAsMHT: video frames:', JSON.stringify(list));
    }
    catch (e) {
        console.warn('SaveAsMHT: video frame capture failed', e);
    }
}
async function mhtVideoFramesCleanup(tabId) {
    if (!MHT_VIDEO_FRAMES)
        return;
    try {
        await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: mhtVideoFramesCleanupInPage });
    }
    catch (e) { }
}
// The frames are taken as late as possible, right before the capture, so that they are as fresh as possible
async function mhtCaptureWithFrames(tabId, pageUrl) {
    await mhtVideoFrames(tabId); await mhtCanvasFrames(tabId); await mhtRelinkLate(tabId, pageUrl);
    mhtTick('videoFrames'); return await mhtCaptureVerified(tabId, pageUrl);
}

// === MHT canvas frames (patch MhtCanvasFrames) ===
// The picture of a <canvas> is not part of the DOM: a saved page shows an empty box in its place (maps, charts, games,
// WebGL scenes). Right before the capture every visible canvas of every frame (also inside shadow roots) is copied into
// its own CSS background, which a saved page does keep. A canvas that the page cannot read back (WebGL, which clears its
// picture after it is shown, or a canvas with pictures of another site) is taken from a screenshot of the tab instead:
// the layers above it (buttons, panels, the source link) are made transparent for a moment so that only the canvas is in
// the picture; a canvas that shows nothing (an empty overlay) is found by a second screenshot without it and is left alone.
// Only the part that is on the screen can be taken from the screenshot. Everything is restored right after the capture.
// Set MHT_CANVAS_FRAMES to false to switch the feature off.
const MHT_CANVAS_FRAMES = true;
const MHT_CANVAS_FRAMES_MAX = 60;
const MHT_CANVAS_FRAMES_MAX_PIXELS = 4000000;
// Runs inside the page (in every frame). op: probe | hide | unhide | apply | cleanup
function mhtCanvasFramesInPage(op, arg) {
    const ID = 'data-save-as-mht-canvas-id';
    const FR = 'data-save-as-mht-canvas-frame';
    const PV = 'data-save-as-mht-canvas-prev';
    const HD = 'data-save-as-mht-canvas-hide';
    const BG = ['background-image', 'background-size', 'background-position', 'background-repeat', 'background-origin', 'background-clip'];
    const shadowOf = function (el) {
        try {
            const dom = chrome.dom;
            if (dom && dom.openOrClosedShadowRoot)
                return dom.openOrClosedShadowRoot(el) || null;
        }
        catch (e) { }
        return el.shadowRoot || null;
    };
    const roots = [];
    const walk = function (root) {
        roots.push(root);
        const all = root.querySelectorAll('*');
        for (let i = 0; i < all.length; i++) {
            const sr = shadowOf(all[i]);
            if (sr)
                walk(sr);
        }
    };
    walk(document);
    const find = function (sel) {
        const out = [];
        roots.forEach(function (r) { r.querySelectorAll(sel).forEach(function (e) { out.push(e); }); });
        return out;
    };
    // sets inline !important values and keeps the old inline values in an attribute
    const put = function (el, attr, props, vals) {
        if (!el.hasAttribute(attr)) {
            const prev = {};
            props.forEach(function (p) { prev[p] = [el.style.getPropertyValue(p), el.style.getPropertyPriority(p)]; });
            el.setAttribute(attr, JSON.stringify(prev));
        }
        props.forEach(function (p, i) { el.style.setProperty(p, vals[i], 'important'); });
    };
    const back = function (el, attr) {
        try {
            const prev = JSON.parse(el.getAttribute(attr) || '{}');
            Object.keys(prev).forEach(function (p) {
                if (prev[p][0]) el.style.setProperty(p, prev[p][0], prev[p][1]);
                else el.style.removeProperty(p);
            });
        }
        catch (e) { }
        el.removeAttribute(attr);
        if (el.getAttribute('style') === '') el.removeAttribute('style');
    };
    const unhide = function () { find('[' + HD + ']').forEach(function (el) { back(el, HD); }); };
    if (op === 'unhide') {
        unhide();
        return { ok: true };
    }
    if (op === 'cleanup' || op === 'probe') {
        unhide();
        find('[' + PV + ']').forEach(function (el) { back(el, PV); });
        find('[' + ID + '],[' + FR + ']').forEach(function (el) { el.removeAttribute(ID); el.removeAttribute(FR); });
        if (op === 'cleanup') return { ok: true };
    }
    const byId = function (attr, v) {
        const l = find('[' + attr + '="' + v + '"]');
        return l.length ? l[0] : null;
    };
    if (op === 'apply') {
        let n = 0;
        (arg.list || []).forEach(function (j) {
            const c = byId(ID, j.id);
            if (!c) return;
            put(c, PV, BG, ['url("' + j.url + '")', j.box[2] + 'px ' + j.box[3] + 'px', j.box[0] + 'px ' + j.box[1] + 'px', 'no-repeat', 'border-box', 'border-box']);
            n++;
        });
        return { applied: n };
    }
    // true when el is a (also composed, through shadow roots) ancestor of t or t itself
    const holds = function (el, t) {
        for (let n = t; n; n = n.parentNode || n.host) {
            if (n === el) return true;
        }
        return false;
    };
    if (op === 'hide') {
        const keep = [];
        (arg.ids || []).forEach(function (v) { const e = byId(ID, v); if (e) keep.push(e); });
        (arg.frames || []).forEach(function (v) { const e = byId(FR, v); if (e) keep.push(e); });
        const TR = ['opacity', 'transition'];
        if (arg.cands) {
            keep.forEach(function (e) { if (e.tagName === 'CANVAS') put(e, HD, TR, ['0', 'none']); });
            return { hidden: keep.length };
        }
        // (patch MhtCanvasFrames2) every layer can be hit for the time of the test, also the ones that the mouse goes through
        // (pointer-events: none), so that they are made transparent too
        const pes = [];
        roots.forEach(function (r) {
            const s = document.createElement('style');
            s.textContent = '*{pointer-events:auto!important}';
            try { (r === document ? (document.head || document.documentElement) : r).appendChild(s); pes.push(s); } catch (e) { }
        });
        const hide = new Set();
        const above = {};
        const els = find('*');
        keep.forEach(function (t) {
            const r = t.getBoundingClientRect();
            const x0 = Math.max(r.left, 0), x1 = Math.min(r.right, window.innerWidth);
            const y0 = Math.max(r.top, 0), y1 = Math.min(r.bottom, window.innerHeight);
            if (x1 - x0 < 2 || y1 - y0 < 2) return;
            const scopes = [];
            for (let s = t.getRootNode(); s; s = s.host ? s.host.getRootNode() : null) scopes.push(s);
            const ab = above[t.getAttribute(ID)] = [];
            const test = function (x, y) {
                scopes.forEach(function (s) {
                    let list = [];
                    try { list = s.elementsFromPoint(x, y); } catch (e) { }
                    for (let i = 0; i < list.length; i++) {
                        const el = list[i];
                        if (holds(el, t)) break;
                        const ks = keep.filter(function (k) { return holds(el, k); });
                        if (!ks.length) { hide.add(el); continue; }
                        ks.forEach(function (k) { const v = k.getAttribute(ID); if (v !== null && k !== t && ab.indexOf(v) < 0) ab.push(v); });
                    }
                });
            };
            // a grid for big layers and one point in every element over the canvas for small ones (buttons, labels)
            for (let gx = 0; gx < 12; gx++) {
                for (let gy = 0; gy < 12; gy++) test(x0 + (x1 - x0) * (gx + 0.5) / 12, y0 + (y1 - y0) * (gy + 0.5) / 12);
            }
            let m = 0;
            for (let i = 0; i < els.length && m < 4000; i++) {
                const el = els[i];
                if (hide.has(el) || holds(el, t)) continue;
                const q = el.getBoundingClientRect();
                const ex0 = Math.max(q.left, x0), ex1 = Math.min(q.right, x1), ey0 = Math.max(q.top, y0), ey1 = Math.min(q.bottom, y1);
                if (ex1 - ex0 < 1 || ey1 - ey0 < 1) continue;
                m++;
                test((ex0 + ex1) / 2, (ey0 + ey1) / 2);
            }
        });
        pes.forEach(function (s) { s.remove(); });
        hide.forEach(function (el) { put(el, HD, TR, ['0', 'none']); });
        return { hidden: hide.size, above: above };
    }
    // op === 'probe'
    const rep = { href: location.href, iw: window.innerWidth, ih: window.innerHeight, off: null, canvases: 0, set: 0, cands: [], frames: [] };
    try {
        let x = 0, y = 0;
        for (let w = window; w !== w.top; w = w.parent) {
            const fe = w.frameElement;
            const fr = fe.getBoundingClientRect(), fs = w.parent.getComputedStyle(fe);
            x += fr.left + fe.clientLeft + parseFloat(fs.paddingLeft);
            y += fr.top + fe.clientTop + parseFloat(fs.paddingTop);
        }
        rep.off = [x, y];
    }
    catch (e) { }
    // the whole picture of a canvas, kept small enough
    const full = function (c) {
        let src = c;
        const px = c.width * c.height;
        if (px > arg.maxPx) {
            const k = Math.sqrt(arg.maxPx / px);
            src = document.createElement('canvas');
            src.width = Math.max(1, Math.round(c.width * k));
            src.height = Math.max(1, Math.round(c.height * k));
            src.getContext('2d').drawImage(c, 0, 0, src.width, src.height);
        }
        let u = src.toDataURL('image/png');
        if (u.length > 1500000) {
            const w = src.toDataURL('image/webp', 0.9);
            if (w.indexOf('data:image/webp') === 0 && w.length < u.length) u = w;
        }
        return u;
    };
    let ids = 0;
    find('canvas').forEach(function (c) {
        rep.canvases++;
        if (ids >= arg.max) return;
        const r = c.getBoundingClientRect();
        if (r.width < 24 || r.height < 24 || c.width < 8 || c.height < 8) return;
        try {
            if (window.getComputedStyle(c).visibility === 'hidden') return;
        }
        catch (e) { return; }
        let st = '';
        try {
            const sw = Math.min(c.width, 256), sh = Math.min(c.height, 256);
            const s = document.createElement('canvas');
            s.width = sw;
            s.height = sh;
            const g = s.getContext('2d');
            g.drawImage(c, 0, 0, sw, sh);
            const d = g.getImageData(0, 0, sw, sh).data;
            let flat = true;
            for (let i = 4; i < d.length; i += 4) {
                if (Math.abs(d[i] - d[0]) > 2 || Math.abs(d[i + 1] - d[1]) > 2 || Math.abs(d[i + 2] - d[2]) > 2 || Math.abs(d[i + 3] - d[3]) > 2) {
                    flat = false;
                    break;
                }
            }
            // one colour only: a WebGL canvas reads back as transparent or black, any other colour is real
            if (flat && (d[3] < 250 || d[0] + d[1] + d[2] < 9)) st = d[3] < 250 ? 'empty' : 'flat';
            else {
                put(c, PV, BG, ['url("' + full(c) + '")', '100% 100%', '0px 0px', 'no-repeat', 'content-box', 'content-box']);
                rep.set++;
                return;
            }
        }
        catch (e) { st = 'locked'; }
        if (Math.min(r.right, rep.iw) - Math.max(r.left, 0) < 16 || Math.min(r.bottom, rep.ih) - Math.max(r.top, 0) < 16) return;
        c.setAttribute(ID, String(ids));
        rep.cands.push({ id: ids, st: st, r: [r.left, r.top, r.width, r.height] });
        ids++;
    });
    let fi = 0;
    find('iframe,frame').forEach(function (f) {
        if (fi >= 100) return;
        const r = f.getBoundingClientRect();
        if (r.width < 16 || r.height < 16 || r.right <= 0 || r.bottom <= 0 || r.left >= rep.iw || r.top >= rep.ih) return;
        let cs;
        try { cs = window.getComputedStyle(f); } catch (e) { return; }
        f.setAttribute(FR, String(fi));
        rep.frames.push({ i: fi, src: f.src || '', r: [r.left + f.clientLeft + parseFloat(cs.paddingLeft), r.top + f.clientTop + parseFloat(cs.paddingTop), f.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), f.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)] });
        fi++;
    });
    return rep;
}
async function mhtCanvasFramesRun(tabId, frameIds, op, arg) {
    try {
        const res = await chrome.scripting.executeScript({
            target: frameIds ? { tabId: tabId, frameIds: frameIds } : { tabId: tabId, allFrames: true },
            func: mhtCanvasFramesInPage,
            args: [op, arg || {}],
        });
        return res || [];
    }
    catch (e) {
        return [];
    }
}
// a screenshot of the visible part of the tab (one more try after the per-second limit of Chrome)
async function mhtCanvasShot(windowId) {
    for (let i = 0; i < 2; i++) {
        try {
            return await chrome.tabs.captureVisibleTab(windowId, { format: 'png' });
        }
        catch (e) {
            if (i) return '';
            await new Promise(function (r) { setTimeout(r, 700); });
        }
    }
    return '';
}
async function mhtCanvasFrames(tabId) {
    if (!MHT_CANVAS_FRAMES)
        return;
    let hidden = null;
    const rep = { canvases: 0, copied: 0, shot: 0, skipped: 0 };
    try {
        const res = await mhtCanvasFramesRun(tabId, null, 'probe', { max: MHT_CANVAS_FRAMES_MAX, maxPx: MHT_CANVAS_FRAMES_MAX_PIXELS });
        const info = {};
        let n = 0;
        res.forEach(function (r) {
            if (!r || !r.result || !r.result.cands) return;
            info[r.frameId] = r.result;
            rep.canvases += r.result.canvases;
            rep.copied += r.result.set;
            n += r.result.cands.length;
        });
        const top = info[0];
        if (!n || !top)
            return;
        // where every frame is in the tab: through the <iframe> of its parent frame (same address or the same size)
        let nav = [];
        try { nav = (await chrome.webNavigation.getAllFrames({ tabId: tabId })) || []; } catch (e) { }
        const parentOf = {};
        nav.forEach(function (f) { parentOf[f.frameId] = f.parentFrameId; });
        const offs = { 0: { x: 0, y: 0, path: [] } };
        const offOf = function (fid, depth) {
            if (offs[fid] !== undefined) return offs[fid];
            offs[fid] = null;
            const me = info[fid], pid = parentOf[fid], par = info[pid];
            if (!me || !par || depth > 20) return null;
            const po = offOf(pid, depth + 1);
            if (!po) return null;
            const same = function (f) { return Math.abs(f.r[2] - me.iw) < 3 && Math.abs(f.r[3] - me.ih) < 3; };
            let m = par.frames.filter(function (f) { return f.src === me.href && same(f); });
            if (m.length !== 1) m = par.frames.filter(same);
            if (m.length !== 1) return null;
            offs[fid] = { x: po.x + m[0].r[0], y: po.y + m[0].r[1], path: po.path.concat([[pid, m[0].i]]) };
            return offs[fid];
        };
        const keepBy = {};
        const keep = function (fid) { return keepBy[fid] || (keepBy[fid] = { ids: [], frames: [] }); };
        const cands = [];
        Object.keys(info).forEach(function (k) {
            const fid = Number(k), me = info[fid];
            if (!me.cands.length) return;
            const o = offOf(fid, 0) || (me.off ? { x: me.off[0], y: me.off[1], path: [] } : null);
            if (!o) { rep.skipped += me.cands.length; return; }
            me.cands.forEach(function (c) {
                const x0 = Math.max(c.r[0] + o.x, o.x, 0), y0 = Math.max(c.r[1] + o.y, o.y, 0);
                const x1 = Math.min(c.r[0] + c.r[2] + o.x, o.x + me.iw, top.iw), y1 = Math.min(c.r[1] + c.r[3] + o.y, o.y + me.ih, top.ih);
                if (x1 - x0 < 16 || y1 - y0 < 16) { rep.skipped++; return; }
                keep(fid).ids.push(c.id);
                o.path.forEach(function (p) { if (keep(p[0]).frames.indexOf(p[1]) < 0) keep(p[0]).frames.push(p[1]); });
                cands.push({ fid: fid, id: c.id, st: c.st, v: [x0, y0, x1 - x0, y1 - y0], b: [x0 - c.r[0] - o.x, y0 - c.r[1] - o.y] });
            });
        });
        if (!cands.length)
            return;
        // the screenshot shows the active tab of the window only
        const tab = await chrome.tabs.get(tabId);
        if (!tab.active) { rep.skipped += cands.length; return; }
        hidden = Object.keys(keepBy).map(Number);
        const aboveBy = {};
        for (const fid of hidden) {
            const hr = await mhtCanvasFramesRun(tabId, [fid], 'hide', keepBy[fid]);
            aboveBy[fid] = (hr[0] && hr[0].result && hr[0].result.above) || {};
        }
        // (patch MhtCanvasFrames2) a canvas that lies over another canvas covering it is already in the screenshot of the
        // lower one: it gets no picture of its own (else the picture of the lower one would hide the layers between them)
        const inside = function (a, b) { return a[0] >= b[0] - 3 && a[1] >= b[1] - 3 && a[0] + a[2] <= b[0] + b[2] + 3 && a[1] + a[3] <= b[1] + b[3] + 3; };
        for (let i = cands.length - 1; i >= 0; i--) {
            const c = cands[i];
            const over = cands.some(function (o) { return o !== c && o.fid === c.fid && ((aboveBy[o.fid] || {})[o.id] || []).indexOf(String(c.id)) >= 0 && inside(c.v, o.v); });
            if (over) { cands.splice(i, 1); rep.skipped++; }
        }
        await new Promise(function (r) { setTimeout(r, 150); });
        const shotA = await mhtCanvasShot(tab.windowId);
        // a second screenshot without the canvases: a canvas that changes nothing on it shows nothing
        const test = function (c) { return c.st === 'empty'; };
        let shotB = '';
        if (shotA && cands.some(test)) {
            for (const fid of hidden) {
                if (keepBy[fid].ids.length) await mhtCanvasFramesRun(tabId, [fid], 'hide', { ids: keepBy[fid].ids, cands: true });
            }
            await new Promise(function (r) { setTimeout(r, 600); });
            shotB = await mhtCanvasShot(tab.windowId);
        }
        await mhtCanvasFramesRun(tabId, hidden, 'unhide');
        hidden = null;
        if (!shotA)
            return;
        const bitmap = async function (u) { return await createImageBitmap(await (await fetch(u)).blob()); };
        const A = await bitmap(shotA);
        const B = shotB ? await bitmap(shotB) : null;
        const sx = A.width / top.iw, sy = A.height / top.ih;
        if (Math.abs(sx / sy - 1) > 0.05) { rep.skipped += cands.length; return; }
        const crop = function (bmp, v, w, h) {
            const oc = new OffscreenCanvas(w, h);
            oc.getContext('2d').drawImage(bmp, v[0] * sx, v[1] * sy, v[2] * sx, v[3] * sy, 0, 0, w, h);
            return oc;
        };
        // only the part of the canvas that no other canvas covers is compared (all of them are gone in the second screenshot)
        const differs = function (c) {
            const v = c.v;
            const w = Math.max(1, Math.min(240, Math.round(v[2] * sx))), h = Math.max(1, Math.min(240, Math.round(v[3] * sy)));
            const a = crop(A, v, w, h).getContext('2d').getImageData(0, 0, w, h).data;
            const b = crop(B, v, w, h).getContext('2d').getImageData(0, 0, w, h).data;
            let d = 0, seen = 0;
            for (let y = 0; y < h; y++) {
                const py = v[1] + (y + 0.5) * v[3] / h;
                for (let x = 0; x < w; x++) {
                    const px = v[0] + (x + 0.5) * v[2] / w;
                    if (cands.some(function (o) { return o !== c && px > o.v[0] - 3 && px < o.v[0] + o.v[2] + 3 && py > o.v[1] - 3 && py < o.v[1] + o.v[3] + 3; })) continue;
                    seen++;
                    const i = (y * w + x) * 4;
                    if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 40 && ++d >= 3) return true;
                }
            }
            return seen < w * h * 0.05;
        };
        const apply = {};
        for (const c of cands) {
            if (B && test(c) && !differs(c)) { rep.skipped++; continue; }
            const w = Math.max(1, Math.round(c.v[2] * sx)), h = Math.max(1, Math.round(c.v[3] * sy));
            const blob = await crop(A, c.v, w, h).convertToBlob({ type: 'image/jpeg', quality: 0.92 });
            const url = 'data:image/jpeg;base64,' + mhtBufToB64(await blob.arrayBuffer());
            (apply[c.fid] || (apply[c.fid] = [])).push({ id: c.id, url: url, box: [c.b[0], c.b[1], c.v[2], c.v[3]] });
            rep.shot++;
        }
        for (const fid of Object.keys(apply)) await mhtCanvasFramesRun(tabId, [Number(fid)], 'apply', { list: apply[fid] });
    }
    catch (e) {
        console.warn('SaveAsMHT: canvas frames failed', e);
    }
    finally {
        if (hidden) await mhtCanvasFramesRun(tabId, hidden, 'unhide');
        if (rep.canvases) console.log('SaveAsMHT: canvas frames:', JSON.stringify(rep));
    }
}
async function mhtCanvasFramesCleanup(tabId) {
    if (!MHT_CANVAS_FRAMES)
        return;
    await mhtCanvasFramesRun(tabId, null, 'cleanup');
}
// === END MhtCanvasFrames ===

// === MHT window rows (patch MhtWindowRows) ===
// Feeds that scroll with the window and keep in the DOM only the rows near the screen (X / Twitter, and every list of the
// same kind: a tall box, all rows position:absolute with translateY / top). The rows that are scrolled away do not exist,
// so the saved page ends after the first few rows and the rest of the scroll bar is empty.
// The other passes ask the site to mount everything at once (a taller viewport). When that did not work and rows are
// still missing, this pass does what a reader does: with the picture of the page above the real page (the screenshot
// overlay that the other passes use) the window is moved down the list step by step, a copy of every row that the site
// mounts is kept (the last position of a row wins: the site moves rows when it measures them), the window goes back and
// the copies of the rows that are not mounted now are put into the list at their own places for the capture.
// The copies are removed after the capture (they carry data-save-as-mht-vp, like the rows of the other list fillers).
// Frames and boxes in their own scroll box are not touched here. Set MHT_WIN_ROWS to false to switch the feature off.
const MHT_WIN_ROWS = true;
const MHT_WIN_ROWS_MAX_MS = 40000;
// Runs inside the page (top frame, the isolated world). detectOnly = true: only says whether a list needs filling.
async function mhtWinRowsInPage(detectOnly, maxMs) {
    const W = window;
    const VP = 'data-save-as-mht-vp';
    const INJ = 'data-save-as-mht-injected';
    const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    const se = document.scrollingElement || document.documentElement;
    const vh = Math.max(300, W.innerHeight);
    const rowsOf = function (box) {
        return Array.prototype.filter.call(box.children, function (el) { return !el.hasAttribute(INJ) && !el.hasAttribute(VP) && el.offsetHeight > 0; });
    };
    const relPos = function (el, box) {
        const r = el.getBoundingClientRect();
        const b = box.getBoundingClientRect();
        return { x: Math.round(r.left - b.left), y: Math.round(r.top - b.top), w: Math.round(r.width), h: Math.round(r.height) };
    };
    const holesOf = function (items, total) {
        const a = items.slice().sort(function (p, q) { return p.y - q.y; });
        const holes = [];
        let cur = 0;
        a.forEach(function (it) {
            if (it.y > cur + 400) holes.push([cur, it.y]);
            cur = Math.max(cur, it.y + it.h);
        });
        if (total - cur > 400) holes.push([cur, total]);
        return holes;
    };
    const inOwnScroller = function (box) {
        for (let p = box.parentElement; p && p !== document.documentElement && p !== document.body; p = p.parentElement) {
            const oy = getComputedStyle(p).overflowY;
            if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && p.scrollHeight > p.clientHeight + 1) return true;
        }
        return false;
    };
    // 1) the list box: much taller than the screen, every child absolutely positioned, the mounted rows leave holes
    let box = null;
    let boxHoles = [];
    const all = document.getElementsByTagName('*');
    const lim = Math.min(all.length, 60000);
    for (let i = 0; i < lim; i++) {
        const el = all[i];
        if (el === document.body || el === document.documentElement) continue;
        if (el.childElementCount < 1 || el.offsetHeight < Math.max(1500, vh * 2) || el.hasAttribute(INJ)) continue;
        const kids = rowsOf(el);
        if (!kids.length || kids.length > 300) continue;
        let abs = 0;
        for (let k = 0; k < kids.length; k++) { if (getComputedStyle(kids[k]).position === 'absolute') abs++; }
        if (abs !== kids.length) continue;
        if (!el.getClientRects().length || inOwnScroller(el)) continue;
        const holes = holesOf(kids.map(function (c) { return relPos(c, el); }), el.offsetHeight);
        if (!holes.length) continue;
        box = el;
        boxHoles = holes;
        break;
    }
    if (!box) return { n: 0 };
    if (detectOnly) return { n: 1, h: box.offsetHeight, rows: rowsOf(box).length, holes: boxHoles.length };
    const info = { h: box.offsetHeight, rowsBefore: rowsOf(box).length, holesBefore: boxHoles.length, steps: 0, rowsSeen: 0, injected: 0, holesAfter: -1, videos: 0, ms: 0 };
    const t0 = Date.now();
    const top0 = W.scrollY;
    const left0 = W.scrollX;
    // the input lock of the worker puts the window back to where it was: it is paused for the time of the walk
    const lk = W['__saveAsMhtInputLock'];
    const lkPrev = lk ? lk.scroll : false;
    if (lk) lk.scroll = false;
    const goto = function (y) {
        try { W.scrollTo({ left: left0, top: y, behavior: 'instant' }); } catch (e) { W.scrollTo(left0, y); }
    };
    const seen = new Map();
    let seq = 0;
    const sigOf = function (el) {
        const t = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 160);
        const a = el.querySelector('a[href]');
        const im = el.querySelector('img[src]');
        const key = t + '|' + (a ? a.getAttribute('href') : '') + '|' + (im ? im.getAttribute('src') : '');
        return key.length > 3 ? key : 'p' + relPos(el, box).y;
    };
    // a picture of the frame of a video that plays (the saved page has no player)
    const stills = function (src, dst) {
        const a = src.getElementsByTagName('video');
        const b = dst.getElementsByTagName('video');
        for (let i = 0; i < a.length && i < b.length; i++) {
            try {
                const v = a[i];
                if (!v.videoWidth || !v.videoHeight || v.readyState < 2) continue;
                const c = document.createElement('canvas');
                const k = Math.min(1, 900 / v.videoWidth);
                c.width = Math.max(1, Math.round(v.videoWidth * k));
                c.height = Math.max(1, Math.round(v.videoHeight * k));
                c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
                b[i].setAttribute('poster', c.toDataURL('image/jpeg', 0.9));
                info.videos++;
            }
            catch (e) { }
        }
    };
    const harvest = function () {
        rowsOf(box).forEach(function (el) {
            const p = relPos(el, box);
            const node = el.cloneNode(true);
            stills(el, node);
            seen.set(sigOf(el), { x: p.x, y: p.y, w: p.w, h: p.h, node: node, seq: seq++ });
        });
    };
    const sigNow = function () {
        let n = 0;
        rowsOf(box).forEach(function (el) { n += (el.textContent || '').length + el.getElementsByTagName('*').length; });
        return n + ':' + rowsOf(box).length;
    };
    const waiting = function () {
        let n = 0;
        const im = box.getElementsByTagName('img');
        for (let i = 0; i < im.length && i < 400; i++) { if (im[i].getAttribute('src') && !im[i].complete) n++; }
        return n;
    };
    const settle = async function (minPolls, maxPolls) {
        let last = '';
        let same = 0;
        for (let t = 0; t < maxPolls; t++) {
            await sleep(60);
            const s = sigNow();
            if (s === last) same++; else { same = 0; last = s; }
            if (t >= minPolls && same >= 3 && waiting() === 0) break;
        }
    };
    try {
        harvest();
        const boxTop = box.getBoundingClientRect().top + W.scrollY;
        const startH = box.offsetHeight;
        const from = Math.max(0, boxTop - vh * 0.3);
        const step = vh * 0.5;
        for (let y = from; Date.now() - t0 < maxMs && seen.size < 800; y += step) {
            const maxScroll = Math.max(0, Math.ceil(se.scrollHeight) - W.innerHeight);
            const stop = Math.min(boxTop + Math.min(box.offsetHeight, startH + vh * 2) - vh * 0.5, maxScroll);
            const to = Math.min(y, maxScroll);
            goto(to);
            info.steps++;
            await settle(2, 30);
            harvest();
            if (to >= stop || to >= maxScroll) break;
        }
        info.rowsSeen = seen.size;
    }
    finally {
        goto(top0);
        await sleep(60);
        goto(top0);
        if (lk) lk.scroll = lkPrev;
    }
    // the site mounts the rows around the first position again
    await settle(6, 40);
    harvest();
    // the copies go into the list where the site has no row of its own; the later copy of a row wins
    const present = rowsOf(box).map(function (el) { return relPos(el, box); });
    const clash = function (a, c) {
        const ix = Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x);
        const iy = Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y);
        return ix > 0 && iy > 0 && ix * iy > 0.3 * Math.min(a.w * a.h, c.w * c.h);
    };
    const mine = [];
    const list = Array.from(seen.values()).sort(function (a, b) { return b.seq - a.seq; });
    list.forEach(function (it) {
        if (present.some(function (p) { return clash(p, it); })) return;
        present.push({ x: it.x, y: it.y, w: it.w, h: it.h });
        mine.push(it);
    });
    mine.sort(function (a, b) { return a.y - b.y; });
    const sib = rowsOf(box);
    mine.forEach(function (it) {
        it.node.setAttribute(VP, '1');
        let ref = null;
        for (let i = 0; i < sib.length; i++) {
            if (relPos(sib[i], box).y > it.y) { ref = sib[i]; break; }
        }
        box.insertBefore(it.node, ref);
        info.injected++;
    });
    // (patch MhtWindowRows2) the site's estimate of the list height is longer than the rows that exist: the empty tail is cut
    // for the capture (the old inline style comes back in mhtWinRowsCleanup)
    let bottom = 0;
    for (let c = box.firstElementChild; c; c = c.nextElementSibling) {
        if (!c.hasAttribute(INJ) && c.offsetHeight > 0) { const q = relPos(c, box); bottom = Math.max(bottom, q.y + q.h); }
    }
    if (bottom > 0 && box.offsetHeight - bottom > 400) {
        box.setAttribute('data-save-as-mht-wr-st', box.getAttribute('style') || '');
        box.style.setProperty('min-height', Math.ceil(bottom) + 'px', 'important');
        box.style.setProperty('height', 'auto', 'important');
        info.trimmed = Math.round(box.offsetHeight);
    }
    const now = [];
    for (let c = box.firstElementChild; c; c = c.nextElementSibling) {
        if (!c.hasAttribute(INJ) && c.offsetHeight > 0) now.push(relPos(c, box));
    }
    info.holesAfter = holesOf(now, box.offsetHeight).length;
    info.ms = Date.now() - t0;
    return info;
}
async function mhtWinRows(tabId) {
    if (!MHT_WIN_ROWS) return;
    let overlayOn = false;
    try {
        const det = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtWinRowsInPage, args: [true, 0] });
        const d = det && det[0] && det[0].result;
        if (!d || !d.n) return;
        // rows that the viewport trick mounted would be unmounted by the walk: the real viewport comes back first
        await mhtExpandSpacersCleanup(tabId);
        let shot = '';
        try {
            const tab = await chrome.tabs.get(tabId);
            shot = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'jpeg', quality: 100 });
        } catch (e) { shot = ''; }
        if (shot) {
            try {
                const o = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtShotOverlayInPage, args: [shot, true] });
                overlayOn = !!(o && o[0] && o[0].result);
            } catch (e) { overlayOn = false; }
        }
        const r = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtWinRowsInPage, args: [false, MHT_WIN_ROWS_MAX_MS] });
        const res = r && r[0] && r[0].result;
        if (res) console.log('SaveAsMHT: window rows:', JSON.stringify(res));
    }
    catch (e) {
        console.warn('SaveAsMHT: window rows failed', e);
    }
    finally {
        if (overlayOn) {
            try { await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtShotOverlayInPage, args: ['', false] }); } catch (e) { }
        }
    }
}
// === END MhtWindowRows ===
// === MHT tail trim and late rows (patch MhtTailTrim) ===
// 1) Lists that keep only the rows near the screen leave the room of the rows that are not mounted as an empty tail: the
//    site's estimate of the height (min-height of a box of absolutely positioned rows, x.com) or the bottom padding of the
//    box of rows (Instagram). The saved page then ends with an empty space. For the capture the tail is cut by a style rule
//    with !important (a style that the site writes into the element later cannot win against it); the rule is removed
//    after the capture.
// 2) Rows that the site mounts after the links were made (the next batch of an endless feed) got no links: when the page
//    has grown since the links were made, the page is waited for and the links are made once more.
// Set MHT_TAIL_TRIM to false to switch the feature off.
const MHT_TAIL_TRIM = true;
function mhtTailTrimInPage(mode) {
    const AT = 'data-save-as-mht-tt';
    const ST = 'data-save-as-mht-tt-style';
    const INJ = 'data-save-as-mht-injected';
    const rep = { pad: 0, rows: 0, px: 0 };
    document.querySelectorAll('style[' + ST + ']').forEach(function (s) { s.remove(); });
    document.querySelectorAll('[' + AT + ']').forEach(function (e) { e.removeAttribute(AT); });
    if (mode === 'clean') return rep;
    const vh = Math.max(500, window.innerHeight);
    const all = document.getElementsByTagName('*');
    const lim = Math.min(all.length, 60000);
    const rules = [];
    const taken = [];
    for (let i = 0; i < lim && rules.length < 4; i++) {
        const el = all[i];
        if (el.childElementCount < 6 || el.hasAttribute(INJ) || el.offsetHeight < vh * 3) continue;
        if (taken.some(function (t) { return t.contains(el); })) continue;
        const rows = Array.prototype.filter.call(el.children, function (c) { return !c.hasAttribute(INJ) && c.offsetHeight > 0; });
        if (rows.length < 6) continue;
        const box = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        let bottom = 0;
        let abs = 0;
        let wide = 0;
        rows.forEach(function (c) {
            const r = c.getBoundingClientRect();
            bottom = Math.max(bottom, r.bottom - box.top);
            if (getComputedStyle(c).position === 'absolute') abs++;
            if (r.width >= box.width * 0.6) wide++;
        });
        const pb = parseFloat(cs.paddingBottom) || 0;
        const tail = box.height - bottom - (parseFloat(cs.borderBottomWidth) || 0);
        if (abs * 2 < rows.length && pb >= Math.max(500, vh * 0.5) && tail >= pb * 0.9) {
            rules.push([el, 'padding-bottom:0!important']);
            rep.pad++;
            rep.px += Math.round(pb);
        } else if (abs === rows.length && wide * 2 >= rows.length && tail > 400) {
            rules.push([el, 'min-height:' + Math.ceil(bottom) + 'px!important;height:auto!important']);
            rep.rows++;
            rep.px += Math.round(tail);
        } else continue;
        taken.push(el);
    }
    if (rules.length && document.head) {
        let css = '';
        rules.forEach(function (r, k) {
            r[0].setAttribute(AT, String(k + 1));
            css += '[' + AT + '="' + (k + 1) + '"]{' + r[1] + '}\n';
        });
        const st = document.createElement('style');
        st.setAttribute(ST, '1');
        st.setAttribute(INJ, '1');
        st.textContent = css;
        document.head.appendChild(st);
    }
    return rep;
}
async function mhtTailTrim(tabId) {
    if (!MHT_TAIL_TRIM) return;
    try {
        const r = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtTailTrimInPage, args: ['apply'] });
        const res = r && r[0] && r[0].result;
        if (res && (res.pad || res.rows)) console.log('SaveAsMHT: empty tail of lists cut:', JSON.stringify(res));
    } catch (e) { console.warn('SaveAsMHT: cutting the tail of lists failed', e); }
}
async function mhtTailTrimCleanup(tabId) {
    try { await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtTailTrimInPage, args: ['clean'] }); } catch (e) { }
}
// the number of elements of the page without the helper elements of the extension
function mhtDomCountInPage() {
    return document.getElementsByTagName('*').length - document.querySelectorAll('[data-save-as-mht-injected]').length;
}
async function mhtDomCount(tabId) {
    if (!MHT_TAIL_TRIM) return 0;
    try {
        const r = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtDomCountInPage });
        return (r && r[0] && r[0].result) | 0;
    } catch (e) { return 0; }
}
// a big page (an endless feed) is given time before the links are made; the count is the one that the late check compares with
async function mhtLateWait(tabId) {
    let n = await mhtDomCount(tabId);
    if (n > 15000) {
        try { await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtSettleDomInPage, args: [900, 5000] }); } catch (e) { }
        n = await mhtDomCount(tabId);
    }
    return n;
}
async function mhtLateRows(tabId, pageUrl, n0) {
    if (!MHT_TAIL_TRIM || !n0) return;
    const n1 = await mhtDomCount(tabId);
    if (n1 <= n0 * 1.01 + 30) return;
    try { await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtSettleDomInPage, args: [900, 6000] }); } catch (e) { }
    console.log('SaveAsMHT: late rows: the page grew from', n0, 'to', await mhtDomCount(tabId), 'elements after the links were made, links are made again');
    await mhtLinkify(tabId, pageUrl);
    await mhtLinkify2(tabId, pageUrl);
}
// === END MhtTailTrim ===
// (patch MhtWindowRows2) a page that is such a list is walked by the window rows pass; the long scroll sweep of the animation
// state pass (it moves the list up and down once more and records the changes of its height as scroll animations) is not run
async function mhtWinRowsListed(tabId) {
    if (!MHT_WIN_ROWS) return false;
    try {
        const d = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtWinRowsInPage, args: [true, 0] });
        const r = d && d[0] && d[0].result;
        return !!(r && r.n);
    } catch (e) { return false; }
}
function mhtWinRowsCleanupInPage() {
    document.querySelectorAll('[data-save-as-mht-wr-st]').forEach(function (el) {
        const v = el.getAttribute('data-save-as-mht-wr-st');
        if (v) el.setAttribute('style', v); else el.removeAttribute('style');
        el.removeAttribute('data-save-as-mht-wr-st');
    });
}
async function mhtWinRowsCleanup(tabId) {
    try { await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtWinRowsCleanupInPage }); } catch (e) { }
}

// === MHT virtual spacers (patch MhtVirtualSpacers) ===
// Some feeds (for example the Instagram home feed) keep in the DOM only the posts that are near the
// viewport. The posts that are scrolled away are replaced by an empty space: the list box gets a big
// inline padding-top / padding-bottom, the posts themselves live only in the page's memory. pageCapture
// saves the DOM, so the saved .mht has the mounted posts and then a blank area, although the scroll
// bar is long. (patch MhtVirtualRows only knows lists with data-plane-row, for example grok.com.)
// Nothing is scrolled: the worker finds every list box whose padding is a placeholder, measures the
// whole scroll extent (scrollHeight of the document) and makes the page report a viewport
// (window.innerHeight, documentElement.clientHeight, visualViewport.height) as tall as that extent,
// then fires resize/scroll, so the site mounts every row by itself. The rows stay mounted for the
// time of the capture, so the .mht holds exactly the DOM that the site built. Right after the
// capture the real values are put back (a timer in the page does the same if the worker dies).
// Nothing is written into the DOM. Lists that live in their own scroll box (not the window) are
// left alone. Set MHT_VIRTUAL_SPACERS to false to switch the feature off.
const MHT_VIRTUAL_SPACERS = true;
const MHT_SPACERS_MIN_PX = 300;
const MHT_SPACERS_MAX_MS = 15000;
// Runs inside the page (in the MAIN world, the site's own scripts must see the changed viewport)
async function mhtExpandSpacersInPage(minPx, maxMs) {
    const KEY = '__saveAsMhtSpacers';
    const W = window;
    const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    // leftovers of an earlier capture that did not finish
    try { if (W[KEY] && W[KEY].restore) W[KEY].restore(); } catch (e) { }
    const rep = { boxes: 0, scroller: 'window', rowsBefore: 0, rowsAfter: 0, padBefore: 0, padAfter: 0, extent: 0, viewport: 0, ms: 0, mounted: false, skipped: '' };
    const se = document.scrollingElement || document.documentElement;
    const num = function (v) { const n = parseFloat(v); return isFinite(n) ? n : 0; };
    const inlinePx = function (el, prop) {
        const m = new RegExp('(?:^|;)\\s*' + prop + '\\s*:\\s*([\\d.]+)px', 'i').exec(el.getAttribute('style') || '');
        return m ? parseFloat(m[1]) : 0;
    };
    // 1) list boxes whose inline padding is a placeholder for rows that are not mounted
    const boxes = [];
    const cand = document.querySelectorAll('[style*="padding-top"],[style*="padding-bottom"]');
    for (let i = 0; i < cand.length && boxes.length < 8; i++) {
        const el = cand[i];
        if (Math.max(inlinePx(el, 'padding-top'), inlinePx(el, 'padding-bottom')) < minPx) continue;
        if (el.childElementCount < 1 || !el.getClientRects().length) continue;
        boxes.push(el);
    }
    const absBoxes = [];
{
    // boxes with a big inline height whose rows are all position:absolute and cover only a part of it (patch MhtFillLists)
    const hc = document.querySelectorAll('[style*="height"]');
    for (let i = 0; i < hc.length && boxes.length < 8; i++) {
        const el = hc[i];
        if (boxes.indexOf(el) >= 0 || inlinePx(el, 'height') < minPx || !el.childElementCount || !el.getClientRects().length) continue;
        let n = 0, abs = 0, bottom = 0, minY = Infinity;
        for (let c = el.firstElementChild; c; c = c.nextElementSibling) {
            n++;
            if (getComputedStyle(c).position === 'absolute') abs++;
            const st = c.getAttribute('style') || '';
            const m = /translate(?:Y|3d)?\(\s*(?:[^,)]*,\s*)?(-?[\d.]+)px/i.exec(st) || /(?:^|;)\s*top\s*:\s*(-?[\d.]+)px/i.exec(st);
            bottom = Math.max(bottom, (m ? parseFloat(m[1]) : 0) + (c.offsetHeight || 0)); minY = Math.min(minY, (m ? parseFloat(m[1]) : 0));
        }
        if (n && abs === n && (inlinePx(el, 'height') - bottom >= 400 || minY >= 400)) { boxes.push(el); absBoxes.push(el); }
    }
}
const fallbackOn = arguments.length > 2 ? !!arguments[2] : true;
const ghostBoxes = [];
const sy0 = Math.round(W.scrollY || se.scrollTop || 0);
rep.scrollY = sy0;
let quick = false;
{
    // empty boxes with an inline height that stand where rows were unmounted (patch MhtScrollTop)
    const gc = document.querySelectorAll('[style*="height"]');
    const byParent = new Map();
    for (let i = 0; i < gc.length && i < 8000; i++) {
        const el = gc[i];
        if (el.firstElementChild || (el.textContent || '').trim() || !el.getClientRects().length) continue;
        if (Math.max(inlinePx(el, 'height'), inlinePx(el, 'min-height')) < 120) continue;
        const p = el.parentElement;
        if (!p || boxes.indexOf(p) >= 0) continue;
        byParent.set(p, (byParent.get(p) || 0) + 1);
    }
    byParent.forEach(function (n, p) {
        if (boxes.length >= 8) return;
        if (n >= 2 || (n >= 1 && p.childElementCount >= 3)) { boxes.push(p); ghostBoxes.push(p); }
    });
    rep.ghosts = ghostBoxes.length;
}
if (!boxes.length && fallbackOn && sy0 > 200) { boxes.push(document.body); ghostBoxes.push(document.body); quick = true; rep.fallback = true; }
// the page reports its coordinates as if it was not scrolled
const shiftRects = function () {
    const EP = Element.prototype;
    const origB = EP.getBoundingClientRect;
    const origC = EP.getClientRects;
    const mk = function (r) { return new DOMRect(r.left, r.top + sy0, r.width, r.height); };
    EP.getBoundingClientRect = function () { return mk(origB.call(this)); };
    EP.getClientRects = function () {
        const l = origC.call(this);
        const out = [];
        for (let i = 0; i < l.length; i++) out.push(mk(l[i]));
        out.item = function (i) { return out[i] || null; };
        return out;
    };
    undo.push(function () { EP.getBoundingClientRect = origB; EP.getClientRects = origC; });
    rep.rectShift = sy0;
};
if (!boxes.length) { rep.skipped = 'no spacer'; return rep; }
    // a box inside its own scroll box is not driven by the window: not touched here
    const inOwnScroller = function (box) {
        for (let p = box.parentElement; p && p !== document.documentElement && p !== document.body; p = p.parentElement) {
            const oy = getComputedStyle(p).overflowY;
            if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && p.scrollHeight > p.clientHeight + 1) return true;
        }
        return false;
    };
    const live = boxes.filter(function (b) { return !inOwnScroller(b); });
    if (!live.length) { rep.skipped = 'own scroller'; return rep; }
    const padOf = function (box) {
        const cs = getComputedStyle(box);
        return num(cs.paddingTop) + num(cs.paddingBottom);
    };
    const rowsNow = function () { let n = 0; live.forEach(function (b) { n += b.childElementCount; }); return n; };
    const padNow = function () { let n = 0; live.forEach(function (b) { n += padOf(b); }); return Math.round(n); };
    rep.boxes = live.length;
    rep.rowsBefore = rowsNow();
    rep.padBefore = padNow();
    // 2) the scroll extent: the whole height of the scroll bar
    const extentNow = function () {
        return Math.ceil(Math.max(se.scrollHeight || 0, document.documentElement.scrollHeight || 0, document.body ? document.body.scrollHeight : 0));
    };
    const LIMIT = 400000;
    rep.extent = extentNow();
    let curH = Math.min(Math.max(rep.extent + 200, W.innerHeight), LIMIT);
    const needTop = live.some(function (b) { return inlinePx(b, 'padding-top') >= minPx || absBoxes.indexOf(b) >= 0 || ghostBoxes.indexOf(b) >= 0 || sy0 > 200; });
    // 3) the page reports a viewport as tall as the extent (and, when rows above the visible part are
    //    missing too, a scroll position at the top)
    const undo = [];
    const override = function (obj, name, getter) {
        if (!obj) return;
        let own = null;
        try { own = Object.getOwnPropertyDescriptor(obj, name) || null; } catch (e) { }
        try {
            Object.defineProperty(obj, name, { configurable: true, enumerable: own ? own.enumerable : false, get: getter });
            undo.push(function () { try { if (own) Object.defineProperty(obj, name, own); else delete obj[name]; } catch (e) { } });
        } catch (e) { }
    };
    const fire = function () {
        try { W.dispatchEvent(new Event('resize')); } catch (e) { }
        try { document.dispatchEvent(new Event('scroll', { bubbles: true })); } catch (e) { }
        try { if (W.visualViewport) { W.visualViewport.dispatchEvent(new Event('resize')); W.visualViewport.dispatchEvent(new Event('scroll')); } } catch (e) { }
    };
    const state = { done: false, timer: 0, restore: function () { } };
    state.restore = function () {
        if (state.done) return;
        state.done = true;
        clearTimeout(state.timer);
        for (let i = undo.length - 1; i >= 0; i--) undo[i]();
        try { if (W[KEY] === state) delete W[KEY]; } catch (e) { }
        fire();
    };
    // fail-safe: the real values come back even if the worker never calls the cleanup
    state.timer = setTimeout(state.restore,30000);
    W[KEY] = state;
    override(W, 'innerHeight', function () { return curH; });
    override(document.documentElement, 'clientHeight', function () { return curH; });
    override(W.visualViewport, 'height', function () { return curH; });
    if (needTop) {
        override(W, 'scrollY', function () { return 0; });
        override(W, 'pageYOffset', function () { return 0; });
        override(se, 'scrollTop', function () { return 0; }); if (sy0 > 0) shiftRects();
    }
    // 4) wait until the site has mounted the rows (and the pictures of the rows are loaded)
    const sig = function () { let d = 0; live.forEach(function (b) { d += b.getElementsByTagName('*').length; }); return rowsNow() + ':' + padNow() + ':' + d; };
    const pending = function () { if (quick) return 0;
        let n = 0;
        live.forEach(function (b) {
            b.querySelectorAll('img').forEach(function (im) { if (im.getAttribute('src') && !im.complete) n++; });
        });
        return n;
    };
    const first = sig();
    const t0 = Date.now();
    let last = first;
    let same = 0;
    let tick = 0;
    try {
        fire();
        while (Date.now() - t0 < (quick ? Math.min(maxMs, 4000) : maxMs)) { await sleep(150);
            tick++;
            const ext = extentNow();
            if (ext + 200 > curH + 100 && ext + 200 < LIMIT) { curH = ext + 200; fire(); }
            else if (tick % 4 === 0 && same < 4) fire();
            const s = sig();
            if (s === last) same++; else { same = 0; last = s; }
            // nothing changed at all: give the site a bit more time (and two more events) before giving up
            if (same >= (quick ? 4 : (last === first ? 10 : 5)) && pending() === 0) break;
        }
    } catch (e) {
        state.restore();
        throw e;
    }
    rep.rowsAfter = rowsNow();
    rep.padAfter = padNow();
    rep.viewport = curH;
    rep.ms = Date.now() - t0;
    rep.mounted = rep.rowsAfter > rep.rowsBefore;
    return rep;
}
// Runs inside the page (in the MAIN world): puts the real viewport values back
function mhtExpandSpacersCleanupInPage() {
    const s = (window)['__saveAsMhtSpacers'];
    if (s && s.restore) s.restore();
}
async function mhtExpandSpacers(tabId) {
    if (!MHT_VIRTUAL_SPACERS) return;
    try {
        const r = await chrome.scripting.executeScript({
            target: { tabId: tabId },
            world: 'MAIN',
            func: mhtExpandSpacersInPage,
            args: [MHT_SPACERS_MIN_PX, MHT_SPACERS_MAX_MS, MHT_SCROLLTOP_FALLBACK],
        });
        const res = r && r[0] && r[0].result;
        if (res && (res.boxes || res.scrollY > 0)) console.log('SaveAsMHT: virtual spacers:', JSON.stringify(res));
    } catch (e) {
        console.warn('SaveAsMHT: virtual spacers expansion failed', e);
    }
}
async function mhtExpandSpacersCleanup(tabId) {
    if (!MHT_VIRTUAL_SPACERS) return;
    try {
        await chrome.scripting.executeScript({ target: { tabId: tabId }, world: 'MAIN', func: mhtExpandSpacersCleanupInPage });
    } catch (e) { }
}
// === END MhtVirtualSpacers ===
// === MHT scroll top (patch MhtScrollTop) ===
// The page is saved as if it was scrolled to the very top, wherever the scroll bar is now (nothing is scrolled):
//  - empty "ghost" cells (an empty box with an inline height) that stand where the site unmounted the rows are recognised as a virtual list
//  - the page reports its coordinates as if it was not scrolled: getBoundingClientRect / getClientRects get the real scroll offset added
//    (sites that decide by the position of an element on the screen, not by window.scrollY, mount the rows above too)
//  - a scrolled page where nothing else was recognised is still tried for a moment (MHT_SCROLLTOP_FALLBACK)
// The lower limit is the same as before: the whole scroll extent that is loaded now.
const MHT_SCROLLTOP_FALLBACK = true;
// === MHT fill lists (patch MhtFillLists) ===
// (version 3: width of the scroll box is kept, the sentinel is hidden, one pass per scroll box, screenshot while working,
//  cards that the site fills only while they are visible (IntersectionObserver) are filled too;
//  speed tweaks: shorter polling, at most 8 s per scroll box, the second capture is off by default;
//  version 4: a list that lacks rows at its START (the page is scrolled down) is found and filled too)
// 1) Virtual lists that live in the page's own scroll box. Example: civitai.red keeps the gallery in a box
//    with an inline height of tens of thousands of pixels and mounts only the few rows that are near the
//    visible part (absolutely positioned rows, translateY). Nothing is scrolled: the worker finds every
//    such box (inline height, all rows absolute, the mounted rows cover only a part of the height), makes
//    the scroll box as tall as its content (the site's own ResizeObserver mounts the rows), copies the rows,
//    puts the scroll box back and writes the copies into the DOM only for the time of the capture.
//    (Windows that scroll the whole document are handled by patch MhtVirtualSpacers, which now also knows
//    this kind of box.)
// 2) The page is given time to settle right before the capture (carousels and other components that mount
//    their content after the styles / layout changed) and the capture is verified: when the live page shows
//    images that are not in the saved HTML, the capture is repeated (MHT_RECAPTURE_MAX times at most).
// Set a constant to false to switch the feature off.
const MHT_FILL_LISTS = true;
const MHT_FILL_LISTS_MIN_PX = 300;
const MHT_SETTLE = true;
const MHT_SETTLE_QUIET_MS = 350;
const MHT_SETTLE_MAX_MS = 2500;
const MHT_RECAPTURE = false;
const MHT_RECAPTURE_MAX = 1;
// Runs inside the page. detectOnly = true: only count the virtual lists that need filling.
async function mhtExpandAbsListsInPage(minPx, shot, detectOnly) {
    const INJ = 'data-save-as-mht-injected';
    const SAVED = 'data-save-as-mht-vl-style';
    const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    const styleOf = function (el) { return el.getAttribute('style') || ''; };
    const inlinePx = function (el, prop) {
        const m = new RegExp('(?:^|;)\\s*' + prop + '\\s*:\\s*(-?[\\d.]+)px', 'i').exec(styleOf(el));
        return m ? parseFloat(m[1]) : 0;
    };
    const yOf = function (el) {
        const s = styleOf(el);
        let y = 0;
        let m = /translate(?:Y|3d)?\(\s*(?:[^,)]*,\s*)?(-?[\d.]+)px/i.exec(s);
        if (m) y += parseFloat(m[1]);
        m = /(?:^|;)\s*top\s*:\s*(-?[\d.]+)px/i.exec(s);
        if (m) y += parseFloat(m[1]);
        return y;
    };
    const xOf = function (el) {
        const s = styleOf(el);
        let x = 0;
        let m = /translate(?:X|3d)?\(\s*(-?[\d.]+)px/i.exec(s);
        if (m) x += parseFloat(m[1]);
        m = /(?:^|;)\s*left\s*:\s*(-?[\d.]+)px/i.exec(s);
        if (m) x += parseFloat(m[1]);
        return x;
    };
    const keyOf = function (el) { return Math.round(xOf(el)) + ':' + Math.round(yOf(el)); };
    const rowsOf = function (box) {
        return Array.prototype.filter.call(box.children, function (el) { return !el.hasAttribute(INJ); });
    };
    const rec = function (el, withNode) {
        return { key: keyOf(el), node: withNode ? el.cloneNode(true) : null, x: xOf(el), y: yOf(el), w: el.offsetWidth || 0, h: el.offsetHeight || 0 };
    };
    const overlaps = function (a, c) {
        const ix = Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x);
        const iy = Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y);
        return ix > 0 && iy > 0 && ix * iy > 0.3 * Math.min(a.w * a.h, c.w * c.h);
    };
    const findScroller = function (box) {
        for (let p = box.parentElement; p && p !== document.documentElement && p !== document.body; p = p.parentElement) {
            const oy = getComputedStyle(p).overflowY;
            if ((oy === 'auto' || oy === 'scroll' || oy === 'overlay') && p.scrollHeight > p.clientHeight + 1) return p;
        }
        return null;
    };
    const isPopulated = function (el) {
        return !!el.querySelector('img,svg,video,canvas,picture') || (el.textContent || '').trim() !== '';
    };
    // 1) boxes: big inline height, every child absolutely positioned, the mounted rows cover only a part of the height
    const boxes = [];
    const diag = [];
    const cand = document.querySelectorAll('[style*="height"]');
    for (let i = 0; i < cand.length && boxes.length < 12; i++) {
        const el = cand[i];
        const h = inlinePx(el, 'height');
        if (h < minPx || el.hasAttribute(INJ) || !el.getClientRects().length) continue;
        const kids = rowsOf(el);
        if (!kids.length) {
            // no row is mounted at all (the list is far from the visible part): a tall "position: relative" box with no content
            if (h >= 1500 && /(?:^|;)\s*position\s*:\s*relative/i.test(styleOf(el)) && el.offsetWidth > 0 && !el.childNodes.length) boxes.push(el);
            continue;
        }
        if (kids[0].hasAttribute('data-plane-row')) continue;
        let abs = 0;
        let bottom = 0;
        let minY = Infinity;
        kids.forEach(function (c) {
            if (getComputedStyle(c).position === 'absolute') abs++;
            bottom = Math.max(bottom, yOf(c) + (c.offsetHeight || 0));
            minY = Math.min(minY, yOf(c));
        });
        // rows are missing at the end of the list (the page is at its top) or at its start (the page is scrolled down)
        if (abs !== kids.length || (h - bottom < 400 && minY < 400)) {
            if (diag.length < 6) diag.push({ h: h, kids: kids.length, abs: abs, minY: Math.round(minY), bottom: Math.round(bottom) });
            continue;
        }
        boxes.push(el);
    }
    // 2) empty "shells" (a box with an inline aspect-ratio and an empty container inside): the site fills them
    //    only while they are visible (cards of carousels and feeds)
    const shells = [];
    const sc2 = document.querySelectorAll('[style*="aspect-ratio"]');
    for (let i = 0; i < sc2.length && shells.length < 400; i++) {
        const el = sc2[i];
        if (el.hasAttribute(INJ) || !el.childElementCount || !el.getClientRects().length || isPopulated(el)) continue;
        if (boxes.some(function (b) { return b.contains(el); })) continue;
        if (el.closest('[' + INJ + ']')) continue;
        shells.push(el);
    }
    // 3) everything that shares a scroll box is filled together, in one pass
    const groups = [];
    const groupOf = function (anchor) {
        const sc = findScroller(anchor);
        if (!sc) return null;
        let g = null;
        groups.forEach(function (x) { if (x.scroller === sc) g = x; });
        if (!g) { g = { scroller: sc, boxes: [], shells: [] }; groups.push(g); }
        return g;
    };
    boxes.forEach(function (box) { const g = groupOf(box); if (g) g.boxes.push(box); });
    shells.forEach(function (el) { const g = groupOf(el); if (g) g.shells.push(el); });
    if (detectOnly) return { n: groups.length, diag: diag };
    const report = [];
    for (let gi = 0; gi < groups.length; gi++) {
        const scroller = groups[gi].scroller;
        const gb = groups[gi].boxes;
        const gs = groups[gi].shells;
        const info = { boxes: gb.length, shells: gs.length, shellsPopulated: 0, shellsFilled: 0, rowsBefore: gb.map(function (b) { return rowsOf(b).length; }), rowsExpanded: [], copied: 0, injected: 0, covered: false, widthBefore: scroller.clientWidth, widthDuring: scroller.clientWidth, hidden: 0, ms: 0 };
        report.push(info);
        const t0 = Date.now();
        const top0 = scroller.scrollTop;
        const left0 = scroller.scrollLeft;
        const total = function (box) { return inlinePx(box, 'height') || box.offsetHeight || 0; };
        const needNow = function () {
            let need = 0;
            const st = scroller.getBoundingClientRect().top;
            gb.forEach(function (box) {
                const r = box.getBoundingClientRect();
                need = Math.max(need, r.bottom - st + scroller.scrollTop, r.top - st + scroller.scrollTop + total(box));
            });
            return Math.ceil(need) + 600;
        };
        const coveredBox = function (box) {
            let bottom = 0;
            let minY = Infinity;
            rowsOf(box).forEach(function (el) { bottom = Math.max(bottom, yOf(el) + el.offsetHeight); minY = Math.min(minY, yOf(el)); });
            return bottom >= total(box) - 500 && minY <= 500;
        };
        const covered = function () { return gb.every(coveredBox); };
        const countSig = function () {
            let n = 0;
            gb.forEach(function (box) { n += rowsOf(box).length * 1000 + box.getElementsByTagName('img').length + total(box); });
            gs.forEach(function (el) { if (isPopulated(el)) n += 7; });
            return n;
        };
        // the picture the user was looking at stays on the screen while the layout is changed
        let overlay = null;
        if (shot) {
            await new Promise(function (r) { const im = new Image(); im.onload = r; im.onerror = r; im.src = shot; });
            overlay = document.createElement('div');
            overlay.setAttribute(INJ, '1');
            overlay.style.cssText = 'all:initial!important;position:fixed!important;left:0!important;top:0!important;right:0!important;bottom:0!important;z-index:2147483646!important;pointer-events:none!important;background:#000 url("' + shot + '") 0 0/' + window.innerWidth + 'px ' + window.innerHeight + 'px no-repeat!important';
            document.documentElement.appendChild(overlay);
            await sleep(60);
        }
        const hiddenEls = [];
        const shellSnap = [];
        const setH = function (n) { scroller.style.setProperty('height', Math.min(Math.ceil(n), 400000) + 'px', 'important'); };
        const early = gb.map(function () { return []; });
        const seen = gb.map(function () { return {}; });
        let final = gb.map(function () { return []; });
        const restoreAll = function () {
            const v = scroller.getAttribute(SAVED);
            if (v !== null) {
                if (v.charAt(0) === 'S') scroller.setAttribute('style', v.slice(1)); else scroller.removeAttribute('style');
                scroller.removeAttribute(SAVED);
            }
            hiddenEls.forEach(function (h) {
                if (h.prev === null) h.el.removeAttribute('style'); else h.el.setAttribute('style', h.prev);
                h.el.removeAttribute(SAVED);
            });
            hiddenEls.length = 0;
            scroller.scrollTop = top0;
            scroller.scrollLeft = left0;
        };
        try {
            // 3) what follows the lists (the "load more" sentinel, the footer) is hidden for a moment:
            //    otherwise the sentinel sees the tall scroll box and the site loads the next page
            const anchors = gb.concat(gs);
            const sources = gb.slice();
            if (gs.length) {
                const lastShell = gs[gs.length - 1];
                if (!gb.length || (gb[gb.length - 1].compareDocumentPosition(lastShell) & 4)) sources.push(lastShell);
            }
            sources.forEach(function (src) {
                for (let a = src.parentElement; a && a !== scroller; a = a.parentElement) {
                    for (let s = a.nextElementSibling; s; s = s.nextElementSibling) {
                        if (s.hasAttribute(INJ) || s.hasAttribute(SAVED) || anchors.some(function (b) { return s.contains(b); })) continue;
                        const prev = s.getAttribute('style');
                        s.setAttribute(SAVED, prev === null ? 'N' : 'S' + prev);
                        s.style.setProperty('display', 'none', 'important');
                        hiddenEls.push({ el: s, prev: prev });
                    }
                }
            });
            info.hidden = hiddenEls.length;
            // 4) the scroll box becomes as tall as the lists: the site mounts every row by itself.
            //    The width must not change (the site lays the columns out by it), so the scroll bar stays.
            const prevStyle = scroller.getAttribute('style');
            scroller.setAttribute(SAVED, prevStyle === null ? 'N' : 'S' + prevStyle);
            scroller.style.setProperty('max-height', 'none', 'important');
            scroller.style.setProperty('min-height', '0', 'important');
            scroller.style.setProperty('overflow-y', 'scroll', 'important');
            const par = scroller.parentElement;
            if (par) {
                const ps = getComputedStyle(par);
                if (/flex/.test(ps.display) && /column/.test(ps.flexDirection)) scroller.style.setProperty('flex', 'none', 'important');
            }
            let cur = Math.max(scroller.scrollHeight + 600, needNow());
            setH(cur);
            let last = -1;
            let same = 0;
            for (let t = 0; t < 150 && Date.now() - t0 < 8000 && !(same >= 5 && covered()); t++) {
                await sleep(70);
                const want = needNow();
                if (want > cur) { cur = want; setH(cur); }
                gb.forEach(function (box, bi) {
                    rowsOf(box).forEach(function (el) {
                        const k = keyOf(el);
                        if (!seen[bi][k]) { seen[bi][k] = 1; early[bi].push(rec(el, true)); }
                    });
                });
                info.widthDuring = scroller.clientWidth;
                const sig = countSig();
                if (sig === last) same++; else { same = 0; last = sig; }
            }
            gs.forEach(function (el) {
                if (el.isConnected && isPopulated(el)) shellSnap.push({ el: el, kids: Array.prototype.map.call(el.childNodes, function (n) { return n.cloneNode(true); }) });
            });
            info.shellsPopulated = shellSnap.length;
            final = gb.map(function (box) { return rowsOf(box).map(function (el) { return rec(el, true); }); });
            info.rowsExpanded = final.map(function (f) { return f.length; });
            info.covered = covered();
        } finally {
            restoreAll();
        }
        // 5) rows seen only before the final state are kept when they do not overlap
        const keeps = gb.map(function (box, bi) {
            const keep = final[bi].slice();
            early[bi].forEach(function (e) {
                if (!keep.some(function (f) { return f.key === e.key || overlaps(f, e); })) keep.push(e);
            });
            return keep;
        });
        info.copied = keeps.reduce(function (n, k) { return n + k.length; }, 0);
        // 6) wait until the site drops the rows that are far from the visible part again
        let last2 = -1;
        let same2 = 0;
        for (let t = 0; t < 20 && same2 < 3; t++) {
            await sleep(70);
            let n = 0;
            gb.forEach(function (box) { n += rowsOf(box).length; });
            if (n === last2) same2++; else { same2 = 0; last2 = n; }
        }
        // 7) put back the copies of the rows that are not in the DOM now (removed right after the capture)
        gb.forEach(function (box, bi) {
            const sib = rowsOf(box);
            const present = sib.map(function (el) { return rec(el, false); });
            keeps[bi].forEach(function (it) {
                if (present.some(function (p) { return p.key === it.key || overlaps(p, it); })) return;
                const node = it.node;
                node.setAttribute(INJ, '1');
                let ref = null;
                for (let i = 0; i < sib.length; i++) {
                    if (yOf(sib[i]) > it.y) { ref = sib[i]; break; }
                }
                box.insertBefore(node, ref);
                info.injected++;
            });
        });
        // 8) shells that are empty again get the content they had while they were visible (removed right after the capture;
        //    the empty original children are only hidden, the site's own nodes are never removed)
        shellSnap.forEach(function (it) {
            const el = it.el;
            if (!el.isConnected || isPopulated(el)) return;
            Array.prototype.slice.call(el.children).forEach(function (c) {
                if (c.hasAttribute(INJ) || c.hasAttribute(SAVED)) return;
                const prev = c.getAttribute('style');
                c.setAttribute(SAVED, prev === null ? 'N' : 'S' + prev);
                c.style.setProperty('display', 'none', 'important');
            });
            it.kids.forEach(function (k) {
                if (k.nodeType !== 1) return;
                k.setAttribute(INJ, '1');
                el.appendChild(k);
            });
            info.shellsFilled++;
        });
        await sleep(100);
        if (overlay) overlay.remove();
        info.ms = Date.now() - t0;
    }
    return report;
}
async function mhtExpandAbsLists(tabId) {
    if (!MHT_FILL_LISTS) return;
    try {
        const d = await chrome.scripting.executeScript({
            target: { tabId: tabId },
            func: mhtExpandAbsListsInPage,
            args: [MHT_FILL_LISTS_MIN_PX, '', true],
        });
        const det = d && d[0] && d[0].result;
        if (det && !det.n && det.diag && det.diag.length) console.log('SaveAsMHT: fill lists - tall boxes that were not taken:', JSON.stringify(det.diag));
        if (!det || !det.n) return;
        let shot = '';
        try {
            const tab = await chrome.tabs.get(tabId);
            shot = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'jpeg', quality: 100 });
        } catch (e) { shot = ''; }
        const r = await chrome.scripting.executeScript({
            target: { tabId: tabId },
            func: mhtExpandAbsListsInPage,
            args: [MHT_FILL_LISTS_MIN_PX, shot, false],
        });
        const res = r && r[0] && r[0].result;
        if (res && res.length) console.log('SaveAsMHT: fill lists:', JSON.stringify(res));
    } catch (e) {
        console.warn('SaveAsMHT: filling virtual lists failed', e);
    }
}
// Runs inside the page: waits until no element is added to / removed from the DOM for quietMs
// (and the temporary stylesheets of patch MhtShadowStyles are applied), at most maxMs
async function mhtSettleDomInPage(quietMs, maxMs) {
    const rep = { waited: 0, mutations: 0 };
    const t0 = Date.now();
    let last = Date.now();
    const ours = function (n) {
        return n.hasAttribute('data-save-as-mht-injected') || n.hasAttribute('data-save-as-mht-sr') ||
            (n.id || '').indexOf('__save_as_mht') === 0;
    };
    const mo = new MutationObserver(function (list) {
        for (let i = 0; i < list.length; i++) {
            if (list[i].type !== 'childList') continue;
            const nodes = Array.prototype.slice.call(list[i].addedNodes).concat(Array.prototype.slice.call(list[i].removedNodes));
            for (let k = 0; k < nodes.length; k++) {
                if (nodes[k].nodeType === 1 && !ours(nodes[k])) { last = Date.now(); rep.mutations++; return; }
            }
        }
    });
    mo.observe(document.documentElement, { childList: true, subtree: true });
    const linksPending = function () {
        let n = 0;
        document.querySelectorAll('link[data-save-as-mht-sr]').forEach(function (l) { if (!l.sheet) n++; });
        return n;
    };
    try {
        while (Date.now() - t0 < maxMs) {
            await new Promise(function (r) { setTimeout(r, 100); });
            if (Date.now() - last >= quietMs && linksPending() === 0) break;
        }
    } finally {
        mo.disconnect();
    }
    rep.waited = Date.now() - t0;
    return rep;
}
async function mhtSettleDom(tabId) {
    if (!MHT_SETTLE) return;
    try {
        const r = await chrome.scripting.executeScript({
            target: { tabId: tabId },
            func: mhtSettleDomInPage,
            args: [MHT_SETTLE_QUIET_MS, MHT_SETTLE_MAX_MS],
        });
        const res = r && r[0] && r[0].result;
        if (res) console.log('SaveAsMHT: page settled:', JSON.stringify(res));
    } catch (e) {
        console.warn('SaveAsMHT: waiting for the page failed', e);
    }
}
// Runs inside the page: addresses of the images that the page shows now
function mhtLiveImageUrlsInPage() {
    const out = [];
    const seen = {};
    const walk = function (root) {
        root.querySelectorAll('*').forEach(function (el) {
            if (el.tagName === 'IMG' && el.getClientRects().length) {
                const b = el.getBoundingClientRect();
                const u = el.src || el.currentSrc;
                if (b.width * b.height >= 16 && u && /^https?:/i.test(u)) {
                    const k = u.split('#')[0];
                    if (!seen[k]) { seen[k] = 1; out.push(k); }
                }
            }
            let sr = null;
            try {
                sr = (chrome.dom && chrome.dom.openOrClosedShadowRoot) ? chrome.dom.openOrClosedShadowRoot(el) : el.shadowRoot;
            } catch (ex) { sr = el.shadowRoot; }
            if (sr) walk(sr);
        });
    };
    walk(document);
    return out;
}
// How many images that the live page shows are not referenced by the HTML of the finished capture
async function mhtCountMissingImages(tabId, dataUrl) {
    try {
        const head = dataUrl.indexOf(',') + 1;
        const text = atob(dataUrl.slice(head, head + 24 * 1024 * 1024));
        const info = mhtListParts(text);
        if (!info) return 0;
        let html = '';
        info.parts.forEach(function (p) { if (/^text\/html/.test(p.type)) html += mhtDecodeText(p) + '\n'; });
        const inj = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtLiveImageUrlsInPage });
        const urls = (inj && inj[0] && inj[0].result) || [];
        let miss = 0;
        urls.forEach(function (u) {
            let dec = u;
            try { dec = decodeURI(u); } catch (e) { }
            const has = function (s) { return html.indexOf(s) >= 0 || html.indexOf(s.replace(/&/g, '&amp;')) >= 0; };
            if (!has(u) && !has(dec)) miss++;
        });
        console.log('SaveAsMHT: images shown by the page:', urls.length, ', missing in the saved HTML:', miss);
        return miss;
    } catch (e) {
        console.warn('SaveAsMHT: capture check failed', e);
        return 0;
    }
}
async function mhtCaptureVerified(tabId, pageUrl) {
    let url = await captureTabToDataUrl(tabId, pageUrl);
    if (!MHT_RECAPTURE) return url;
    for (let i = 0; i < MHT_RECAPTURE_MAX; i++) {
        const miss = await mhtCountMissingImages(tabId, url);
        if (!miss) break;
        console.log('SaveAsMHT: the page changed during the capture, capturing again (' + (i + 1) + ')');
        await mhtSettleDom(tabId);
        url = await captureTabToDataUrl(tabId, pageUrl);
    }
    return url;
}
// === END MhtFillLists ===
// === MHT speed (patch MhtSpeed) ===
// Where the time goes: the worker itself needs only tens of milliseconds (JavaScript is single-threaded, there is nothing to
// split between threads); the time is spent waiting for the page and for the network. So:
//  - the in-page fallback that fetches images / fonts one by one (no time limit) now runs several requests at a time with limits
//  - the worker fetches up to MHT_IMG_CONCURRENCY images at once and stops starting new ones after MHT_IMG_BUDGET_MS
//  - srcset candidates of an <img> that has a src are not fetched (Chrome keeps only src in the .mht)
//  - children of <svg> are not asked for computed styles (thousands of icon paths)
//  - MHT_TIMINGS prints how long every step took (service worker console, line "SaveAsMHT: timings")
const MHT_TIMINGS = true;
const MHT_IMG_CONCURRENCY = 16;
const MHT_IMG_BUDGET_MS = 40000;
let mhtTickLast = 0;
let mhtTickLog = [];
function mhtTickReset() { mhtTickLast = Date.now(); mhtTickLog = []; }
function mhtTick(label) {
    const n = Date.now();
    mhtTickLog.push(label + ' ' + (n - mhtTickLast));
    mhtTickLast = n;
}
function mhtTickReport() {
    if (MHT_TIMINGS && mhtTickLog.length) console.log('SaveAsMHT: timings (ms):', mhtTickLog.join(', '));
    mhtTickLog = [];
}
// Runs inside the page: fetches several addresses at a time (limit), every request has its own time limit (perMs)
// and the whole job has one (totalMs). Same result as mhtFetchFontsInPage: [{ url, b64 }]
async function mhtFetchManyInPage(urls, maxOne, limit, perMs, totalMs) {
    const out = [];
    const t0 = Date.now();
    let next = 0;
    const run = async function () {
        while (next < urls.length && Date.now() - t0 < totalMs) {
            const u = urls[next++];
            const ctl = new AbortController();
            const timer = setTimeout(function () { ctl.abort(); }, perMs);
            try {
                const r = await fetch(u, { signal: ctl.signal });
                if (!r.ok) continue;
                const buf = await r.arrayBuffer();
                if (!buf.byteLength || buf.byteLength > maxOne) continue;
                const bytes = new Uint8Array(buf);
                let bin = '';
                for (let i = 0; i < bytes.length; i += 0x8000) {
                    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
                }
                out.push({ url: u, b64: btoa(bin) });
            } catch (e) { } finally { clearTimeout(timer); }
        }
    };
    const w = [];
    for (let k = 0; k < Math.min(limit, urls.length); k++) w.push(run());
    await Promise.all(w);
    return out;
}
// === END MhtSpeed ===
// === MHT child frames (patch MhtChildFrames) ===
// Why the mail on https://app.mail.ru was missing in the saved .mht: the page is a shell, and the mailbox lives in an
// <iframe> that has no src attribute (the site navigates it with a form target / location.replace). pageCapture saves
// the frame as a separate part of the .mht, but it writes the link "src=cid:..." only into an iframe that HAS a src,
// so the saved shell contained an empty iframe and the saved mailbox stayed an orphan part nobody showed.
// What this patch does (nothing is scrolled, nothing of the site is changed for good):
//  1) FRAME LINKS. Before the capture every child frame gets a temporary id on its <html>, and the parent marks the
//     <iframe> that holds that frame (the child posts one message to its parent; the parent compares event.source with
//     iframe.contentWindow, the message is swallowed in the capture phase, the page never sees it). After the capture
//     the saved HTML of the parent gets src="cid:..." of the saved frame for every marked iframe that lacks it, and
//     the temporary attributes are removed. Works for any depth and for cross-origin frames.
//  2) CHILD FRAMES GET THE SAME PREPARATION AS THE TOP PAGE: hidden elements are frozen (what an ad blocker hides stays
//     hidden), control colors are kept, absolutely positioned virtual lists are filled.
//  3) VIEWPORT-DRIVEN LISTS (every frame, also the top one). Lists made with react-virtualized / AutoSizer, react-window
//     and similar keep in the DOM only the rows near the visible part of their own scroll box: the box has a tall
//     inner container (the whole scroll extent), but only the rows around the viewport are mounted, the rest of the
//     extent is empty. The worker measures the extent (scrollHeight), makes the box and the elements that give it its
//     height as tall as the extent for a moment (the site's own resize observer mounts every row), copies the rows,
//     puts the sizes back and writes the copies into the DOM for the time of the capture. The live page is covered by
//     a picture of itself meanwhile, so nothing flickers. The scroll box stays a scroll box in the saved file.
//  (version 2: the lists are filled BEFORE the older list filler runs - that one used to copy only the rows at the top and
//   left the rest empty; MHT_VP_KEEP_WIDTH: the saved page keeps the width of the window it was saved in, so a narrower
//   window does not push an empty ad column over the scroll bar of a list whose width the site fixed in pixels)
//  (version 4: the red button says PROCESSING on the live page and ORIGINAL LINK only in the saved file; links to web addresses
//   open in a new tab in the saved file; the live page is watched during the capture; layers of lists are not made huge)
//  (version 3: a list counts as complete only when no part of its scroll extent is empty, not just its two ends; the site is
//   given time to load rows; if it still does not give some part, the scroll box is moved to that part under the picture of
//   the page (MHT_VP_SCROLL_HOLES); rows the site mounts again are not doubled; the list goes above overlapping columns)
// Set MHT_CHILD_FRAMES / MHT_FRAME_LINKS / MHT_VP_LISTS / MHT_VP_KEEP_WIDTH / MHT_VP_SCROLL_HOLES to false to switch a part off.
const MHT_CHILD_FRAMES = true;
const MHT_FRAME_LINKS = true;
const MHT_VP_LISTS = true;
const MHT_VP_MIN_GAP = 300;
const MHT_VP_MAX_MS = 15000;
const MHT_VP_SCROLL_HOLES = true;
// the red button of the live page says PROCESSING while the extension works; the saved file gets ORIGINAL LINK
const MHT_SOURCE_LINK_TEXT = true;
// every link to a web address opens in a new tab in the saved file (the saved page stays on the screen)
const MHT_LINKS_NEW_TAB = true;
// watches the live page during the capture: lists the errors the page raised and reloads the page if it lost its content
const MHT_GUARD = true;
const MHT_AUTO_RELOAD = true;
const MHT_VP_KEEP_WIDTH = true;
// Runs inside the page (every frame). pass 1: temporary id + listener, pass 2: the child tells its parent, pass 3: collect
function mhtFramesPassInPage(pass) {
    const KEY = '__saveAsMhtFrames';
    const A = 'data-save-as-mht-fid';
    const C = 'data-save-as-mht-child';
    const W = window;
    const isTop = W === W.top;
    const rep = { frame: location.href, top: isTop, marked: 0 };
    if (pass === 1) {
        try { const o = W[KEY]; if (o && o.l) W.removeEventListener('message', o.l, true); } catch (e) { }
        const st = { n: 0, fid: '', l: null };
        st.l = function (ev) {
            const d = ev && ev.data;
            if (!d || d.__saveAsMht !== 1 || typeof d.fid !== 'string') return;
            try { ev.stopImmediatePropagation(); } catch (e) { }
            const els = document.querySelectorAll('iframe,frame');
            for (let i = 0; i < els.length; i++) {
                let same = false;
                try { same = els[i].contentWindow === ev.source; } catch (e) { }
                if (same) { els[i].setAttribute(C, d.fid); st.n++; }
            }
        };
        W.addEventListener('message', st.l, true);
        if (!isTop) {
            st.fid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
            document.documentElement.setAttribute(A, st.fid);
        }
        W[KEY] = st;
        return rep;
    }
    const s2 = W[KEY];
    if (!s2) return rep;
    if (pass === 2) {
        if (!isTop && s2.fid) {
            try { W.parent.postMessage({ __saveAsMht: 1, fid: s2.fid }, '*'); } catch (e) { }
        }
        return rep;
    }
    return new Promise(function (resolve) {
        setTimeout(function () { rep.marked = s2.n; resolve(rep); }, 80);
    });
}
// Runs inside the page (every frame): removes the temporary ids and the listener
function mhtFramesCleanupInPage() {
    const W = window;
    try {
        const o = W['__saveAsMhtFrames'];
        if (o && o.l) W.removeEventListener('message', o.l, true);
        delete W['__saveAsMhtFrames'];
    } catch (e) { }
    try { document.documentElement.removeAttribute('data-save-as-mht-fid'); } catch (e) { }
    try {
        document.querySelectorAll('[data-save-as-mht-vp]').forEach(function (el) { el.remove(); });
        const mw = document.getElementById('__save_as_mht_minw__');
        if (mw) mw.remove();
    } catch (e) { }
    try {
        document.querySelectorAll('[data-save-as-mht-child]').forEach(function (el) { el.removeAttribute('data-save-as-mht-child'); });
    } catch (e) { }
}
// Runs inside the page (top frame): a picture of the screen above the page while child frames are rearranged
function mhtShotOverlayInPage(shot, on) {
    const id = '__save_as_mht_shot__';
    const old = document.getElementById(id);
    if (old) old.remove();
    if (!on || !shot) return false;
    const d = document.createElement('div');
    d.id = id;
    d.setAttribute('data-save-as-mht-injected', '1');
    d.style.cssText = 'all:initial!important;position:fixed!important;left:0!important;top:0!important;right:0!important;bottom:0!important;z-index:2147483646!important;pointer-events:none!important;background:#000 url("' + shot + '") 0 0/' + window.innerWidth + 'px ' + window.innerHeight + 'px no-repeat!important';
    document.documentElement.appendChild(d);
    return true;
}
// Runs inside the page (any frame). detectOnly = true: only counts the lists that need filling.
async function mhtFillViewportListsInPage(detectOnly, minGap, maxMs, keepWidth, scrollHoles) {
    const INJ = 'data-save-as-mht-injected';
    const VP = 'data-save-as-mht-vp';
    const SAVED = 'data-save-as-mht-vl-style';
    const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    // rows of a list: the children of the inner container that have a height (rows the worker added are rows too)
    const rowsOf = function (box) {
        return Array.prototype.filter.call(box.children, function (el) { return !el.hasAttribute(INJ) && el.offsetHeight > 0; });
    };
    const relPos = function (el, box) {
        const r = el.getBoundingClientRect();
        const b = box.getBoundingClientRect();
        return { x: Math.round(r.left - b.left), y: Math.round(r.top - b.top), w: Math.round(r.width), h: Math.round(r.height) };
    };
    // holes = parts of [0, total] that no row covers (the list is not complete while there is one)
    const holesOf = function (items, total) {
        const a = items.slice().sort(function (p, q) { return p.y - q.y; });
        const holes = [];
        let cur = 0;
        a.forEach(function (it) {
            if (it.y > cur + 6) holes.push([cur, it.y]);
            cur = Math.max(cur, it.y + it.h);
        });
        if (total - cur > 6) holes.push([cur, total]);
        return holes;
    };
    const mountedItems = function (box) {
        return rowsOf(box).map(function (el) { return relPos(el, box); });
    };
    // the element that spans the whole scroll extent and holds the mounted rows (the "inner container" of a virtual list)
    const boxOf = function (sc) {
        const ext = sc.scrollHeight;
        let best = null;
        const walk = function (el, d) {
            for (let c = el.firstElementChild; c; c = c.nextElementSibling) {
                if (c.hasAttribute(INJ)) continue;
                if (c.offsetHeight >= ext - 2 && c.childElementCount > 0) {
                    best = c;
                    if (d < 3) walk(c, d + 1);
                }
            }
        };
        walk(sc, 0);
        return best;
    };
    const found = [];
    const all = document.getElementsByTagName('*');
    const lim = Math.min(all.length, 60000);
    for (let i = 0; i < lim && found.length < 6; i++) {
        const sc = all[i];
        if(sc===document.documentElement||sc===document.body)continue;if(sc.clientWidth<window.innerWidth*0.4)continue;
        if (sc.clientHeight < 100 || sc.scrollHeight < sc.clientHeight + minGap) continue;
        const oy = getComputedStyle(sc).overflowY;
        if (oy !== 'auto' && oy !== 'scroll' && oy !== 'overlay') continue;
        if (!sc.getClientRects().length) continue;
        const box = boxOf(sc);
        if (!box || box.querySelector('[' + INJ + ']')) continue;
        const total = box.offsetHeight;
        if (holesOf(mountedItems(box), total).length === 0) continue;
        if (found.some(function (f) { return f.sc.contains(sc) || sc.contains(f.sc); })) continue;
        found.push({ sc: sc, box: box });
    }
    if (detectOnly) return { n: found.length };
    const report = [];
    for (let gi = 0; gi < found.length; gi++) {
        const sc = found[gi].sc;
        const box = found[gi].box;
        const info = { rowsBefore: rowsOf(box).length, rowsSeen: 0, injected: 0, holesExpand: -1, holesFinal: -1, steps: 0, chain: 0, ms: 0 };
        report.push(info);
        const t0 = Date.now();
        const top0 = sc.scrollTop;
        const left0 = sc.scrollLeft;
        let need = Math.min(Math.ceil(sc.scrollHeight) + 400, 300000);
        const chain = [sc];
        const ch0 = sc.clientHeight;
        for (let p = sc.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
            const h = p.clientHeight;
            if (h === 0) continue;
            if (Math.abs(h - ch0) <= 3) chain.push(p); else break;
        }
        info.chain = chain.length;
        const byKey = {};
        let seenCount = 0;
        const harvest = function () {
            rowsOf(box).forEach(function (el) {
                const p = relPos(el, box);
                const k = p.x + ':' + p.y;
                if (!byKey[k]) seenCount++;
                byKey[k] = { x: p.x, y: p.y, w: p.w, h: p.h, node: el.cloneNode(true) };
            });
        };
        const sigNow = function () {
            let n = 0;
            rowsOf(box).forEach(function (el) { n += (el.textContent || '').length + el.getElementsByTagName('*').length; });
            return n;
        };
        const setSizes = function (px) {
            chain.forEach(function (el) {
                el.style.setProperty('height', px + 'px', 'important');
                el.style.setProperty('min-height', px + 'px', 'important');
            });
        };
        const holesNow = function () {
            return holesOf(Object.keys(byKey).map(function (k) { return byKey[k]; }), box.offsetHeight);
        };
        const restoreSizes = function () {
            chain.forEach(function (el) {
                const v = el.getAttribute(SAVED);
                if (v === null) return;
                if (v.charAt(0) === 'S') el.setAttribute('style', v.slice(1)); else el.removeAttribute('style');
                el.removeAttribute(SAVED);
            });
        };
        // the rows stay in the order of the page: wait until the site has finished its own re-rendering
        const settle = async function (minPolls, maxPolls) {
            let last = -1;
            let same = 0;
            for (let t = 0; t < maxPolls; t++) {
                await sleep(70);
                const n = rowsOf(box).length;
                if (n === last) same++; else { same = 0; last = n; }
                if (t >= minPolls && same >= 4) break;
            }
        };
        try {
            // phase 1: the box and the elements that give it its height are as tall as its content, the site mounts every row itself
            chain.forEach(function (el) {
                const prev = el.getAttribute('style');
                el.setAttribute(SAVED, prev === null ? 'N' : 'S' + prev);
                el.style.setProperty('height', need + 'px', 'important');
                el.style.setProperty('min-height', need + 'px', 'important');
                el.style.setProperty('max-height', 'none', 'important');
                el.style.setProperty('flex', 'none', 'important');
                // a layer as tall as the whole list would be very heavy for the graphics card
                el.style.setProperty('will-change', 'auto', 'important');
            });
            // the scroll bar stays, so the width of the rows does not change
            sc.style.setProperty('overflow-y', 'scroll', 'important');
            const first = rowsOf(box).length;
            let lastSeen = -1;
            let lastSig = -1;
            let quiet = 0;
            for (let t = 0; t < 400 && Date.now() - t0 < maxMs; t++) {
                await sleep(70);
                harvest();
                // the height of the box grows while the site measures the rows it has not seen yet: the viewport follows it
                const tot = box.offsetHeight;
                if (tot + 400 > need && need < 300000) {
                    need = Math.min(tot + 400, 300000);
                    setSizes(need);
                    quiet = 0;
                }
                const sg = sigNow();
                if (seenCount === lastSeen && sg === lastSig) quiet++; else { quiet = 0; lastSeen = seenCount; lastSig = sg; }
                const holes = holesNow();
                if (holes.length === 0 && quiet >= 9) break;
                // rows keep coming (the site loads them), give it time; nothing new for 2.5 s means it will not come
                if (quiet >= 36) break;
                if (seenCount <= first && t >= 14) break;
            }
            harvest();
            info.holesExpand = holesNow().length;
        } finally {
            restoreSizes();
            sc.scrollTop = top0;
            sc.scrollLeft = left0;
            // the site measures its boxes again (a list of the AutoSizer kind may miss the shrinking)
            try { window.dispatchEvent(new Event('resize')); } catch (e) { }
        }
        await settle(6, 40);
        harvest();
        // phase 2: the site did not give some parts, the scroll box is moved to them (it is covered by the picture of the page)
        if (scrollHoles && holesNow().length > 0) {
            const giveUp = {};
            for (let step = 0; step < 120 && Date.now() - t0 < maxMs; step++) {
                const hs = holesNow().filter(function (h) { return !giveUp[Math.round(h[0] / 50)]; });
                if (!hs.length) break;
                const h0 = hs[0];
                sc.scrollTop = Math.max(0, Math.min(Math.max(0, sc.scrollHeight - sc.clientHeight), h0[0] - 60));
                info.steps++;
                const before = seenCount;
                let lastSeen = -1;
                let lastSig = -1;
                let quiet = 0;
                for (let t = 0; t < 34; t++) {
                    await sleep(70);
                    harvest();
                    const sg = sigNow();
                    if (seenCount === lastSeen && sg === lastSig) quiet++; else { quiet = 0; lastSeen = seenCount; lastSig = sg; }
                    if (t >= 2 && quiet >= 8) break;
                }
                if (seenCount === before) giveUp[Math.round(h0[0] / 50)] = 1;
            }
            sc.scrollTop = top0;
            sc.scrollLeft = left0;
            await settle(6, 40);
            harvest();
        }
        info.rowsSeen = seenCount;
        info.holesFinal = holesNow().length;
        // the clones go into the box, in the order of the page, where the site has no row of its own
        const keys = Object.keys(byKey).sort(function (a, b) { return byKey[a].y - byKey[b].y || byKey[a].x - byKey[b].x; });
        const sib = rowsOf(box);
        const present = sib.map(function (el) { return relPos(el, box); });
        keys.forEach(function (k) {
            const it = byKey[k];
            const clash = present.some(function (p) {
                if (p.x === it.x && p.y === it.y) return true;
                const ix = Math.min(p.x + p.w, it.x + it.w) - Math.max(p.x, it.x);
                const iy = Math.min(p.y + p.h, it.y + it.h) - Math.max(p.y, it.y);
                return ix > 0 && iy > 0 && ix * iy > 0.3 * Math.min(p.w * p.h, it.w * it.h);
            });
            if (clash) return;
            it.node.setAttribute(VP, '1');
            let ref = null;
            for (let i = 0; i < sib.length; i++) {
                if (relPos(sib[i], box).y > it.y) { ref = sib[i]; break; }
            }
            box.insertBefore(it.node, ref);
            present.push({ x: it.x, y: it.y, w: it.w, h: it.h });
            info.injected++;
        });
        info.ms = Date.now() - t0;
        // the scroll bar of the list must stay reachable: the list (and what holds it) goes above elements that lie over it
        // in a narrower window (an ad column, for example); restored with the other temporary styles after the capture
        if (info.injected > 0) {
            const raise = function (el, force) {
                const cs = getComputedStyle(el);
                if (!force && (cs.position === 'static' || cs.zIndex === 'auto')) return;
                if (el.getAttribute(SAVED) === null) {
                    const prev = el.getAttribute('style');
                    el.setAttribute(SAVED, prev === null ? 'N' : 'S' + prev);
                }
                if (cs.position === 'static') el.style.setProperty('position', 'relative', 'important');
                el.style.setProperty('z-index', '2147483000', 'important');
            };
            raise(sc, true);
            for (let p = sc.parentElement; p && p !== document.documentElement; p = p.parentElement) raise(p, false);
        }
    }
    // the site fixed the width of its list in pixels: the saved layout keeps the width of the window it was saved in
    // (a narrower window scrolls sideways instead of squeezing the page and pushing other columns over the list)
    if (keepWidth && report.some(function (x) { return x.injected > 0; })) {
        const w = document.documentElement.clientWidth;
        const old = document.getElementById('__save_as_mht_minw__');
        if (old) old.remove();
        if (w > 300) {
            const st = document.createElement('style');
            st.id = '__save_as_mht_minw__';
            st.textContent = 'html{min-width:' + w + 'px!important;overflow-x:auto!important}';
            (document.head || document.documentElement).appendChild(st);
        }
    }
    return report;
}
// Runs inside the page (any frame), right before the capture: rows the site mounted again by itself while the worker was
// busy with other things replace the worker's copies of the same rows (no row twice)
function mhtVpDedupeInPage() {
    const VP = 'data-save-as-mht-vp';
    const mine = document.querySelectorAll('[' + VP + ']');
    if (!mine.length) return 0;
    const boxes = [];
    for (let i = 0; i < mine.length; i++) {
        const p = mine[i].parentElement;
        if (p && boxes.indexOf(p) < 0) boxes.push(p);
    }
    let removed = 0;
    boxes.forEach(function (box) {
        const b = box.getBoundingClientRect();
        const pos = function (el) {
            const r = el.getBoundingClientRect();
            return { x: Math.round(r.left - b.left), y: Math.round(r.top - b.top), w: Math.round(r.width), h: Math.round(r.height) };
        };
        const own = [];
        const copies = [];
        for (let c = box.firstElementChild; c; c = c.nextElementSibling) {
            if (c.offsetHeight <= 0) continue;
            if (c.hasAttribute(VP)) copies.push(c); else own.push(pos(c));
        }
        const seen = {};
        copies.forEach(function (el) {
            const p = pos(el);
            const k = p.x + ':' + p.y;
            const clash = seen[k] || own.some(function (o) {
                if (o.x === p.x && o.y === p.y) return true;
                const ix = Math.min(o.x + o.w, p.x + p.w) - Math.max(o.x, p.x);
                const iy = Math.min(o.y + o.h, p.y + p.h) - Math.max(o.y, p.y);
                return ix > 0 && iy > 0 && ix * iy > 0.3 * Math.min(o.w * o.h, p.w * p.h);
            });
            if (clash) { el.remove(); removed++; } else seen[k] = 1;
        });
    });
    return removed;
}
async function mhtChildFramesDedupe(tabId) {
    if (!MHT_CHILD_FRAMES || !MHT_VP_LISTS) return;
    try {
        const r = await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: mhtVpDedupeInPage });
        const n = (r || []).reduce(function (a, x) { return a + (x.result || 0); }, 0);
        if (n) console.log('SaveAsMHT: rows the site mounted again, copies dropped:', n);
    } catch (e) { }
}
// Child frames get the preparation the top page gets, the frames are linked, lists that follow the viewport are filled
async function mhtChildFrames(tabId) {
    if (!MHT_CHILD_FRAMES) return;
    let ids = [];
    let all = [0];
    try {
        const r1 = await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: mhtFramesPassInPage, args: [1] });
        all = (r1 || []).map(function (r) { return r.frameId; });
        ids = all.filter(function (f) { return f !== 0; });
        if (ids.length && MHT_FRAME_LINKS) {
            await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: mhtFramesPassInPage, args: [2] });
            const r3 = await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: mhtFramesPassInPage, args: [3] });
            const marked = (r3 || []).map(function (r) { return r.result; }).filter(function (r) { return r && r.marked; });
            console.log('SaveAsMHT: child frames: ' + ids.length + ', linked iframes: ' + marked.reduce(function (n, r) { return n + r.marked; }, 0));
        }
    }
    catch (e) {
        console.warn('SaveAsMHT: marking child frames failed', e);
    }
    if (ids.length) {
        try { await chrome.scripting.executeScript({ target: { tabId: tabId, frameIds: ids }, func: mhtFreezeHiddenInPage }); } catch (e) { }
        try { await chrome.scripting.executeScript({ target: { tabId: tabId, frameIds: ids }, func: mhtKeepControlColorsInPage }); } catch (e) { }
    }
    const handled = await mhtFillViewportLists(tabId, all);
    // frames whose lists were just filled are not given to the older filler (it would wait for rows that are already there)
    const rest = ids.filter(function (f) { return handled.indexOf(f) < 0; });
    if (rest.length && MHT_FILL_LISTS) {
        try {
            const d = await chrome.scripting.executeScript({ target: { tabId: tabId, frameIds: rest }, func: mhtExpandAbsListsInPage, args: [MHT_FILL_LISTS_MIN_PX, '', true] });
            const need = (d || []).filter(function (r) { return r.result && r.result.n; }).map(function (r) { return r.frameId; });
            if (need.length) {
                const r = await chrome.scripting.executeScript({ target: { tabId: tabId, frameIds: need }, func: mhtExpandAbsListsInPage, args: [MHT_FILL_LISTS_MIN_PX, '', false] });
                console.log('SaveAsMHT: fill lists in child frames:', JSON.stringify((r || []).map(function (x) { return x.result; })));
            }
        }
        catch (e) { console.warn('SaveAsMHT: filling lists in child frames failed', e); }
    }
}
// Lists that follow the viewport (every frame): detect, cover the screen with its picture, fill, uncover
async function mhtFillViewportLists(tabId, all) {
    const handled = [];
    if (!MHT_VP_LISTS) return handled;
    let overlayOn = false;
    try {
        const det = await chrome.scripting.executeScript({ target: { tabId: tabId, frameIds: all }, func: mhtFillViewportListsInPage, args: [true, MHT_VP_MIN_GAP, MHT_VP_MAX_MS, MHT_VP_KEEP_WIDTH, MHT_VP_SCROLL_HOLES] });
        const need = (det || []).filter(function (r) { return r.result && r.result.n; }).map(function (r) { return r.frameId; });
        if (!need.length) return handled;
        let shot = '';
        try {
            const tab = await chrome.tabs.get(tabId);
            shot = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'jpeg', quality: 100 });
        } catch (e) { shot = ''; }
        if (shot) {
            try {
                const o = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtShotOverlayInPage, args: [shot, true] });
                overlayOn = !!(o && o[0] && o[0].result);
            } catch (e) { overlayOn = false; }
        }
        for (let i = 0; i < need.length; i++) {
            const r = await chrome.scripting.executeScript({ target: { tabId: tabId, frameIds: [need[i]] }, func: mhtFillViewportListsInPage, args: [false, MHT_VP_MIN_GAP, MHT_VP_MAX_MS, MHT_VP_KEEP_WIDTH, MHT_VP_SCROLL_HOLES] });
            const res = r && r[0] && r[0].result;
            if (res && res.length) {
                console.log('SaveAsMHT: viewport lists (frame ' + need[i] + '):', JSON.stringify(res));
                if (res.some(function (x) { return x.injected > 0; })) handled.push(need[i]);
            }
        }
    }
    catch (e) {
        console.warn('SaveAsMHT: filling viewport lists failed', e);
    }
    finally {
        if (overlayOn) {
            try { await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtShotOverlayInPage, args: ['', false] }); } catch (e) { }
        }
    }
    return handled;
}
// After the capture: the child frames lose the temporary ids, the listeners go away, and everything the child frames
// got for the capture (injected rows, frozen styles, colors) is put back, as it is done for the top page
async function mhtChildFramesCleanup(tabId) {
    if (!MHT_CHILD_FRAMES) return;
    try { await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: mhtFramesCleanupInPage }); } catch (e) { }
    try { await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: removeSourceLink }); } catch (e) { }
    mhtGuardAfter(tabId);
}
// In the saved .mht: an iframe marked by the worker gets src="cid:..." of the saved frame that it holds
function mhtLinkFrameParts(mhtmlText) {
    if (!MHT_CHILD_FRAMES || !MHT_FRAME_LINKS) return mhtmlText;
    try {
        if (mhtmlText.indexOf('data-save-as-mht-fid') < 0 && mhtmlText.indexOf('data-save-as-mht-child') < 0) return mhtmlText;
        const bm = mhtmlText.slice(0, 4096).match(/boundary="([^"]+)"/);
        if (!bm) return mhtmlText;
        const sep = '--' + bm[1];
        const chunks = mhtmlText.split(sep);
        const items = [];
        const fidToCid = {};
        for (let i = 1; i < chunks.length; i++) {
            const c = chunks[i];
            if (c.slice(0, 2) === '--') break;
            const e = c.indexOf('\r\n\r\n');
            if (e < 0) continue;
            const raw = c.slice(0, e);
            const head = raw.replace(/\r\n[ \t]+/g, '');
            const get = function (name) {
                const m = head.match(new RegExp('^' + name + ':[ \\t]*(.*)$', 'im'));
                return m ? m[1].trim() : '';
            };
            if (get('Content-Type').toLowerCase().split(';')[0].trim() !== 'text/html') continue;
            const enc = get('Content-Transfer-Encoding').toLowerCase();
            const text = mhtDecodeText({ type: 'text/html', enc: enc, loc: get('Content-Location'), body: c.slice(e + 4) });
            if (text.indexOf('data-save-as-mht-fid') < 0 && text.indexOf('data-save-as-mht-child') < 0) continue;
            const cid = get('Content-ID').replace(/^</, '').replace(/>$/, '');
            const hs = text.search(/<html[\s>]/i);
            if (hs >= 0 && cid) {
                const he = mhtTagEnd(text, hs);
                const fm = he > 0 ? /\sdata-save-as-mht-fid="([^"]*)"/.exec(text.slice(hs, he + 1)) : null;
                if (fm) fidToCid[fm[1]] = cid;
            }
            items.push({ i: i, raw: raw, enc: enc, text: text });
        }
        let linked = 0;
        items.forEach(function (it) {
            const t = it.text;
            let out = '';
            let pos = 0;
            const re = /<(iframe|frame)(?=[\s>\/])/gi;
            let m;
            while ((m = re.exec(t)) !== null) {
                const end = mhtTagEnd(t, m.index);
                if (end < 0) break;
                const tag = t.slice(m.index, end + 1);
                const cm = /\sdata-save-as-mht-child="([^"]*)"/.exec(tag);
                if (!cm) continue;
                let nt = tag.replace(/\sdata-save-as-mht-child="[^"]*"/, '');
                const cid = fidToCid[cm[1]];
                if (cid && !/\ssrcdoc[\s=>]/i.test(nt)) {
                    nt = nt.replace(/\ssrc=("[^"]*"|'[^']*'|[^\s>]+)/i, '');
                    nt = nt.replace(/^<(iframe|frame)/i, function (x) { return x + ' src="cid:' + cid + '"'; });
                    linked++;
                }
                out += t.slice(pos, m.index) + nt;
                pos = end + 1;
                re.lastIndex = end + 1;
            }
            out += t.slice(pos);
            out = out.replace(/(<html\b[^>]*?)\sdata-save-as-mht-fid="[^"]*"/i, '$1');
            it.html = out;
        });
        if (!items.length) return mhtmlText;
        items.forEach(function (it) {
            if (it.html === it.text) return;
            const b64 = (it.enc === 'quoted-printable' || it.enc === 'base64') ? btoa(it.html) : mhtUtf8ToB64(it.html);
            const newHead = /^Content-Transfer-Encoding:/im.test(it.raw)
                ? it.raw.replace(/^Content-Transfer-Encoding:.*$/im, 'Content-Transfer-Encoding: base64')
                : it.raw + '\r\nContent-Transfer-Encoding: base64';
            chunks[it.i] = newHead + '\r\n\r\n' + (b64.match(/.{1,76}/g) || []).join('\r\n') + '\r\n';
        });
        console.log('SaveAsMHT: iframes linked to their saved frames:', linked);
        return chunks.join(sep);
    }
    catch (e) {
        console.warn('SaveAsMHT: linking frames failed', e);
        return mhtmlText;
    }
}
// Runs inside the page (top frame): watches the live page during the capture
function mhtGuardInPage(op) {
    const K = '__saveAsMhtGuard';
    const W = window;
    if (op === 'start') {
        try {
            const old = W[K];
            if (old && old.on) { W.removeEventListener('error', old.on, true); W.removeEventListener('unhandledrejection', old.on, true); }
        } catch (e) { }
        const g = { errs: [], base: document.getElementsByTagName('*').length, on: null };
        g.on = function (ev) {
            if (g.errs.length >= 8) return;
            const r = ev && ev.reason;
            g.errs.push((String((ev && ev.message) || (r && r.message) || (ev && ev.type) || '')).slice(0, 200) + ' @' + String((ev && ev.filename) || '').slice(-70));
        };
        W.addEventListener('error', g.on, true);
        W.addEventListener('unhandledrejection', g.on, true);
        W[K] = g;
        return { base: g.base };
    }
    const g2 = W[K];
    if (!g2) return null;
    try { W.removeEventListener('error', g2.on, true); W.removeEventListener('unhandledrejection', g2.on, true); } catch (e) { }
    delete W[K];
    return { base: g2.base, now: document.getElementsByTagName('*').length, errs: g2.errs };
}
async function mhtGuard(tabId) {
    if (!MHT_GUARD) return;
    try { await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtGuardInPage, args: ['start'] }); } catch (e) { }
}
// not awaited: looks at the page a little after everything was put back
async function mhtGuardAfter(tabId) {
    if (!MHT_GUARD) return;
    try {
        await new Promise(function (r) { setTimeout(r, 2500); });
        const r = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtGuardInPage, args: ['end'] });
        const x = r && r[0] && r[0].result;
        if (!x) return;
        console.log('SaveAsMHT: live page after the capture: elements ' + x.base + ' -> ' + x.now + (x.errs.length ? ', errors raised by the page: ' + JSON.stringify(x.errs) : ', no errors raised by the page'));
        if (MHT_AUTO_RELOAD && x.base > 300 && x.now < x.base * 0.3) {
            console.warn('SaveAsMHT: the page lost its content after the capture, reloading it');
            await chrome.tabs.reload(tabId);
        }
    } catch (e) { }
}
// In the saved .mht: the red button says ORIGINAL LINK (the live page says PROCESSING), links to web addresses open in a new tab
function mhtFixSavedLinks(mhtmlText) {
    if (!MHT_SOURCE_LINK_TEXT && !MHT_LINKS_NEW_TAB) return mhtmlText;
    try {
        const bm = mhtmlText.slice(0, 4096).match(/boundary="([^"]+)"/);
        if (!bm) return mhtmlText;
        const sep = '--' + bm[1];
        const chunks = mhtmlText.split(sep);
        let changed = 0;
        let links = 0;
        for (let i = 1; i < chunks.length; i++) {
            const c = chunks[i];
            if (c.slice(0, 2) === '--') break;
            const e = c.indexOf('\r\n\r\n');
            if (e < 0) continue;
            const raw = c.slice(0, e);
            const head = raw.replace(/\r\n[ \t]+/g, '');
            const typeM = head.match(/^Content-Type:[ \t]*([^;\r\n]*)/im);
            if (!typeM || typeM[1].trim().toLowerCase() !== 'text/html') continue;
            const encM = head.match(/^Content-Transfer-Encoding:[ \t]*(.*)$/im);
            const enc = encM ? encM[1].trim().toLowerCase() : '';
            const locM = head.match(/^Content-Location:[ \t]*(.*)$/im);
            const text = mhtDecodeText({ type: 'text/html', enc: enc, loc: locM ? locM[1].trim() : '', body: c.slice(e + 4) });
            let out = text;
            if (MHT_SOURCE_LINK_TEXT && out.indexOf('__save_as_mht_source_link__') >= 0) {
                out = out.replace(/(<a\b[^>]*\bid="__save_as_mht_source_link__"[^>]*>)\s*PROCESSING\s*(<\/a>)/i, '$1ORIGINAL LINK$2');
            }
            if (MHT_LINKS_NEW_TAB && /<a[\s>]/i.test(out)) {
                let res = '';
                let pos = 0;
                const re = /<a(?=[\s>])/gi;
                let m;
                while ((m = re.exec(out)) !== null) {
                    const end = mhtTagEnd(out, m.index);
                    if (end < 0) break;
                    const tag = out.slice(m.index, end + 1);
                    re.lastIndex = end + 1;
                    if (/\starget\s*=/i.test(tag) || /\sdownload[\s=>\/]/i.test(tag)) continue;
                    const hm = /\shref\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(tag);
                    const href = hm ? (hm[1] !== undefined ? hm[1] : hm[2]) : '';
                    if (!/^https?:\/\//i.test(href)) continue;
                    res += out.slice(pos, m.index) + '<a target="_blank"' + tag.slice(2);
                    pos = end + 1;
                    links++;
                }
                out = res + out.slice(pos);
            }
            if (out === text) continue;
            const b64 = (enc === 'quoted-printable' || enc === 'base64') ? btoa(out) : mhtUtf8ToB64(out);
            const newHead = /^Content-Transfer-Encoding:/im.test(raw)
                ? raw.replace(/^Content-Transfer-Encoding:.*$/im, 'Content-Transfer-Encoding: base64')
                : raw + '\r\nContent-Transfer-Encoding: base64';
            chunks[i] = newHead + '\r\n\r\n' + (b64.match(/.{1,76}/g) || []).join('\r\n') + '\r\n';
            changed++;
        }
        if (!changed) return mhtmlText;
        console.log('SaveAsMHT: saved links: ' + links + ' links open in a new tab');
        return chunks.join(sep);
    }
    catch (e) {
        console.warn('SaveAsMHT: fixing the links failed', e);
        return mhtmlText;
    }
}
// === END MhtChildFrames ===
// === MHT animation state (patch MhtAnimState) ===
// Why the animation of text and pictures was missing in the saved .mht: a saved page has no JavaScript. Everything that a site
// reveals / moves while the user scrolls (Framer Motion useScroll / whileInView, IntersectionObserver classes, AOS-like scripts,
// parallax, GSAP, ...) is written into the page as the state that it had at the moment of the capture: blocks that the user has not
// scrolled to stay transparent (opacity 0) or pushed away (translate), and nothing ever plays them again in the saved file.
// What this patch does (nothing is scrolled for real, the scroll bar and the screen do not move):
//  1) The worker finds out by itself how long the scroll extent is. Right before the capture the page is moved through the whole
//     extent virtually: window.scrollY / scrollTop report the virtual position and the page body is shifted by the same distance
//     (a Web Animation, it leaves nothing in the DOM), so scroll listeners, getBoundingClientRect and IntersectionObserver of the site
//     see exactly what they would see when the user scrolls there. The site itself reveals / moves its blocks.
//  2) For every element that the site changed on the way (style / class) the state that it had when it was in front of the user
//     (the most visible and the most central position) is remembered. Elements that the user sees right now are left as they are.
//  3) The page returns to the real position, the remembered states are written for the capture (and pinned against late changes
//     of the site), and the previous values are put back right after the capture (the cleanup runs before all other cleanups).
//  4) Responsive images (picture / srcset): Chrome keeps in the .mht only the candidate that it picked for this window, any other
//     window size or zoom showed an empty frame. The picked candidate is made the only one for the time of the capture.
//  5) Animations that are running now are finished (libraries commit their end values to the DOM when an animation ends).
// The pass is made only when the page has something that waits for the scroll position, it is covered by a picture of the screen.
// Not used for pages with a virtual viewport (patch MhtVirtualSpacers), for the hosts of MHT_ANIM_SKIP_HOSTS and for pages that do not scroll.
// Set MHT_ANIM_STATE / MHT_ANIM_IMAGES to false to switch a part off.
const MHT_ANIM_STATE = true;
const MHT_ANIM_IMAGES = true;
const MHT_ANIM_MAX_MS = 3e4;
const MHT_ANIM_FRAME_MS = 700;
const MHT_ANIM_QUIET_MS = 120;
const MHT_ANIM_MAX_FRAMES = 40;
const MHT_ANIM_SKIP_HOSTS = "(^|\\.)youtube\\.com$";
async function mhtAnimStateInPage(opts) {
  const KEY = "__saveAsMhtAnim";
  const W = window;
  const SVGNS = "http://www.w3.org/2000/svg";
  const sleep = function(ms) {
    return new Promise(function(r) {
      setTimeout(r, ms);
    });
  };
  const raf = function() {
    return new Promise(function(r) {
      let d = false;
      const f = function() {
        if (!d) {
          d = true;
          r();
        }
      };
      requestAnimationFrame(f);
      setTimeout(f, 120);
    });
  };
  try {
    if (W[KEY] && W[KEY].restore) W[KEY].restore();
  } catch (e) {
  }
  const rep = { mode: opts.mode, suspects: 0, extent: 0, frames: 0, tracked: 0, baked: 0, pictures: 0, finished: 0, ms: 0, skipped: "" };
  const t0 = Date.now();
  const skipTag = { SCRIPT: 1, STYLE: 1, LINK: 1, META: 1, TITLE: 1, BASE: 1, HEAD: 1, TEMPLATE: 1, NOSCRIPT: 1 };
  const ours = function(el) {
    return !!(el.id && el.id.indexOf("__save_as_mht") === 0) || el.hasAttribute("data-save-as-mht-injected") || el.hasAttribute("data-save-as-mht-sr");
  };
  const se = document.scrollingElement || document.documentElement;
  const sy0 = Math.round(W.scrollY || se.scrollTop || 0);
  const vh = W.innerHeight;
  const vw = W.innerWidth;
  const extentNow = function() {
    return Math.ceil(Math.max(se.scrollHeight || 0, document.documentElement.scrollHeight || 0, document.body ? document.body.scrollHeight : 0));
  };
  const hasContent = function(el) {
    if (/^(IMG|VIDEO|CANVAS|SVG|PICTURE)$/i.test(el.tagName)) return true;
    if (el.querySelector && el.querySelector("img,video,canvas,svg,picture")) return true;
    return !!(el.textContent || "").trim();
  };
  const findSuspects = function() {
    let n = 0;
    const els = document.body ? document.body.getElementsByTagName("*") : [];
    const lim = Math.min(els.length, 12e3);
    for (let i = 0; i < lim; i++) {
      const el = els[i];
      if (skipTag[el.tagName] || el.namespaceURI === SVGNS && el.tagName !== "svg" || ours(el)) continue;
      let sus = false;
      const st = el.getAttribute("style");
      if (st) {
        if (/(?:^|;)\s*opacity\s*:\s*(?:0(?:\.\d+)?|\.\d+)\s*(?:;|!|$)/i.test(st)) sus = true;
        else if (/(?:^|;)\s*transform\s*:[^;]*(?:translate|scale|rotate|matrix)/i.test(st)) sus = true;
      }
      if (!sus) {
        const cs = getComputedStyle(el);
        if (parseFloat(cs.opacity) < 0.05 && cs.display !== "none" && cs.visibility !== "hidden" && parseFloat(cs.transitionDuration) > 0) sus = true;
      }
      if (!sus) continue;
      const r = el.getBoundingClientRect();
      if (r.width * r.height < 64) continue;
      if (!(r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw)) continue;
      if (!hasContent(el)) continue;
      n++;
    }
    return n;
  };
  const looksVirtual = function() {
    if(document.querySelector("[data-plane-row]"))return true;if(document.querySelector("[data-virtualized],[data-virtual]"))return true;{const vq=document.querySelectorAll('[style*="min-height"]');for(let vqi=0;vqi<vq.length&&vqi<200;vqi++){const vqe=vq[vqi];if(!vqe.firstElementChild&&!(vqe.textContent||'').trim()&&vqe.getClientRects().length){const vqm=/(?:^|;)\s*min-height\s*:\s*([\d.]+)px/i.exec(vqe.getAttribute('style')||'');/* (patch MhtMotionRestore) an empty box that the page moves (sticky / transform / will-change) is a spacer of an animation, not the room of rows that are not mounted */if(vqm&&parseFloat(vqm[1])>=120&&!/(?:^|;)\s*(?:transform|will-change)\s*:/i.test(vqe.getAttribute('style')||'')&&getComputedStyle(vqe).position!=='sticky')return true;}}}
    const inl = function(el, prop) {
      const m = new RegExp("(?:^|;)\\s*" + prop + "\\s*:\\s*([\\d.]+)px", "i").exec(el.getAttribute("style") || "");
      return m ? parseFloat(m[1]) : 0;
    };
    const c1 = document.querySelectorAll('[style*="padding-top"],[style*="padding-bottom"]');
    for (let i = 0; i < c1.length && i < 400; i++) {
      if (Math.max(inl(c1[i], "padding-top"), inl(c1[i], "padding-bottom")) >= 300 && c1[i].childElementCount >= 1 && c1[i].getClientRects().length) return true;
    }
    const c2 = document.querySelectorAll('[style*="height"]');
    for (let i = 0; i < c2.length && i < 800; i++) {
      const el = c2[i];
      if (inl(el, "height") < 300 || !el.childElementCount || !el.getClientRects().length) continue;
      let abs = 0, n = 0;
      for (let c = el.firstElementChild; c; c = c.nextElementSibling) {
        n++;
        if (getComputedStyle(c).position === "absolute") abs++;
      }
      if (n >= 2 && abs === n && !mhtFreeLayout(el)) return true;
}
return false;
};
const mhtFreeLayout = function (el) {
    const kr = [];
    for (let c = el.firstElementChild; c && kr.length < 80; c = c.nextElementSibling) {
        const r = c.getBoundingClientRect();
        if (r.width * r.height > 0) kr.push(r);
    }
    for (let a = 0; a < kr.length; a++) {
        for (let b = a + 1; b < kr.length; b++) {
            const ix = Math.min(kr[a].right, kr[b].right) - Math.max(kr[a].left, kr[b].left);
            const iy = Math.min(kr[a].bottom, kr[b].bottom) - Math.max(kr[a].top, kr[b].top);
            if (ix > 4 && iy > 4) return true;
        }
    }
    if (kr.length < 3) return false;
    kr.sort(function (a, b) { return a.top - b.top || a.left - b.left; });
    const d0 = kr[1].top - kr[0].top;
    let tiled = 0, uni = 0;
    for (let i = 1; i < kr.length; i++) {
        if (Math.abs(kr[i].top - kr[i - 1].bottom) <= 2 || Math.abs(kr[i].top - kr[i - 1].top) <= 2) tiled++;
        const st = kr[i].top - kr[i - 1].top;
        if (st > 0 && Math.abs(st - d0) <= 2) uni++;
    }
    return !tiled && uni < 2;
};
const hasScrollAnim = function () {
    return document.querySelectorAll('[style*="animation-play-state"],[style*="offset-distance"]').length >= 3;
};
  const maxVNative = Math.max(0, extentNow() - vh);
  // MHT Readymag scroller bridge: в Readymag часть scroll-обработчиков
  // висит на .mag-pages-container, а не только на window/document.
  // Обычные страницы этот мост не затрагивает.
  const mhtRmScroller = document.querySelector("main.mag.viewer-type-vertical .mag-pages-container");
  const mhtRmMax = mhtRmScroller ? Math.max(0, mhtRmScroller.scrollHeight - mhtRmScroller.clientHeight) : 0;
  const mhtRmOverflow = mhtRmScroller ? getComputedStyle(mhtRmScroller).overflowY : "visible";
  const mhtRmCanScroll = !!(mhtRmMax > 0 && mhtRmOverflow !== "visible" && mhtRmOverflow !== "clip");
  rep.rmScroller = mhtRmScroller ? { max: Math.round(mhtRmMax), overflow: mhtRmOverflow } : null;

// ---- transform scroll (patch MhtTransformScroll): the page does not scroll by itself, a tall block is moved with a transform by the site's own script ----
const tfsTy = function (el) {
  const t = getComputedStyle(el).transform;
  if (!t || t === 'none') return 0;
  let m = /^matrix3d\((.+)\)$/.exec(t);
  if (m) return Number(m[1].split(',')[13]) || 0;
  m = /^matrix\((.+)\)$/.exec(t);
  if (m) return Number(m[1].split(',')[5]) || 0;
  return 0;
};
const tfsDetect = function () {
  if (!document.body) return null;
  const lock = function (e) { const o = getComputedStyle(e).overflowY; return o === 'hidden' || o === 'clip'; };
  const locked = lock(document.documentElement) || lock(document.body);
  let best = null, bh = 0, seen = 0;
  const q = [[document.body, 0]];
  while (q.length && seen < 4000) {
    const it = q.shift();
    if (it[1] >= 6) continue;
    for (let c = it[0].firstElementChild; c; c = c.nextElementSibling) {
      seen++;
      if (skipTag[c.tagName] || c.namespaceURI === SVGNS || ours(c)) continue;
      const cs = getComputedStyle(c);
      if (cs.display === 'none') continue;
      const r = c.getBoundingClientRect();
      if (r.height >= vh * 1.5 && r.width >= vw * 0.5 && (cs.transform !== 'none' || /transform/.test(cs.willChange)) && (locked || cs.position === 'fixed')) {
        if (r.height > bh + 2) { best = c; bh = r.height; }
      }
      q.push([c, it[1] + 1]);
    }
  }
  return best ? { el: best, h: bh } : null;
};
const tfsInfo = opts.tfs !== false && maxVNative < vh * 0.25 ? tfsDetect() : null;
const tfsCand = !!tfsInfo;
const tfsOff0 = tfsInfo ? Math.max(0, Math.round(-tfsTy(tfsInfo.el))) : 0;
let maxV0 = tfsInfo ? Math.max(0, Math.round(tfsInfo.h - vh)) : maxVNative;
rep.tfs = tfsInfo ? { h: Math.round(tfsInfo.h), off0: tfsOff0 } : null;
  rep.extent = maxV0 + vh;
  const blocked = function() {
    if (W.__saveAsMhtSpacers) return "virtual viewport is active";
    if (opts.skipHost && new RegExp(opts.skipHost, "i").test(location.hostname)) return "host is skipped";
    if (!document.body) return "no body";
    if (maxV0 < vh * 0.25) return "page does not scroll";
    if (maxV0 > vh * 150) return "page is too long";
    const cs = getComputedStyle(document.body);
    if (getComputedStyle(document.documentElement).overflowY !== "visible" && (cs.overflowY === "auto" || cs.overflowY === "scroll") && document.body.scrollHeight > document.body.clientHeight + 1 && se !== document.body) return "body is a scroll box";
    if (!tfsCand && looksVirtual() && !hasScrollAnim()) return "virtual list";
    return "";
  };
  if (opts.mode === "detect") {
    rep.skipped = blocked();
    if (!rep.skipped) rep.suspects = findSuspects();
    rep.need = !rep.skipped && (rep.suspects > 0 || !!opts.motion);
    rep.ms = Date.now() - t0;
    return rep;
  }
  const undo = [];
  const state = { done: false, timer: 0, restore: function() {
  } };
  state.restore = function() {
    if (state.done) return;
    state.done = true;
    clearTimeout(state.timer);
    for (let i = undo.length - 1; i >= 0; i--) {
      try {
        undo[i]();
      } catch (e) {
      }
    }
    try {
      if (W[KEY] === state) delete W[KEY];
    } catch (e) {
    }
  };
  state.timer = setTimeout(state.restore,30000);
  W[KEY] = state;
  const A_IMG = "data-save-as-mht-img";
  if (opts.images !== false) {
    const pin = function(img) {
      if (!img.currentSrc || !img.complete || !img.naturalWidth) return;
      const pic = img.parentElement && img.parentElement.tagName === "PICTURE" ? img.parentElement : null;
      const hasSet = !!img.getAttribute("srcset") || pic && pic.querySelector("source[srcset]");
      if (!hasSet) return;
      const cur = img.currentSrc;
      const desc = function(set) {
        const c = (set || "").split(",");
        for (let k = 0; k < c.length; k++) {
          const p = c[k].trim().split(/\s+/);
          if (!p[0]) continue;
          let abs = "";
          try {
            abs = new URL(p[0], document.baseURI).href;
          } catch (e) {
            abs = p[0];
          }
          if (abs === cur) return p.slice(1).join(" ");
        }
        return null;
      };
      const rec = [];
      const keep = function(el) {
        rec.push([el, el.getAttribute("srcset"), el.getAttribute("media")]);
      };
      let chosen = null;
      if (pic) {
        const srcs = pic.querySelectorAll("source");
        for (let k = 0; k < srcs.length; k++) {
          if (chosen === null && srcs[k].getAttribute("srcset") && desc(srcs[k].getAttribute("srcset")) !== null) chosen = srcs[k];
        }
        for (let k = 0; k < srcs.length; k++) {
          keep(srcs[k]);
          if (srcs[k] === chosen) {
            srcs[k].setAttribute("srcset", cur + " " + desc(srcs[k].getAttribute("srcset")));
            srcs[k].removeAttribute("media");
          } else {
            srcs[k].removeAttribute("srcset");
          }
        }
      }
      if (img.getAttribute("srcset")) {
        keep(img);
        const d = desc(img.getAttribute("srcset"));
        if (chosen) img.removeAttribute("srcset");
        else if (d !== null) img.setAttribute("srcset", cur + " " + d);
        else img.removeAttribute("srcset");
      }
      if (!rec.length) return;
      rep.pictures++;
      undo.push(function() {
        rec.forEach(function(x) {
          if (x[1] === null) x[0].removeAttribute("srcset");
          else x[0].setAttribute("srcset", x[1]);
          if (x[2] === null) x[0].removeAttribute("media");
          else x[0].setAttribute("media", x[2]);
        });
      });
    };
    const imgs = document.getElementsByTagName("img");
    for (let i = 0; i < imgs.length && i < 3e3; i++) {
      try {
        pin(imgs[i]);
      } catch (e) {
      }
    }
  }
  let geoAnim = null;
  const finishAnims = function() {
    let n = 0;
    try {
      document.getAnimations().forEach(function(a) {
        if (a === geoAnim) return;
        try {
          const t = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : null;
          if (t && t.endTime === Infinity) return;
          if (a.playState === "running") {
            a.finish();
            n++;
          }
        } catch (e) {
        }
      });
    } catch (e) {
    }
    return n;
  };
  rep.finished += finishAnims();
  if (opts.mode === "light") {
    rep.ms = Date.now() - t0;
    return rep;
  }
  rep.skipped = blocked();
  if (rep.skipped) {
    rep.ms = Date.now() - t0;
    return rep;
  }
let tfsx = null;
if (tfsCand) {
  // The page is moved by the site's own script: its input (wheel) is replayed, the position is read back from the transform of the block.
  // The frame clock of the page is run faster for the time of the pass (the smoothing of such scripts is made of frames), the cover picture hides all of it.
  const tfsStart = async function (el, off0) {
    const nraf = W.requestAnimationFrame.bind(W);
    const ncaf = W.cancelAnimationFrame.bind(W);
    const frame = function () { return new Promise(function (r) { let d = false; const f = function () { if (!d) { d = true; r(); } }; nraf(f); setTimeout(f, 120); }); };
    const off = function () { return -tfsTy(el); };
    const queue = new Map();
    let nid = 9e6, pumping = false, on = false;
    const pump = function () {
      pumping = false;
      if (!on) return;
      // several frames of the page per timer tick: the frame clock of the page runs many times faster than the screen
      for (let round = 0; round < 4 && queue.size && on; round++) {
        const batch = Array.from(queue.values());
        queue.clear();
        const now = performance.now();
        for (let i = 0; i < batch.length; i++) { try { batch[i](now); } catch (e) { } }
      }
      if (queue.size && on && !pumping) { pumping = true; setTimeout(pump, 0); }
    };
    const accelOn = function () {
      if (on) return;
      on = true;
      W.requestAnimationFrame = function (cb) { const k = ++nid; queue.set(k, cb); if (!pumping) { pumping = true; setTimeout(pump, 0); } return k; };
      W.cancelAnimationFrame = function (k) { if (!queue.delete(k)) ncaf(k); };
    };
    const accelOff = function () {
      if (!on) return;
      on = false;
      W.requestAnimationFrame = nraf;
      W.cancelAnimationFrame = ncaf;
      const rest = Array.from(queue.values());
      queue.clear();
      rest.forEach(function (cb) { nraf(cb); });
    };
    const still = async function (maxMs) {
      const t1 = Date.now();
      let last = off(), n = 0;
      while (Date.now() - t1 < maxMs) {
        await frame();
        const o = off();
        if (Math.abs(o - last) < 0.05) { if (++n >= 5) break; } else n = 0;
        last = o;
      }
      return off();
    };
    const send = function (kind, d) {
      const t = document.elementFromPoint(vw / 2, vh / 2) || document.body;
      const init = { deltaX: 0, deltaY: d, deltaZ: 0, deltaMode: 0, bubbles: true, cancelable: true, clientX: vw / 2, clientY: vh / 2, view: W };
      if (kind === 'A') { init.wheelDeltaX = 0; init.wheelDeltaY = -Math.round(d); }
      t.dispatchEvent(new WheelEvent('wheel', init));
    };
    accelOn();
    let kind = '', sign = 1, gain = 1;
    const tries = [['A', 1], ['A', -1], ['B', 1], ['B', -1]];
    for (let i = 0; i < tries.length && !kind; i++) {
      const b = off();
      send(tries[i][0], tries[i][1] * 150);
      const a = await still(3000);
      if (a - b > 5) { kind = tries[i][0]; sign = tries[i][1]; gain = (a - b) / 150; }
    }
    if (!kind) { accelOff(); return null; }
    send(kind, sign * 1e6);
    const mx = Math.round(await still(8000));
    if (mx < 40) { accelOff(); return null; }
    const goto = async function (v) {
      accelOn();
      v = Math.round(v);
      if (v <= 0) { send(kind, -sign * 1e6); return await still(6000); }
      if (v >= mx) { send(kind, sign * 1e6); return await still(6000); }
      for (let it = 0; it < 8; it++) {
        const cur = off();
        const err = v - cur;
        if (Math.abs(err) <= 1.2) break;
        const d = err / gain;
        send(kind, sign * d);
        const a = await still(6000);
        const mv = a - cur;
        if (Math.abs(d) > 20 && Math.abs(mv) > 2) { const g = mv / d; if (g > 0.05 && g < 20) gain = g; }
        else if (Math.abs(mv) < 0.5) break;
      }
      return off();
    };
    return {
      el: el, maxV: mx, variant: kind + (sign < 0 ? '-' : '+'), goto: goto,
      // back to the start position and a calm page (the pages' own transitions of the probe run out) before the recorder starts to count mutations
      park: async function () { await goto(off0); accelOff(); await new Promise(function (r) { setTimeout(r, 1600); }); },
      back: async function () { const r = await goto(off0); accelOff(); return r; },
      stop: function () { accelOff(); }
    };
  };
  try { tfsx = await tfsStart(tfsInfo.el, tfsOff0); } catch (e) { rep.tfsError = String((e && e.message) || e); tfsx = null; }
  if (!tfsx) { rep.skipped = 'transform scroll does not react'; rep.ms = Date.now() - t0; return rep; }
  maxV0 = tfsx.maxV;
  rep.extent = maxV0 + vh;
  rep.tfs.maxV = tfsx.maxV;
  rep.tfs.variant = tfsx.variant;
  try { await tfsx.park(); } catch (e) { }
  // such scripts end their own time-based tweens after the move: wait longer for the page to be calm before a frame is taken (the wait ends as soon as nothing changes any more)
  opts.frameMs = Math.max(opts.frameMs, 1200);
  undo.push(function () { try { tfsx.stop(); } catch (e) { } });
  if (maxV0 > vh * 150) { try { await tfsx.back(); } catch (e) { } rep.skipped = 'page is too long'; rep.ms = Date.now() - t0; return rep; }
  W.__saveAsMhtTfs = { el: tfsInfo.el, maxV: tfsx.maxV, sy0: tfsOff0 };
}
  const seen0 = /* @__PURE__ */ new WeakSet();
  {
    const els = document.body.getElementsByTagName("*");
    for (let i = 0; i < els.length && i < 2e4; i++) {
      const r = els[i].getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw) seen0.add(els[i]);
    }
    seen0.add(document.body);
    seen0.add(document.documentElement);
  }
  let curV = sy0;
  const override = function(obj, name, getter) {
    if (!obj) return;
    let own = null;
    try {
      own = Object.getOwnPropertyDescriptor(obj, name) || null;
    } catch (e) {
    }
    try {
      Object.defineProperty(obj, name, { configurable: true, enumerable: own ? own.enumerable : false, get: getter });
      undo.push(function() {
        try {
          if (own) Object.defineProperty(obj, name, own);
          else delete obj[name];
        } catch (e) {
        }
      });
    } catch (e) {
    }
  };
  const spoofOn = function() {
    override(W, "scrollY", function() {
      return curV;
    });
    override(W, "pageYOffset", function() {
      return curV;
    });
    override(se, "scrollTop", function() {
      return curV;
    });
    if (se !== document.documentElement) override(document.documentElement, "scrollTop", function() {
      return curV;
    });
    if (W.visualViewport) override(W.visualViewport, "pageTop", function() {
      return curV;
    });
    // Читаемая для Readymag виртуальная позиция основного scroll-контейнера.
    // Она синхронизирована с координатой существующего общего scroll-sweep.
    if (mhtRmScroller && mhtRmCanScroll) override(mhtRmScroller, "scrollTop", function() {
      return Math.max(0, Math.min(mhtRmMax, curV * mhtRmMax / Math.max(1, maxV0)));
    });

  };
  const spoofOff = function() {
    for (let i = undo.length - 1; i >= 0; i--) {
      if (undo[i].isSpoof) {
        try {
          undo[i]();
        } catch (e) {
        }
        undo.splice(i, 1);
      }
    }
  };
  const nBefore = undo.length; if (!tfsx) spoofOn();
  for (let i = nBefore; i < undo.length; i++) undo[i].isSpoof = true;
  const moveTo = function(v) {
    curV = v;
    try {
      if (geoAnim) geoAnim.cancel();
    } catch (e) {
    }
    const T = "translateY(" + (sy0 - v) + "px)";
    try {
      geoAnim = document.body.animate([{ transform: T }, { transform: T }], { duration: 1, fill: "forwards" });
      geoAnim.finish();
    } catch (e) {
      geoAnim = null;
    }
  };
  const geoOff = function() {
    try {
      if (geoAnim) geoAnim.cancel();
    } catch (e) {
    }
    geoAnim = null;
  };
  undo.push(geoOff);
  const fire = function() {
    try {
      document.dispatchEvent(new Event("scroll", { bubbles: true }));
    } catch (e) {
    }
    try {
      if (W.visualViewport) W.visualViewport.dispatchEvent(new Event("scroll"));
    } catch (e) {
    }
    // У контейнера свой scroll listener; событие от document до него не всплывает.
    try {
      if (mhtRmScroller) mhtRmScroller.dispatchEvent(new Event("scroll"));
    } catch (e) {
    }

  };
  const hist = /* @__PURE__ */ new Map();
  let pending = [];
  let lastMut = Date.now();
  const mo = new MutationObserver(function(list) {
    pending = pending.concat(list);
    // transform scroll pages: scripts that write the same class / style every frame are not a change, the page is calm
    if (!(W.__saveAsMhtMo && W.__saveAsMhtMo.mute && W.__saveAsMhtMo.mute(list)) && (!tfsx || list.some(function (m) { return m.type !== 'attributes' || m.oldValue !== m.target.getAttribute(m.attributeName); }))) lastMut = Date.now();
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "class"], attributeOldValue: true, subtree: true });
  undo.push(function() {
    try {
      mo.disconnect();
    } catch (e) {
    }
  });
  const scores = /* @__PURE__ */ new Map();
  const stickyBox = /* @__PURE__ */ new WeakMap();
  const boxOf = function(el) {
    if (stickyBox.has(el)) return stickyBox.get(el);
    let box = null;
    for (let p = el, k = 0; p && p !== document.body && k < 10; p = p.parentElement, k++) {
      if (getComputedStyle(p).position === "sticky") {
        box = p.parentElement;
        break;
      }
    }
    stickyBox.set(el, box);
    return box;
  };
  const frameIdx = { n: -1 };
  const takePending = function() {
    const recs = pending;
    pending = [];
    const changed = /* @__PURE__ */ new Set();
    recs.forEach(function(m) {
      const el = m.target;
      if (!el || el.nodeType !== 1 || ours(el) || skipTag[el.tagName]) return;
      let h = hist.get(el);
      if (!h) {
        h = { base: { style: null, class: null, set: {} }, list: [] };
        hist.set(el, h);
      }
      if (!h.base.set[m.attributeName]) {
        h.base.set[m.attributeName] = 1;
        h.base[m.attributeName] = m.oldValue;
      }
      changed.add(el);
    });
    changed.forEach(function(el) {
      hist.get(el).list.push({ f: frameIdx.n, style: el.getAttribute("style"), cls: el.getAttribute("class") });
    });
  };
  const scoreFrame = function() {
    const opc = /* @__PURE__ */ new Map();
    const eff = function(el) {
      if (!el || el === document.documentElement) return 1;
      if (opc.has(el)) return opc.get(el);
      const cs = getComputedStyle(el);
      let o = parseFloat(cs.opacity);
      if (!isFinite(o)) o = 1;
      if (cs.display === "none" || cs.visibility === "hidden") o = 0;
      const v = o * eff(el.parentElement);
      opc.set(el, v);
      return v;
    };
    hist.forEach(function(h, el) {
      if (!el.isConnected || seen0.has(el)) return;
      const r = el.getBoundingClientRect();
      let s = 0, d = 1;
      if (r.width > 0 && r.height > 0) {
        const box = boxOf(el);
        const ox = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
        let oy;
        let cy = r.top + r.height / 2;
        if (box) {
          const b = box.getBoundingClientRect();
          oy = b.bottom > 0 && b.top < vh ? Math.min(r.height, vh) : 0;
          cy = b.top + b.height / 2;
        } else {
          oy = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
        }
        const denom = Math.min(r.width, vw) * Math.min(r.height, vh);
        s = denom > 0 ? ox * oy / denom : 0;
        s *= eff(el);
        d = Math.abs(cy - vh / 2) / vh;
      }
      let m = scores.get(el);
      if (!m) {
        m = {};
        scores.set(el, m);
      }
      m[frameIdx.n] = { s, d };
    });
  };
  const settle = async function(maxMs) {
    await raf();
    await raf();
    const t1 = Date.now();
    while (Date.now() - t1 < maxMs) {
      finishAnims();
      if (Date.now() - lastMut >= opts.quietMs) break;
      await sleep(40);
    }
    await raf();
  };
  const maxV = maxV0;
  const nFrames = Math.max(2, Math.min(opts.maxFrames, Math.ceil(maxV / Math.max(120, vh * 0.5)) + 1));
  const positions = [];
  for (let i = 0; i < nFrames; i++) positions.push(Math.round(maxV * i / (nFrames - 1)));
  const layoutH = function() {
    return Math.max(document.body.offsetHeight || 0, document.documentElement.offsetHeight || 0);
  };
  const layoutH0 = layoutH();
  const grew = function() {
    return layoutH() > layoutH0 + Math.max(300, vh * 0.5);
  };
  try {
    if (W.__saveAsMhtMo && W.__saveAsMhtMo.begin) await W.__saveAsMhtMo.begin({ sy0: tfsx ? tfsOff0 : sy0, vh: vh, vw: vw, maxV: maxV, seen0: seen0, t0: t0, maxMs: tfsx ? Math.min(opts.maxMs, Math.round(positions.length * 800) + 9000) : opts.maxMs, suspects: opts.suspects || 0, tfsEl: tfsx ? tfsx.el : null, geoOn: function () { return !!geoAnim; }, goto: async function (v) { if (tfsx) { await tfsx.goto(v); } else { moveTo(v); } fire(); await settle(opts.frameMs); if (W.__saveAsMhtMo && W.__saveAsMhtMo.settle) await W.__saveAsMhtMo.settle(); pending = []; } }); for (let i = 0; i < positions.length && Date.now() - t0 < opts.maxMs; i++) {
      frameIdx.n = i;
if (!tfsx && W.__saveAsMhtTrg) await W.__saveAsMhtTrg.sweep(i > 0 ? positions[i - 1] : positions[0], positions[i], vh, function (v) { moveTo(v); fire(); }, raf);
      if (tfsx) { await tfsx.goto(positions[i]); } else { moveTo(positions[i]); } fire();
      await settle(opts.frameMs); if (W.__saveAsMhtMo && W.__saveAsMhtMo.settle) await W.__saveAsMhtMo.settle(); takePending();
      scoreFrame();
      rep.frames++; if (W.__saveAsMhtMo && W.__saveAsMhtMo.frame && W.__saveAsMhtMo.frame(i, positions[i]) === false) break;
      if (grew()) {
        rep.stoppedGrowing = true;
        break;
      }
    } if (W.__saveAsMhtMo && W.__saveAsMhtMo.refine) await W.__saveAsMhtMo.refine(); if (W.__saveAsMhtMo.refine2) await W.__saveAsMhtMo.refine2();
  } catch (e) {
    rep.error = String(e && e.message || e);
  }
  if (tfsx) { try { await tfsx.back(); } catch (e) { } } geoOff(); spoofOff(); fire();
  try {
    W.dispatchEvent(new Event("resize"));
  } catch (e) {
  }
  frameIdx.n = 9999;
  await settle(opts.frameMs);
  pending = [];
  try {
    mo.disconnect();
  } catch (e) {
  }
  try { if (W.__saveAsMhtMo && W.__saveAsMhtMo.end) W.__saveAsMhtMo.end(); } catch (e) { } const plan = [];
  hist.forEach(function(h, el) {
    if (!el.isConnected || seen0.has(el)) return;
    const m = scores.get(el);
    if (!m) return;
    let best = -1, bf = null;
    Object.keys(m).forEach(function(k) {
      const q = m[k].s - 0.02 * m[k].d;
      if (m[k].s > 0.01 && q > best) {
        best = q;
        bf = Number(k);
      }
    });
    if (bf === null) return;
    let st = { style: h.base.style, cls: h.base.class };
    if (!h.base.set.style) st.style = el.getAttribute("style");
    if (!h.base.set.class) st.cls = el.getAttribute("class");
    for (let k = 0; k < h.list.length; k++) {
      if (h.list[k].f <= bf) st = { style: h.list[k].style, cls: h.list[k].cls };
    }
    plan.push({ el, style: st.style, cls: st.cls });
  });
  rep.tracked = hist.size;
  const setAttr = function(el, name, val) {
    if (val === null || val === void 0) {
      if (el.hasAttribute(name)) el.removeAttribute(name);
    } else if (el.getAttribute(name) !== val) el.setAttribute(name, val);
  };
  const pins = /* @__PURE__ */ new Map();
  plan.forEach(function(p) {
    const cs = p.el.getAttribute("style"), cc = p.el.getAttribute("class");
    if (cs === p.style && cc === p.cls) return;
    pins.set(p.el, { style: p.style, cls: p.cls, pStyle: cs, pCls: cc });
    setAttr(p.el, "style", p.style);
    setAttr(p.el, "class", p.cls);
  });
  rep.baked = pins.size;
  if (pins.size) {
    const keepEls = Array.from(pins.keys());
    const po = new MutationObserver(function(list) {
      for (let i = 0; i < list.length; i++) {
        const el = list[i].target, p = pins.get(el);
        if (!p) continue;
        const nm = list[i].attributeName;
        const cur = el.getAttribute(nm);
        const want = nm === "style" ? p.style : p.cls;
        if (cur === want) continue;
        if (nm === "style") p.pStyle = cur;
        else p.pCls = cur;
        setAttr(el, nm, want);
      }
    });
    keepEls.forEach(function(el) {
      po.observe(el, { attributes: true, attributeFilter: ["style", "class"] });
    });
    undo.push(function() {
      try {
        po.disconnect();
      } catch (e) {
      }
      pins.forEach(function(p, el) {
        if (!el.isConnected) return;
        setAttr(el, "style", p.pStyle);
        setAttr(el, "class", p.pCls);
      });
    });
    await raf();
  }
  rep.ms = Date.now() - t0;
  return rep;
}
function mhtAnimStateCleanupInPage() {
  const s = window["__saveAsMhtAnim"];
  if (s && s.restore) s.restore();
  try {
    document.dispatchEvent(new Event("scroll", { bubbles: true }));
  } catch (e) {
  }
}
async function mhtAnimState(tabId) {
  if (!MHT_ANIM_STATE && !MHT_ANIM_IMAGES) return;
  let overlayOn = false;
  try {
    const base = { maxMs: MHT_ANIM_MAX_MS + (MHT_VIEW_TRIGGER ? MHT_TRIG_FINE_MS : 0), frameMs: MHT_ANIM_FRAME_MS, quietMs: MHT_ANIM_QUIET_MS, maxFrames: MHT_ANIM_MAX_FRAMES, skipHost: MHT_ANIM_SKIP_HOSTS, images: MHT_ANIM_IMAGES, motion: MHT_MOTION && MHT_MOTION_SCROLL, tfs: MHT_TRANSFORM_SCROLL };
    const run = function(mode) {
      return chrome.scripting.executeScript({ target: { tabId }, world: "MAIN", func: mhtAnimStateInPage, args: [Object.assign({}, base, { mode })] });
    };
    let need = false;
    if (MHT_ANIM_STATE) {
      const d = await run("detect");
      const det = d && d[0] && d[0].result;
      need = !!(det && det.need); if (det && det.skipped) console.log('SaveAsMHT: animation state: scroll pass not run (' + det.skipped + ')'); base.suspects = (det && det.suspects) || 0;
      if (need && await mhtWinRowsListed(tabId)) { need = false; console.log('SaveAsMHT: animation state: scroll sweep skipped, the page is a list that the window rows pass walks'); }
    }
    if (!need) {
      const l = await run("light");
      const lr = l && l[0] && l[0].result;
      if (lr && (lr.pictures || lr.finished)) console.log("SaveAsMHT: animation state (light):", JSON.stringify(lr));
      return;
    }
    let shot = "";
    try {
      const tab = await chrome.tabs.get(tabId);
      shot = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "jpeg", quality: 70 });
    } catch (e) {
      shot = "";
    }
    if (shot) {
      try {
        const o = await chrome.scripting.executeScript({ target: { tabId }, func: mhtShotOverlayInPage, args: [shot, true] });
        overlayOn = !!(o && o[0] && o[0].result);
      } catch (e) {
        overlayOn = false;
      }
    }
    const r = await run("run");
    const res = r && r[0] && r[0].result;
    if (res) console.log("SaveAsMHT: animation state:", JSON.stringify(res));
  } catch (e) {
    console.warn("SaveAsMHT: animation state failed", e);
  } finally {
    if (overlayOn) {
      try {
        await chrome.scripting.executeScript({ target: { tabId }, func: mhtShotOverlayInPage, args: ["", false] });
      } catch (e) {
      }
    }
  }
}
async function mhtAnimStateCleanup(tabId) {
  if (!MHT_ANIM_STATE && !MHT_ANIM_IMAGES) return;
  try {
    await chrome.scripting.executeScript({ target: { tabId }, world: "MAIN", func: mhtAnimStateCleanupInPage });
  } catch (e) {
  }
}
// === END MhtAnimState ===
// === MHT motion (patch MhtMotion) ===
// A saved .mht has no scripts, so everything the site's JavaScript did with the page in reaction to
// scrolling or time (parallax, text and images that fade / slide in, sticky sections that move text
// sideways, headers that change colour, animations made with element.animate()) stays frozen in one
// frame. The worker watches what the page does while the existing scroll sweep (MhtAnimState) walks
// over the whole scroll extent WITHOUT really scrolling, notes how every element looks at every
// scroll position and writes it back into the page as plain CSS scroll-driven animations
// (animation-timeline: scroll(root)), which a browser plays without any script. Animations made with
// the Web Animations API are written as @keyframes with the same timing and the same phase.
// Nothing is changed for good: the helper style and the data-save-as-mht-mo attributes are removed
// right after the capture. Set MHT_MOTION to false to switch the whole feature off.
const MHT_MOTION = true;
const MHT_MOTION_TIME = true;
const MHT_MOTION_SCROLL = true;
const MHT_MOTION_MAX_EL = 1500;
const MHT_MOTION_MAX_CSS = 700000;
// The sweep stops early when nothing at all reacted to the first N screens and the page has no hidden elements (0 = never stop early)
const MHT_MOTION_IDLE_VH = 4;
// Runs inside the page (MAIN world, the same world as the scroll sweep)
function mhtMotionInitInPage(opts) {
  const W = window;
  const KEY = "__saveAsMhtMo";
  try {
    if (W[KEY] && W[KEY].clear) W[KEY].clear();
  } catch (e) {
  }
  const ATTR = "data-save-as-mht-mo";
  const skipTag = { SCRIPT: 1, STYLE: 1, LINK: 1, META: 1, TITLE: 1, BASE: 1, HEAD: 1, TEMPLATE: 1, NOSCRIPT: 1 };
  const ours = function(el) {
    return !!(el.id && el.id.indexOf("__save_as_mht") === 0) || el.hasAttribute("data-save-as-mht-injected") || el.hasAttribute("data-save-as-mht-sr");
  };
  const sleep = function(ms) {
    return new Promise(function(r) {
      setTimeout(r, ms);
    });
  };
  const kebab = function(s) {
    return s.replace(/[A-Z]/g, function(m) {
      return "-" + m.toLowerCase();
    });
  };
  const splitTop = function(s) {
    const out = [];
    let depth = 0, cur = "";
    for (let i = 0; i < s.length; i++) {
      const ch = s.charAt(i);
      if (ch === "(") depth++;
      else if (ch === ")") depth--;
      if (ch === "," && depth === 0) {
        out.push(cur.trim());
        cur = "";
      } else cur += ch;
    }
    if (cur.trim() || out.length) out.push(cur.trim());
    return out;
  };
  const fmt = function(n) {
    return String(Math.round(n * 1e3) / 1e3);
  };
  const T1 = ["opacity", "transform", "translate", "rotate", "scale", "filter", "clip-path", "visibility", "background-color", "color", "box-shadow", "offset-distance", "offset-rotate", "z-index", "display"];
  const INL = /^(--[\w-]+|opacity|transform|translate|rotate|scale|filter|backdrop-filter|clip-path|clip|visibility|color|background-color|background-position(-x|-y)?|background-size|box-shadow|text-shadow|border-(top-|right-|bottom-|left-)?color|outline-color|fill|stroke|stroke-dasharray|stroke-dashoffset|stroke-width|stroke-opacity|fill-opacity|width|height|min-width|min-height|max-width|max-height|top|left|right|bottom|inset|margin(-top|-right|-bottom|-left)?|padding(-top|-right|-bottom|-left)?|object-position|mask-position|mask-size|-webkit-mask-position|-webkit-mask-size|border-radius|flex-basis|gap)$/;
  const rep = { waapi: 0, tracks: 0, reveals: 0, continuous: 0, cands: 0, noisy: 0, refine: 0, ms: 0, skippedCss: 0 };
  const regs = /* @__PURE__ */ new Map();
  const keyframes = /* @__PURE__ */ new Map();
  const rawRules = /* @__PURE__ */ new Map();
  let kfN = 0;
  const kfName = function(body) {
    let n = keyframes.get(body);
    if (!n) {
      n = "__mht_k" + ++kfN;
      keyframes.set(body, n);
    }
    return n;
  };
  const addAnim = function(el, spec) {
    let l = regs.get(el);
    if (!l) {
      l = [];
      regs.set(el, l);
    }
    l.push(spec);
  };
  const addRaw = function(el, decl) {
    rawRules.set(el, (rawRules.get(el) || "") + decl);
  };
  const api = { rep, stats: rep };
  const undo = [];
  let timer = 0;
  api.clear = function() {
    clearTimeout(timer);
    for (let i = undo.length - 1; i >= 0; i--) {
      try {
        undo[i]();
      } catch (e) {
      }
    }
    undo.length = 0;
    try {
      document.querySelectorAll("[" + ATTR + "]").forEach(function(el) {
        el.removeAttribute(ATTR);
      });
      document.querySelectorAll("style[data-save-as-mht-motion]").forEach(function(el) {
        el.remove();
      });
    } catch (e) {
    }
    try {
      if (W[KEY] === api) delete W[KEY];
    } catch (e) {
    }
  };
  timer = setTimeout(api.clear, 12e4);
  W[KEY] = api;
  api.collectTime = function() {
    let list = [];
    try {
      list = document.getAnimations();
    } catch (e) {
    }
    for (let li = 0; li < list.length; li++) {
      const a = list[li];
      try {
        if (typeof CSSAnimation !== "undefined" && a instanceof CSSAnimation) continue;
        if (typeof CSSTransition !== "undefined" && a instanceof CSSTransition) continue;
        const ef = a.effect;
        if (!ef || typeof ef.getKeyframes !== "function") continue;
        const el = ef.target;
        if (!el || ef.pseudoElement || !el.isConnected || ours(el) || skipTag[el.tagName]) continue;
        if (a.playState === "idle") continue;
        const kfs = ef.getKeyframes();
        if (!kfs.length) continue;
        const tm = ef.getTiming();
        const ct = ef.getComputedTiming();
        const body = kfs.map(function(kf) {
          const decl = [];
          Object.keys(kf).forEach(function(k) {
            if (k === "offset" || k === "computedOffset" || k === "easing" || k === "composite") return;
            const v = kf[k];
            if (v === null || v === void 0 || v === "") return;
            const prop = k === "cssFloat" ? "float" : k === "cssOffset" ? "offset" : kebab(k);
            decl.push(prop + ":" + v);
          });
          if (kf.easing && kf.easing !== "linear") decl.push("animation-timing-function:" + kf.easing);
          const off = typeof kf.computedOffset === "number" ? kf.computedOffset : 0;
          return fmt(off * 100) + "%{" + decl.join(";") + "}";
        }).join("");
        const spec = {
          name: kfName(body),
          dur: "1000ms",
          tim: tm.easing && tm.easing !== "linear" && kfs.length === 2 ? tm.easing : "linear",
          del: "0ms",
          it: tm.iterations === Infinity ? "infinite" : String(tm.iterations),
          dir: tm.direction || "normal",
          fill: tm.fill && tm.fill !== "auto" ? tm.fill : "none",
          st: a.playState === "paused" ? "paused" : "running",
          tl: "auto",
          rs: "normal",
          re: "normal"
        };
        const tl = a.timeline;
        const isDoc = !tl || typeof DocumentTimeline !== "undefined" && tl instanceof DocumentTimeline;
        if (isDoc) {
          let rate = a.playbackRate;
          if (!rate) rate = 1;
          if (rate < 0) continue;
          let d = Number(ct.duration);
          if (!isFinite(d) || d <= 0) d = 1;
          const cur = a.currentTime === null || a.currentTime === void 0 ? 0 : Number(a.currentTime);
          spec.dur = fmt(d / rate) + "ms";
          spec.del = fmt((Number(tm.delay) - cur) / rate) + "ms";
        } else if (typeof ScrollTimeline !== "undefined" && tl instanceof ScrollTimeline) {
          spec.dur = "auto";
          spec.del = "0ms";
          if (typeof ViewTimeline !== "undefined" && tl instanceof ViewTimeline) {
            const sub = tl.subject;
            if (!sub || !sub.isConnected) continue;
            const nm = "--mht-vt" + ++kfN;
            addRaw(sub, "view-timeline-name:" + nm + ";view-timeline-axis:" + (tl.axis || "block") + ";");
            spec.tl = nm;
          } else {
            const src = tl.source;
            if (!(src === document.scrollingElement || src === document.documentElement)) continue;
            spec.tl = "scroll(root " + (tl.axis || "block") + ")";
          }
          try {
            const rs = a.rangeStart, re = a.rangeEnd;
            const str = function(v) {
              if (!v) return "normal";
              if (typeof v === "string") return v;
              if (v.rangeName) return v.rangeName + " " + String(v.offset);
              return String(v);
            };
            spec.rs = str(rs);
            spec.re = str(re);
          } catch (e) {
          }
        } else continue;
        addAnim(el, spec);
        rep.waapi++;
      } catch (e) {
      }
    }
  };
  const rec = { on: false, ctx: null, pre: /* @__PURE__ */ new Map(), cand: /* @__PURE__ */ new Map(), noisy: /* @__PURE__ */ new Set(), mc: /* @__PURE__ */ new Map(), obs: null, pos: [], posX: [], fixedCache: /* @__PURE__ */ new Map(), scratch: null };
  const readT1 = function(el, cs) {
    const c = new Array(T1.length), e = new Array(T1.length);
    const st = el.style;
    for (let i = 0; i < T1.length; i++) {
      let v = cs.getPropertyValue(T1[i]); if (T1[i] === 'transform' && el === document.body && rec.ctx && rec.ctx.geoOn && rec.ctx.geoOn()) v = rec.bodyT0 || 'none';
      c[i] = v;
      const iv = st ? st.getPropertyValue(T1[i]) : "";
      e[i] = iv || v;
    }
    return { c, e };
  };
  const CXN = ["width", "height", "min-width", "min-height", "max-width", "max-height", "top", "left", "right", "bottom", "margin-top", "margin-right", "margin-bottom", "margin-left", "padding-top", "padding-right", "padding-bottom", "padding-left", "background-position", "background-size", "object-position", "border-radius", "flex-basis", "gap", "text-shadow", "fill", "stroke", "stroke-width", "stroke-dasharray", "stroke-dashoffset", "backdrop-filter"];
const readCx = function (cs) {
    const o = {};
    for (let i = 0; i < CXN.length; i++) o[CXN[i]] = cs.getPropertyValue(CXN[i]);
    return o;
};
const xv = function (s, n) {
    return s.x[n] || s.cx && s.cx[n] || "";
};
const readInline = function(el) {
    const x = {};
    const st = el.style;
    if (!st) return x;
    for (let i = 0; i < st.length; i++) {
      const n = st[i];
      if (T1.indexOf(n) >= 0 || !INL.test(n)) continue;
      x[n] = st.getPropertyValue(n);
    }
    return x;
  };
  const parseOld = function(text) {
    const x = {};
    if (!text) return x;
    if (!rec.scratch) rec.scratch = document.createElement("div");
    rec.scratch.setAttribute("style", text);
    const st = rec.scratch.style;
    for (let i = 0; i < st.length; i++) {
      const n = st[i];
      if (T1.indexOf(n) >= 0 || !INL.test(n)) continue;
      x[n] = st.getPropertyValue(n);
    }
    return x;
  };
  const admit = function(el, why) {
    if (rec.cand.has(el)) return rec.cand.get(el);
    if (rec.cand.size >= opts.maxEl) return null;
    if (!el || el.nodeType !== 1 || skipTag[el.tagName] || ours(el)) return null;
    if (el.namespaceURI === "http://www.w3.org/2000/svg" && el.tagName !== "svg" && !el.style) return null;
    const c = { el, why, old: null, oldSeen: false, s: [] };
    rec.cand.set(el, c);
    return c;
  };
  const sample = function(c, p) {
    const el = c.el;
    const cs = getComputedStyle(el);
    const t = readT1(el, cs);
    c.s.push({ p, c: t.c, e: t.e, x: readInline(el), cx: readCx(cs), disp: cs.display });
  };
  api.mute = function(list) {
    if (!rec.on) return false;
    for (let i = 0; i < list.length; i++) {
      const t = list[i].target;
      if (!t || !rec.noisy.has(t)) return false;
    }
    return list.length > 0;
  };
  api.begin = async function(ctx) {
    if (!opts.scroll) return;
    const t0 = Date.now();
    rec.ctx = ctx; try { rec.bodyT0 = getComputedStyle(document.body).getPropertyValue('transform'); } catch (e) { rec.bodyT0 = 'none'; } if (ctx.tfsEl) { rec.tfsEl = ctx.tfsEl; rec.noisy.add(ctx.tfsEl); }
    const els = document.body ? document.body.getElementsByTagName("*") : [];
    const lim = Math.min(els.length, 15e3);
    let pre = 0, tierB = 0;
    for (let i = 0; i < lim; i++) {
      const el = els[i];
      if (skipTag[el.tagName] || ours(el)) continue;
      if (!el.style) continue;
      const cs = getComputedStyle(el);
      const t = readT1(el, cs);
      t.cx = readCx(cs); rec.pre.set(el, t);
      const o = parseFloat(t.c[0]);
      const inlineMotion = !!(el.style.opacity || el.style.transform || el.style.translate || el.style.scale || el.style.rotate);
      const wc = cs.willChange || "";
      let tierA = o < 0.999 || t.c[7] !== "visible" || inlineMotion && t.c[1] !== "none" || /transform|opacity/.test(wc) || !!el.style.getPropertyValue("offset-distance") || cs.animationName !== "none" && /paused/.test(cs.animationPlayState) || (/transform|opacity|all/.test(cs.transitionProperty || "") && parseFloat(cs.transitionDuration) > 0);
      if (tierA && pre < 700) {
        pre++;
        admit(el, "pre");
      } else if (t.c[1] !== "none" && tierB < 200) {
        tierB++;
        admit(el, "pre");
      }
    }
    rec.obs = new MutationObserver(function(list) {
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        const el = m.target;
        const an = m.attributeName || "";
        if (!el || el.nodeType !== 1 || an.indexOf("data-save-as-mht") === 0) continue;
        if (skipTag[el.tagName] || ours(el)) continue;
        rec.mc.set(el, (rec.mc.get(el) || 0) + 1); rec.lastMutT = Date.now();
        if (!rec.lastMutF) rec.lastMutF = new Map();
        rec.lastMutF.set(el, rep.frames || 0);
        if (!rec.noisy.has(el)) rec.mutSeen = true;
        const c = admit(el, "mut");
        if (c && an === "style" && !c.oldSeen) {
          c.oldSeen = true;
          c.old = m.oldValue;
        }
        if (c && an === "class" && el !== document.body && el !== document.documentElement) {
          const ds = el.getElementsByTagName("*");
          for (let k = 0; k < ds.length && k < 40; k++) admit(ds[k], "desc");
        }
      }
    });
    rec.obs.observe(document.documentElement, { attributes: true, subtree: true, attributeOldValue: true });
    rec.on = true;
    undo.push(function() {
      try {
        rec.obs && rec.obs.disconnect();
      } catch (e) {
      }
      rec.on = false;
    });
    try {
      document.getAnimations().forEach(function(a) {
        const ef = a.effect;
        const el = ef && ef.target;
        if (!el) return;
        const tl = a.timeline;
        if (tl && typeof ScrollTimeline !== "undefined" && tl instanceof ScrollTimeline) return;
        const t = ef.getComputedTiming ? ef.getComputedTiming() : null;
        if (t && t.endTime === Infinity && a.playState === "running") {
          rec.noisy.add(el);
          rep.noisy++;
        }
      });
    } catch (e) {
    }
    await sleep(140);
    /* (patch MhtUniversalMotion4) no mutation-count noisy marking: finite entry+scroll elements
       (hero carousel) mutate during init and were wrongly excluded. Infinite loops are still
       excluded via infinite animations above and via recent-mutation check in api.end. */
    rec.mc.clear();
    rec.mutSeen = false;
    rep.begin = Date.now() - t0;
  };
  api.frame = function(i, pos) {
    if (!rec.on) return true;
    if (i < 0) {
      if (rec.posX.indexOf(pos) < 0) rec.posX.push(pos);
    } else if (rec.pos.indexOf(pos) < 0) rec.pos.push(pos);
    rec.cand.forEach(function(c) {
      if ((rec.noisy.has(c.el) || (W.__saveAsMhtVs && W.__saveAsMhtVs.slot && W.__saveAsMhtVs.slot(c.el))) || !c.el.isConnected) return;
      try {
        sample(c, pos);
      } catch (e) {
      }
    });
    rep.frames = (rep.frames || 0) + 1;
    if (i >= 3 && opts.idleVh > 0 && !rec.ctx.suspects && !rec.mutSeen && pos >= Math.min(rec.ctx.maxV, opts.idleVh * rec.ctx.vh)) {
      rep.idleStop = true;
      return false;
    }
    return true;
  };
  api.settle = async function() {
    if (!rec.on) return;
    rep.settleWaits = (rep.settleWaits || 0) + 1;
    /* (patch MhtUniversalMotion2) minimal settle: two rAFs so the last style write and IO callbacks render.
       No mutation/transition waits: for stateful JS motion (lerp with feedback) long waits let the loop
       settle into binary attractors; sampling mid-lerp and smoothing afterwards is more faithful. */
    try {
      await Promise.race([new Promise(function(r) { requestAnimationFrame(function() { requestAnimationFrame(r); }); }), sleep(150)]);
    } catch (e) {}
  };
  const fixedLike = function(el) {
    if (rec.fixedCache.has(el)) return rec.fixedCache.get(el);
    let r = false;
    for (let p = el, k = 0; p && p !== document.documentElement && p !== rec.tfsEl && k < 40; p = p.parentElement, k++) {
      const pos = getComputedStyle(p).position;
      if (pos === "fixed" || pos === "sticky") {
        r = true;
        break;
      }
    }
    rec.fixedCache.set(el, r);
    return r;
  };
  const buildSeq = function(c, withExtra) {
    const ctx = rec.ctx;
    const byPos = /* @__PURE__ */ new Map();
    c.s.forEach(function(s) {
      byPos.set(s.p, s);
    });
    const pre = rec.pre.get(c.el);
    const oldX = parseOld(c.old);
    const preS = pre ? { p: ctx.sy0, c: pre.c, e: pre.e, x: oldX, cx: pre.cx, disp: "" } : null;
    const first = c.s.length ? c.s[0] : null;
    const allPos = rec.pos.slice();
    if (withExtra) rec.posX.forEach(function(p) {
      if (allPos.indexOf(p) < 0) allPos.push(p);
    });
    if (allPos.indexOf(ctx.sy0) < 0) allPos.push(ctx.sy0);
    allPos.sort(function(a, b) {
      return a - b;
    });
    const seq = [];
    let started = false;
    for (let i = 0; i < allPos.length; i++) {
      const p = allPos[i];
      let s = byPos.get(p);
      if (s) started = true;
      else if (!started || !first) s = preS ? { p, c: preS.c, e: preS.e, x: preS.x, cx: preS.cx, disp: "" } : null;
      else {
        s = null;
      }
      if (!s) continue;
      seq.push(s);
    }
    return seq;
  };
  const cleanSeq = function(seq) {
    /* (patch MhtUniversalMotion2) median smoothing: JS-driven samples carry lerp noise (mid-transition values).
       Median-of-3 over numeric tokens removes single-sample noise while keeping steps and smooth curves.
       Two passes. Windows with mismatched token counts (e.g. translateX vs none) are left untouched. */
    if (!seq || seq.length < 3) return seq;
    const out = seq.map(function(s) {
      return { p: s.p, c: s.c.slice(), e: s.e.slice(), x: Object.assign({}, s.x), cx: s.cx, disp: s.disp };
    });
    const numRe = /-?\d+\.?\d*(?:e-?\d+)?/gi;
    const med3 = function(a, b, c) { return a <= b ? (b <= c ? b : (a <= c ? c : a)) : (a <= c ? a : (b <= c ? c : b)); };
    const smoothStrings = function(vals) {
      const parsed = vals.map(function(v) { const m = v.match(numRe); return m ? m.map(Number) : null; });
      let cur = parsed.map(function(a) { return a ? a.slice() : null; });
      for (let pass = 0; pass < 2; pass++) {
        const nxt = cur.map(function(a) { return a ? a.slice() : null; });
        for (let i = 1; i < cur.length - 1; i++) {
          if (!cur[i - 1] || !cur[i] || !cur[i + 1]) continue;
          if (cur[i - 1].length !== cur[i].length || cur[i].length !== cur[i + 1].length) continue;
          for (let k = 0; k < cur[i].length; k++) nxt[i][k] = med3(cur[i - 1][k], cur[i][k], cur[i + 1][k]);
        }
        cur = nxt;
      }
      return vals.map(function(v, i) {
        if (!cur[i] || !parsed[i] || cur[i].length !== parsed[i].length) return v;
        let idx = 0;
        return v.replace(numRe, function() { return String(cur[i][idx++]); });
      });
    };
    for (let j = 0; j < T1.length; j++) {
      const smC = smoothStrings(out.map(function(s) { return s.c[j]; }));
      const smE = smoothStrings(out.map(function(s) { return s.e[j]; }));
      for (let i = 0; i < out.length; i++) { out[i].c[j] = smC[i]; out[i].e[j] = smE[i]; }
    }
    const names = {};
    out.forEach(function(s) { Object.keys(s.x).forEach(function(n) { names[n] = 1; }); });
    Object.keys(names).forEach(function(n) {
      const sm = smoothStrings(out.map(function(s) { return xv(s, n); }));
      for (let i = 0; i < out.length; i++) out[i].x[n] = sm[i];
    });
    return out;
  };
  const varying = function(seq) {
    const props = [];
    for (let j = 0; j < T1.length; j++) {
      let diff = false;
      for (let i = 1; i < seq.length; i++) {
        if (seq[i].c[j] !== seq[0].c[j]) {
          diff = true;
          break;
        }
      }
      if (diff) props.push({ k: "t", j, name: T1[j] });
    }
    const names = {};
    seq.forEach(function(s) {
      Object.keys(s.x).forEach(function(n) {
        names[n] = 1;
      });
    });
    Object.keys(names).forEach(function(n) {
      let diff = false;
      for (let i = 1; i < seq.length; i++) {
        if (xv(seq[i], n) !== xv(seq[0], n)) {
          diff = true;
          break;
        }
      }
      if (diff) props.push({ k: "x", name: n });
    });
    return props;
  };
  const stateKey = function(s, props) {
    let k = "";
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      k += (p.k === "t" ? s.c[p.j] : xv(s, p.name)) + "\u0001";
    }
    return k;
  };
  const stepInterval = function(c) {
    if (!c.el.isConnected) return null;
    if (!rec.ctx.seen0.has(c.el) && !fixedLike(c.el)) return null;
    const seq = buildSeq(c, true);
    if (seq.length < 2) return null;
    const props = varying(seq);
    if (!props.length) return null;
    const keys = seq.map(function(s) {
      return stateKey(s, props);
    });
    let tr = 0, a = 0, b = 0;
    for (let i = 1; i < keys.length; i++) {
      if (keys[i] !== keys[i - 1]) {
        tr++;
        a = seq[i - 1].p;
        b = seq[i].p;
      }
    }
    if (tr !== 1) return null;
    return { a, b };
  };
  api.refine = async function() {
    if (!rec.on || !rec.ctx || !rec.ctx.goto) return;
    const ctx = rec.ctx;
    for (let round = 0; round < 8; round++) {
      if (Date.now() - ctx.t0 > ctx.maxMs * 0.8) break;
      const groups = /* @__PURE__ */ new Map();
      rec.cand.forEach(function(c) {
        if ((rec.noisy.has(c.el) || (W.__saveAsMhtVs && W.__saveAsMhtVs.slot && W.__saveAsMhtVs.slot(c.el)))) return;
        let iv = null;
        try {
          iv = stepInterval(c);
        } catch (e) {
        }
        if (iv && iv.b - iv.a > 6) {
          const k = iv.a + "|" + iv.b;
          groups.set(k, (groups.get(k) || 0) + 1);
        }
      });
      let best = null, bn = 0;
      groups.forEach(function(n, k) {
        if (n > bn) {
          bn = n;
          best = k;
        }
      });
      if (!best) break;
      const ab = best.split("|").map(Number);
      const mid = Math.round((ab[0] + ab[1]) / 2);
      if (rec.pos.indexOf(mid) >= 0 || rec.posX.indexOf(mid) >= 0) break;
      await ctx.goto(mid);
      api.frame(-1, mid);
      rep.refine++;
    }
  };
  api.refine2 = async function () {
    if (!rec.on || !rec.ctx || !rec.ctx.goto) return;
    const ctx = rec.ctx;
    const step = Math.max(90, Math.round(ctx.vh * 0.12));
    const endBy = ctx.t0 + ctx.maxMs * 0.95;
    let extra = 0;
    for (let round = 0; round < 7 && extra < 60; round++) {
        if (Date.now() > endBy) break;
        const w = new Map();
        rec.cand.forEach(function (c) {
            if ((rec.noisy.has(c.el) || (W.__saveAsMhtVs && W.__saveAsMhtVs.slot && W.__saveAsMhtVs.slot(c.el))) || !c.el.isConnected || !c.s.length) return;
            if (!ctx.seen0.has(c.el) && !fixedLike(c.el)) return;
            let seq, props;
            try {
                seq = buildSeq(c, true);
                if (seq.length < 2) return;
                props = varying(seq);
            } catch (e) {
                return;
            }
            if (!props.length) return;
            let prev = stateKey(seq[0], props);
            for (let i = 1; i < seq.length; i++) {
                const k = stateKey(seq[i], props);
                if (k !== prev && seq[i].p - seq[i - 1].p > step) {
                    const key = seq[i - 1].p + "|" + seq[i].p;
                    w.set(key, (w.get(key) || 0) + 1);
                }
                prev = k;
            }
        });
        if (!w.size) break;
        const list = Array.from(w.entries()).sort(function (a, b) {
            return b[1] - a[1];
        }).slice(0, 30);
        let did = 0;
        for (let q = 0; q < list.length; q++) {
            if (Date.now() > endBy || extra >= 60) break;
            const ab = list[q][0].split("|").map(Number);
            const mid = Math.round((ab[0] + ab[1]) / 2);
            if (rec.pos.indexOf(mid) >= 0 || rec.posX.indexOf(mid) >= 0) continue;
            await ctx.goto(mid);
            api.frame(-1, mid);
            extra++;
            did++;
        }
        if (!did) break;
    }
    if (extra) rec.adaptive = true;
    rep.adaptive = extra;
};
api.end = function() {
    if (!rec.on) return;
    const ctx = rec.ctx;
    const t0 = Date.now();
    try {
      rec.obs && rec.obs.disconnect();
    } catch (e) {
    }
    rec.on = false;
    const vh = ctx.vh;
    const maxV = Math.max(1, ctx.maxV, rec.pos.length ? Math.max.apply(null, rec.pos) : 0);
    const loopFor = function(f) {
      rec.cand.forEach(function(c) {
        if ((rec.noisy.has(c.el) || (W.__saveAsMhtVs && W.__saveAsMhtVs.slot && W.__saveAsMhtVs.slot(c.el))) || !c.el.isConnected || !c.s.length) return;
        f(c);
      });
    };
    loopFor(function(c) {
      const recentTextMotion = !!(rec.lastMutF && rec.lastMutF.has(c.el) && rep.frames - rec.lastMutF.get(c.el) <= 2);
      if (recentTextMotion) {
        const text = (c.el.textContent || '').replace(/\s+/g, ' ').trim();
        if (!text || text.length > 1200) return;
        const words = text.match(/\S+/g) || [];
        let repeatedTextMotion = false;
        for (let n = 1; n <= (words.length >> 1); n++) {
          let same = true;
          for (let j = n; j < words.length; j++) {
            if (words[j] !== words[j - n]) { same = false; break; }
          }
          if (same) { repeatedTextMotion = true; break; }
        }
        if (repeatedTextMotion) return;
      }
      let seq, props;
      const trOf = function(q) {
        const pr = varying(q);
        let n = 0;
        for (let i = 1; i < q.length; i++) {
          if (stateKey(q[i], pr) !== stateKey(q[i - 1], pr)) n++;
        }
        return n;
      };
      try {
        seq = buildSeq(c, false);
        if (seq.length < 2) return;
        /* (patch MhtUniversalMotion2) refine positions are sampled out of order; for stateful JS motion
           (lerp, feedback) out-of-order samples pollute the sequence. Use them only for single-transition
           (reveal) elements where the step is history-independent; continuous motion keeps main order only. */
        if (trOf(seq) === 1 && rec.posX.length && (ctx.seen0.has(c.el) || fixedLike(c.el))) {
          const s2 = buildSeq(c, true);
          if (s2.length >= 2 && trOf(s2) === 1) seq = s2;
        }
        seq = cleanSeq(seq);
        props = varying(seq);
      } catch (e) {
        return;
      }
      if (!props.length) return;
      const el = c.el;
      if (seq.every(function(s) {
        return s.disp === "none";
      })) return;
      const key = function(s) {
        return stateKey(s, props);
      };
      const keys = seq.map(key);
      let tr = 0, ia = 0, ib = 0;
      for (let i = 1; i < keys.length; i++) {
        if (keys[i] !== keys[i - 1]) {
          tr++;
          ia = seq[i - 1].p;
          ib = seq[i].p;
        }
      }
      const decl = function(s) {
        let d = "";
        props.forEach(function(p) {
          if (p.k === "t") d += p.name + ":" + (s.e[p.j] || "initial") + ";";
          else d += p.name + ":" + (xv(s, p.name) || "unset") + ";";
        });
        return d;
      };
      let spec = null;
      const reveal = tr === 1 && !ctx.seen0.has(el) && !fixedLike(el);
      if (reveal) {
        let T = NaN;
        try {
          const r = el.getBoundingClientRect();
          if (r.width > 0 || r.height > 0) T = r.top + ctx.sy0;
        } catch (e) {
        }
        let sa = ia;
        if (isFinite(T)) sa = Math.max(ia, Math.min(ib, T - 0.95 * vh));
        const len = Math.max(60, Math.round(0.15 * vh));
        const sb = sa + len;
        const from = decl(seq[0]), to = decl(seq[seq.length - 1]);
        if (from === to) return;
const tt = W.__saveAsMhtTrg ? W.__saveAsMhtTrg.transitions(el, props, seq[0], seq[seq.length - 1]) : null;
if (tt) {
  tt.forEach(function (g) {
    let n = keyframes.get(g.body);
    if (!n) { n = '__mht_tt' + ++kfN; keyframes.set(g.body, n); }
    addAnim(el, { name: n, dur: g.dur, tim: g.tim, del: g.del, it: '1', dir: 'normal', fill: 'both', st: 'paused', tl: 'auto', rs: 'normal', re: 'normal' });
  });
  rep.reveals++;
  rep.tracks++;
  return;
}
        spec = {
          name: kfName("0%{" + from + "}100%{" + to + "}"),
          dur: "auto",
          tim: "linear",
          del: "0ms",
          it: "1",
          dir: "normal",
          fill: "both",
          st: "running",
          tl: "scroll(root block)",
          rs: Math.round(sa) + "px",
          re: Math.round(sb) + "px"
        };
        rep.reveals++;
      } else {
        const frames = [];
        for (let i = 0; i < seq.length; i++) {
          if (i > 0 && i < seq.length - 1 && keys[i] === keys[i - 1] && keys[i] === keys[i + 1]) continue;
          frames.push({ p: seq[i].p, d: decl(seq[i]) });
        }
        if (frames.length < 2) return;
        /* (patch MhtUniversalMotion3) local range with spread fade: lo = last position with the initial value,
           hi = first position with the final value. For narrow steps (IO tab switches, hi-lo of a few px)
           the change interval is widened to min 130px AND keyframe offsets are remapped so the original
           boundaries map to 0%/100% - otherwise the fade stays concentrated over a few px (instant jump).
           Oscillating animations (initial == final) keep the full range. */
        let lo = frames[0].p, hi = frames[frames.length - 1].p;
        for (let i = frames.length - 1; i >= 0; i--) { if (frames[i].d === frames[0].d) { lo = frames[i].p; break; } }
        for (let i = 0; i < frames.length; i++) { if (frames[i].d === frames[frames.length - 1].d) { hi = frames[i].p; break; } }
        let rs = 0, re = maxV;
        const oLo = lo, oHi = hi;
        let useLocal = false;
        if (hi > lo && hi - lo < maxV * 0.9) {
          useLocal = true;
          if (hi - lo < 130) { lo = Math.max(0, lo - 65); hi = Math.min(maxV, hi + 65); }
          rs = lo; re = hi;
        }
        const span = Math.max(1, re - rs);
        const oSpan = Math.max(1, oHi - oLo);
        const inRange = frames.filter(function(f) { return f.p >= rs && f.p <= re; });
        if (inRange.length < 2) { inRange.length = 0; inRange.push({ p: rs, d: frames[0].d }); inRange.push({ p: re, d: frames[frames.length - 1].d }); }
        if (inRange[0].p > rs) inRange.unshift({ p: rs, d: frames[0].d });
        if (inRange[inRange.length - 1].p < re) inRange.push({ p: re, d: frames[frames.length - 1].d });
        let body = "";
        inRange.forEach(function(f) {
          const tt = useLocal ? (f.p - oLo) / oSpan : (f.p - rs) / span;
          body += fmt(Math.min(100, Math.max(0, tt * 100))) + "%{" + f.d + "}";
        });
        spec = {
          name: kfName(body),
          dur: "auto",
          tim: "linear",
          del: "0ms",
          it: "1",
          dir: "normal",
          fill: "both",
          st: "running",
          tl: "scroll(root block)",
          rs: Math.round(rs) + "px",
          re: Math.round(re) + "px"
        };rep.continuous++;
      }
      addAnim(el, spec);
      rep.tracks++;
    });
    rep.cands = rec.cand.size;
    rep.endMs = Date.now() - t0;
  };
  api.flush = function() {
    const out = [];
    const used = /* @__PURE__ */ new Set();
    let id = 0, size = 0;
    const targets = /* @__PURE__ */ new Set();
    regs.forEach(function(l, el) {
      targets.add(el);
    });
    rawRules.forEach(function(l, el) {
      targets.add(el);
    });
    targets.forEach(function(el) {
      if (!el.isConnected) return;
      const list = regs.get(el) || [];
      id++;
      el.setAttribute(ATTR, String(id));
      let rule = "[" + ATTR + '="' + id + '"]{' + (rawRules.get(el) || "");
      if (list.length) {
        const cols = { name: [], dur: [], tim: [], del: [], it: [], dir: [], fill: [], st: [], tl: [], rs: [], re: [] };
        try {
          const cs = getComputedStyle(el);
          const nm = cs.animationName;
          if (nm && nm !== "none") {
            const names = splitTop(nm);
            const cyc = function(v, d) {
              const a = splitTop(v || "");
              return a.length && a[0] ? a : [d];
            };
            const L = {
              dur: cyc(cs.animationDuration, "0s"),
              tim: cyc(cs.animationTimingFunction, "ease"),
              del: cyc(cs.animationDelay, "0s"),
              it: cyc(cs.animationIterationCount, "1"),
              dir: cyc(cs.animationDirection, "normal"),
              fill: cyc(cs.animationFillMode, "none"),
              st: cyc(cs.animationPlayState, "running"),
              tl: cyc(cs.animationTimeline, "auto"),
              rs: cyc(cs.animationRangeStart, "normal"),
              re: cyc(cs.animationRangeEnd, "normal")
            };
            for (let i = 0; i < names.length; i++) {
              cols.name.push(names[i]);
              Object.keys(L).forEach(function(k) {
                cols[k].push(L[k][i % L[k].length]);
              });
            }
          }
        } catch (e) {
        }
        list.forEach(function(sp) {
          used.add(sp.name);
          Object.keys(cols).forEach(function(k) {
            cols[k].push(sp[k === "name" ? "name" : k]);
          });
        });
        const P = [["name", "animation-name"], ["dur", "animation-duration"], ["tim", "animation-timing-function"], ["del", "animation-delay"], ["it", "animation-iteration-count"], ["dir", "animation-direction"], ["fill", "animation-fill-mode"], ["st", "animation-play-state"], ["tl", "animation-timeline"], ["rs", "animation-range-start"], ["re", "animation-range-end"]];
        P.forEach(function(p) {
          rule += p[1] + ":" + cols[p[0]].join(",") + " !important;";
        });
      }
      rule += "}";
      size += rule.length;
      if (size > opts.maxCss) {
        rep.skippedCss++;
        el.removeAttribute(ATTR);
        return;
      }
      out.push(rule);
    });
    let css = "";
    keyframes.forEach(function(name, body) {
      if (used.has(name)) css += "@keyframes " + name + "{" + body + "}\n";
    });
    css += out.join("\n");
    rep.targets = id;
    rep.cssBytes = css.length;
    return { css, rep };
  };
  if (opts.time) api.collectTime();
  return rep;
}
function mhtMotionFlushInPage() {
  const a = window["__saveAsMhtMo"];
  if (!a || !a.flush) return null;
  return a.flush();
}
function mhtMotionInjectInPage(css) {
  document.querySelectorAll("style[data-save-as-mht-motion]").forEach(function(el) {
    el.remove();
  });
  if (!css) return false;
  const st = document.createElement("style");
  st.setAttribute("data-save-as-mht-injected", "1");
  st.setAttribute("data-save-as-mht-motion", "1");
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);
  return true;
}
function mhtMotionClearInPage() {
  const a = window["__saveAsMhtMo"];
  if (a && a.clear) a.clear();
  document.querySelectorAll("[data-save-as-mht-mo]").forEach(function(el) {
    el.removeAttribute("data-save-as-mht-mo");
  });
}
async function mhtMotionTime(tabId) {
  if (!MHT_MOTION) return;
  try {
    const r = await chrome.scripting.executeScript({ target: { tabId }, world: "MAIN", func: mhtMotionInitInPage, args: [{ scroll: MHT_MOTION_SCROLL, time: MHT_MOTION_TIME, maxEl: MHT_MOTION_MAX_EL, maxCss: MHT_MOTION_MAX_CSS, idleVh: MHT_MOTION_IDLE_VH }] });
    const res = r && r[0] && r[0].result;
    if (res && res.waapi) console.log("SaveAsMHT: motion (Web Animations):", JSON.stringify(res));
  } catch (e) {
    console.warn("SaveAsMHT: motion init failed", e);
  }
}
async function mhtMotionApply(tabId) {
  if (!MHT_MOTION) return;
  try {
    const r = await chrome.scripting.executeScript({ target: { tabId }, world: "MAIN", func: mhtMotionFlushInPage });
    const res = r && r[0] && r[0].result;
    if (!res) return;
    console.log("SaveAsMHT: motion:", JSON.stringify(res.rep));
    if (res.css) await chrome.scripting.executeScript({ target: { tabId }, func: mhtMotionInjectInPage, args: [res.css] });
  } catch (e) {
    console.warn("SaveAsMHT: motion apply failed", e);
  }
}
async function mhtMotionCleanup(tabId) {
  if (!MHT_MOTION) return;
  try {
    await chrome.scripting.executeScript({ target: { tabId }, world: "MAIN", func: mhtMotionClearInPage });
  } catch (e) {
  }
}
// === END MhtMotion ===

// === MHT transform scroll (patch MhtTransformScroll) ===
// Some sites do not scroll the page at all: the body is locked (overflow: hidden) and a tall block is moved with a transform by the site's own script
// (smooth / virtual scrolling made of wheel events). A saved .mht has no scripts, so such a page could not be scrolled and none of its scroll animations
// could play. The scroll pass (MhtAnimState) replays the wheel input of the page through the whole extent of that block, the motion recorder (MhtMotion)
// writes what every element does on the way as scroll-driven CSS, and here, only for the time of the capture, the block is turned into an ordinary
// part of the page (no transform, no lock) so the saved page scrolls with its own scroll bar and the recorded animations play on it.
// Nothing stays changed: the helper style and the data-save-as-mht-tfs* attributes are removed right after the capture.
// Set MHT_TRANSFORM_SCROLL to false to switch the whole feature off.
const MHT_TRANSFORM_SCROLL = true;
// Runs inside the page (MAIN world: the block was found by the pass that runs in the same world)
function mhtPrimaryScrollFlowInPage() {
  const W = window;
  const de = document.documentElement;
  const body = document.body;
  if (!de || !body) return null;
  const se = document.scrollingElement || de;
  const vh = Math.max(1, W.innerHeight || de.clientHeight || 0);
  if (se.scrollHeight > se.clientHeight + Math.max(48, vh * 0.08)) return null;

  const regions = document.querySelectorAll('[scroll-region]');
  if (regions.length !== 1) return null;
  const el = regions[0];
  const cs = W.getComputedStyle(el);
  const rect = el.getBoundingClientRect();
  const viewportWidth = W.innerWidth || de.clientWidth || 0;
  if (cs.overflowY !== 'auto' && cs.overflowY !== 'scroll') return null;
  if (el.scrollHeight - el.clientHeight < Math.max(120, vh * 0.15)) return null;
  if (el.clientHeight < vh * 0.55 || el.clientWidth < viewportWidth * 0.75) return null;
  if (rect.top > vh * 0.35 || rect.bottom < vh * 0.65) return null;

  for (let p = el; p && p !== body && p !== de; p = p.parentElement) {
    if (W.getComputedStyle(p).position === 'fixed') return null;
  }

  const wraps = [];
  for (let p = el.parentElement; p && p !== body && p !== de; p = p.parentElement) {
    if (wraps.length >= 30) return null;
    wraps.push(p);
  }

  const H = Math.ceil(Math.max(vh, el.scrollHeight, se.scrollHeight || 0, body.scrollHeight || 0));
  const css =
    'html[data-save-as-mht-tfsroot]{overflow-y:auto!important;height:auto!important}\n' +
    'body[data-save-as-mht-tfsroot]{overflow:visible!important;height:auto!important;min-height:' + H + 'px!important;position:relative!important}\n' +
    '[data-save-as-mht-tfsflowwrap]{height:auto!important;max-height:none!important;overflow:visible!important}\n' +
    '[data-save-as-mht-tfsflow]{height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important}\n';

  el.setAttribute('data-save-as-mht-tfsflow', '1');
  wraps.forEach(function (p) { p.setAttribute('data-save-as-mht-tfsflowwrap', '1'); });
  de.setAttribute('data-save-as-mht-tfsroot', '1');
  body.setAttribute('data-save-as-mht-tfsroot', '1');

  const style = document.createElement('style');
  style.setAttribute('data-save-as-mht-injected', '1');
  style.setAttribute('data-save-as-mht-tfsstyle', '1');
  style.textContent = css;
  (document.head || de).appendChild(style);

  W.__saveAsMhtTfs = { el: el, applied: true, nativeFlow: true, style: style };
  return { primaryScrollRegion: true, wrappers: wraps.length, height: H, scrollHeight: el.scrollHeight };
}

function mhtTfsApplyInPage() {
  const W = window;
  const st = W.__saveAsMhtTfs;
  if (st && st.applied) return null;
  if (!st || !st.el || !st.el.isConnected) return mhtPrimaryScrollFlowInPage();
  const el = st.el, de = document.documentElement, body = document.body;
  if (!body) return null;
  const wraps = [];
  for (let p = el.parentElement; p && p !== body && p !== de; p = p.parentElement) wraps.push(p);
  const H = Math.ceil(st.maxV + W.innerHeight);
  const css =
    'html[data-save-as-mht-tfsroot]{overflow-y:auto!important;height:auto!important}\n' +
    'body[data-save-as-mht-tfsroot]{overflow:visible!important;height:auto!important;min-height:' + H + 'px!important;position:relative!important}\n' +
    '[data-save-as-mht-tfswrap]{position:static!important;transform:none!important;overflow:visible!important;height:auto!important;max-height:none!important;clip-path:none!important}\n' +
    '[data-save-as-mht-tfs]{position:absolute!important;top:0!important;left:0!important;transform:none!important;translate:none!important}\n';
  el.setAttribute('data-save-as-mht-tfs', '1');
  wraps.forEach(function (p) { p.setAttribute('data-save-as-mht-tfswrap', '1'); });
  de.setAttribute('data-save-as-mht-tfsroot', '1');
  body.setAttribute('data-save-as-mht-tfsroot', '1');
  const s = document.createElement('style');
  s.setAttribute('data-save-as-mht-injected', '1');
  s.setAttribute('data-save-as-mht-tfsstyle', '1');
  s.textContent = css;
  (document.head || de).appendChild(s);
  st.applied = true;
  st.style = s;
  if (st.sy0 > 0) { try { W.scrollTo(0, st.sy0); } catch (e) { } }
  return { wraps: wraps.length, height: H, sy0: st.sy0 };
}
// Runs inside the page (MAIN world): puts everything that mhtTfsApplyInPage changed back
function mhtTfsCleanupInPage() {
  const W = window;
  const st = W.__saveAsMhtTfs;
  try {
    document.querySelectorAll('style[data-save-as-mht-tfsstyle]').forEach(function (e) { e.remove(); });
    document.querySelectorAll('[data-save-as-mht-tfs],[data-save-as-mht-tfswrap],[data-save-as-mht-tfsroot],[data-save-as-mht-tfsflow],[data-save-as-mht-tfsflowwrap]').forEach(function (e) {
      e.removeAttribute('data-save-as-mht-tfs');
      e.removeAttribute('data-save-as-mht-tfswrap');
      e.removeAttribute('data-save-as-mht-tfsroot');
      e.removeAttribute('data-save-as-mht-tfsflow');
      e.removeAttribute('data-save-as-mht-tfsflowwrap');
    });
  } catch (e) { }
  try { if (st && st.applied) W.scrollTo(0, 0); } catch (e) { }
  try { delete W.__saveAsMhtTfs; } catch (e) { W.__saveAsMhtTfs = null; }
}
async function mhtTfsApply(tabId) {
  if (!MHT_TRANSFORM_SCROLL) return;
  try {
    const r = await chrome.scripting.executeScript({ target: { tabId: tabId }, world: 'MAIN', func: mhtTfsApplyInPage });
    const res = r && r[0] && r[0].result;
    if (res) console.log('SaveAsMHT: transform scroll made native for the capture:', JSON.stringify(res));
  } catch (e) {
    console.warn('SaveAsMHT: transform scroll apply failed', e);
  }
}
async function mhtTfsCleanup(tabId) {
  if (!MHT_TRANSFORM_SCROLL) return;
  try {
    await chrome.scripting.executeScript({ target: { tabId: tabId }, world: 'MAIN', func: mhtTfsCleanupInPage });
  } catch (e) { }
}
// === END MhtTransformScroll ===// === MHT auto motion (patch MhtAutoMotion) ===
// A saved .mht has no scripts. Three things that a site does with scripts (or with a timer) were lost in it:
//  1) Endless motion that a script writes into the page on every frame (a marquee / ticker / "rail", a spinner): the saved page keeps
//     one frozen frame. The worker watches the page for a moment before the capture, finds the elements whose inline style is rewritten
//     on every frame, measures their motion and, if it is a steady endless translation (with a wrap-around) or a steady rotation,
//     writes it back as a plain CSS animation (translate / rotate property, linear, infinite) that a browser plays without any script.
//     The period of a wrap-around is taken from the wrap that was seen, or from the distance between two equal neighbours of the
//     moving block (a marquee repeats its text). The loop is kept inside the part of the block that covers the screen.
//  2) A finite CSS animation that a script starts when a block comes into view (a class such as is-inview is added: a handwriting
//     that is drawn, a text that slides in). The class is saved, so the animation plays once, right when the saved file is opened,
//     while the block is far below the screen, and nobody sees it. Such an animation (a block that is below the first screen) is written
//     as a scroll-driven animation (animation-timeline: scroll(root)) over a short piece of the scroll bar just before the block
//     reaches the screen, so it plays when the saved page is scrolled there. The keyframes stay the ones of the site.
//  3) A decorative video (muted, looping / autoplaying, without controls: a background video) is not part of an .mht, and a saved
//     page may not load anything that is not inside the file, so it stayed a still picture. Such a video is downloaded by the worker
//     and put into the saved page as a data: address, so it plays by itself. Videos that look like a player (controls, sound,
//     a player container, a very long file, a blob / stream address) are left alone: for them the poster frame is used as before.
// Nothing is scrolled and nothing stays changed: the helper style and the data-save-as-mht-lp / -sa / -dv attributes are removed
// right after the capture. Set MHT_AUTO_MOTION to false to switch the whole patch off, or one part off with its own constant.
const MHT_AUTO_MOTION = true;
const MHT_AUTO_LOOPS = true;
const MHT_AUTO_LOOPS_MS = 1300;
const MHT_AUTO_LOOPS_PROBE_MS = 450;
// Patch RailLoopRelative: the period of a saved endless loop is written in percent of the element's own size
// (a saved page has another font size / window / zoom than the live page, a pixel period makes the strip jump
// on every wrap) and the loop phase is made neutral so that the strip always covers the screen.
const MHT_LOOP_RELATIVE = true;
const MHT_AUTO_ONCE = true;

// Runs inside the page: watches the page, measures the endless motion of the elements that a script moves on every frame
async function mhtAutoLoopSampleInPage(opts) {
    const W = window;
    const KEY = '__saveAsMhtAutoLoop';
    try {
        if (W[KEY] && W[KEY].stop) W[KEY].stop();
    } catch (e) { }
    const skipTag = { SCRIPT: 1, STYLE: 1, LINK: 1, META: 1, TITLE: 1, BASE: 1, HEAD: 1, TEMPLATE: 1, NOSCRIPT: 1, HTML: 1, BODY: 1 };
    const counts = new Map();
    const track = new Map();
    const state = { specs: [], stop: null, rep: { tracked: 0, loops: 0, spins: 0 } };
    const obs = new MutationObserver(function (list) {
        for (let i = 0; i < list.length; i++) {
            const el = list[i].target;
            if (!el || el.nodeType !== 1 || skipTag[el.tagName]) continue;
            counts.set(el, (counts.get(el) || 0) + 1);
        }
    });
    obs.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['style'] });
    state.stop = function () {
        try { obs.disconnect(); } catch (e) { }
    };
    W[KEY] = state;
    const readM = function (el) {
        const t = getComputedStyle(el).transform;
        if (!t || t === 'none') return [1, 0, 0, 1, 0, 0];
        try {
            const m = new DOMMatrix(t);
            return [m.a, m.b, m.c, m.d, m.e, m.f];
        } catch (e) {
            return null;
        }
    };
    const frame = function () {
        return new Promise(function (resolve) {
            let done = false;
            const f = function () {
                if (!done) {
                    done = true;
                    resolve();
                }
            };
            try { requestAnimationFrame(f); } catch (e) { }
            setTimeout(f, 40);
        });
    };
    const t0 = performance.now();
    let probed = false;
    for (;;) {
        await frame();
        const now = performance.now();
        const spent = now - t0;
        counts.forEach(function (n, el) {
            if (n >= 5 && !track.has(el) && el.isConnected && track.size < 12) track.set(el, []);
        });
        track.forEach(function (arr, el) {
            if (!el.isConnected) return;
            const m = readM(el);
            if (m) arr.push({ t: now, m: m });
        });
        if (!probed && spent >= opts.probeMs) {
            probed = true;
            if (!track.size) break;
        }
        if (spent >= opts.ms) break;
    }
    try { obs.disconnect(); } catch (e) { }
    const median = function (a) {
        const s = a.slice().sort(function (x, y) { return x - y; });
        return s.length ? s[s.length >> 1] : 0;
    };
    const fit = function (ts, ys) {
        const n = ts.length;
        let st = 0, sy = 0;
        for (let i = 0; i < n; i++) {
            st += ts[i];
            sy += ys[i];
        }
        const mt = st / n, my = sy / n;
        let stt = 0, sty = 0, syy = 0;
        for (let i = 0; i < n; i++) {
            stt += (ts[i] - mt) * (ts[i] - mt);
            sty += (ts[i] - mt) * (ys[i] - my);
            syy += (ys[i] - my) * (ys[i] - my);
        }
        if (stt <= 0) return null;
        const k = sty / stt;
        const r2 = syy > 0 ? (sty * sty) / (stt * syy) : 0;
        return { k: k, r2: r2 };
    };
    // one number per sample (a position or an angle); wrap = true when a sudden jump back is a wrap-around of an endless loop
    const analyse = function (ts, vs, minRate, minR2, wrap) {
        const n = vs.length;
        if (n < 12) return null;
        const pairs = [];
        for (let i = 1; i < n; i++) {
            const dt = ts[i] - ts[i - 1];
            if (dt < 1) continue;
            pairs.push({ t: ts[i], dt: dt, dx: vs[i] - vs[i - 1], jump: 0 });
        }
        if (pairs.length < 10) return null;
        const s0 = median(pairs.map(function (p) { return p.dx / p.dt; }));
        if (Math.abs(s0) < minRate) return null;
        const jumps = [];
        let good = 0, bad = 0;
        pairs.forEach(function (p) {
            const expect = s0 * p.dt;
            const dev = p.dx - expect;
            if (wrap && Math.abs(dev) > Math.max(30, 8 * Math.abs(expect)) && Math.sign(dev) === -Math.sign(s0)) {
                p.jump = Math.abs(dev);
                jumps.push(p.jump);
            } else if (Math.abs(dev) <= Math.max(1.5, 0.6 * Math.abs(expect))) good++;
            else bad++;
        });
        if (good < 0.85 * (good + bad)) return null;
        const T = [ts[0]], C = [0];
        let cum = 0;
        pairs.forEach(function (p) {
            cum += p.jump ? s0 * p.dt : p.dx;
            T.push(p.t);
            C.push(cum);
        });
        const f = fit(T, C);
        if (!f || f.r2 < minR2 || Math.abs(f.k) < minRate) return null;
        return { rate: f.k * 1000, r2: f.r2, wrapW: jumps.length ? median(jumps) : 0 };
    };
    track.forEach(function (arr, el) {
        try {
            state.rep.tracked++;
            if (arr.length < 12) return;
            const ts = arr.map(function (s) { return s.t; });
            const xs = arr.map(function (s) { return s.m[4]; });
            const ys = arr.map(function (s) { return s.m[5]; });
            const ax = analyse(ts, xs, 0.006, 0.95, true);
            const ay = analyse(ts, ys, 0.006, 0.95, true);
            if (ax && (!ay || Math.abs(ax.rate) >= Math.abs(ay.rate) * 5)) {
                state.specs.push({ el: el, kind: 't', axis: 'x', v: ax.rate, wrapW: ax.wrapW });
                state.rep.loops++;
                return;
            }
            if (ay && (!ax || Math.abs(ay.rate) >= Math.abs(ax.rate) * 5)) {
                state.specs.push({ el: el, kind: 't', axis: 'y', v: ay.rate, wrapW: ay.wrapW });
                state.rep.loops++;
                return;
            }
            // steady rotation of an element that only rotates
            let still = true;
            arr.forEach(function (s) {
                const m = s.m;
                if (Math.abs(m[4]) > 0.6 || Math.abs(m[5]) > 0.6) still = false;
                if (Math.abs(m[0] * m[0] + m[1] * m[1] - (m[2] * m[2] + m[3] * m[3])) > 0.02) still = false;
            });
            if (!still) return;
            const ang = [];
            let prev = 0, acc = 0;
            arr.forEach(function (s, i) {
                const a = Math.atan2(s.m[1], s.m[0]) * 180 / Math.PI;
                if (i === 0) acc = a;
                else {
                    let d = a - prev;
                    d -= 360 * Math.round(d / 360);
                    acc += d;
                }
                prev = a;
                ang.push(acc);
            });
            const ar = analyse(ts, ang, 0.003, 0.97, false);
            if (ar) {
                state.specs.push({ el: el, kind: 'r', v: ar.rate });
                state.rep.spins++;
            }
        } catch (e) { }
    });
    return state.rep;
}
// Runs inside the page: writes what was measured, and the finite animations that wait for a scroll, as CSS into the page
function mhtAutoApplyInPage(opts) {
    const W = window;
    const KEY = '__saveAsMhtAutoLoop';
    const A_LOOP = 'data-save-as-mht-lp';
    const A_ONCE = 'data-save-as-mht-sa';
    const rep = { loops: 0, spins: 0, once: 0, scanned: 0, skippedCss: 0 };
    const skipTag = { SCRIPT: 1, STYLE: 1, LINK: 1, META: 1, TITLE: 1, BASE: 1, HEAD: 1, TEMPLATE: 1, NOSCRIPT: 1 };
    const ours = function (el) {
        return !!(el.id && el.id.indexOf('__save_as_mht') === 0) || el.hasAttribute('data-save-as-mht-injected');
    };
    const splitTop = function (s) {
        const out = [];
        let depth = 0, cur = '';
        for (let i = 0; i < s.length; i++) {
            const ch = s.charAt(i);
            if (ch === '(') depth++;
            else if (ch === ')') depth--;
            if (ch === ',' && depth === 0) {
                out.push(cur.trim());
                cur = '';
            } else cur += ch;
        }
        if (cur.trim() || out.length) out.push(cur.trim());
        return out;
    };
    const num = function (v) {
        return Math.round(v * 1000) / 1000;
    };
    const parseDur = function (s) {
        const m = /^(-?[\d.]+)(ms|s)$/.exec((s || '').trim());
        if (!m) return 0;
        return m[2] === 'ms' ? parseFloat(m[1]) / 1000 : parseFloat(m[1]);
    };
    const readM = function (el) {
        const t = getComputedStyle(el).transform;
        if (!t || t === 'none') return [1, 0, 0, 1, 0, 0];
        try {
            const m = new DOMMatrix(t);
            return [m.a, m.b, m.c, m.d, m.e, m.f];
        } catch (e) {
            return null;
        }
    };
    // what the element animates now (one entry per animation-name)
    const readAnims = function (cs) {
        const out = [];
        const nm = cs.animationName;
        if (!nm || nm === 'none') return out;
        const names = splitTop(nm);
        const cyc = function (v, d) {
            const a = splitTop(v || '');
            return a.length && a[0] ? a : [d];
        };
        const L = {
            dur: cyc(cs.animationDuration, '0s'),
            tim: cyc(cs.animationTimingFunction, 'ease'),
            del: cyc(cs.animationDelay, '0s'),
            it: cyc(cs.animationIterationCount, '1'),
            dir: cyc(cs.animationDirection, 'normal'),
            fill: cyc(cs.animationFillMode, 'none'),
            st: cyc(cs.animationPlayState, 'running'),
            tl: cyc(cs.animationTimeline, 'auto'),
            rs: cyc(cs.animationRangeStart, 'normal'),
            re: cyc(cs.animationRangeEnd, 'normal')
        };
        for (let i = 0; i < names.length; i++) {
            const e = { name: names[i] };
            Object.keys(L).forEach(function (k) {
                e[k] = L[k][i % L[k].length];
            });
            out.push(e);
        }
        return out;
    };
    const P = [['name', 'animation-name'], ['dur', 'animation-duration'], ['tim', 'animation-timing-function'], ['del', 'animation-delay'], ['it', 'animation-iteration-count'], ['dir', 'animation-direction'], ['fill', 'animation-fill-mode'], ['st', 'animation-play-state'], ['tl', 'animation-timeline'], ['rs', 'animation-range-start'], ['re', 'animation-range-end']];
    const rules = [];
    const frames = [];
    let ruleBytes = 0;
    let idLoop = 0, idOnce = 0, kfN = 0;
    const emit = function (el, attr, id, ents, extra) {
        let rule = '[' + attr + '="' + id + '"]{';
        P.forEach(function (p) {
            rule += p[1] + ':' + ents.map(function (e) { return e[p[0]]; }).join(',') + ' !important;';
        });
        rule += (extra || '') + '}';
        ruleBytes += rule.length;
        if (ruleBytes > 400000) {
            rep.skippedCss++;
            return false;
        }
        el.setAttribute(attr, String(id));
        rules.push(rule);
        return true;
    };
    // ---- 1) endless motion measured before the capture ----
    const st = W[KEY];
    if (opts.loops && st && st.specs) {
        const vw = W.innerWidth || document.documentElement.clientWidth || 1000;
        st.specs.forEach(function (spec) {
            try {
                const el = spec.el;
                if (!el || !el.isConnected) return;
                const cs = getComputedStyle(el);
                const ents = readAnims(cs);
                if (spec.kind === 'r') {
                    const sp = Math.abs(spec.v);
                    if (!(sp >= 3)) return;
                    const name = '__mht_lp' + ++kfN;
                    frames.push('@keyframes ' + name + '{from{rotate:0deg}to{rotate:' + (spec.v < 0 ? '-360' : '360') + 'deg}}');
                    ents.push({ name: name, dur: num(360 / sp) + 's', tim: 'linear', del: '0s', it: 'infinite', dir: 'normal', fill: 'none', st: 'running', tl: 'auto', rs: 'normal', re: 'normal' });
                    if (emit(el, A_LOOP, ++idLoop, ents)) rep.spins++;
                    return;
                }
                const m = readM(el);
                if (!m) return;
                const horiz = spec.axis === 'x';
                const xcap = horiz ? m[4] : m[5];
                const r = el.getBoundingClientRect();
                const size = horiz ? Math.max(r.width, el.scrollWidth || 0) : Math.max(r.height, el.scrollHeight || 0);
                let Wp = spec.wrapW;
                if (!(Wp > 20)) {
                    // the period is the distance between two equal neighbours (a marquee repeats its text)
                    const kids = el.children;
                    if (kids.length >= 2) {
                        const a = kids[0], b = kids[1];
                        const ta = (a.textContent || '').replace(/\s+/g, ' ').trim();
                        const tb = (b.textContent || '').replace(/\s+/g, ' ').trim();
                        const same = a.tagName === b.tagName && a.childElementCount === b.childElementCount && (ta ? ta === tb : a.innerHTML === b.innerHTML);
                        if (same) {
                            const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
                            Wp = Math.abs(horiz ? rb.left - ra.left : rb.top - ra.top);
                        }
                    }
                }
                if (!(Wp > 20) || Wp > size * 1.01) return;
                const v = Math.abs(spec.v);
                let top = xcap;
                if (horiz) {
                    const left0 = r.left - xcap;
                    const xMin = vw - (left0 + size);
                    const xMax = -left0;
                    if (spec.v < 0) {
                        for (let k = Math.max(0, Math.floor((xMax - xcap) / Wp)); k >= 0; k--) {
                            const c = xcap + Wp * k;
                            if (c - Wp >= xMin - 1 && c <= xMax + 1) {
                                top = c;
                                break;
                            }
                        }
                    } else {
                        for (let k = Math.max(0, Math.floor((xcap - xMin) / Wp)); k >= 0; k--) {
                            const c = xcap - Wp * k;
                            if (c >= xMin - 1 && c + Wp <= xMax + 1) {
                                top = c;
                                break;
                            }
                        }
                    }
                }
                let d0 = top - xcap;
                let d1 = spec.v < 0 ? d0 - Wp : d0 + Wp;
                let delay = spec.v < 0 ? -d0 / v : d0 / v;
                // Patch RailLoopRelative: describe the loop relative to the element's own size
                let relX = null;
                if (opts.rel) {
                    try {
                        const sc = horiz ? m[0] : m[3];
                        if (Math.abs(m[1]) < 0.001 && Math.abs(m[2]) < 0.001 && Math.abs(sc) > 0.001) {
                            // layout size of the element along the loop axis (translate % is relative to it)
                            const base = (horiz ? r.width : r.height) / Math.abs(sc);
                            if (base > 20 && Wp <= base * 1.01) {
                                let ratio = Wp / base;
                                const nCopies = Math.round(base / Wp);
                                // n identical copies: the period is exactly 1/n of the strip, whatever the font size is
                                if (nCopies >= 2 && Math.abs(base / Wp - nCopies) < 0.02) ratio = 1 / nCopies;
                                relX = { ratio: ratio, extra: '' };
                                const vp = horiz ? vw : (W.innerHeight || document.documentElement.clientHeight || 800);
                                const nat = (horiz ? r.left : r.top) - xcap;
                                // the strip covers the screen with (n-1) copies: run over [-1 period .. 0] of the element itself
                                if (Math.abs(sc - 1) < 0.001 && nat <= 1 && nat + base - base * ratio >= vp - 1) {
                                    d0 = spec.v < 0 ? 0 : -Wp;
                                    d1 = spec.v < 0 ? -Wp : 0;
                                    delay = 0;
                                    relX.extra = 'transform:matrix(' + [m[0], m[1], m[2], m[3], horiz ? 0 : m[4], horiz ? m[5] : 0].map(num).join(',') + ') !important;';
                                }
                            }
                        }
                    } catch (e) {
                        relX = null;
                    }
                }
                const pv = function (d) {
                    if (relX) {
                        const pct = Math.round(d / Wp * relX.ratio * 1e8) / 1e6;
                        return horiz ? 'translate:' + pct + '% 0' : 'translate:0 ' + pct + '%';
                    }
                    return horiz ? 'translate:' + num(d) + 'px 0' : 'translate:0 ' + num(d) + 'px';
                };
                const name = '__mht_lp' + ++kfN;
                frames.push('@keyframes ' + name + '{from{' + pv(d0) + '}to{' + pv(d1) + '}}');
                ents.push({ name: name, dur: num(Wp / v) + 's', tim: 'linear', del: num(delay) + 's', it: 'infinite', dir: 'normal', fill: 'none', st: 'running', tl: 'auto', rs: 'normal', re: 'normal' });
                if (emit(el, A_LOOP, ++idLoop, ents, relX && relX.extra)) rep.loops++;
            } catch (e) { }
        });
    }
    // ---- 2) finite CSS animations of blocks below the first screen: they would play unseen when the saved file is opened ----
    if (opts.once && document.body) {
        const vh = W.innerHeight || document.documentElement.clientHeight || 800;
        const sy = W.scrollY || document.documentElement.scrollTop || 0;
        const maxV = Math.max(0, (document.documentElement.scrollHeight || 0) - vh);
        const len = Math.max(80, Math.round(vh * 0.3));
        const fixedCache = new Map();
        const fixedUp = function (el) {
            let r = false;
            for (let p = el, k = 0; p && p !== document.documentElement && k < 40; p = p.parentElement, k++) {
                if (fixedCache.has(p)) {
                    r = fixedCache.get(p);
                    break;
                }
                if (getComputedStyle(p).position === 'fixed') {
                    r = true;
                    break;
                }
            }
            fixedCache.set(el, r);
            return r;
        };
        const all = document.body.getElementsByTagName('*');
        const lim = Math.min(all.length, 20000);
        for (let i = 0; i < lim; i++) {
            const el = all[i];
            try {
                if (skipTag[el.tagName] || ours(el)) continue;
                const cs = getComputedStyle(el);
                const nm = cs.animationName;
                if (!nm || nm === 'none') continue;
                rep.scanned++;
                const ents = readAnims(cs);
                let geo;
                let changed = false;
                ents.forEach(function (e) {
                    if (!e.name || e.name === 'none' || e.name.indexOf('__mht_') === 0) return;
                    if (e.it === 'infinite' || e.st !== 'running') return;
                    const itn = parseFloat(e.it);
                    if (!(itn > 0) || !isFinite(itn)) return;
                    if (e.tl && e.tl !== 'auto') return;
                    if (!(parseDur(e.dur) > 0)) return;
                    if (geo === undefined) {
                        geo = null;
                        if (cs.display !== 'none' && el.getClientRects().length && !fixedUp(el)) {
                            const r = el.getBoundingClientRect();
                            const T = r.top + sy;
                            if (T >= vh * 0.95) geo = { T: T };
                        }
                    }
                    if (!geo) return;
                    let a = Math.round(geo.T - vh * 0.9);
                    a = Math.max(0, Math.min(a, Math.max(0, maxV - len)));
                    e.dur = 'auto';
                    e.del = '0s';
                    e.it = '1';
                    e.fill = 'both';
                    e.tl = 'scroll(root block)';
                    e.rs = a + 'px';
                    e.re = (a + len) + 'px';
                    changed = true;
                });
                if (changed && emit(el, A_ONCE, ++idOnce, ents)) rep.once++;
            } catch (e) { }
        }
    }
    if (rules.length) {
        document.querySelectorAll('style[data-save-as-mht-auto]').forEach(function (s) { s.remove(); });
        const style = document.createElement('style');
        style.setAttribute('data-save-as-mht-injected', '1');
        style.setAttribute('data-save-as-mht-auto', '1');
        style.textContent = frames.join('\n') + '\n' + rules.join('\n');
        (document.head || document.documentElement).appendChild(style);
    }
    return rep;
}
// Runs inside the page (in every frame): puts everything of this patch back
function mhtAutoCleanupInPage() {
    const W = window;
    const KEY = '__saveAsMhtAutoLoop';
    try {
        if (W[KEY] && W[KEY].stop) W[KEY].stop();
        delete W[KEY];
    } catch (e) { }
    const shadowOf = function (el) {
        try {
            const dom = chrome.dom;
            if (dom && dom.openOrClosedShadowRoot) return dom.openOrClosedShadowRoot(el) || null;
        } catch (e) { }
        return el.shadowRoot || null;
    };
    const walk = function (root) {
        root.querySelectorAll('[data-save-as-mht-lp],[data-save-as-mht-sa],[data-save-as-mht-dv]').forEach(function (el) {
            el.removeAttribute('data-save-as-mht-lp');
            el.removeAttribute('data-save-as-mht-sa');
            el.removeAttribute('data-save-as-mht-dv');
        });
        root.querySelectorAll('style[data-save-as-mht-auto]').forEach(function (s) { s.remove(); });
        const all = root.querySelectorAll('*');
        for (let i = 0; i < all.length; i++) {
            const sr = shadowOf(all[i]);
            if (sr) walk(sr);
        }
    };
    walk(document);
}
async function mhtLoopSample(tabId) {
    if (!MHT_AUTO_MOTION || !MHT_AUTO_LOOPS) return;
    try {
        const r = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtAutoLoopSampleInPage, args: [{ ms: MHT_AUTO_LOOPS_MS, probeMs: MHT_AUTO_LOOPS_PROBE_MS }] });
        const res = r && r[0] && r[0].result;
        if (res && res.tracked) console.log('SaveAsMHT: endless motion watched:', JSON.stringify(res));
    } catch (e) {
        console.warn('SaveAsMHT: endless motion watch failed', e);
    }
}
async function mhtAutoApply(tabId) {
    if (!MHT_AUTO_MOTION) return;
    try {
        const r = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtAutoApplyInPage, args: [{ loops: MHT_AUTO_LOOPS, once: MHT_AUTO_ONCE && !MHT_VIEW_TRIGGER, rel: MHT_LOOP_RELATIVE }] });
        const res = r && r[0] && r[0].result;
        if (res) console.log('SaveAsMHT: auto motion:', JSON.stringify(res));
    } catch (e) {
        console.warn('SaveAsMHT: auto motion failed', e);
    }
    
}
async function mhtAutoCleanup(tabId) {
    try {
        await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: mhtAutoCleanupInPage });
    } catch (e) { }
    
}
// === MHT links + input lock + video as screenshot (patch MhtLinksLockVideo v2) ===
// 1) INPUT LOCK. While the page is being captured nobody may touch it: every real (trusted) mouse / pointer / touch / wheel /
//    keyboard / drag / text-input event is stopped at the window in the capture phase, before the page sees it. Events that the
//    extension itself creates with dispatchEvent are not trusted and are not touched. If somebody drags the scroll bar the
//    window is put back to the position it had when the lock started. Nothing is written into the DOM, so the saved file has no
//    trace of the lock. A timer in the page releases the lock if the worker dies. Set MHT_INPUT_LOCK to false to switch it off.
const MHT_INPUT_LOCK = true;
const MHT_INPUT_LOCK_MAX_MS=60000;
// Runs inside the page (every frame). op: 'on' | 'scrollOff' (stop putting the scroll position back) | 'off'
function mhtInputLockInPage(op, maxMs) {
    // PATCH FixScrollRead v1: do not block hover/drag (scroll lag fix)
    const K = '__saveAsMhtInputLock';
    const W = window;
    const EV = ['mousedown', 'mouseup', 'click', 'dblclick', 'auxclick', 'contextmenu', 'wheel',
        'pointerdown', 'pointerup', 'pointercancel',
        'touchstart', 'touchmove', 'touchend', 'touchcancel', 'keydown', 'keyup', 'keypress', 'beforeinput', 'input', 'textInput',
        'compositionstart', 'compositionupdate', 'compositionend', 'dragstart', 'drop',
        'selectstart', 'cut', 'paste', 'gesturestart', 'gesturechange', 'gestureend'];
    const release = function (st) {
        try { EV.forEach(function (n) { W.removeEventListener(n, st.h, true); }); } catch (e) { }
        try { W.removeEventListener('scroll', st.sh, true); } catch (e) { }
        try { clearTimeout(st.t); } catch (e) { }
    };
    const old = W[K];
    if (op === 'scrollOff') {
        if (old) old.scroll = false;
        return { scrollOff: !!old };
    }
    if (old) {
        release(old);
        try { delete W[K]; } catch (e) { W[K] = null; }
    }
    if (op !== 'on') return { off: true, had: !!old };
    const st = { scroll: true, x: W.scrollX, y: W.scrollY, h: null, sh: null, t: 0, blocked: 0 };
    st.h = function (ev) {
        if (!ev.isTrusted) return;
        st.blocked++;
        try { ev.stopImmediatePropagation(); } catch (e) { }
        try { ev.stopPropagation(); } catch (e) { }
        if (ev.cancelable) { try { ev.preventDefault(); } catch (e) { } }
    };
    st.sh = function (ev) {
        if (!st.scroll) return;
        const t = ev.target;
        if (t !== document && t !== document.documentElement && t !== document.scrollingElement) return;
        if (Math.abs(W.scrollX - st.x) > 1 || Math.abs(W.scrollY - st.y) > 1) {
            try { W.scrollTo({ left: st.x, top: st.y, behavior: 'instant' }); } catch (e) { try { W.scrollTo(st.x, st.y); } catch (e2) { } }
        }
    };
    EV.forEach(function (n) { W.addEventListener(n, st.h, { capture: true, passive: false }); });
    W.addEventListener('scroll', st.sh, true);
    st.t = setTimeout(function () { release(st); if (W[K] === st) { try { delete W[K]; } catch (e) { W[K] = null; } } }, maxMs || 60000);
    W[K] = st;
    return { on: true, x: st.x, y: st.y };
}
async function mhtInputLock(tabId, op) {
    if (!MHT_INPUT_LOCK) return;
    try {
        await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: mhtInputLockInPage, args: [op, MHT_INPUT_LOCK_MAX_MS] });
    }
    catch (e) {
        console.warn('SaveAsMHT: input lock (' + op + ') failed', e);
    }
}
// 2) LINKS for things that are not links. A saved .mht has no scripts, so everything that the live site opens with a click handler
//    (a story circle, a photo / video of a post, the comment icon) does nothing. For the time of the capture a transparent <a> that
//    fills the clickable box is put in as the last child of that box with a very high z-index, above the picture / canvas / player layers that
//    the site stacks on top of each other (a link that is a child of the box does not break the layout, a link around the box would). Where the link goes is found without any site list:
//      - a story / avatar button: the story address (small table of known sites below), else the profile link of the same name, else the page address;
//      - a photo / video / comment icon: the one address of the post that is nearest around it (a link with <time>, or /p/ID /status/ID /watch/..),
//        else the best link of the card (a call-to-action of an advert, ...).
//    Elements that already sit in a link are left alone. The helper links and the style change of the box are removed after the capture.
//    Set MHT_LINKIFY to false to switch it off.
const MHT_LINKIFY = true;
const MHT_LINKIFY_MIN_PX = 44;
// Runs inside the page (every frame)
// (patch MhtLinksFix2) 1) the helper links are no longer made with all:initial: Chrome writes all:initial + left/top/right/bottom
// into the .mht as 'inset: 0 !important; inset-block: initial !important; inset-inline: initial !important', so in the saved
// page the link lost its place and was 0 x 0 px (story circles, comment icons could not be clicked). Every property is reset one by one.
// 2) the posts that were put back into the empty boxes of a virtual feed (copies marked data-save-as-mht-copy) get links too.
// 3) text buttons without a link ('Reply', 'View 2 replies', 'Comment', ...) get a link to the comment / post they belong to.
function mhtLinkifyInPage(opts) {
    const W = window;
    const INJ = 'data-save-as-mht-injected';
    const HOSTA = 'data-save-as-mht-lk-host';
    const LIFTA = 'data-save-as-mht-lk-up';
    const OV = 'data-save-as-mht-lk';
    const COPY = 'data-save-as-mht-copy';
    // our own elements (not the copies of the site's posts that patch MhtVirtualSlots puts back for the capture)
    const mine = function (n) {
        const x = n.closest('[' + INJ + ']');
        return !!x && !x.hasAttribute(COPY) && !x.closest('[' + COPY + ']');
    };
    const Z = 2147483000;
    const rep = { frame: location.href, story: 0, comments: 0, media: 0, actions: 0, skipped: 0, noLink: 0, lifted: 0, why: {} };
    const why = function (k) { rep.skipped++; rep.why[k] = (rep.why[k] || 0) + 1; };
    const undo = function () {
        document.querySelectorAll('a[' + OV + ']').forEach(function (a) { a.remove(); });
        [HOSTA, LIFTA].forEach(function (an) {
            document.querySelectorAll('[' + an + ']').forEach(function (h) {
                const v = h.getAttribute(an) || '';
                if (v.charAt(0) === 'S') h.setAttribute('style', v.slice(1));
                else if (v.charAt(0) === 'N') h.removeAttribute('style');
                h.removeAttribute(an);
            });
        });
    };
    undo();
    const MIN = opts && opts.minPx ? opts.minPx : 44;
    const isTop = W === W.top;
    const pageUrl = isTop && opts && opts.pageUrl ? opts.pageUrl : location.href;
    let origin = location.origin;
    let siteHost = location.hostname;
    try {
        const pu = new URL(pageUrl);
        siteHost = pu.hostname || siteHost;
        if (pu.origin && pu.origin !== 'null') origin = pu.origin;
    } catch (e) { }
    const baseNoHash = location.href.split('#')[0];
    const STORY = /(?:stories|story|\u0438\u0441\u0442\u043e\u0440[\p{L}]*|hekay\u0259[\p{L}]*|historias?|histoire|geschichten?|storia|\u30b9\u30c8\u30fc\u30ea\u30fc|\uc2a4\ud1a0\ub9ac|\u5feb\u62cd)/iu;
    const STORY_G = new RegExp(STORY.source, 'giu');
    const COMMENT = /(?:k|c)omm?ent|kommentar|\u043a\u043e\u043c{1,2}\u0435\u043d\u0442|\u015f\u0259rh|yorum|\u8bc4\u8bba|\u8a55\u8ad6|\u30b3\u30e1\u30f3\u30c8|\ub313\uae00/i;
    const SECONDARY = /\/(liked_by|likes|explore|locations?|tags?|hashtag|audio|followers|following|about)(\/|$)/i;
    const PERMA = /\/(p|reels?|tv|status(?:es)?|posts?|watch|videos?|photos?|permalink|story|stories|items?|products?|articles?)\/([^\/?#]+)/i;
    const CARD = 'article,[role="article"],li,[role="listitem"]';
    const POST = 'article,[role="article"]';
    const HINTS = [{ host: /(^|\.)instagram\.com$/i, story: '/stories/{u}/' }];
    const cache = new WeakMap();
    const info = function (a) {
        if (cache.has(a)) return cache.get(a);
        let r = null;
        if (!mine(a)) {
            const raw = (a.getAttribute('href') || '').trim();
            if (raw && raw.charAt(0) !== '#' && !/^(javascript|mailto|tel|data|blob):/i.test(raw)) {
                let u = null;
                try { u = new URL(raw, document.baseURI); } catch (e) { }
                if (u && (u.protocol === 'http:' || u.protocol === 'https:') && !(u.hash && u.href.split('#')[0] === baseNoHash)) {
                    const cross = u.origin !== origin;
                    const path = u.pathname;
                    const pm = PERMA.exec(path);
                    const href = u.href.split('#')[0];
                    let score = 0;
                    let perma = false;
                    let key = href;
                    if (a.querySelector('time')) { score = 100; perma = !SECONDARY.test(path); if (pm) key = pm[2].toLowerCase(); }
                    else if (SECONDARY.test(path)) score = 5;
                    else if (!cross && pm) { score = 80; perma = true; key = pm[2].toLowerCase(); }
                    else if (cross) score = 50;
                    else if (path.split('/').filter(Boolean).length >= 2) score = 40;
                    else if (path.length > 1) score = 10;
                    if (score) r = { href: href, score: score, perma: perma, cross: cross, key: key };
                }
            }
        }
        cache.set(a, r);
        return r;
    };
    // the permalink-like links that lie inside a node: null = too big to tell
    const pcache = new WeakMap();
    const permaOf = function (n) {
        if (pcache.has(n)) return pcache.get(n);
        let out = [];
        const as = n.querySelectorAll('a[href]');
        if (as.length > 600) out = null;
        else {
            for (let i = 0; i < as.length; i++) {
                const r = info(as[i]);
                if (r && r.perma) out.push(r);
            }
        }
        pcache.set(n, out);
        return out;
    };
    // (patch MhtLinksFix2) a link to one comment of a post (?comment_id=...) is taken for the post only when there is no plain one
    const cq = function (h) { return /[?&][^=&#]*comment[^=&#]*=/i.test(h) ? 1 : 0; };
    const viaPermalink = function (start) {
        let n = start;
        for (let hops = 0; n && n !== document.body && n !== document.documentElement && hops < 40; hops++, n = n.parentElement) {
            const list = permaOf(n);
            if (list === null) return null;
            if (list.length) {
                const keys = {};
                let nk = 0;
                let best = null;
                list.forEach(function (r) {
                    if (!keys[r.key]) { keys[r.key] = 1; nk++; }
                    if (!best || r.score > best.score || (r.score === best.score && (cq(r.href) < cq(best.href) || (cq(r.href) === cq(best.href) && r.href.length < best.href.length)))) best = r;
                });
                return nk === 1 ? best.href : null;
            }
        }
        return null;
    };
    const viaCard = function (start, allowCross, minScore) {
        let c = start.closest(CARD);
        for (let hops = 0; c && hops < 6; hops++) {
            const as = c.querySelectorAll('a[href]');
            if (as.length <= 600) {
                let best = null;
                for (let i = 0; i < as.length; i++) {
                    const r = info(as[i]);
                    if (!r || (r.cross && !allowCross) || r.score < minScore) continue;
                    if (!best || r.score > best.score) best = r;
                }
                if (best) return best.href;
            }
            c = c.parentElement ? c.parentElement.closest(CARD) : null;
        }
        return null;
    };
    const userOf = function (el) {
        const NAME = /^[\p{L}\p{N}_.\-]{1,60}$/u;
        let cand = (el.getAttribute('aria-label') || el.getAttribute('title') || '').replace(STORY_G, ' ').split(',')[0].trim();
        if (!NAME.test(cand)) cand = ((el.innerText || el.textContent || '').trim().split(/\s+/)[0]) || '';
        return NAME.test(cand) ? cand : '';
    };
    const storyUrl = function (user) {
        if (!user) return null;
        for (let i = 0; i < HINTS.length; i++) {
            if (HINTS[i].host.test(siteHost)) {
                try { return new URL(HINTS[i].story.replace('{u}', encodeURIComponent(user)), origin).href; } catch (e) { }
            }
        }
        const as = document.querySelectorAll('a[href]');
        for (let i = 0; i < as.length; i++) {
            const r = info(as[i]);
            if (!r || r.cross) continue;
            let seg = '';
            try { seg = new URL(r.href).pathname.split('/').filter(Boolean)[0] || ''; } catch (e) { }
            if (seg && seg.toLowerCase() === user.toLowerCase() && !SECONDARY.test(r.href)) return r.href;
        }
        return null;
    };
    const rectOf = function (el) { return el.getBoundingClientRect(); };
    const staticSafe = function (n) {
        const all = n.querySelectorAll('*');
        if (all.length > 300) return false;
        for (let i = 0; i < all.length; i++) {
            if (W.getComputedStyle(all[i]).position === 'absolute') return false;
        }
        return true;
    };
    // makes a box ready to hold the link: 1 = ready, 2 = its position cannot be changed without moving something (the link is then placed
    // with percentages inside the box that holds the positioned children), 0 = impossible
    const prepHost = function (n) {
        const pos = W.getComputedStyle(n).position;
        if (pos !== 'static') { n.setAttribute(HOSTA, 'K'); return 1; }
        if (!staticSafe(n)) return n.offsetParent ? 2 : 0;
        const had = n.hasAttribute('style');
        n.setAttribute(HOSTA, had ? 'S' + n.getAttribute('style') : 'N');
        n.style.setProperty('position', 'relative', 'important');
        return 1;
    };
    // the real links inside the box (tagged people, ...) are put above the helper link so they keep working
    const liftAnchors = function (host) {
        const as = host.querySelectorAll('a[href]');
        for (let i = 0; i < as.length; i++) {
            const x = as[i];
            if (mine(x) || x.hasAttribute(LIFTA) || !info(x)) continue;
            try {
                const had = x.hasAttribute('style');
                const old = had ? x.getAttribute('style') : '';
                if (W.getComputedStyle(x).position === 'static') {
                    if (!staticSafe(x)) continue;
                    x.style.setProperty('position', 'relative', 'important');
                }
                x.style.setProperty('z-index', String(Z + 1), 'important');
                x.setAttribute(LIFTA, had ? 'S' + old : 'N');
                rep.lifted++;
            } catch (e) { }
        }
    };
    const addLink = function (host, href, kind, mode) {
        const a = document.createElement('a');
        a.setAttribute(INJ, '1');
        a.setAttribute(OV, kind);
        a.href = href;
        a.target = '_blank';
        a.rel = 'noopener';
        a.title = href;
        let box = 'left:0!important;top:0!important;right:0!important;bottom:0!important;width:auto!important;height:auto!important;';
        if (mode === 2) {
            const op = host.offsetParent;
            const o = op.getBoundingClientRect();
            const h = host.getBoundingClientRect();
            const cw = op.clientWidth || o.width;
            const ch = op.clientHeight || o.height;
            if (!cw || !ch) return false;
            const pc = function (v) { return (Math.round(v * 1000) / 10) + '%'; };
            box = 'left:' + pc((h.left - o.left - op.clientLeft) / cw) + '!important;top:' + pc((h.top - o.top - op.clientTop) / ch) + '!important;width:' + pc(h.width / cw) + '!important;height:' + pc(h.height / ch) + '!important;right:auto!important;bottom:auto!important;';
            host = op;
            host.setAttribute(HOSTA, host.getAttribute(HOSTA) || 'K');
        }
        a.style.cssText = 'position:absolute!important;' + box + 'min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;aspect-ratio:auto!important;transform:none!important;filter:none!important;clip-path:none!important;mask:none!important;outline:0!important;box-shadow:none!important;float:none!important;font-size:0!important;line-height:0!important;color:transparent!important;animation:none!important;transition:none!important;' + 'z-index:' + Z + '!important;margin:0!important;padding:0!important;border:0!important;display:block!important;box-sizing:border-box!important;background:transparent!important;cursor:pointer!important;pointer-events:auto!important;opacity:1!important;visibility:visible!important;text-decoration:none!important';
        host.appendChild(a);
        liftAnchors(host);
        rep[kind]++;
        return true;
    };
    const shown = function (el) {
        const cs = W.getComputedStyle(el);
        return cs.visibility !== 'hidden' && cs.display !== 'none';
    };
    const interactive = '[role="button"],button,[role="link"],[tabindex]:not([tabindex="-1"])';
    const isSvg = function (el) { return el.namespaceURI === 'http://www.w3.org/2000/svg'; };
    // --- a) story / avatar buttons and comment icons: found by their name
    const labelled = document.querySelectorAll('[aria-label],[title]');
    for (let i = 0; i < labelled.length; i++) {
        const el = labelled[i];
        const lab = (el.getAttribute('aria-label') || el.getAttribute('title') || '');
        if (!lab || lab.length > 120 || el.closest('a[href]') || mine(el)) continue;
        const isStory = STORY.test(lab);
        const isComment = !isStory && COMMENT.test(lab);
        if (!isStory && !isComment) continue;
        try {
            if (isStory) {
                if (!el.matches(interactive) || isSvg(el)) continue;
                const b = rectOf(el);
                if (!shown(el) || b.width > 300 || b.height > 300) { why('story-size'); continue; }
                if (!el.querySelector('img,canvas,svg,video')) continue;
                if (el.closest('[' + HOSTA + ']') || el.querySelector('[' + HOSTA + ']')) continue;
                const href = storyUrl(userOf(el)) || pageUrl;
                const pm = prepHost(el);
                if (!pm || !addLink(el, href, 'story', pm)) { why('story-prep'); continue; }
            } else {
                const host = el.matches(interactive) ? el : (el.closest(interactive) || el.parentElement);
                if (!host || host === document.body || isSvg(host)) continue;
                if (host.closest('a[href]') || host.hasAttribute(HOSTA) || host.querySelector('[' + HOSTA + ']')) continue;
                const b = rectOf(host);
                if (!shown(host) || b.width > 300 || b.height > 300) { why('comment-size'); continue; }
                const href = viaPermalink(host) || viaCard(host, false, 10);
                if (!href) { rep.noLink++; continue; }
                const pm = prepHost(host);
                if (!pm || !addLink(host, href, 'comments', pm)) { why('comment-prep'); continue; }
            }
        } catch (e) { why('exception:' + String(e && e.message).slice(0, 60)); }
    }
    // --- b) photos / videos (also every slide of a carousel)
    const media = document.querySelectorAll('img,video,canvas,picture');
    for (let i = 0; i < media.length; i++) {
        const m = media[i];
        try {
            if (m.closest('a[href]') || mine(m) || m.closest('[' + HOSTA + ']')) continue;
            if (m.tagName === 'IMG' && m.parentElement && m.parentElement.tagName === 'PICTURE') continue;
            const r = rectOf(m);
            if (r.width < MIN || r.height < MIN || !shown(m)) continue;
            const href = viaPermalink(m) || viaCard(m, true, 40);
            if (!href) { rep.noLink++; continue; }
            // all ancestors whose box is about the same as the picture's box: the other layers of the player / photo (play button, poster,
            // overlays) are children of one of them, and the helper link has to lie above all of them, so the outermost one is taken
            const chain = [];
            let n = m.parentElement;
            for (let hops = 0; n && n !== document.body && n !== document.documentElement && hops < 14; hops++, n = n.parentElement) {
                if (n.matches(POST) || n.closest('a[href]')) break;
                const b = rectOf(n);
                const covers = b.width > 0 && b.height > 0 && b.left <= r.left + 2 && b.top <= r.top + 2 && b.right >= r.right - 2 && b.bottom >= r.bottom - 2;
                if (!covers) { if (chain.length) break; continue; }
                if (b.width * b.height > r.width * r.height * 1.25 + 400) break;
                chain.push(n);
            }
            let host = null;
            let mode = 1;
            for (let k = chain.length - 1; k >= 0; k--) {
                const c = chain[k];
                if (c.hasAttribute(HOSTA) || c.querySelector('[' + HOSTA + ']')) { host = null; break; }
                const pm = prepHost(c);
                if (pm) { host = c; mode = pm; break; }
            }
            if (!host || !addLink(host, href, 'media', mode)) { why('media-host'); continue; }
        } catch (e) { why('exception:' + String(e && e.message).slice(0, 60)); }
    }
    // --- c) (patch MhtLinksFix2) text buttons without a link: 'Reply', 'View 2 replies', 'Comment', 'View more comments' ...
    // lead to the same place of the original page: the link of the comment / post they belong to
    const REPLY = /repl(?:y|ies|ied)|respond|respuest|respost|r[e\u00e9]pon|rispo|antwort|yan[\u0131i]t|cavab|\u043e\u0442\u0432\u0435\u0442|\u0432\u0456\u0434\u043f\u043e\u0432\u0456\u0434|odpowied|\u56de\u590d|\u56de\u8986|\u8fd4\u4fe1|\ub2f5\uae00/i;
    const PRECEDING = 2; // Node.DOCUMENT_POSITION_PRECEDING
    // the nearest permalink BEFORE the button inside the same post (for a reply button: the time link of its comment)
    const viaBefore = function (el) {
        let n = el.parentElement;
        for (let hops = 0; n && n !== document.body && n !== document.documentElement && hops < 16; hops++, n = n.parentElement) {
            const as = n.querySelectorAll('a[href]');
            if (as.length > 600) return null;
            let best = null;
            for (let i = 0; i < as.length; i++) {
                const x = as[i];
                if (x.hasAttribute(OV) || x.contains(el) || !(el.compareDocumentPosition(x) & PRECEDING)) continue;
                const r = info(x);
                if (r && r.perma) best = r;
            }
            if (best) return best.href;
            if (n.matches(POST)) return null;
        }
        return null;
    };
    const inner = 'a[href],input,textarea,select,button,[role="button"],[role="link"],[role="textbox"],[contenteditable=""],[contenteditable="true"],img,video,canvas';
    const btns = document.querySelectorAll('[role="button"],button,[role="link"]:not(a)');
    for (let i = 0; i < btns.length; i++) {
        const el = btns[i];
        try {
            if (isSvg(el) || el.closest('a[href]') || mine(el) || el.closest('[' + HOSTA + ']') || el.querySelector('[' + HOSTA + ']') || el.querySelector(inner)) continue;
            const txt = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
            if (!txt || txt.length > 60) continue;
            const isReply = REPLY.test(txt);
            if (!isReply && !COMMENT.test(txt)) continue;
            const b = rectOf(el);
            if (!shown(el) || b.width < 4 || b.height < 4 || b.width > 1000 || b.height > 120) { why('action-size'); continue; }
            const href = isReply ? (viaBefore(el) || viaPermalink(el) || viaCard(el, false, 10)) : (viaPermalink(el) || viaCard(el, false, 10) || viaBefore(el));
            if (!href) { rep.noLink++; continue; }
            const pm = prepHost(el);
            if (!pm || !addLink(el, href, 'actions', pm)) { why('action-prep'); continue; }
        } catch (e) { why('exception:' + String(e && e.message).slice(0, 60)); }
    }
    return rep;
}
// Runs inside the page (every frame): puts everything that mhtLinkifyInPage changed back
function mhtLinkifyCleanupInPage() {
    document.querySelectorAll('a[data-save-as-mht-lk]').forEach(function (a) { a.remove(); });
    ['data-save-as-mht-lk-host', 'data-save-as-mht-lk-up'].forEach(function (an) {
        document.querySelectorAll('[' + an + ']').forEach(function (h) {
            const v = h.getAttribute(an) || '';
            if (v.charAt(0) === 'S') h.setAttribute('style', v.slice(1));
            else if (v.charAt(0) === 'N') h.removeAttribute('style');
            h.removeAttribute(an);
        });
    });
}
// === MHT links 2 (patch MhtLinks2) ===
// Second pass of the helper links (runs right after mhtLinkify, the same markers, so mhtLinkifyCleanup removes everything).
// What the first pass could not do, and why:
//  1) Facebook: the posts that were scrolled away are put back as copies marked data-save-as-mht-injected (patch MhtVirtualSlots), and
//     the first pass skips everything inside such a copy, so "Reply" / "View N replies" (and the comments of those posts) got no link.
//  2) Instagram: a photo / video that already sits inside the site's own <a> was skipped, but the player layers of the site (play button,
//     volume, overlay) lie ABOVE that <a>, so a click never reached it in the saved file.
// What this pass does (nothing of the site is changed for good, no scrolling, nothing is waited for):
//  a) every text button "Reply", "View N replies" / "See more replies", "View all N comments" gets a transparent <a> that leads to the
//     address of its comment (the link with comment_id of the same comment), the thread of the comment, or the post;
//  b) the counter right behind a comment icon (Instagram) leads to the post;
//  c) every big photo / video / canvas of a post gets one transparent <a> over its box (as a child of the post's positioned box, placed with
//     measured numbers, z-index above the player layers) that leads to the post (its own link when the picture sits in one).
//     A picture that is not inside the box of its post (hidden slides of a carousel) and a picture that is already covered by a helper link is left alone.
//  The helper links are removed after the capture (mhtLinkifyCleanup). Set MHT_LINKIFY2 to false to switch this pass off.
const MHT_LINKIFY2 = true;
const MHT_LINKIFY2_VERSION = 2;
const MHT_LINKIFY2_MIN_MEDIA_W = 150;
const MHT_LINKIFY2_MIN_MEDIA_H = 100;
const MHT_LINKIFY2_BUDGET_MS = 6000;   // the page part stops measuring after so long and applies what it has
const MHT_LINKIFY2_MAX_MS = 20000;     // the worker never waits longer than this for the page part
// Runs inside the page (every frame)
function mhtLinkify2InPage(opts) {
    const W = window;
    const HOSTA = 'data-save-as-mht-lk-host';
    const OV = 'data-save-as-mht-lk';
    const Z = 2147483000;
    const MINW = (opts && opts.minMediaW) || 150;
    const MINH = (opts && opts.minMediaH) || 100;
    const t0 = Date.now();
    const BUDGET = (opts && opts.budgetMs) || 6000;
    const late = function () { return Date.now() - t0 > BUDGET; };
    const rep = { frame: location.href, v: 2, ms: 0, reply: 0, replies: 0, moreComments: 0, commentCount: 0, more: 0, media: 0, skipped: 0, noLink: 0, why: {} };
    const why = function (k) { rep.skipped++; rep.why[k] = (rep.why[k] || 0) + 1; };
    let origin = location.origin;
    try {
        const pu = new URL(W === W.top && opts && opts.pageUrl ? opts.pageUrl : location.href);
        if (pu.origin && pu.origin !== 'null') origin = pu.origin;
    } catch (e) { }
    const baseNoHash = location.href.split('#')[0];
    const norm = function (s) { return String(s || '').replace(/[\s\u00a0\u200b-\u200f\u2060\ufeff]+/g, ' ').trim(); };
    const REPLY = /^(?:\u043e\u0442\u0432\u0435\u0442\u0438\u0442\u044c|reply|cavab ver|yan\u0131tla|responder|r\u00e9pondre|antworten|rispondi|\u56de\u590d|\u8fd4\u4fe1|\ub2f5\uae00 \ub2ec\uae30|\ub2f5\uae00)$/i;
    const VIEWVERB = /(?:\u043f\u043e\u0441\u043c\u043e\u0442\u0440\u0435\u0442\u044c|\u0441\u043c\u043e\u0442\u0440\u0435\u0442\u044c|\u043f\u043e\u043a\u0430\u0437\u0430\u0442\u044c|\u043f\u0440\u043e\u0441\u043c\u043e\u0442\u0440|view|see|show|load|previous|more|bax|g\u00f6st\u0259r|voir|ansehen|anzeigen|mostrar|vedi|\u67e5\u770b|\u663e\u793a|\u8868\u793a|\ubcf4\uae30)/i;
    const REPLYWORD = /(?:\u043e\u0442\u0432\u0435\u0442|repl(?:y|ies)|cavab|yan[\u0131i]t|respuesta|r\u00e9ponse|antwort|risposta|\u56de\u590d|\u8fd4\u4fe1|\ub2f5\uae00)/i;
    const COMMENTWORD = /(?:\u043a\u043e\u043c\u043c\u0435\u043d\u0442|comment|\u015f\u0259rh|serh|yorum|commentaire|kommentar|comentario|commento|\u8bc4\u8bba|\u30b3\u30e1\u30f3\u30c8|\ub313\uae00)/i;
    const COUNTNUM = /^\d[\d\s.,]*[KkMm\u041a\u043a\u041c\u043c]?$/;
    // (patch MhtCommentLinks) also the YouTube address of one comment: watch?v=...&lc=<comment id> (or <comment id>.<reply id>)
    const COMMENT_LINK = /[?&](?:(?:reply_)?comment_id=|lc=[\w.-]{10,})/i;
    // 'Read more' of a long text (the click opens the original at this comment or post)
    const MOREWORD = /^(?:\u0447\u0438\u0442\u0430\u0442\u044c \u0434\u0430\u043b\u044c\u0448\u0435|\u0435\u0449[\u0435\u0451]|\u043f\u043e\u043a\u0430\u0437\u0430\u0442\u044c (?:\u043f\u043e\u043b\u043d\u043e\u0441\u0442\u044c\u044e|\u0435\u0449[\u0435\u0451])|read more|show more|see more|more|daha \u00e7ox|tam oxu|devam\u0131n\u0131 oku|daha fazla|leer m\u00e1s|ver m\u00e1s|lire la suite|voir plus|weiterlesen|mehr anzeigen|mostra altro|altro)(?:\s*\.{1,3}|\s*\u2026)?$/i;
    const PERMA = /\/(?:p|reels?|tv|status(?:es)?|posts?|watch|videos?|photos?|permalink|story|stories|items?|products?|articles?)\/([^\/?#]+)/i;
    const SECONDARY = /\/(?:liked_by|likes|analytics|retweets|reposts|quotes|engagements|explore|locations?|tags?|hashtag|audio|followers|following|about)(?:\/|$)/i;
    const POST = 'article,[role="article"]'; // (patch MhtPostLinks) the address of a post is its own address, not the analytics / reposts / quotes page of it
    const interactive = '[role="button"],button,[role="link"]';
    const cs = function (el) { return W.getComputedStyle(el); };
    const rectOf = function (el) { return el.getBoundingClientRect(); };
    const shown = function (el) { const c = cs(el); return c.visibility !== 'hidden' && c.display !== 'none'; };
    const absUrl = function (raw) {
        raw = String(raw || '').trim();
        if (!raw || raw.charAt(0) === '#' || /^(javascript|mailto|tel|data|blob):/i.test(raw)) return null;
        try {
            const u = new URL(raw, document.baseURI);
            if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
            if (u.hash && u.href.split('#')[0] === baseNoHash) return null;
            return u;
        } catch (e) { return null; }
    };
    const hrefOf = function (a) { const u = absUrl(a.getAttribute('href')); return u ? u.href.split('#')[0] : null; };
    // a post address without the comment parameters and the tracking parameters
    const cleanPost = function (href) {
        try {
            const u = new URL(href);
            const del = [];
            u.searchParams.forEach(function (v, k) { if (/^(?:reply_)?comment_id$/i.test(k) || k.indexOf('__') === 0) del.push(k); });
            del.forEach(function (k) { u.searchParams.delete(k); });
            return u.href.split('#')[0];
        } catch (e) { return href; }
    };
    // ---- where a click has to lead
    const ccache = new WeakMap();
    const commentsIn = function (n) {
        if (ccache.has(n)) return ccache.get(n);
        let out = [];
        const as = n.querySelectorAll('a[href]');
        if (as.length > 800) out = null;
        else {
            for (let i = 0; i < as.length; i++) {
                const a = as[i];
                if (a.hasAttribute(OV)) continue;
                if (COMMENT_LINK.test(a.getAttribute('href') || '')) out.push(a);
            }
        }
        ccache.set(n, out);
        return out;
    };
    // the link of the comment the element belongs to (the first level around the element that holds a comment link, never leaving the nearest article)
    const viaComment = function (start, thread, maxList) { // maxList: patch MhtCommentLinks
        const box = start.closest(POST);
        let n = start.parentElement;
        for (let hops = 0; n && n !== document.body && n !== document.documentElement && hops < 30; hops++) {
            const list = commentsIn(n);
            if (list === null) return null;
            if (list.length && maxList && list.length > maxList) return null; // patch MhtCommentLinks
            if (list.length) {
                let pick = list[0];
                if (thread) {
                    for (let i = 0; i < list.length; i++) {
                        if (!/[?&]reply_comment_id=/i.test(list[i].getAttribute('href') || '')) { pick = list[i]; break; }
                    }
                }
                return hrefOf(pick);
            }
            if (n === box) break;
            n = n.parentElement;
        }
        return null;
    };
    const pcache = new WeakMap();
    const permaIn = function (n) {
        if (pcache.has(n)) return pcache.get(n);
        let best = null;
        const as = n.querySelectorAll('a[href]');
        if (as.length > 800) best = false;
        else {
            for (let i = 0; i < as.length; i++) {
                const a = as[i];
                if (a.hasAttribute(OV)) continue;
                const u = absUrl(a.getAttribute('href'));
                if (!u || u.origin !== origin || SECONDARY.test(u.pathname) || !PERMA.test(u.pathname)) continue;
                const sc = a.querySelector('time') ? 2 : 1;
                if (!best || sc > best.sc) best = { sc: sc, href: u.href.split('#')[0] };
            }
        }
        pcache.set(n, best);
        return best;
    };
    // the address of the post around the element; it never leaves the post's own article (the posts around it have other addresses),
    // only an article that lies inside another article (a comment inside a post) is left for the outer one
    const viaPost = function (start) {
        let n = start.parentElement;
        for (let hops = 0; n && n !== document.body && n !== document.documentElement && hops < 40; hops++) {
            const b = permaIn(n);
            if (b === false) return null;
            if (b) return b.href;
            if (n.matches(POST) && !(n.parentElement && n.parentElement.closest(POST))) return null;
            n = n.parentElement;
        }
        return null;
    };
    // a call-to-action of an advert or the best link of the card
    const viaCard = function (card) {
        const as = card.querySelectorAll('a[href]');
        if (as.length > 600) return null;
        let best = null;
        for (let i = 0; i < as.length; i++) {
            const a = as[i];
            if (a.hasAttribute(OV)) continue;
            const u = absUrl(a.getAttribute('href'));
            if (!u || SECONDARY.test(u.pathname)) continue;
            const cross = u.origin !== origin;
            const sc = cross ? 50 : (u.pathname.split('/').filter(Boolean).length >= 2 ? 40 : 0);
            if (sc && (!best || sc > best.sc)) best = { sc: sc, href: u.href.split('#')[0] };
        }
        return best ? best.href : null;
    };
    // ---- the box that carries the helper link
    const staticSafe = function (n) {
        const all = n.querySelectorAll('*');
        if (all.length > 300) return false;
        for (let i = 0; i < all.length; i++) {
            if (cs(all[i]).position === 'absolute') return false;
        }
        return true;
    };
    const mark = function (n, v) { if (!n.hasAttribute(HOSTA)) n.setAttribute(HOSTA, v); };
    // Measuring and writing are kept apart: every number is read first (no change of the page in between, so the browser lays the page out once),
    // all changes are made afterwards. Plan: { el, op, mode: 'K' keep | 'R' make relative | 'P' use the positioned parent, same, box, parent }
    const planCache = new Map();
    const opGeom = new Map();
    const planHost = function (el, explicit) {
        const key = el;
        let base = planCache.get(key);
        if (base === undefined) {
            const pos = cs(el).position;
            base = null;
            if (pos !== 'static') base = { el: el, op: el, mode: 'K' };
            else if (staticSafe(el)) base = { el: el, op: el, mode: 'R' };
            else if (el.offsetParent) base = { el: el, op: el.offsetParent, mode: 'P' };
            planCache.set(key, base);
        }
        if (!base) return null;
        const plan = { el: base.el, op: base.op, mode: base.mode, same: base.op === el && !explicit, parent: base.op };
        if (!plan.same) {
            const op = plan.op;
            let g = opGeom.get(op);
            if (g === undefined) {
                const root = plan.mode === 'P' && (op === document.body || op === document.documentElement) && cs(op).position === 'static';
                if (root) g = { ox: -W.scrollX, oy: -W.scrollY, cw: document.documentElement.clientWidth, parent: document.body };
                else {
                    const o = rectOf(op);
                    g = { ox: o.left + op.clientLeft - op.scrollLeft, oy: o.top + op.clientTop - op.scrollTop, cw: op.clientWidth || o.width, parent: op };
                }
                opGeom.set(op, g);
            }
            if (!g.cw) return null;
            plan.g = g;
            plan.parent = g.parent;
        }
        return plan;
    };
    const boxOf = function (plan, r) {
        if (plan.same) return 'left:0!important;top:0!important;right:0!important;bottom:0!important;width:auto!important;height:auto!important;';
        if (!r.width || !r.height) return null;
        const g = plan.g;
        const pc = function (v) { return (Math.round(v / g.cw * 100000) / 1000) + '%'; };
        const px = function (v) { return (Math.round(v * 10) / 10) + 'px'; };
        return 'left:' + pc(r.left - g.ox) + '!important;top:' + px(r.top - g.oy) + '!important;width:' + pc(r.width) + '!important;height:' + px(r.height) + '!important;right:auto!important;bottom:auto!important;';
    };
    const jobs = [];
    const claimed = [];
    const addJob = function (plan, r, href, kind) {
        const box = boxOf(plan, r);
        if (!box) return false;
        jobs.push({ plan: plan, box: box, href: href, kind: kind });
        return true;
    };
    // all changes of the page happen here
    const applyJob = function (j) {
        const plan = j.plan;
        if (plan.mode === 'R') {
            const el = plan.el;
            const had = el.hasAttribute('style');
            mark(el, had ? 'S' + el.getAttribute('style') : 'N');
            el.style.setProperty('position', 'relative', 'important');
        } else if (plan.mode === 'K') mark(plan.el, 'K');
        else mark(plan.op, 'K');
        const a = document.createElement('a');
        a.setAttribute('data-save-as-mht-injected', '1');
        a.setAttribute(OV, j.kind);
        a.href = j.href;
        a.target = '_blank';
        a.rel = 'noopener';
        a.title = j.href;
        // (patch MhtFeedFill5) no all:initial: Chrome writes it into the saved page as 'inset-block: initial' after top/left, so in
        // the .mht the link lost its place (it fell below the post, covered the wrong post and made the page longer)
        a.style.cssText = 'position:absolute!important;' + j.box + 'min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;aspect-ratio:auto!important;transform:none!important;filter:none!important;clip-path:none!important;mask:none!important;outline:0!important;box-shadow:none!important;float:none!important;font-size:0!important;line-height:0!important;color:transparent!important;animation:none!important;transition:none!important;' + 'z-index:' + Z + '!important;margin:0!important;padding:0!important;border:0!important;display:block!important;box-sizing:border-box!important;background:transparent!important;cursor:pointer!important;pointer-events:auto!important;opacity:1!important;visibility:visible!important;text-decoration:none!important';
        plan.parent.appendChild(a);
        rep[j.kind]++;
    };
    const overlap = function (a, b) {
        const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ix <= 0 || iy <= 0) return 0;
        return (ix * iy) / Math.max(1, Math.min(a.width * a.height, b.width * b.height));
    };
    const isCommentCounter = function (el) {
        const p = el.previousElementSibling;
        if (!p) return false;
        if (COMMENTWORD.test(p.getAttribute('aria-label') || '')) return true;
        const lab = p.querySelectorAll('[aria-label],[title]');
        for (let i = 0; i < lab.length && i < 8; i++) {
            if (COMMENTWORD.test(lab[i].getAttribute('aria-label') || lab[i].getAttribute('title') || '')) return true;
        }
        return false;
    };
    // --- a) text buttons: Reply / View N replies / View all N comments, and the counter behind a comment icon
    const cand = document.querySelectorAll(interactive);
    for (let i = 0; i < cand.length; i++) {
        const el = cand[i];
        if (late()) { rep.timeout = 1; break; }
        try {
            if (el.tagName === 'A') continue;
            const t = norm(el.textContent);
            // (patch MhtWindowRows) an icon button of a post whose own label says reply / comment (X: '92 Replies. Reply'): the link of the post
            const lab0 = norm(el.getAttribute('aria-label') || '');
            const iconBtn = !!lab0 && lab0.length <= 80 && (!t || COUNTNUM.test(t)) && (REPLYWORD.test(lab0) || COMMENTWORD.test(lab0)) && !VIEWVERB.test(lab0);
            if ((!t && !iconBtn) || t.length > 60) continue;
            let kind = '';
            if (REPLY.test(t)) kind = 'reply';
            else if (REPLYWORD.test(t) && VIEWVERB.test(t)) kind = 'replies';
            else if (COMMENTWORD.test(t) && VIEWVERB.test(t)) kind = 'moreComments';
            else if (COUNTNUM.test(t) && isCommentCounter(el)) kind = 'commentCount';
            else if (iconBtn) kind = 'commentCount';
            // (patch MhtCommentLinks) 'Read more', and the replies button that is only a number and a word ('3 replies' + arrow)
            else if (MOREWORD.test(t)) kind = 'more';
            else if (REPLYWORD.test(t) && /^\d/.test(t) && t.length <= 30) kind = 'replies';
            if (!kind) continue;
            if (el.closest('a[href]') || el.querySelector('a[href]') || el.closest('[' + HOSTA + ']') || el.querySelector('[' + HOSTA + ']')) { why('text-taken'); continue; }
            const r = rectOf(el);
            if (!r.width || !r.height || r.width > 500 || r.height > 200 || !shown(el)) { why('text-size'); continue; }
            let href = null;
            if (kind === 'reply') href = viaComment(el, false) || viaPost(el);
            else if (kind === 'replies') href = viaComment(el, true) || viaPost(el);
            else if (kind === 'moreComments') { href = viaPost(el) || viaComment(el, true); if (href) href = cleanPost(href); }
            // (patch MhtCommentLinks) 'Read more': the post, else the comment it belongs to (only a small comment block, so a
            // 'more' of a description never takes the link of the first comment below it), else the original page itself
            else if (kind === 'more') href = viaPost(el) || viaComment(el, false, 3) || (W === W.top && opts && opts.pageUrl ? String(opts.pageUrl).split('#')[0] : baseNoHash);
            else href = viaPost(el);
            if (!href) { rep.noLink++; continue; }
            let twin = false;
            for (let k = 0; k < claimed.length; k++) { if (claimed[k] === el || claimed[k].contains(el) || el.contains(claimed[k])) { twin = true; break; } }
            if (twin) { why('text-twin'); continue; }
            const plan = planHost(el, false);
            if (!plan || !addJob(plan, r, href, kind)) { why('text-host'); continue; }
            claimed.push(el);
        } catch (e) { why('exception:' + String(e && e.message).slice(0, 60)); }
    }
    // (patch MhtFeedFill4) the part of a picture that is really seen: cut by every frame around it (overflow other than
    // visible) up to the post; a link larger than the frame covered the next post and made the page longer
    const seenPart = function (m, card, r) {
        let L = r.left;
        let T = r.top;
        let R = r.right;
        let B = r.bottom;
        for (let n = m.parentElement; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
            const s = cs(n);
            const cx = s.overflowX !== 'visible' || n === card;
            const cy = s.overflowY !== 'visible' || n === card;
            if (cx || cy) {
                const b = rectOf(n);
                if (cx) { L = Math.max(L, b.left); R = Math.min(R, b.right); }
                if (cy) { T = Math.max(T, b.top); B = Math.min(B, b.bottom); }
            }
            if (n === card) break;
        }
        if (R - L <= 0 || B - T <= 0) return null;
        return { left: L, top: T, right: R, bottom: B, width: R - L, height: B - T };
    };
    // --- c) big photos / videos of a post
    const old = [];
    document.querySelectorAll('a[' + OV + ']').forEach(function (a) { old.push(rectOf(a)); });
    const donePerCard = new Map();
    const media = document.querySelectorAll('img,video,canvas,picture');
    for (let i = 0; i < media.length; i++) {
        const m = media[i];
        if (late()) { rep.timeout = 1; break; }
        try {
            if (m.closest('a[' + OV + ']')) continue;
            if (m.tagName === 'IMG' && m.parentElement && m.parentElement.tagName === 'PICTURE') continue;
            const r = rectOf(m);
            if (r.width < MINW || r.height < MINH || !shown(m)) continue;
            const card = m.closest(POST);
            if (!card) { why('media-nocard'); continue; }
            const cr = rectOf(card);
            const vis = seenPart(m, card, r); // patch MhtFeedFill4
            if (!vis || vis.width < MINW || vis.height < MINH) { why('media-cut'); continue; }
            const ix = Math.min(r.right, cr.right) - Math.max(r.left, cr.left);
            const iy = Math.min(r.bottom, cr.bottom) - Math.max(r.top, cr.top);
            if (ix <= 0 || iy <= 0 || ix * iy < r.width * r.height * 0.9) { why('media-outside'); continue; }
            let covered = false;
            for (let k = 0; k < old.length; k++) { if (overlap(old[k], r) >= 0.8) { covered = true; break; } }
            const mine = donePerCard.get(card) || [];
            for (let k = 0; k < mine.length && !covered; k++) { if (overlap(mine[k], r) >= 0.8) covered = true; }
            if (covered) continue;
            let href = null;
            const wrap = m.closest('a[href]');
            if (wrap) {
                const u = absUrl(wrap.getAttribute('href'));
                if (u && !SECONDARY.test(u.pathname)) href = u.href.split('#')[0];
            }
            if (!href) href = viaPost(m) || viaCard(card);
            if (!href) { rep.noLink++; continue; }
            const plan = planHost(card, true);
            if (!plan || !addJob(plan, vis, href, 'media')) { why('media-host'); continue; }
            mine.push(r);
            donePerCard.set(card, mine);
        } catch (e) { why('exception:' + String(e && e.message).slice(0, 60)); }
    }
    // --- all changes at once
    for (let i = 0; i < jobs.length; i++) {
        try { applyJob(jobs[i]); } catch (e) { why('apply:' + String(e && e.message).slice(0, 60)); }
    }
    rep.ms = Date.now() - t0;
    return rep;
}
async function mhtLinkify2(tabId, pageUrl) {
    if (!MHT_LINKIFY2 || !MHT_LINKIFY) return;
    try {
        const job = chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: mhtLinkify2InPage, args: [{ pageUrl: pageUrl, minMediaW: MHT_LINKIFY2_MIN_MEDIA_W, minMediaH: MHT_LINKIFY2_MIN_MEDIA_H, budgetMs: MHT_LINKIFY2_BUDGET_MS }] });
        job.catch(function () { });
        // the capture never waits for this pass longer than MHT_LINKIFY2_MAX_MS
        const res = await Promise.race([job, new Promise(function (r) { setTimeout(function () { r('timeout'); }, MHT_LINKIFY2_MAX_MS); })]);
        if (res === 'timeout') { console.warn('SaveAsMHT: links 2 took too long, the capture goes on without waiting'); return; }
        const list = (res || []).map(function (r) { return r.result; }).filter(function (r) { return r && (r.reply || r.replies || r.moreComments || r.commentCount || r.media || r.skipped || r.noLink); });
        if (list.length) console.log('SaveAsMHT: links 2 (replies, comment counters, photos):', JSON.stringify(list));
    }
    catch (e) {
        console.warn('SaveAsMHT: adding links 2 failed', e);
    }
    await mhtLinkGuard(tabId); // patch MhtFeedFill4
}
// === END MhtLinks2 ===
// === MHT link guard (patch MhtFeedFill4) ===
// The helper links put over photos and buttons (mhtLinkify, mhtLinkify2) are measured on the live page. When the layout
// moved after that, or the picture was cut by its frame, a link could stick out below the end of the page (or of a scroll
// box) and the saved page got an empty space at its end. Here every helper link is cut to the size the page (or its scroll
// box) has WITHOUT the helper links; a link that lies fully outside is removed. Runs in every frame, right before the capture.
function mhtLinkGuardInPage() {
    const OV = 'data-save-as-mht-lk';
    const W = window;
    const rep = { frame: location.href, links: 0, cut: 0, removed: 0, grew: 0 };
    const list = Array.prototype.slice.call(document.querySelectorAll('a[' + OV + ']'));
    rep.links = list.length;
    if (!list.length) return rep;
    const se = document.scrollingElement || document.documentElement;
    const scrollBox = function (a) {
        for (let n = a.parentElement; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
            const s = W.getComputedStyle(n);
            if (/auto|scroll/.test(s.overflowY) || /auto|scroll/.test(s.overflowX)) return n;
        }
        return se;
    };
    const boxes = list.map(scrollBox);
    const withLinks = se.scrollHeight;
    list.forEach(function (a) { a.style.setProperty('display', 'none', 'important'); });
    const without = se.scrollHeight;
    const size = new Map();
    boxes.forEach(function (b) { if (!size.has(b)) size.set(b, { h: b.scrollHeight, w: b.scrollWidth }); });
    list.forEach(function (a) { a.style.setProperty('display', 'block', 'important'); });
    rep.grew = Math.max(0, withLinks - without);
    rep.extent = Math.round(without); // (patch MhtLinkGuard2)
    for (let i = 0; i < list.length; i++) {
        const a = list[i];
        const b = boxes[i];
        const lim = size.get(b);
        try {
            const r = a.getBoundingClientRect();
            let top;
            let left;
            if (b === se) { top = r.top + W.scrollY; left = r.left + W.scrollX; }
            else {
                const o = b.getBoundingClientRect();
                top = r.top - o.top - b.clientTop + b.scrollTop;
                left = r.left - o.left - b.clientLeft + b.scrollLeft;
            }
            // (patch MhtLinkGuard2) a link whose own box (the button / photo that it covers) lies beyond the measured end does not make the page longer:
            // the measure is short there (a clipping box, a late height), the content is there and so is the link
            if (b === se && a.parentElement) {
                const hr = a.parentElement.getBoundingClientRect();
                if (hr.height > 0 && hr.top + W.scrollY >= lim.h - 1) { rep.kept = (rep.kept || 0) + 1; continue; }
            }
            if (top >= lim.h - 1 || left >= lim.w - 1 || r.width < 1 || r.height < 1) { a.remove(); rep.removed++; continue; }
            let cut = false;
            if (top + r.height > lim.h + 0.5) {
                a.style.setProperty('height', (Math.floor((lim.h - top) * 10) / 10) + 'px', 'important');
                a.style.setProperty('bottom', 'auto', 'important');
                a.style.setProperty('max-height', 'none', 'important');
                cut = true;
            }
            if (left + r.width > lim.w + 0.5) {
                a.style.setProperty('width', (Math.floor((lim.w - left) * 10) / 10) + 'px', 'important');
                a.style.setProperty('right', 'auto', 'important');
                a.style.setProperty('max-width', 'none', 'important');
                cut = true;
            }
            if (cut) rep.cut++;
        } catch (e) { }
    }
    // the report goes into the saved file (removed from the page after the capture with the other injected elements)
    try {
        if (W === W.top && document.head && (rep.cut || rep.removed)) {
            const m = document.createElement('meta');
            m.setAttribute('name', 'save-as-mht-links');
            m.setAttribute('content', JSON.stringify(rep));
            m.setAttribute('data-save-as-mht-injected', '1');
            document.head.appendChild(m);
        }
    } catch (e) { }
    return rep;
}
async function mhtLinkGuard(tabId) {
    try {
        const res = await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: mhtLinkGuardInPage });
        const list = (res || []).map(function (r) { return r.result; }).filter(function (r) { return r && (r.cut || r.removed); });
        if (list.length) console.log('SaveAsMHT: helper links cut to the page:', JSON.stringify(list));
    } catch (e) { }
}
// === END MhtLinkGuard ===
// === MHT late links (patch MhtLateLinks) ===
// Problem: an endless feed (Instagram) keeps mounting the next posts while the capture is running (the video / canvas
// frames pass takes seconds). The helper links (mhtLinkify, mhtLinkify2) are made earlier, so the posts that came later
// had no links at all: the comment icon, the photo and the counters under the last photos did nothing in the saved page.
// The link guard is not the reason: it measures the page without the late posts, so it would only remove links.
// What this patch does (nothing is scrolled, nothing is waited for when nothing happened):
//  1) right after the links were made (mhtRelinkMark) the page remembers how many elements it has and how many comment icons
//     are not covered by a helper link (icons for which no address was found stay uncovered, that is normal);
//  2) right before the page is saved (mhtRelinkLate) the page is asked again. Only when there are more uncovered comment
//     icons than before, or the page grew by more than 1 percent, the page is allowed to settle and both link passes run again
//     (the same functions as the late rows check, they remove their own old links first, and each of them ends with the link
//     guard, so a link can not make an empty space at the end of the page).
// Set MHT_RELINK_LATE to false to switch it off.
const MHT_RELINK_LATE = true;
// Runs inside the page (every frame). op: 'mark' (remember the state, the links are complete) | 'check' (compare with it)
function mhtRelinkProbeInPage(op) {
    const W = window;
    const KN = '__saveAsMhtRelinkN';
    const KU = '__saveAsMhtRelinkU';
    const INJ = 'data-save-as-mht-injected';
    const OV = 'data-save-as-mht-lk';
    const COMMENT = /(?:k|c)omm?ent|kommentar|\u043a\u043e\u043c{1,2}\u0435\u043d\u0442|\u015f\u0259rh|yorum|\u8bc4\u8bba|\u8a55\u8ad6|\u30b3\u30e1\u30f3\u30c8|\ub313\uae00/i;
    const interactive = '[role="button"],button,[role="link"],[tabindex]:not([tabindex="-1"])';
    const count = function () {
        return document.getElementsByTagName('*').length - document.querySelectorAll('[' + INJ + ']').length;
    };
    // comment icons that a click can reach but that lie under no helper link (the same icons mhtLinkifyInPage works on)
    const uncovered = function () {
        const links = [];
        document.querySelectorAll('a[' + OV + ']').forEach(function (a) {
            const r = a.getBoundingClientRect();
            if (r.width >= 1 && r.height >= 1) links.push(r);
        });
        let n = 0;
        const els = document.querySelectorAll('[aria-label],[title]');
        for (let i = 0; i < els.length; i++) {
            const el = els[i];
            try {
                const lab = el.getAttribute('aria-label') || el.getAttribute('title') || '';
                if (!lab || lab.length > 120 || !COMMENT.test(lab)) continue;
                if (el.closest('a[href]') || el.closest('[' + INJ + ']')) continue;
                const host = el.matches(interactive) ? el : (el.closest(interactive) || el.parentElement);
                if (!host || host === document.body || host.namespaceURI === 'http://www.w3.org/2000/svg') continue;
                if (host.closest('a[href]') || host.closest('[' + INJ + ']')) continue;
                const r = host.getBoundingClientRect();
                if (r.width < 4 || r.height < 4 || r.width > 300 || r.height > 300) continue;
                const cs = W.getComputedStyle(host);
                if (cs.visibility === 'hidden' || cs.display === 'none') continue;
                const cx = r.left + r.width / 2;
                const cy = r.top + r.height / 2;
                let hit = false;
                for (let k = 0; k < links.length; k++) {
                    const l = links[k];
                    if (cx >= l.left && cx <= l.right && cy >= l.top && cy <= l.bottom) { hit = true; break; }
                }
                if (!hit) n++;
            } catch (e) { }
        }
        return n;
    };
    if (op === 'mark') {
        const n = count();
        const u = uncovered();
        try { W[KN] = n; W[KU] = u; } catch (e) { }
        return { frame: location.href, marked: n, uncovered: u };
    }
    const n = count();
    const u = uncovered();
    const n0 = typeof W[KN] === 'number' ? W[KN] : 0;
    const u0 = typeof W[KU] === 'number' ? W[KU] : 0;
    const grew = n0 > 0 && n > n0 * 1.01 + 30;
    return { frame: location.href, n: n, n0: n0, uncovered: u, uncovered0: u0, need: u > u0 || grew };
}
async function mhtRelinkProbe(tabId, op) {
    const res = await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: mhtRelinkProbeInPage, args: [op] });
    return (res || []).map(function (r) { return r.result; }).filter(Boolean);
}
async function mhtRelinkMark(tabId) {
    if (!MHT_RELINK_LATE || !MHT_LINKIFY) return;
    try { await mhtRelinkProbe(tabId, 'mark'); } catch (e) { }
}
async function mhtRelinkLate(tabId, pageUrl) {
    if (!MHT_RELINK_LATE || !MHT_LINKIFY) return;
    try {
        const list = await mhtRelinkProbe(tabId, 'check');
        const need = list.filter(function (r) { return r.need; });
        if (!need.length) return;
        console.log('SaveAsMHT: late links: rows came after the links were made, links are made again:', JSON.stringify(need));
        await mhtSettleDom(tabId);
        await mhtLinkify(tabId, pageUrl);
        await mhtLinkify2(tabId, pageUrl);
        await mhtRelinkMark(tabId);
        const after = await mhtRelinkProbe(tabId, 'check');
        console.log('SaveAsMHT: late links done, comment icons without a link:', JSON.stringify(after.map(function (r) { return r.uncovered; })));
    } catch (e) {
        console.warn('SaveAsMHT: late links failed', e);
    }
}
// === END MhtLateLinks ===

async function mhtLinkify(tabId, pageUrl) {
    if (!MHT_LINKIFY) return;
    try {
        const res = await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: mhtLinkifyInPage, args: [{ pageUrl: pageUrl, minPx: MHT_LINKIFY_MIN_PX }] });
        const list = (res || []).map(function (r) { return r.result; }).filter(function (r) { return r && (r.story || r.comments || r.media || r.skipped); });
        if (list.length) console.log('SaveAsMHT: links for clickable boxes:', JSON.stringify(list));
    }
    catch (e) {
        console.warn('SaveAsMHT: adding links failed', e);
    }
    await mhtLinkGuard(tabId); // patch MhtFeedFill4
}
async function mhtLinkifyCleanup(tabId) {
    if (!MHT_LINKIFY) return;
    try {
        await chrome.scripting.executeScript({ target: { tabId: tabId, allFrames: true }, func: mhtLinkifyCleanupInPage });
    }
    catch (e) { }
}
// 3) The video saving is removed (decorative videos are no longer downloaded and put into the saved page): every <video> is saved as a picture (mhtVideoFrames), moving strips / webp / gif keep their own mechanisms.
// === END MhtAutoMotion ===


//# sourceMappingURL=worker.js.map
// === MHT view trigger (patch MhtViewTrigger) ===
// A finite animation (CSS animation, or a reveal made with a CSS transition) that a site starts when a block comes
// onto the screen is saved with its OWN duration, delay and easing (time based, not tied to the scroll bar). In the
// saved page it waits paused and starts when the block reaches the same place of the screen as on the live site:
// a view timeline of the block (inset = the rootMargin of the site's observer, range = its threshold) sets a flag on
// <html>, a style query sees the flag and lets the animation run. No pixel positions of the scroll bar are stored,
// so another window size or zoom does not move the start. Set MHT_VIEW_TRIGGER to false for the old behaviour.
const MHT_VIEW_TRIGGER = true;
// extra time that the scroll pass gets for the small measuring steps of the recorder (FINE_MS in mhtTrgRecorderInPage)
const MHT_TRIG_FINE_MS = 12000;
// start used when nothing was measured: the same as rootMargin "0px 0px -10% 0px"
const MHT_TRIG_DEFAULT_MARGIN = '-10%';
// Runs inside the page (isolated world), after mhtAutoApplyInPage
function mhtViewTriggerApplyInPage(opts) {
    const W = window;
    const A = 'data-save-as-mht-sa';
    const AV = 'data-save-as-mht-sv';
    const AR = 'data-save-as-mht-sroot';
    const AT = 'data-save-as-mht-trg';
    const root = document.documentElement;
    const body = document.body;
    const rep = { targets: 0, triggers: 0, measured: 0, assumed: 0, transitions: 0 };
    if (!body) return rep;
    const skipTag = { SCRIPT: 1, STYLE: 1, LINK: 1, META: 1, TITLE: 1, BASE: 1, HEAD: 1, TEMPLATE: 1, NOSCRIPT: 1 };
    const splitTop = function (s) {
        const out = [];
        let depth = 0, cur = '';
        for (let i = 0; i < s.length; i++) {
            const ch = s.charAt(i);
            if (ch === '(') depth++;
            else if (ch === ')') depth--;
            if (ch === ',' && depth === 0) {
                out.push(cur.trim());
                cur = '';
            } else cur += ch;
        }
        if (cur.trim() || out.length) out.push(cur.trim());
        return out;
    };
    const seconds = function (s) {
        const v = parseFloat(s);
        if (!isFinite(v)) return 0;
        return /ms$/.test((s || '').trim()) ? v / 1000 : v;
    };
    const P = [['name', 'animationName', 'animation-name', 'none'], ['dur', 'animationDuration', 'animation-duration', '0s'], ['tim', 'animationTimingFunction', 'animation-timing-function', 'ease'], ['del', 'animationDelay', 'animation-delay', '0s'], ['it', 'animationIterationCount', 'animation-iteration-count', '1'], ['dir', 'animationDirection', 'animation-direction', 'normal'], ['fill', 'animationFillMode', 'animation-fill-mode', 'none'], ['st', 'animationPlayState', 'animation-play-state', 'running'], ['tl', 'animationTimeline', 'animation-timeline', 'auto'], ['rs', 'animationRangeStart', 'animation-range-start', 'normal'], ['re', 'animationRangeEnd', 'animation-range-end', 'normal']];
    const readAnims = function (cs) {
        const nm = cs.animationName;
        if (!nm || nm === 'none') return [];
        const cols = P.map(function (p) {
            const a = splitTop(cs[p[1]] || '');
            return a.length && a[0] ? a : [p[3]];
        });
        return splitTop(nm).map(function (n, i) {
            const e = {};
            P.forEach(function (p, k) { e[p[0]] = cols[k][i % cols[k].length]; });
            e.name = n;
            return e;
        });
    };
    const decls = function (ents) {
        return P.map(function (p) {
            return p[2] + ':' + ents.map(function (e) { return e[p[0]]; }).join(',') + ' !important;';
        }).join('');
    };
    const vh = W.innerHeight || root.clientHeight || 800;
    const sy = W.scrollY || root.scrollTop || 0;
    const docH = Math.max(root.scrollHeight || 0, body.scrollHeight || 0);
    const readData = function (el) {
        try { return JSON.parse(el.getAttribute(AT) || 'null'); } catch (e) { return null; }
    };
    // the rule that most observers of this page use is the best guess for a block that has no record
    let common = null;
    {
        const count = new Map();
        document.querySelectorAll('[' + AT + ']').forEach(function (el) {
            const d = readData(el);
            if (!d || d.b === undefined || parseFloat(d.b) > 0) return;
            const k = d.b + '|' + d.t;
            const n = (count.get(k) || 0) + 1;
            count.set(k, n);
            if (!common || n > common.n) common = { n: n, b: d.b, t: d.t };
        });
    }
    const fixedUp = function (el) {
        for (let p = el, k = 0; p && p !== root && k < 40; p = p.parentElement, k++) {
            const pos = getComputedStyle(p).position;
            if (pos === 'fixed') return true;
        }
        return false;
    };
    // the element whose arrival on the screen starts the animation: the nearest one that has a record, else itself
    const sourceOf = function (el) {
        for (let p = el; p && p !== body && p !== root; p = p.parentElement) {
            const d = readData(p);
            if (d) return { el: p, data: d };
        }
        return { el: el, data: null };
    };
    // a view timeline follows the nearest scroll container; a box with hidden overflow that nobody scrolls is one too,
    // so the timeline is put on the outermost such box and the start is shifted by the place of the block inside it
    const viewBox = function (s) {
        let box = s;
        for (let p = s.parentElement; p && p !== body && p !== root; p = p.parentElement) {
            const cs = getComputedStyle(p);
            const free = function (v) { return v === 'visible' || v === 'clip'; };
            if (free(cs.overflowX) && free(cs.overflowY)) continue;
            if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && p.scrollHeight > p.clientHeight + 1) break;
            box = p;
        }
        return box;
    };
    const neg = function (len) {
        const m = /^(-?[\d.]+)(px|%)$/.exec(String(len || '').trim());
        if (!m) return '0px';
        const v = -parseFloat(m[1]);
        return (v === 0 ? 0 : v) + m[2];
    };
    // an observer sees a box where its transform puts it, a view timeline sees the place in the layout:
    // how far the transform moves the top of the box, and how high the moved box is
    const moved = function (el, tf) {
        const r = el.getBoundingClientRect();
        const w = el.offsetWidth !== undefined ? el.offsetWidth : r.width;
        const h = el.offsetHeight !== undefined ? el.offsetHeight : r.height;
        const none = function (v) { return !v || v === 'none'; };
        if (none(tf.transform) && none(tf.translate) && none(tf.scale) && none(tf.rotate)) return { dy: 0, h: h };
        const probe = document.createElement('div');
        probe.setAttribute('data-save-as-mht-injected', '1');
        probe.style.cssText = 'all:initial;display:block;position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;';
        probe.style.width = w + 'px';
        probe.style.height = h + 'px';
        probe.style.transformOrigin = tf.origin;
        ['transform', 'translate', 'scale', 'rotate'].forEach(function (k) { if (!none(tf[k])) probe.style.setProperty(k, tf[k]); });
        root.appendChild(probe);
        const b = probe.getBoundingClientRect();
        probe.remove();
        return { dy: Math.abs(b.top) < vh ? b.top : 0, h: b.height };
    };
    // now = the transform at this moment, before = the transform while the block waits (first frame of its reveal)
    const shifts = function (s) {
        const cs = getComputedStyle(s);
        const now = { transform: cs.transform, translate: cs.translate, scale: cs.scale, rotate: cs.rotate, origin: cs.transformOrigin };
        const first = Object.assign({}, now);
        (s.getAnimations ? s.getAnimations() : []).forEach(function (a) {
            if (!a.animationName || !a.effect || !isFinite(a.effect.getTiming().iterations)) return;
            const k = a.effect.getKeyframes()[0];
            if (!k || k.computedOffset !== 0) return;
            ['transform', 'translate', 'scale', 'rotate'].forEach(function (n) { if (k[n] !== undefined) first[n] = k[n]; });
        });
        return { now: moved(s, now), before: moved(s, first) };
    };
    const flags = new Map(); // key -> flag
    const boxes = new Map(); // view box -> flags
    const targets = [];
    const flagFor = function (el) {
        const src = sourceOf(el);
        let s = src.el;
        while (s.parentElement && s.parentElement !== body && getComputedStyle(s).display === 'inline' && !/^(img|svg|video|canvas|iframe)$/i.test(s.tagName)) s = s.parentElement;
        if (!s.getClientRects().length) return null;
        let inset, t = 0, delay = 0, measured = true;
        const d = src.data;
        if (d && d.px !== undefined) {
            inset = d.px + 'px';
        } else if (d) {
            inset = neg(d.b);
            t = d.t || 0;
            delay = d.d || 0;
        } else if (common) {
            inset = neg(common.b);
            t = common.t || 0;
            measured = false;
        } else {
            inset = neg(opts.def);
            measured = false;
        }
        const r = s.getBoundingClientRect();
        const box = viewBox(s);
        // a block at the very end of the page can never rise above the lower margin: it starts when it is visible
        if (!measured) {
            const px = /%$/.test(inset) ? vh * parseFloat(inset) / 100 : parseFloat(inset);
            if (r.top + sy > docH - px - 2) inset = '0px';
        }
        const sh = shifts(s);
        let start = t > 0 ? 'entry-crossing ' + Math.round(t * 10000) / 100 + '%' : 'cover 0%';
        if (box !== s) start = 'cover ' + Math.round(r.top - sh.now.dy - box.getBoundingClientRect().top + sh.before.dy + t * sh.before.h) + 'px';
        else if (Math.abs(sh.before.dy) >= 1) start = 'cover ' + Math.round(sh.before.dy + t * sh.before.h) + 'px';
        let list = boxes.get(box);
        if (!list) {
            list = [];
            boxes.set(box, list);
        }
        const key = inset + '|' + start;
        let f = null;
        list.forEach(function (x) { if (x.key === key) f = x; });
        if (!f) {
            const n = flags.size + 1;
            f = { n: n, key: key, inset: inset, start: start };
            flags.set(n, f);
            list.push(f);
        }
        return { flag: f, delay: delay, measured: measured };
    };
    const all = body.getElementsByTagName('*');
    for (let i = 0; i < all.length && i < 20000; i++) {
        const el = all[i];
        try {
            if (skipTag[el.tagName] || el.hasAttribute('data-save-as-mht-injected') || (el.id && el.id.indexOf('__save_as_mht') === 0)) continue;
            const cs = getComputedStyle(el);
            if (!cs.animationName || cs.animationName === 'none') continue;
            const ents = readAnims(cs);
            let below;
            const picked = ents.filter(function (e) {
                const reveal = e.name.indexOf('__mht_tt') === 0;
                if (!reveal && (e.name === 'none' || e.name.indexOf('__mht_') === 0 || (e.st !== 'running' && e.st !== 'paused'))) return false;
                if (!(parseFloat(e.it) > 0) || !isFinite(parseFloat(e.it))) return false;
                if (e.tl && e.tl !== 'auto') return false;
                if (!(seconds(e.dur) > 0)) return false;
                if (reveal) return true;
                // blocks of the first screen play when the saved page is opened, as on the site
                if (below === undefined) below = cs.display !== 'none' && el.getClientRects().length > 0 && !fixedUp(el) && el.getBoundingClientRect().top + sy >= vh * 0.95;
                return below;
            });
            if (!picked.length) continue;
            const tr = flagFor(el);
            if (!tr) continue;
            picked.forEach(function (e) {
                if (e.name.indexOf('__mht_tt') === 0) rep.transitions++;
                if (tr.delay) e.del = (Math.round((seconds(e.del) * 1000 + tr.delay)) / 1000) + 's';
                // before the start the block shows the first frame
                if (e.fill === 'none') e.fill = 'backwards';
                else if (e.fill === 'forwards') e.fill = 'both';
            });
            targets.push({ el: el, ents: ents, picked: picked, flag: tr.flag });
            if (tr.measured) rep.measured++; else rep.assumed++;
        } catch (e) { }
    }
    if (!targets.length) return rep;
    let css = '';
    flags.forEach(function (f) {
        css += '@keyframes __mht_on' + f.n + '{from{--mht-on' + f.n + ':1}to{--mht-on' + f.n + ':1}}\n';
    });
    // the flags live on <html>, so that every block can ask for them
    const rcs = getComputedStyle(root);
    const rents = readAnims(rcs);
    const scope = rcs.getPropertyValue('timeline-scope').trim();
    const names = scope && scope !== 'none' ? splitTop(scope) : [];
    flags.forEach(function (f) {
        names.push('--mht-tr' + f.n);
        rents.push({ name: '__mht_on' + f.n, dur: 'auto', tim: 'linear', del: '0s', it: '1', dir: 'normal', fill: 'forwards', st: 'running', tl: '--mht-tr' + f.n, rs: f.start, re: 'exit-crossing 100%' });
    });
    root.setAttribute(AR, '1');
    css += 'html[' + AR + '="1"]{timeline-scope:' + names.join(',') + ' !important;' + decls(rents) + '}\n';
    let boxId = 0;
    boxes.forEach(function (list, box) {
        boxId++;
        const cs = getComputedStyle(box);
        const own = cs.getPropertyValue('view-timeline-name').trim();
        const n = [], ax = [], ins = [];
        if (own && own !== 'none') {
            const a = splitTop(cs.getPropertyValue('view-timeline-axis') || 'block');
            const s = splitTop(cs.getPropertyValue('view-timeline-inset') || 'auto');
            splitTop(own).forEach(function (x, k) {
                n.push(x);
                ax.push(a[k % a.length] || 'block');
                ins.push(s[k % s.length] || 'auto');
            });
        }
        list.forEach(function (f) {
            n.push('--mht-tr' + f.n);
            ax.push('block');
            ins.push('auto ' + f.inset);
        });
        box.setAttribute(AV, String(boxId));
        css += '[' + AV + '="' + boxId + '"]{view-timeline-name:' + n.join(',') + ' !important;view-timeline-axis:' + ax.join(',') + ' !important;view-timeline-inset:' + ins.join(',') + ' !important}\n';
    });
    let id = 0;
    targets.forEach(function (t) {
        id++;
        const states = function (value) {
            return t.ents.map(function (e) { return t.picked.indexOf(e) >= 0 ? value : e.st; }).join(',');
        };
        const waiting = t.ents.map(function (e) {
            return t.picked.indexOf(e) >= 0 ? Object.assign({}, e, { st: 'paused' }) : e;
        });
        const sel = '[' + A + '="' + id + '"]';
        t.el.setAttribute(A, String(id));
        css += sel + '{' + decls(waiting) + '}\n';
        css += '@container style(--mht-on' + t.flag.n + ': 1){' + sel + '{animation-play-state:' + states('running') + ' !important}}\n';
    });
    const style = document.createElement('style');
    style.setAttribute('data-save-as-mht-injected', '1');
    style.setAttribute('data-save-as-mht-auto', '1');
    style.textContent = css;
    (document.head || root).appendChild(style);
    rep.targets = targets.length;
    rep.triggers = flags.size;
    return rep;
}
// Runs inside the page: removes the temporary attributes of this patch
function mhtViewTriggerCleanupInPage() {
    const names = ['data-save-as-mht-sa', 'data-save-as-mht-sv', 'data-save-as-mht-sroot', 'data-save-as-mht-trg'];
    names.forEach(function (n) {
        document.querySelectorAll('[' + n + ']').forEach(function (el) { el.removeAttribute(n); });
    });
}
// Puts the recorder into a page that was opened before the extension was loaded (does nothing when it is there)
async function mhtTrigInstall(tabId) {
    if (!MHT_VIEW_TRIGGER) return;
    try {
        await chrome.scripting.executeScript({ target: { tabId: tabId }, world: 'MAIN', func: mhtTrgRecorderInPage });
    } catch (e) {
        console.warn('SaveAsMHT: view trigger recorder failed', e);
    }
}
async function mhtViewTriggerApply(tabId) {
    if (!MHT_VIEW_TRIGGER) return;
    try {
        const p = await chrome.scripting.executeScript({
            target: { tabId: tabId }, world: 'MAIN',
            func: function () { const a = window['__saveAsMhtTrg']; return a ? a.publish() : null; },
        });
        const r = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtViewTriggerApplyInPage, args: [{ def: MHT_TRIG_DEFAULT_MARGIN }] });
        console.log('SaveAsMHT: view trigger:', JSON.stringify({ records: p && p[0] && p[0].result, applied: r && r[0] && r[0].result }));
    } catch (e) {
        console.warn('SaveAsMHT: view trigger failed', e);
    }
}
async function mhtViewTriggerCleanup(tabId) {
    try {
        await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtViewTriggerCleanupInPage });
    } catch (e) { }
}
// Runs inside the page (MAIN world). Injected by the worker: right when a page is committed (chrome.webNavigation) and again before a capture.
// It changes nothing on the page: it only remembers by which rule a site starts the animation of an element (observer rootMargin / threshold,
// or how many pixels of the block were on the screen), see the notes of the patch MhtViewTrigger below.
function mhtTrgRecorderInPage() {
    'use strict';
    const W = window;
    const KEY = '__saveAsMhtTrg';
    if (W[KEY]) return;
    const OUT = 'data-save-as-mht-trg';
    const FINE_MS = 12000;
    const early = document.readyState === 'loading';
    const data = new WeakMap(); // element -> { io, late, px }
    const lastHit = new WeakMap(); // observed element -> the last "is intersecting" callback
    let sweepUntil = 0;
    let fine = false;
    let fineSpent = 0;
    let lastScroll = 0;
    let posCount = 0;
    let sweepStep = 0;
    let mo = null;

    const entryOf = function (el) {
        let d = data.get(el);
        if (!d) {
            d = { io: null, late: null, px: null };
            data.set(el, d);
        }
        return d;
    };
    const bottomMargin = function (cfg) {
        const p = String(cfg.m || '0px').trim().split(/\s+/);
        return p.length > 2 ? p[2] : p[0];
    };
    const makeIo = function (cfg, ratio, delay) {
        const list = cfg.t && cfg.t.length ? cfg.t : [0];
        let t = list[0];
        // several thresholds: the one that was crossed when the class changed
        if (list.length > 1 && ratio < 0.95) {
            list.forEach(function (x) { if (x <= ratio + 0.001) t = x; });
        }
        return { b: bottomMargin(cfg), t: t, d: Math.round(delay || 0) };
    };
    // a record of an observer that does not widen the screen wins over a "preload" observer
    const better = function (a, b) {
        return !a || (parseFloat(a.b) > 0 && parseFloat(b.b) <= 0);
    };
    const gained = function (r) {
        const now = r.target.getAttribute(r.attributeName);
        if (now === r.oldValue) return false;
        if (r.attributeName !== 'class') return now !== null;
        const old = ' ' + String(r.oldValue || '').replace(/\s+/g, ' ') + ' ';
        return String(now || '').split(/\s+/).some(function (c) { return c && old.indexOf(' ' + c + ' ') < 0; });
    };
    const byPosition = function (el) {
        const now = performance.now();
        // while the worker moves the page, only its small steps are a valid measurement
        if (now < sweepUntil) {
            if (!fine) return;
        } else if (now - lastScroll > 250) return;
        const d = data.get(el);
        if (d && d.io) return;
        if (posCount > 6000) return;
        posCount++;
        const r = el.getBoundingClientRect();
        if (!(r.height > 0)) return;
        const vh = W.innerHeight;
        const visible = vh - r.top;
        if (visible < -2 || visible > vh * 0.6) return;
        const e = entryOf(el);
        // between two small steps the real start lies somewhere inside the last step: take its middle
        const px = Math.round(Math.max(0, visible - (fine ? sweepStep / 2 : 0)));
        if (e.px === null || px < e.px) e.px = px;
    };
    const handle = function (records, hit) {
        for (let i = 0; i < records.length; i++) {
            const r = records[i];
            const el = r.target;
            if (!el || el.nodeType !== 1 || el === document.documentElement || el === document.body) continue;
            if (!gained(r)) continue;
            if (hit) {
                let found = null;
                for (let k = 0; k < hit.entries.length && !found; k++) {
                    const en = hit.entries[k];
                    if (en.isIntersecting && (en.target === el || en.target.contains(el))) found = en;
                }
                if (found) {
                    // the record belongs to the element that the observer watches: its box starts the animation
                    const subject = found.target;
                    const e = entryOf(subject);
                    const rec = makeIo(hit.cfg, found.intersectionRatio, 0);
                    if (better(e.io, rec)) e.io = rec;
                    continue;
                }
            }
            // the class is changed a moment after the callback (timer, framework re-render)
            let linked = false;
            for (let s = el, k = 0; s && k < 4 && !linked; s = s.parentElement, k++) {
                const h = lastHit.get(s);
                if (!h) continue;
                const age = performance.now() - h.time;
                if (age > 1500 || parseFloat(bottomMargin(h.cfg)) > 0) continue;
                const e = entryOf(s);
                if (!e.late) e.late = makeIo(h.cfg, h.ratio, age > 60 ? age : 0);
                linked = true;
            }
            if (!linked) byPosition(el);
        }
    };
    const flush = function () {
        if (mo) handle(mo.takeRecords(), null);
    };
    try {
        mo = new MutationObserver(function (list) {
            try { handle(list, null); } catch (e) { }
        });
        mo.observe(document, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['class', 'data-inview', 'data-visible', 'data-animated'] });
    } catch (e) { }
    W.addEventListener('scroll', function () { lastScroll = performance.now(); }, { capture: true, passive: true });

    const Native = W.IntersectionObserver;
    if (Native) {
        const configs = new WeakMap();
        try {
            W.IntersectionObserver = new Proxy(Native, {
                construct: function (target, args, newTarget) {
                    const cb = args[0];
                    if (typeof cb !== 'function') return Reflect.construct(target, args, newTarget);
                    const cfg = { m: '0px', t: [0] };
                    const wrapped = function (entries) {
                        try { flush(); } catch (e) { }
                        try {
                            return cb.apply(this, arguments);
                        } finally {
                            try {
                                const now = performance.now();
                                entries.forEach(function (en) {
                                    if (en.isIntersecting) lastHit.set(en.target, { cfg: cfg, ratio: en.intersectionRatio, time: now });
                                });
                                handle(mo.takeRecords(), { cfg: cfg, entries: entries });
                            } catch (e) { }
                        }
                    };
                    const passed = Array.prototype.slice.call(args);
                    passed[0] = wrapped;
                    const obs = Reflect.construct(target, passed, newTarget);
                    try {
                        cfg.m = obs.rootMargin;
                        cfg.t = Array.prototype.slice.call(obs.thresholds);
                        configs.set(obs, cfg);
                    } catch (e) { }
                    return obs;
                }
            });
        } catch (e) { }
    }

    W[KEY] = {
        early: early,
        // small virtual steps between two positions of the worker's sweep: measures the blocks that no observer record covers (scroll listeners)
        sweep: async function (from, to, vh, move, raf) {
            sweepUntil = performance.now() + 60000;
            fine = false;
            if (fineSpent >= FINE_MS || !(to > from)) return;
            const t0 = performance.now();
            const step = Math.max(24, Math.round(vh * 0.04));
            for (let v = from; v < to && fineSpent + (performance.now() - t0) < FINE_MS;) {
                sweepStep = Math.min(step, to - v);
                v += sweepStep;
                fine = true;
                move(v);
                await raf();
                await raf();
                flush();
                fine = false;
            }
            fineSpent += performance.now() - t0;
        },
        // a reveal made with a CSS transition: the same duration, delay and easing, written as keyframes
        transitions: function (el, props, from, to) {
            try {
                const cs = getComputedStyle(el);
                const split = function (s) {
                    const out = [];
                    let depth = 0, cur = '';
                    for (let i = 0; i < s.length; i++) {
                        const ch = s.charAt(i);
                        if (ch === '(') depth++;
                        else if (ch === ')') depth--;
                        if (ch === ',' && depth === 0) {
                            out.push(cur.trim());
                            cur = '';
                        } else cur += ch;
                    }
                    out.push(cur.trim());
                    return out;
                };
                const sec = function (s) {
                    const v = parseFloat(s);
                    if (!isFinite(v)) return 0;
                    return /ms$/.test(s) ? v / 1000 : v;
                };
                // a block that has its own finite CSS animation below the first screen is replayed by that animation
                const own = split(cs.animationName);
                const its = split(cs.animationIterationCount);
                const finite = own.some(function (n, i) { return n !== 'none' && n.indexOf('__mht_') !== 0 && its[i % its.length] !== 'infinite'; });
                if (finite && el.getBoundingClientRect().top + W.scrollY >= W.innerHeight * 0.95) return [];
                const tp = split(cs.transitionProperty), td = split(cs.transitionDuration), tl = split(cs.transitionDelay), tf = split(cs.transitionTimingFunction);
                const val = function (s, p) {
                    if (p.k === 't') return s.e[p.j] || 'initial';
                    return s.x[p.name] || (s.cx && s.cx[p.name]) || 'unset';
                };
                const groups = new Map();
                const instant = [];
                let covered = 0;
                props.forEach(function (p) {
                    let at = -1;
                    tp.forEach(function (n, i) {
                        if (n === 'all' || n === p.name || (n.length > 2 && p.name.indexOf(n + '-') === 0)) at = i;
                    });
                    const dur = at < 0 ? 0 : sec(td[at % td.length]);
                    if (!(dur > 0)) {
                        instant.push(p);
                        return;
                    }
                    const g = { dur: dur + 's', del: sec(tl[at % tl.length]) + 's', tim: tf[at % tf.length], props: [] };
                    const k = g.dur + '|' + g.del + '|' + g.tim;
                    if (!groups.has(k)) groups.set(k, g);
                    groups.get(k).props.push(p);
                    if (p.name !== 'visibility' && p.name !== 'display' && p.name !== 'z-index') covered++;
                });
                if (!covered) return null;
                const list = Array.from(groups.values());
                if (instant.length) list.push({ dur: '0.001s', del: '0s', tim: 'linear', props: instant });
                return list.map(function (g) {
                    const decl = function (s) {
                        return g.props.map(function (p) { return p.name + ':' + val(s, p) + ';'; }).join('');
                    };
                    return { dur: g.dur, del: g.del, tim: g.tim, body: '/*tt*/0%{' + decl(from) + '}100%{' + decl(to) + '}' };
                });
            } catch (e) {
                return null;
            }
        },
        // writes the records into temporary attributes, the worker's own (isolated) world reads them
        publish: function () {
            flush();
            sweepUntil = 0;
            fine = false;
            fineSpent = 0;
            let io = 0, pos = 0;
            const all = document.getElementsByTagName('*');
            for (let i = 0; i < all.length; i++) {
                const d = data.get(all[i]);
                if (!d) continue;
                const rec = d.io || d.late || (d.px !== null ? { px: d.px } : null);
                if (!rec) continue;
                if (rec.px === undefined) io++; else pos++;
                all[i].setAttribute(OUT, JSON.stringify(rec));
            }
            return { early: early, observer: io, position: pos };
        }
    };
}
// The recorder must be in the page before the site's scripts create their observers: inject it when the page is committed
function mhtTrgEarly(tabId) {
    try {
        chrome.scripting.executeScript({ target: { tabId: tabId, frameIds: [0] }, world: 'MAIN', injectImmediately: true, func: mhtTrgRecorderInPage }).catch(function () { });
    } catch (e) { }
}
if (chrome.webNavigation && chrome.webNavigation.onCommitted) {
    chrome.webNavigation.onCommitted.addListener(function (d) {
        if (MHT_VIEW_TRIGGER && d.frameId === 0 && /^(https?|file):/.test(d.url || '')) mhtTrgEarly(d.tabId);
    });
}
// === END MhtViewTrigger ===

// === MHT virtual slots (patch MhtVirtualSlots, patch MhtGhostSlots2, patch MhtSlotRecorder, patch MhtUnhideSlots, patch MhtSlotSentinel) ===
// Some feeds (Facebook groups, for example) keep a post in the DOM only while it is near the screen. A post that
// is scrolled away is replaced by an EMPTY box (an inline min-height keeps its place). pageCapture saves the DOM, so
// the saved .mht had the few mounted posts and empty boxes (blank space) instead of all the others.
// What this patch does (nothing of the site is changed for good):
//  1) before the scroll sweep of patch MhtAnimState a MutationObserver keeps every subtree that the site REMOVES when the
//     place stays as an empty box. Two ways are known (patch MhtGhostSlots2 added the second one):
//       a) the box itself is emptied (the same element stays, its children are removed);
//       b) the whole post element is REPLACED by a NEW empty placeholder element (React and similar frameworks mount a
//          different component: the old node leaves the DOM, a new empty node with min-height takes its place).
//  2) a slot is not only remembered as an element: its PLACE in the tree is remembered too (a chain of ancestors and the
//     child indexes down to the slot). When the site swapped the element in the meantime, the current element at that place
//     is found again. So it does not matter whether the site re-uses the node or makes a new one.
//  3) right before the other preparations of the capture a box that is still empty gets a copy of what it showed
//     (the copy is marked data-save-as-mht-injected and is removed right after the capture). A box that the site filled
//     again by itself keeps its own content. Right before the capture the check is repeated (a box emptied again by the site
//     gets its copy, copies in boxes that the site filled are dropped).
//  4) such boxes (and their direct children) are not written as scroll-driven animations by patch MhtMotion: mounting and
//     unmounting a post is not an animation.
//  5) (patch MhtSlotRecorder) the content script dist/mht-slot-recorder.js keeps, while the user scrolls, the content of every
//     post that the site throws away. 'start' takes it over (only for the same page address). A copy goes only into a box whose
//     height matches the height that was kept with it. After 'restore' a watcher puts the copy back at once when the site swaps a
//     box for a new placeholder during the capture. 'finish' writes a report into <meta name="save-as-mht-debug"> of the saved file.
//  6) (patch MhtUnhideSlots) Facebook does NOT remove a post that was scrolled away: it keeps the whole post inside the placeholder
//     box (data-virtualized="true", inline min-height) but HIDDEN with the attribute hidden (or an inline display:none). Chrome's
//     MHTML writer drops every element that has the attribute hidden, so the box came out empty in the .mht. In 'restore' (before
//     patch MhtFreezeHidden) every place-keeping box (data-virtualized="true" / data-virtual="true" / inline min-height or height)
//     whose content is completely hidden (all children, also through up to 3 single wrappers) and big (12+ elements) is shown:
//     the attribute hidden and an inline display:none are removed. A watcher removes them again if the site puts them back
//     during the capture. 'stop' puts back the exact old values. The copies written by 'restore' never carry hidden either.
//  7) (patch MhtSlotSentinel) a box counts as EMPTY also when it holds only a few small hidden elements (no text): Facebook
//     removes the post but leaves a small hidden element in the box, so before this patch no box was seen as empty and nothing
//     was recorded, scrolled to or copied. The report in the saved file has a sample of such a box (census.sample).
// Set MHT_VIRTUAL_SLOTS to false to switch the patch off.
const MHT_VIRTUAL_SLOTS = true;
const MHT_VS_MIN_ELEMENTS = 12;
const MHT_VS_MIN_SLOT_PX = 60;
const MHT_VS_MAX_SLOTS = 800;
const MHT_VS_MAX_NODES = 250000;
const MHT_VS_KEEP_MS = 300000;
// Runs inside the page (MAIN world, the same world as the scroll sweep). op: 'start' | 'restore' | 'finish' | 'stop'
function mhtVsInPage(op, opts) {
    const W = window;
    const KEY = '__saveAsMhtVs';
    const INJ = 'data-save-as-mht-injected';
    const skipTag = { SCRIPT: 1, STYLE: 1, LINK: 1, META: 1, TITLE: 1, BASE: 1, HEAD: 1, TEMPLATE: 1, NOSCRIPT: 1 };
    const ours = function (n) {
        return n.nodeType === 1 && (n.hasAttribute(INJ) || n.hasAttribute('data-save-as-mht-sr') || (!!n.id && String(n.id).indexOf('__save_as_mht') === 0));
    };
    const inlinePx = function (el, prop) {
        const m = new RegExp('(?:^|;)\\s*' + prop + '\\s*:\\s*([\\d.]+)px', 'i').exec(el.getAttribute('style') || '');
        return m ? parseFloat(m[1]) : 0;
    };
    // shows nothing: no text and no children, or only a few small HIDDEN children (Facebook leaves a small hidden element
    // in the box of a post that was scrolled away; patch MhtSlotSentinel)
    const quietKid = function (c) {
        return !!skipTag[c.tagName] || c.hasAttribute('hidden') || /(?:^|;)\s*display\s*:\s*none/i.test(c.getAttribute('style') || '');
    };
    const isEmpty = function (el) {
        if (el.childElementCount === 0) return (el.textContent || '').trim() === '';
        let n = 0;
        for (let c = el.firstElementChild; c; c = c.nextElementSibling) {
            if (ours(c) || !quietKid(c)) return false;
            n += 1 + c.getElementsByTagName('*').length;
            if (n >= 12) return false;
        }
        for (let t = el.firstChild; t; t = t.nextSibling) if (t.nodeType === 3 && t.nodeValue.trim()) return false;
        return true;
    };
    const sigOf = function (el) { return el.tagName + '|' + (el.getAttribute('class') || ''); };
    // an empty box that keeps a place for content (a placeholder of a virtual list)
    const slotLike = function (el) {
        if (!el || el.nodeType !== 1 || skipTag[el.tagName] || ours(el) || !isEmpty(el)) return false;
        const v = el.getAttribute('data-virtualized') || el.getAttribute('data-virtual');
        if (v === 'true') return true;
        return Math.max(inlinePx(el, 'min-height'), inlinePx(el, 'height')) >= opts.minSlotPx;
    };
    const kids = function (p) {
        const a = [];
        for (let c = p.firstElementChild; c; c = c.nextElementSibling) if (!ours(c)) a.push(c);
        return a;
    };
    // the place of an element in the tree: the ancestors and the child indexes down to it
    const locOf = function (el) {
        const chain = [];
        const path = [];
        let n = el;
        for (let d = 0; d < 8 && n && n.parentElement && n !== document.body && n !== document.documentElement; d++) {
            const p = n.parentElement;
            path.push(kids(p).indexOf(n));
            chain.push(p);
            n = p;
        }
        return { chain: chain, path: path, tag: el.tagName, sig: sigOf(el) };
    };
    // the element that is at that place NOW (the site may have swapped the element)
    const resolve = function (loc) {
        if (!loc || !loc.chain) return null;
        for (let k = 0; k < loc.chain.length; k++) {
            const a = loc.chain[k];
            if (!a || !a.isConnected) continue;
            let n = a;
            for (let j = k; j >= 0 && n; j--) {
                const i = loc.path[j];
                if (i < 0) return null;
                n = kids(n)[i] || null;
            }
            return n && n.tagName === loc.tag ? n : null;
        }
        return null;
    };
    const old = W[KEY];
    // (patch MhtFeedFill) 'Loading...' placeholders of a feed (grey skeleton forms) are not saved: hidden for the capture.
    // Only a block without any text, picture or field is hidden (the biggest such block around the loading mark).
    const LOADA = 'data-save-as-mht-loader';
    const LOADING = /^(?:loading|\u0437\u0430\u0433\u0440\u0443\u0437\u043a\u0430|cargando|carregando|chargement|wird geladen|laden|y\u00fckleniyor|caricamento|\u0142adowanie|\u52a0\u8f7d|\u8f09\u5165|\u8aad\u307f\u8fbc\u307f|\ub85c\ub529)/i;
    const blankBlock = function (el) {
        if ((el.innerText || '').replace(/[\s.\u2026]+/g, '') !== '') return false;
        return !el.querySelector('img,video,canvas,iframe,picture,object,embed,input,textarea,select,a[href],[contenteditable="true"]');
    };
    const hideLoaders = function () {
        let n = 0;
        const marks = document.querySelectorAll('[data-visualcompletion="loading-state"],[role="progressbar"]:not([aria-valuenow]),[aria-busy="true"],[aria-label]');
        for (let i = 0; i < marks.length && i < 20000; i++) {
            const m = marks[i];
            try {
                if (!m.matches('[data-visualcompletion="loading-state"],[role="progressbar"]:not([aria-valuenow]),[aria-busy="true"]') && !LOADING.test((m.getAttribute('aria-label') || '').trim())) continue;
                if (skipTag[m.tagName] || ours(m) || m.closest('[' + LOADA + ']') || m.closest('[' + INJ + ']') || !blankBlock(m)) continue;
                let top = m;
                for (let k = 0, p = m.parentElement; k < 8 && p && p !== document.body && p !== document.documentElement; k++, p = p.parentElement) {
                    if (!blankBlock(p)) break;
                    top = p;
                }
                if (top.offsetHeight < 40 || top.offsetWidth < 100) continue;
                top.setAttribute(LOADA, top.hasAttribute('style') ? 'S' + top.getAttribute('style') : 'N');
                top.style.setProperty('display', 'none', 'important');
                n++;
            } catch (e) { }
        }
        return n;
    };
    const showLoaders = function () {
        document.querySelectorAll('[' + LOADA + ']').forEach(function (el) {
            const v = el.getAttribute(LOADA) || 'N';
            if (v.charAt(0) === 'S') el.setAttribute('style', v.slice(1)); else el.removeAttribute('style');
            el.removeAttribute(LOADA);
        });
    };
    if (op === 'start') {
        if (old && old.stop) { try { old.stop(); } catch (e) { } }
        const st = { map: new Map(), added: [], total: 0, mo: null, timer: 0, done: false, stop: null, slot: null, seen: new WeakSet(), anchors: new WeakSet() };
        st.locOf = locOf;
        st.resolve = resolve;
        st.slotLike = slotLike;
        st.sigOf = sigOf;
        st.stop = function () {
            try { showLoaders(); } catch (e) { } // patch MhtFeedFill
            if (st.done) return;
            try { if (st.unhideUndo) st.unhideUndo(); } catch (e) { }
            st.done = true;
            try { st.mo.disconnect(); } catch (e) { }
            try { if (st.keeper) st.keeper.disconnect(); } catch (e) { }
            clearTimeout(st.timer);
            st.added.forEach(function (el) { try { el.remove(); } catch (e) { } });
            st.added.length = 0;
            st.map.clear();
            try { if (W[KEY] === st) delete W[KEY]; } catch (e) { W[KEY] = null; }
        };
        // keeps what a slot showed (the bigger copy wins); used by patch MhtGhostSlots too
        st.put = function (key, nodes, n, loc, h) {
            if (st.done || !key) return false;
            const prev = st.map.get(key);
            if (prev && prev.n > n * 1.1) return true;
            if (!prev && st.map.size >= opts.maxSlots) return false;
            if (st.total - (prev ? prev.n : 0) + n > opts.maxNodes) return false;
            if (prev) st.total -= prev.n;
            const l = loc || (prev && prev.loc) || null;
            st.map.set(key, { nodes: nodes, n: n, loc: l, h: h || (prev && prev.h) || 0 });
            st.total += n;
            st.seen.add(key);
            if (l && l.chain && l.chain[0]) st.anchors.add(l.chain[0]);
            return true;
        };
        // used by patch MhtMotion: true for an unmounted / remounted box, for its direct children and for the boxes of a slot place
        st.slot = function (el) {
            if (!el || st.done) return false;
            if (st.map.has(el) || st.seen.has(el)) return true;
            const p = el.parentElement;
            return !!(p && (st.map.has(p) || st.seen.has(p) || st.anchors.has(p)));
        };
        st.mo = new MutationObserver(function (list) {
            const touched = new Map();
            for (let i = 0; i < list.length; i++) {
                const r = list[i];
                if (r.type !== 'childList') continue;
                const t = r.target;
                if (!t || t.nodeType !== 1 || skipTag[t.tagName] || ours(t)) continue;
                let g = touched.get(t);
                for (let k = 0; k < r.removedNodes.length; k++) {
                    const n = r.removedNodes[k];
                    if (n.nodeType !== 1 || skipTag[n.tagName] || ours(n)) continue;
                    if (!g) { g = { nodes: [], n: 0, added: [] }; touched.set(t, g); }
                    g.nodes.push(n);
                    g.n += 1 + n.getElementsByTagName('*').length;
                }
                for (let k = 0; k < r.addedNodes.length; k++) {
                    const n = r.addedNodes[k];
                    if (n.nodeType !== 1 || skipTag[n.tagName] || ours(n)) continue;
                    if (!g) { g = { nodes: [], n: 0, added: [] }; touched.set(t, g); }
                    g.added.push(n);
                }
            }
            touched.forEach(function (g, t) {
                if (g.n < opts.minElements) return;
                if (isEmpty(t)) {
                    // a) the box is empty now and keeps its place (an inline min-height / height, or it still has a height)
                    const h = Math.max(t.offsetHeight || 0, inlinePx(t, 'min-height'), inlinePx(t, 'height'));
                    if (h < opts.minSlotPx) {
                        // (patch MhtFeedFill2) the site may give the empty box its height a moment later: look again
                        st.moLow = (st.moLow || 0) + 1;
                        // (patch MhtFeedFill3) a box already marked as unloaded is kept at once; any other one is kept aside
                        // until the save (Facebook gives the emptied box its height and mark only later, seconds later)
                        const vv = t.getAttribute('data-virtualized') || t.getAttribute('data-virtual');
                        if (vv === 'true') {
                            if (st.put(t, g.nodes, g.n, locOf(t), 0)) st.moV = (st.moV || 0) + 1;
                            return;
                        }
                        if (!st.pend) st.pend = [];
                        if (st.pend.length < 400) st.pend.push({ t: t, nodes: g.nodes, n: g.n, loc: locOf(t) });
                        const tt = t;
                        const nodes = g.nodes;
                        const cnt = g.n;
                        setTimeout(function () {
                            try {
                                if (st.done || !tt.isConnected || !isEmpty(tt)) return;
                                const h2 = Math.max(tt.offsetHeight || 0, inlinePx(tt, 'min-height'), inlinePx(tt, 'height'));
                                if (h2 >= opts.minSlotPx && st.put(tt, nodes, cnt, locOf(tt), h2)) st.moLate = (st.moLate || 0) + 1;
                            } catch (e) { }
                        }, 120);
                        return;
                    }
                    if (st.put(t, g.nodes, g.n, locOf(t), h)) st.moA = (st.moA || 0) + 1; // patch MhtFeedFill2: counted for the report
                    return;
                }
                // b) the content element was replaced by a NEW empty placeholder element
                const ph = g.added.filter(function (a) { return a.parentElement === t && slotLike(a); });
                if (ph.length !== 1) return;
                const p = ph[0];
                let best = null;
                let bn = 0;
                g.nodes.forEach(function (n) {
                    if (n.isConnected) return;
                    const c = 1 + n.getElementsByTagName('*').length;
                    if (c > bn) { bn = c; best = n; }
                });
                if (!best || bn < opts.minElements) return;
                let nodes;
                let cnt;
                if (sigOf(best) === sigOf(p)) {
                    nodes = [];
                    for (let c = best.firstElementChild; c; c = c.nextElementSibling) if (!skipTag[c.tagName] && !ours(c)) nodes.push(c);
                    cnt = bn - 1;
                } else {
                    nodes = [best];
                    cnt = bn;
                }
                if (!nodes.length) return;
                st.seen.add(best);
                if (st.put(p, nodes, cnt, locOf(p), Math.max(inlinePx(p, 'min-height'), inlinePx(p, 'height')))) st.moB = (st.moB || 0) + 1; // patch MhtFeedFill2
            });
        });
        st.mo.observe(document.documentElement, { childList: true, subtree: true });
        // the content kept by the recorder while the user was scrolling (patch MhtSlotRecorder)
        st.diag = { rec: { present: false, entries: 0, adopted: 0, otherPage: 0 } };
        try {
            const R = W.__saveAsMhtRec;
            if (R && R.map) {
                const pk = location.origin + location.pathname;
                st.diag.rec.present = true;
                st.diag.rec.entries = R.map.size;
                st.diag.rec.seen = R.seen || 0;
                R.map.forEach(function (r, k) {
                    if (r.page !== pk) { st.diag.rec.otherPage++; return; }
                    if (st.put(k, r.nodes, r.n, r.loc, r.h)) st.diag.rec.adopted++;
                });
            }
        } catch (e) { st.diag.rec.error = String(e && e.message || e); }
        // fail-safe: the memory is given back even if the worker never calls the cleanup
        st.timer = setTimeout(st.stop, opts.keepMs || 300000);
        W[KEY] = st;
        return { on: true, rec: st.diag.rec };
    }
    const cur = old;
    // (patch MhtFeedFill3) the boxes emptied while the worker jumped through the page that got their height (or the mark
    // data-virtualized="true") only later: the content caught at the moment they were emptied goes into the store now
    const adoptPending = function () {
        const r = { waiting: 0, adopted: 0, filled: 0, gone: 0, notSlot: 0 };
        const list = cur.pend || [];
        const again = [];
        cur.pend = [];
        r.waiting = list.length;
        for (let i = list.length - 1; i >= 0; i--) {
            const p = list[i];
            try {
                const k = p.t.isConnected ? p.t : resolve(p.loc);
                if (!k) { r.gone++; continue; }
                if (!isEmpty(k)) { r.filled++; again.push(p); continue; }
                // (patch MhtFeedFill4) the site may empty an inner wrapper of the post (and hide it): the place of the post is the
                // empty box around it (with the mark or the height); the copy keeps the wrapper (a shown copy of it)
                let s = k;
                for (let up = 0; up < 4 && s && !slotLike(s); up++) {
                    const q = s.parentElement;
                    s = (q && q !== document.body && q !== document.documentElement && isEmpty(q)) ? q : null;
                }
                if (!s || !slotLike(s)) { r.notSlot++; again.push(p); continue; }
                if (cur.map.has(s)) continue;
                let nodes = p.nodes;
                let cnt = p.n;
                for (let c = k; c && c !== s; c = c.parentElement) {
                    const w = c.cloneNode(false);
                    w.removeAttribute('hidden');
                    w.removeAttribute('id');
                    const ps = w.getAttribute('data-save-as-mht-prev-style');
                    if (ps !== null) {
                        w.removeAttribute('data-save-as-mht-prev-style');
                        if (ps.charAt(0) === 'S') w.setAttribute('style', ps.slice(1)); else w.removeAttribute('style');
                    }
                    if (w.style && w.style.getPropertyValue('display') === 'none') w.style.removeProperty('display');
                    nodes.forEach(function (n) { if (!n.isConnected) w.appendChild(n.cloneNode(true)); });
                    if (!w.firstChild) break;
                    nodes = [w];
                    cnt++;
                }
                if (s !== k) r.up = (r.up || 0) + 1;
                const h = Math.max(s.offsetHeight || 0, inlinePx(s, 'min-height'), inlinePx(s, 'height'));
                if (cur.put(s, nodes, cnt, locOf(s), h)) r.adopted++;
            } catch (e) { }
        }
        cur.pend = again.reverse().slice(-400).concat(cur.pend);
        cur.pendAdopted = (cur.pendAdopted || 0) + r.adopted;
        if (r.waiting || !cur.pendLast) cur.pendLast = r; // patch MhtFeedFill4: the last pass that had something to do
        return r;
    };
    if (!cur || cur.done) return { slots: 0 };
    // --- patch MhtUnhideSlots: content kept hidden inside a place-keeping box ---
    const UNH = 'data-save-as-mht-unhid';
    const isHidden = function (c) {
        return c.hasAttribute('hidden') || /(?:^|;)\s*display\s*:\s*none/i.test(c.getAttribute('style') || '');
    };
    const placeKeeper = function (el) {
        const v = el.getAttribute('data-virtualized') || el.getAttribute('data-virtual');
        if (v === 'true') return true;
        return Math.max(inlinePx(el, 'min-height'), inlinePx(el, 'height')) >= opts.minSlotPx;
    };
    // the hidden children that make up the whole content of the box (through up to 3 single wrappers), or null
    const hiddenContent = function (box) {
        let p = box;
        for (let d = 0; d < 4; d++) {
            const k = kids(p);
            if (!k.length) return null;
            let text = '';
            for (let t = p.firstChild; t; t = t.nextSibling) if (t.nodeType === 3) text += t.nodeValue;
            if (text.trim()) return null;
            if (k.every(isHidden)) return k;
            if (k.length !== 1 || isHidden(k[0])) return null;
            p = k[0];
        }
        return null;
    };
    const unhideOne = function (c) {
        if (!cur.unhid) cur.unhid = [];
        if (!c.hasAttribute(UNH)) {
            cur.unhid.push({ el: c, hidden: c.getAttribute('hidden'), style: c.getAttribute('style') });
            c.setAttribute(UNH, '1');
        }
        if (c.hasAttribute('hidden')) c.removeAttribute('hidden');
        if (/(?:^|;)\s*display\s*:\s*none/i.test(c.getAttribute('style') || '')) c.style.removeProperty('display');
        if (cur.unhideMo) { try { cur.unhideMo.observe(c, { attributes: true, attributeFilter: ['hidden', 'style'] }); } catch (e) { } }
    };
    const unhidePass = function () {
        const rep = { boxes: 0, elements: 0, nodes: 0 };
        if (!cur.unhideMo) {
            // the site may hide them again during the capture: show them again at once
            cur.unhideMo = new MutationObserver(function (list) {
                if (cur.done) return;
                for (let i = 0; i < list.length; i++) {
                    const t = list[i].target;
                    if (t && t.nodeType === 1 && t.hasAttribute(UNH) && isHidden(t)) { unhideOne(t); cur.rehid = (cur.rehid || 0) + 1; }
                }
            });
        }
        const boxes = document.querySelectorAll('[data-virtualized="true"],[data-virtual="true"],[style*="height"]');
        for (let i = 0; i < boxes.length && i < 30000; i++) {
            const b = boxes[i];
            if (skipTag[b.tagName] || ours(b) || !placeKeeper(b)) continue;
            const hid = hiddenContent(b);
            if (!hid) continue;
            let n = 0;
            hid.forEach(function (c) { n += 1 + c.getElementsByTagName('*').length; });
            if (n < opts.minElements) continue;
            hid.forEach(unhideOne);
            cur.seen.add(b);
            rep.boxes++;
            rep.elements += hid.length;
            rep.nodes += n;
        }
        return rep;
    };
    const unhideUndo = function () {
        try { if (cur.unhideMo) cur.unhideMo.disconnect(); } catch (e) { }
        (cur.unhid || []).forEach(function (u) {
            try {
                if (u.hidden === null) u.el.removeAttribute('hidden'); else u.el.setAttribute('hidden', u.hidden);
                if (u.style === null) u.el.removeAttribute('style'); else u.el.setAttribute('style', u.style);
                u.el.removeAttribute(UNH);
            } catch (e) { }
        });
        cur.unhid = [];
    };
    if (!cur.unhideUndo) cur.unhideUndo = unhideUndo;
    // writes the copies into the boxes that are empty now (one copy per place, the biggest one)
    const restorePass = function () {
        const rep = { slots: cur.map.size, restored: 0, alreadyFilled: 0, swapped: 0, detached: 0, mismatch: 0, nodes: 0 };
        const best = new Map();
        cur.map.forEach(function (rec, key) {
            let t = key.isConnected ? key : null;
            if (!t) {
                t = resolve(rec.loc);
                if (t && !(slotLike(t) || !isEmpty(t))) t = null;
                if (t) rep.swapped++;
            }
            if (!t) { rep.detached++; return; }
            if (rec.h && isEmpty(t)) {
                // the copy must fit the box: the site keeps the height of the post in the placeholder
                const ph = Math.max(inlinePx(t, 'min-height'), inlinePx(t, 'height'));
                if (ph && (ph < rec.h * 0.6 || ph > rec.h * 1.6)) { rep.mismatch++; return; }
            }
            const b = best.get(t);
            if (!b || b.n < rec.n) best.set(t, rec);
        });
        best.forEach(function (rec, t) {
            if (!isEmpty(t)) { rep.alreadyFilled++; return; }
            const frag = document.createDocumentFragment();
            let put = 0;
            rec.nodes.forEach(function (n) {
                if (n.isConnected) return;
                const c = n.cloneNode(true);
                if (c.hasAttribute('hidden')) c.removeAttribute('hidden');
                if (isHidden(c)) c.style.removeProperty('display');
                c.setAttribute(INJ, '1');
                c.setAttribute('data-save-as-mht-copy', '1'); // patch MhtLinksFix2
                cur.added.push(c);
                frag.appendChild(c);
                put++;
            });
            if (!put) return;
            const fresh = Array.prototype.slice.call(frag.children); // patch MhtFeedFill5
            t.appendChild(frag);
            // (patch MhtFeedFill5) a copy hidden by a class of the site (the copy of a post wrapper the site had hidden when it
            // unloaded the post) is shown: it stayed invisible and the place of the post stayed empty in the saved page
            fresh.forEach(function (c) {
                try {
                    if (window.getComputedStyle(c).display === 'none') {
                        c.style.setProperty('display', /^(?:SPAN|A|B|I|EM|STRONG|LABEL|SMALL)$/.test(c.tagName) ? 'inline' : 'block', 'important');
                        cur.shownCopies = (cur.shownCopies || 0) + 1;
                    }
                } catch (e) { }
            });
            cur.seen.add(t);
            rep.restored++;
            rep.nodes += rec.n;
        });
        return rep;
    };
    // puts the copy back at once when the site swaps a box for a new placeholder (or empties it) during the capture
    const startKeeper = function () {
        if (cur.keeper) return;
        cur.kept = 0;
        let pending = false;
        cur.keeper = new MutationObserver(function (list) {
            if (pending || cur.done) return;
            let hit = false;
            for (let i = 0; i < list.length && !hit; i++) {
                const r = list[i];
                if (r.type !== 'childList') continue;
                for (let k = 0; k < r.addedNodes.length && !hit; k++) {
                    const n = r.addedNodes[k];
                    if (n.nodeType !== 1 || ours(n)) continue;
                    if (slotLike(n)) { hit = true; break; }
                    const all = n.getElementsByTagName('*');
                    if (all.length <= 12) for (let j = 0; j < all.length; j++) if (slotLike(all[j])) { hit = true; break; }
                }
                if (!hit && r.removedNodes.length && r.target && r.target.nodeType === 1 && cur.seen.has(r.target) && isEmpty(r.target)) hit = true;
            }
            if (!hit) return;
            pending = true;
            Promise.resolve().then(function () {
                pending = false;
                if (cur.done) return;
                try { cur.kept += restorePass().restored; } catch (e) { }
            });
        });
        cur.keeper.observe(document.documentElement, { childList: true, subtree: true });
    };
    const census = function () {
        const c = { emptySlots: 0, copiedSlots: 0, virtualizedTrue: 0, hiddenSlots: 0, shownSlots: 0 };
        const list = document.querySelectorAll('[data-virtualized],[data-virtual],[style*="height"]');
        for (let i = 0; i < list.length && i < 30000; i++) {
            const el = list[i];
            if (ours(el)) continue;
            const v = el.getAttribute('data-virtualized') || el.getAttribute('data-virtual');
            if (v === 'true') {
                c.virtualizedTrue++;
                if (!c.sample) {
                    let inner = '';
                    for (let k = el.firstElementChild; k; k = k.nextElementSibling) if (!ours(k)) inner += k.outerHTML.slice(0, 300) + ' | ';
                    c.sample = { kids: el.childElementCount, els: el.getElementsByTagName('*').length, text: (el.textContent || '').trim().length, inner: inner.slice(0, 900) };
                }
            }
            if (slotLike(el)) c.emptySlots++;
            else if (el.querySelector(':scope > [' + INJ + ']')) c.copiedSlots++;
            else if (placeKeeper(el) && hiddenContent(el)) c.hiddenSlots++;
            else if (el.querySelector('[' + UNH + ']')) c.shownSlots++;
        }
        return c;
    };
    if (op === 'restore') {
        cur.diag = cur.diag || {};
        try { cur.diag.censusBefore = census(); } catch (e) { }
        cur.diag.unhide = unhidePass();
        try { adoptPending(); } catch (e) { } // patch MhtFeedFill3
        const r = restorePass();
        r.unhidden = cur.diag.unhide.boxes;
        cur.diag.restore = r;
        startKeeper();
        return r;
    }
    if (op === 'finish') {
        // a box that the site filled again by itself while the worker was busy: its own content wins
        let dropped = 0;
        const keep = [];
        cur.added.forEach(function (c) {
            const p = c.parentElement;
            if (!p || !c.isConnected) { try { c.remove(); } catch (e) { } return; }
            let own = false;
            for (let e = p.firstElementChild; e; e = e.nextElementSibling) {
                if (!e.hasAttribute(INJ) && !quietKid(e)) { own = true; break; }
            }
            if (own) { c.remove(); dropped++; } else keep.push(c);
        });
        cur.added = keep;
        // a box that the site emptied again (or swapped for a new placeholder) after 'restore' gets its copy now
        const un2 = unhidePass();
        try { adoptPending(); } catch (e) { } // patch MhtFeedFill3
        const again = restorePass();
        const loaders = hideLoaders(); // patch MhtFeedFill
        const out = { loaders: loaders, kept: keep.length, dropped: dropped, again: again.restored, swapped: again.swapped, mismatch: again.mismatch, keeper: cur.kept || 0, unhiddenAgain: un2.boxes, rehid: cur.rehid || 0 };
        // the report goes into the saved file (removed from the live page right after the capture)
        try {
            const d = cur.diag || {};
            d.finish = out;
            d.census = census();
            d.ghost = cur.ghostRep || null;
            d.mo = { emptied: cur.moA || 0, replaced: cur.moB || 0, late: cur.moLate || 0, lowBoxes: cur.moLow || 0, markedLow: cur.moV || 0, adopted: cur.pendAdopted || 0, pend: cur.pendLast || null, shownCopies: cur.shownCopies || 0 }; // + patch MhtFeedFill5 // + patch MhtFeedFill3 // patch MhtFeedFill2
            d.when = new Date().toISOString();
            out.census = d.census;
            if (document.head) {
                const m = document.createElement('meta');
                m.setAttribute('name', 'save-as-mht-debug');
                m.setAttribute('content', JSON.stringify(d));
                m.setAttribute(INJ, '1');
                document.head.appendChild(m);
                cur.added.push(m);
            }
        } catch (e) { }
        return out;
    }
    if (op === 'stop') { cur.stop(); return { stopped: true }; }
    return null;
}
async function mhtVsRun(tabId, op) {
    if (!MHT_VIRTUAL_SLOTS) return;
    try {
        const r = await chrome.scripting.executeScript({
            target: { tabId: tabId },
            world: 'MAIN',
            func: mhtVsInPage,
            args: [op, { minElements: MHT_VS_MIN_ELEMENTS, minSlotPx: MHT_VS_MIN_SLOT_PX, maxSlots: MHT_VS_MAX_SLOTS, maxNodes: MHT_VS_MAX_NODES, keepMs: MHT_VS_KEEP_MS }],
        });
        const res = r && r[0] && r[0].result;
        if (res && (op === 'restore' || op === 'finish')) console.log('SaveAsMHT: virtual slots (' + op + '):', JSON.stringify(res));
    } catch (e) {
        console.warn('SaveAsMHT: virtual slots (' + op + ') failed', e);
    }
}
async function mhtVsStart(tabId) { await mhtVsRun(tabId, 'start'); }
async function mhtVsRestore(tabId) { await mhtVsRun(tabId, 'restore'); }
async function mhtVsFinish(tabId) { await mhtVsRun(tabId, 'finish'); }
async function mhtVsCleanup(tabId) { await mhtVsRun(tabId, 'stop'); }
// === END MhtVirtualSlots ===
// === MHT ghost slots (patch MhtGhostSlots) ===
// Why the saved .mht had only the first posts and then an empty space: feeds such as Facebook groups keep a post in the DOM
// only while it is near the screen. A post that was scrolled away is replaced by an EMPTY box (an inline min-height keeps its
// place, often marked data-virtualized="true"). pageCapture saves the DOM, so every post that the site had already unmounted
// before the capture started was saved as blank space.
// What this patch does (works for any site, nothing is hard coded):
//  1) finds GHOST SLOTS: empty boxes that keep a big inline height / min-height (or are marked data-virtualized="true"), and that
//     are repeated (three or more of them, or a filled box of the same tag + class exists). Pages without such boxes cost one quick scan.
//  2) the live page is covered by a picture of itself, the input lock stops putting the scroll position back, and every slot is
//     brought into view with a real scroll (scrollIntoView, so the nested scroll boxes move too). The site mounts the post by itself.
//  3) (patch MhtGhostSlots2) the site may mount the post into the same box OR throw the box away and put a NEW element at its
//     place (Facebook does that: React mounts another component). The old version waited only for the old box, which never got
//     filled: after four "misses" it gave up and every post stayed blank. Now the slot is followed by its PLACE in the tree
//     (patch MhtVirtualSlots: chain of ancestors + child indexes), so the new element is found, waited for until it is quiet
//     (and not busy: aria-busy / progressbar), and a deep copy of what the site rendered is kept. If a box is not mounted within
//     half of the wait time, the scroll is nudged (1px down and back, a scroll event) once.
//  4) the copies are handed over to patch MhtVirtualSlots, which writes them into the empty boxes (the current box at that place,
//     even when the site swapped it again) right before the other preparations, and checks again right before the capture.
//  5) every scroll box goes back to the exact position it had, the lock is switched on again, the picture is removed.
//  6) (patch MhtSlotRecorder) when the first box is not mounted by the jump, the way to it is scrolled in small steps (like a
//     user does) and, only for the diagnosis of that one box, the picture above the page is hidden for a moment (a site may count
//     only what is really visible). The first boxes are traced; the report goes into the saved file (meta save-as-mht-debug).
// The service worker console shows a line "SaveAsMHT: ghost slots: {...}" (slots / mounted / replaced / copied / missed).
// Set MHT_GHOST_SLOTS to false to switch the patch off.
const MHT_GHOST_SLOTS = true;
const MHT_GS_MIN_SLOT_PX = 60;
const MHT_GS_MIN_ELEMENTS = 6;
const MHT_GS_MAX_SLOTS = 600;
const MHT_GS_MAX_NODES = 250000;
const MHT_GS_MAX_MS = 60000;
const MHT_GS_WAIT_FIRST_MS = 3000;
const MHT_GS_WAIT_MS = 1800;
const MHT_GS_WAIT_WEAK_MS = 900;
const MHT_GS_QUIET_MS = 250;
const MHT_GS_KEEP_MS = 300000;
// Runs inside the page (MAIN world, the same world as patch MhtVirtualSlots). mode: 'detect' | 'run'
async function mhtGhostSlotsInPage(opts) {
    const W = window;
    const INJ = 'data-save-as-mht-injected';
    const sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    const skipTag = { SCRIPT: 1, STYLE: 1, LINK: 1, META: 1, TITLE: 1, BASE: 1, HEAD: 1, TEMPLATE: 1, NOSCRIPT: 1 };
    const ours = function (n) {
        return n.nodeType === 1 && (n.hasAttribute(INJ) || n.hasAttribute('data-save-as-mht-sr') || (!!n.id && String(n.id).indexOf('__save_as_mht') === 0));
    };
    const se = document.scrollingElement || document.documentElement;
    const inlinePx = function (el, prop) {
        const m = new RegExp('(?:^|;)\\s*' + prop + '\\s*:\\s*([\\d.]+)px', 'i').exec(el.getAttribute('style') || '');
        return m ? parseFloat(m[1]) : 0;
    };
    // shows nothing: no text and no children, or only a few small HIDDEN children (Facebook leaves a small hidden element
    // in the box of a post that was scrolled away; patch MhtSlotSentinel)
    const quietKid = function (c) {
        return !!skipTag[c.tagName] || c.hasAttribute('hidden') || /(?:^|;)\s*display\s*:\s*none/i.test(c.getAttribute('style') || '');
    };
    const isEmpty = function (el) {
        if (el.childElementCount === 0) return (el.textContent || '').trim() === '';
        let n = 0;
        for (let c = el.firstElementChild; c; c = c.nextElementSibling) {
            if (ours(c) || !quietKid(c)) return false;
            n += 1 + c.getElementsByTagName('*').length;
            if (n >= 12) return false;
        }
        for (let t = el.firstChild; t; t = t.nextSibling) if (t.nodeType === 3 && t.nodeValue.trim()) return false;
        return true;
    };
    const slotHeight = function (el) {
        return Math.max(inlinePx(el, 'min-height'), inlinePx(el, 'height'), el.offsetHeight || 0);
    };
    const sigOf = function (el) { return el.tagName + '|' + (el.getAttribute('class') || ''); };
    // 1) the ghost slots, in document order
    let listDiag = null; // patch MhtFeedFill2: what the list of posts looked like (goes into the report)
    const findSlots = function () {
        const found = [];
        const seen = new Set();
        // (patch MhtFeedFill) pictures, svg and form fields are never placeholder boxes
        const notBox = function (el) {
            return el.namespaceURI !== 'http://www.w3.org/1999/xhtml' || /^(?:IMG|PICTURE|SOURCE|VIDEO|AUDIO|CANVAS|IFRAME|OBJECT|EMBED|INPUT|TEXTAREA|SELECT|BUTTON|BR|HR)$/.test(el.tagName);
        };
        const strongList = document.querySelectorAll('[data-virtualized="true"],[data-virtual="true"]');
        for (let i = 0; i < strongList.length && found.length < opts.maxSlots; i++) {
            const el = strongList[i];
            if (skipTag[el.tagName] || ours(el) || notBox(el) || !isEmpty(el) || !el.getClientRects().length) continue;
            if (slotHeight(el) < opts.minPx) continue;
            seen.add(el);
            found.push({ el: el, strong: true });
        }
        // (patch MhtFeedFill) the boxes the site shows right now (where the user stopped scrolling) are copied too: the site
        // empties them while this pass jumps through the page, and they would stay empty in the saved file
        const liveList = document.querySelectorAll('[data-virtualized="false"],[data-virtual="false"]');
        for (let i = 0; i < liveList.length && found.length < opts.maxSlots; i++) {
            const el = liveList[i];
            if (seen.has(el) || skipTag[el.tagName] || ours(el) || notBox(el) || isEmpty(el) || !el.getClientRects().length) continue;
            if (el.getElementsByTagName('*').length < opts.minElements) continue;
            seen.add(el);
            found.push({ el: el, strong: true, live: true });
        }
        // (patch MhtFeedFill2) items of the same list that have no mark at all (posts the site never unloaded, e.g. the last
        // ones before the place the user stopped): found by the shape of the list, copied before the first jump
        const strongEmpty = found.filter(function (f) { return f.strong && !f.live; });
        const pathFrom = function (top, el) {
            const p = [];
            for (let n = el; n && n !== top; n = n.parentElement) p.unshift(Array.prototype.indexOf.call(n.parentElement.children, n));
            return p;
        };
        const follow = function (top, p) {
            let n = top;
            for (let i = 0; i < p.length && n; i++) n = n.children[p[i]] || null;
            return n;
        };
        listDiag = [];
        for (let d = 1; d <= 8 && strongEmpty.length >= 2 && !listDiag.length; d++) {
            const byList = new Map();
            strongEmpty.forEach(function (f) {
                let a = f.el;
                for (let k = 0; k < d && a; k++) a = a.parentElement;
                if (!a || !a.parentElement || a === document.body || a === document.documentElement) return;
                const L = a.parentElement;
                if (!byList.has(L)) byList.set(L, new Map());
                const m = byList.get(L);
                if (!m.has(a)) m.set(a, f.el);
            });
            byList.forEach(function (items, L) {
                if (items.size < 2) return;
                const shapes = new Map();
                items.forEach(function (el, a) { shapes.set(pathFrom(a, el).join('/'), el.tagName); });
                // e = empty box, l = shown box with a mark, t = shown box without a mark (copied now), . = something else
                const dg = { depth: d, items: L.children.length, slots: items.size, twins: 0, shapes: shapes.size, marks: '' };
                for (let c = L.firstElementChild; c; c = c.nextElementSibling) {
                    let mark = items.has(c) ? 'e' : '.';
                    if (!items.has(c) && !ours(c) && !skipTag[c.tagName]) {
                        shapes.forEach(function (tag, ps) {
                            if (mark !== '.') return;
                            const n = follow(c, ps ? ps.split('/').map(Number) : []);
                            if (!n || n.tagName !== tag) return;
                            if (seen.has(n)) { mark = 'l'; return; }
                            if (ours(n) || notBox(n) || isEmpty(n) || n.getAttribute('data-virtualized') === 'true' || n.getAttribute('data-virtual') === 'true') return;
                            if (n.getElementsByTagName('*').length < opts.minElements || !n.getClientRects().length) return;
                            if (n.querySelector('[data-virtualized="true"],[data-virtual="true"]')) return;
                            seen.add(n);
                            found.push({ el: n, strong: true, live: true, twin: true });
                            dg.twins++;
                            mark = 't';
                        });
                    }
                    if (dg.marks.length < 300) dg.marks += mark;
                }
                listDiag.push(dg);
            });
        }
        const weak = [];
        const groups = new Map();
        const cand = document.querySelectorAll('[style*="height"]');
        for (let i = 0; i < cand.length && i < 20000; i++) {
            const el = cand[i];
            if (seen.has(el) || skipTag[el.tagName] || notBox(el) || !isEmpty(el)) continue;
            if (Math.max(inlinePx(el, 'min-height'), inlinePx(el, 'height')) < opts.minPx) continue;
            if (ours(el) || !el.getClientRects().length) continue;
            const k = sigOf(el);
            groups.set(k, (groups.get(k) || 0) + 1);
            weak.push(el);
        }
        const filledTwin = new Map();
        const hasFilledTwin = function (el) {
            const k = sigOf(el);
            if (filledTwin.has(k)) return filledTwin.get(k);
            let ok = false;
            const cls = (el.getAttribute('class') || '').trim();
            if (cls) {
                const twins = document.getElementsByClassName(cls);
                for (let i = 0; i < twins.length && i < 400; i++) {
                    const t = twins[i];
                    if (t !== el && t.tagName === el.tagName && t.childElementCount > 0 && t.offsetHeight > 0) { ok = true; break; }
                }
            }
            filledTwin.set(k, ok);
            return ok;
        };
        for (let i = 0; i < weak.length && found.length < opts.maxSlots; i++) {
            const el = weak[i];
            if ((groups.get(sigOf(el)) || 0) >= 3 || hasFilledTwin(el)) found.push({ el: el, strong: false });
        }
        // (patch MhtFeedFill) the boxes marked by the site first, then the others (each group in the order of the page)
        found.sort(function (a, b) {
            if (a.strong !== b.strong) return a.strong ? -1 : 1;
            return (a.el.compareDocumentPosition(b.el) & 4) ? -1 : 1;
        });
        return found;
    };
    if (opts.mode === 'detect') {
        const f = findSlots().filter(function (x) { return !x.live; }); // patch MhtFeedFill
        return { n: f.length, strong: f.filter(function (x) { return x.strong; }).length };
    }
    const rep = { v: 4, live: 0, slots: 0, strong: 0, tried: 0, mounted: 0, replaced: 0, nudged: 0, copied: 0, nodes: 0, missed: 0, step: '', overlayTest: '', skipped: '', ms: 0, trace: [] };
    const vs = W.__saveAsMhtVs;
    if (!vs || vs.done || !vs.map || !vs.put || !vs.locOf || !vs.resolve) { rep.skipped = 'no virtual slots store'; return rep; }
    vs.ghostRep = rep;
    // patch MhtVirtualSlots stops itself after a while: this pass needs more time
    try { clearTimeout(vs.timer); vs.timer = setTimeout(vs.stop, opts.keepMs); } catch (e) { }
    const slots = findSlots();
    rep.slots = slots.length;
    rep.strong = slots.filter(function (x) { return x.strong; }).length;
    rep.lists = listDiag; // patch MhtFeedFill2
    if (!slots.length) return rep;
    slots.forEach(function (s) { s.loc = vs.locOf(s.el); s.sig = sigOf(s.el); });
    // the scroll positions to put back
    const origin = new Map();
    const remember = function (el) {
        if (!origin.has(se)) origin.set(se, { x: W.scrollX || 0, y: W.scrollY || se.scrollTop || 0 });
        if (!el || !el.isConnected) return;
        for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
            if (!origin.has(p) && (p.scrollTop || p.scrollLeft || p.scrollHeight > p.clientHeight + 4)) origin.set(p, { x: p.scrollLeft, y: p.scrollTop });
        }
    };
    const putBack = function () {
        origin.forEach(function (o, el) {
            try {
                if (el === se) {
                    try { W.scrollTo({ left: o.x, top: o.y, behavior: 'instant' }); } catch (e1) { W.scrollTo(o.x, o.y); }
                } else {
                    el.scrollTop = o.y;
                    el.scrollLeft = o.x;
                }
            } catch (e) { }
        });
    };
    const bring = function (el) {
        if (!el || !el.isConnected) return;
        try { el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }); }
        catch (e) { try { el.scrollIntoView(true); } catch (e2) { } }
    };
    const nudge = function () {
        rep.nudged++;
        try { W.scrollBy(0, 1); W.scrollBy(0, -1); } catch (e) { }
        try { W.dispatchEvent(new Event('scroll')); } catch (e) { }
        try { document.dispatchEvent(new Event('scroll')); } catch (e) { }
    };
    const anchorOf = function (s) {
        const a = s.loc && s.loc.chain && s.loc.chain[0];
        return a && a.isConnected ? a : null;
    };
    // the element at the place of the slot now: the slot itself, or the element the site put there instead of it
    const current = function (s) {
        if (s.el.isConnected) return s.el;
        return vs.resolve(s.loc);
    };
    const filled = function (n) {
        return !!n && n.isConnected && !isEmpty(n) && n.getElementsByTagName('*').length >= opts.minElements - 1;
    };
    const busy = function (n) {
        try { return !!(n && n.querySelector('[aria-busy="true"],[role="progressbar"]')); } catch (e) { return false; }
    };
    const waitFilled = async function (s, ms) {
        const t1 = Date.now();
        let nudged = false;
        for (;;) {
            const n = current(s);
            if (filled(n)) return n;
            const spent = Date.now() - t1;
            if (spent >= ms) return null;
            if (!nudged && spent >= ms / 2) {
                nudged = true;
                bring(n || anchorOf(s));
                nudge();
            }
            await sleep(50);
        }
    };
    const waitQuiet = function (el, quietMs, maxMs) {
        return new Promise(function (resolve) {
            let last = Date.now();
            const t1 = last;
            let mo = null;
            try {
                mo = new MutationObserver(function () { last = Date.now(); });
                mo.observe(el, { childList: true, subtree: true, attributes: true, characterData: true });
            } catch (e) { }
            const iv = setInterval(function () {
                const n = Date.now();
                if (n - last >= quietMs || n - t1 >= maxMs) {
                    clearInterval(iv);
                    try { if (mo) mo.disconnect(); } catch (e) { }
                    resolve();
                }
            }, 40);
        });
    };
    // hand the copy over to patch MhtVirtualSlots (key = the slot, its place is kept with it)
    const harvest = function (s, n) {
        if (!filled(n)) return false;
        const nodes = [];
        let cnt = 0;
        if (n === s.el || sigOf(n) === s.sig) {
            for (let c = n.firstElementChild; c; c = c.nextElementSibling) {
                if (skipTag[c.tagName] || ours(c)) continue;
                nodes.push(c.cloneNode(true));
                cnt += 1 + c.getElementsByTagName('*').length;
            }
        } else {
            nodes.push(n.cloneNode(true));
            cnt = 1 + n.getElementsByTagName('*').length;
        }
        if (!nodes.length || cnt < opts.minElements) return false;
        if (n !== s.el) rep.replaced++;
        try { vs.seen.add(n); } catch (e) { }
        if (!vs.put(s.el, nodes, cnt, s.loc)) return false;
        rep.copied++;
        rep.nodes += cnt;
        return true;
    };
    const describe = function (n) {
        if (!n) return 'none';
        return n.tagName.toLowerCase() + (n.isConnected ? '' : '(detached)') + ' kids=' + n.childElementCount + ' els=' + n.getElementsByTagName('*').length +
            ' v=' + (n.getAttribute('data-virtualized') || '-') + ' h=' + Math.round(slotHeight(n));
    };
    const trace = function (i, s, n, what) {
        if (rep.trace.length >= 6) return;
        const a = anchorOf(s);
        let top = null;
        try { if (a) top = Math.round(a.getBoundingClientRect().top); } catch (e) { }
        rep.trace.push({ i: i, what: what, slotConnected: s.el.isConnected, now: describe(n), y: Math.round(W.scrollY || 0), anchorTop: top, vh: W.innerHeight });
    };
    // scrolls to the element in small steps (like a user does), every step gets its scroll event and a frame
    const stepTo = async function (el) {
        if (!el || !el.isConnected) return;
        const target = function () { const r = el.getBoundingClientRect(); return (W.scrollY || 0) + r.top - W.innerHeight / 2 + r.height / 2; };
        const step = Math.max(200, Math.round(W.innerHeight * 0.6));
        for (let k = 0; k < 400; k++) {
            const d = target() - (W.scrollY || 0);
            if (Math.abs(d) < 8) break;
            W.scrollBy(0, Math.sign(d) * Math.min(step, Math.abs(d)));
            await new Promise(function (r) { requestAnimationFrame(function () { r(); }); });
            await sleep(40);
        }
        try { W.dispatchEvent(new Event('scrollend')); } catch (e) { }
    };
    // (patch MhtFeedFill) the boxes shown now are copied before the first jump
    slots.forEach(function (s) {
        if (!s.live) return;
        const n = current(s);
        if (filled(n) && harvest(s, n)) { s.pre = true; rep.live++; }
    });
    const shot = document.getElementById('__save_as_mht_shot__');
    const t0 = Date.now();
    let deadStreak = 0;
    // (patch MhtFeedFill) misses are counted for each kind of box: boxes that cannot be mounted do not stop the others
    const skipKind = {};
    const deadKind = { S: 0, W: 0 };
    const mountedKind = { S: 0, W: 0 };
    let stepMode = false;
    try {
        for (let i = 0; i < slots.length; i++) {
            if (Date.now() - t0 > opts.maxMs) { rep.skipped = 'time is over'; break; }
            const s = slots[i];
            if (s.pre || skipKind[s.strong ? 'S' : 'W']) continue;
            let n = current(s);
            const anchor = anchorOf(s);
            if (!n && !anchor) continue;
            if (!filled(n)) {
                rep.tried++;
                remember(n || anchor);
                if (stepMode) await stepTo(n || anchor); else bring(n || anchor);
                const ms = s.strong ? (rep.mounted === 0 ? opts.waitFirstMs : opts.waitMs) : (rep.mounted === 0 ? opts.waitMs : opts.waitWeakMs); // patch MhtLinksFix2
                n = await waitFilled(s, ms);
                trace(i, s, n || current(s), 'jump');
                if (!n && s.strong && rep.mounted === 0 && !rep.step) {
                    // the jump did not mount it: scroll there in small steps
                    try { W.scrollBy(0, -Math.round(W.innerHeight * 2)); } catch (e) { }
                    await sleep(150);
                    await stepTo(current(s) || anchorOf(s));
                    n = await waitFilled(s, opts.waitMs);
                    rep.step = n ? 'mounts' : 'no';
                    trace(i, s, n || current(s), 'steps');
                    if (n) stepMode = true;
                }
                if (!n) {
                    rep.missed++;
                    const kd = s.strong ? 'S' : 'W';
                    if (!mountedKind[kd] && ++deadKind[kd] >= (s.strong ? 4 : 3)) {
                        skipKind[kd] = true;
                        rep.skipped = (rep.skipped ? rep.skipped + '; ' : '') + (s.strong ? 'marked' : 'other') + ' boxes are not mounted by scrolling';
                    }
                    continue;
                }
                rep.mounted++;
                mountedKind[s.strong ? 'S' : 'W']++;
            }
            const watch = anchorOf(s) || n;
            await waitQuiet(watch, opts.quietMs, 1200);
            n = current(s);
            if (busy(n)) { await waitQuiet(anchorOf(s) || n, opts.quietMs * 2, 1500); n = current(s); }
            if (!harvest(s, n)) trace(i, s, n, 'not copied');
        }
    } finally {
        // 5) everything goes back to where it was
        putBack();
        await sleep(120);
        putBack();
        await sleep(250);
    }
    rep.ms = Date.now() - t0;
    return rep;
}
async function mhtGhostSlotsRun(tabId, mode) {
    const r = await chrome.scripting.executeScript({
        target: { tabId: tabId },
        world: 'MAIN',
        func: mhtGhostSlotsInPage,
        args: [{
            mode: mode, minPx: MHT_GS_MIN_SLOT_PX, minElements: MHT_GS_MIN_ELEMENTS, maxSlots: MHT_GS_MAX_SLOTS, maxNodes: MHT_GS_MAX_NODES,
            maxMs: MHT_GS_MAX_MS, waitFirstMs: MHT_GS_WAIT_FIRST_MS, waitMs: MHT_GS_WAIT_MS, waitWeakMs: MHT_GS_WAIT_WEAK_MS, quietMs: MHT_GS_QUIET_MS, keepMs: MHT_GS_KEEP_MS
        }],
    });
    return r && r[0] && r[0].result;
}
async function mhtGhostSlots(tabId) {
    if (!MHT_GHOST_SLOTS || !MHT_VIRTUAL_SLOTS) return;
    let overlayOn = false;
    let unlocked = false;
    try {
        const det = await mhtGhostSlotsRun(tabId, 'detect');
        console.log('SaveAsMHT: ghost slots (detect):', JSON.stringify(det));
        if (!det || !det.n) return;
        let shot = '';
        try {
            const tab = await chrome.tabs.get(tabId);
            shot = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'jpeg', quality: 70 });
        } catch (e) { shot = ''; }
        if (shot) {
            try {
                const o = await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtShotOverlayInPage, args: [shot, true] });
                overlayOn = !!(o && o[0] && o[0].result);
            } catch (e) { overlayOn = false; }
        }
        // the input lock puts the scroll position back: it must let this pass scroll
        await mhtInputLock(tabId, 'scrollOff');
        unlocked = true;
        const res = await mhtGhostSlotsRun(tabId, 'run');
        console.log('SaveAsMHT: ghost slots:', JSON.stringify(res));
    } catch (e) {
        console.warn('SaveAsMHT: ghost slots failed', e);
    } finally {
        if (unlocked) { try { await mhtInputLock(tabId, 'on'); } catch (e) { } }
        if (overlayOn) {
            try { await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtShotOverlayInPage, args: ['', false] }); } catch (e) { }
        }
    }
}
// === END MhtGhostSlots ===
