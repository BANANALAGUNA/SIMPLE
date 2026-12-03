// Save As MHT: slot recorder (patch MhtSlotRecorder, patch MhtSlotSentinel). Runs in every page from its very start (MAIN world, top frame only).
// Virtual feeds (Facebook groups and others) throw away the posts the user has scrolled past and leave an EMPTY placeholder box
// at their place (an inline min-height, often data-virtualized="true"). Some sites empty the box, others replace the whole post
// element by a NEW empty element. Re-mounting those posts at save time does not always work, so this recorder keeps the content
// the moment the site throws it away: the removed DOM subtree itself is kept (nothing is copied, nothing in the page is changed).
// When the page is saved, patch MhtVirtualSlots puts a copy of it into the empty box for the time of the capture.
// Only content that is replaced by an empty box that keeps its place is kept. Limits below (the oldest boxes are given back first).
// Everything is dropped when the address (origin + path) of the page changes.
(function () {
    'use strict';
    const W = window;
    try { if (W.top !== W) return; } catch (e) { return; }
    if (W.__saveAsMhtRec) return;
    const MIN_ELEMENTS = 12;      // a post has at least so many elements
    const MIN_SLOT_PX = 60;       // a placeholder keeps at least so much height
    const MAX_SLOTS = 600;        // boxes kept at most
    const MAX_NODES = 150000;     // elements kept at most (all boxes together)
    const LIGHT_WRAPPER = 12;     // a new element with at most so many elements may wrap the placeholder
    const INJ = 'data-save-as-mht-injected';
    const skipTag = { SCRIPT: 1, STYLE: 1, LINK: 1, META: 1, TITLE: 1, BASE: 1, HEAD: 1, TEMPLATE: 1, NOSCRIPT: 1, HTML: 1, BODY: 1 };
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
    const slotPx = function (el) { return Math.max(inlinePx(el, 'min-height'), inlinePx(el, 'height')); };
    const slotLike = function (el) {
        if (!el || el.nodeType !== 1 || skipTag[el.tagName] || ours(el) || !isEmpty(el)) return false;
        const v = el.getAttribute('data-virtualized') || el.getAttribute('data-virtual');
        if (v === 'true') return true;
        return slotPx(el) >= MIN_SLOT_PX;
    };
    const kids = function (p) {
        const a = [];
        for (let c = p.firstElementChild; c; c = c.nextElementSibling) if (!ours(c)) a.push(c);
        return a;
    };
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
    const pageKey = function () { return location.origin + location.pathname; };
    const count = function (n) { return 1 + n.getElementsByTagName('*').length; };
    const rec = { v: 1, map: new Map(), total: 0, page: pageKey(), seen: 0, dropped: 0 };
    rec.locOf = locOf;
    rec.resolve = resolve;
    rec.pageKey = pageKey;
    const drop = function (k) {
        const r = rec.map.get(k);
        if (!r) return;
        rec.total -= r.n;
        rec.map.delete(k);
    };
    const checkPage = function () {
        const pk = pageKey();
        if (pk !== rec.page) { rec.map.clear(); rec.total = 0; rec.page = pk; }
    };
    rec.put = function (key, nodes, n, loc, h) {
        checkPage();
        if (!key || !nodes.length || n > MAX_NODES) return false;
        const prev = rec.map.get(key);
        if (prev && prev.n > n * 2) return true;
        // one entry per place: an older entry whose box is gone and whose place is this box now is given back
        rec.map.forEach(function (r, k) {
            if (k !== key && !k.isConnected && resolve(r.loc) === key) { drop(k); rec.dropped++; }
        });
        if (prev) drop(key);
        while (rec.map.size && (rec.map.size >= MAX_SLOTS || rec.total + n > MAX_NODES)) { drop(rec.map.keys().next().value); rec.dropped++; }
        rec.map.set(key, { nodes: nodes, n: n, loc: loc, h: h || 0, page: rec.page, t: Date.now() });
        rec.total += n;
        rec.seen++;
        return true;
    };
    // the one placeholder leaf inside a new (light) element: { p: placeholder, path: indexes from the element down to it }
    const leafOf = function (a) {
        if (slotLike(a)) return { p: a, path: [] };
        if (a.childElementCount === 0 || (a.textContent || '').trim() !== '' || a.getElementsByTagName('*').length > LIGHT_WRAPPER) return null;
        let found = null;
        const all = a.getElementsByTagName('*');
        for (let i = 0; i < all.length; i++) {
            if (slotLike(all[i])) { if (found) return null; found = all[i]; }
        }
        if (!found) return null;
        const path = [];
        for (let n = found; n !== a; n = n.parentElement) path.unshift(kids(n.parentElement).indexOf(n));
        return { p: found, path: path };
    };
    const follow = function (r, path) {
        let n = r;
        for (let i = 0; i < path.length && n; i++) n = kids(n)[path[i]] || null;
        return n;
    };
    const onMut = function (list) {
        let touched = null;
        for (let i = 0; i < list.length; i++) {
            const r = list[i];
            if (r.type !== 'childList') continue;
            const t = r.target;
            if (!t || t.nodeType !== 1 || ours(t)) continue;
            let g = touched ? touched.get(t) : null;
            for (let k = 0; k < r.removedNodes.length; k++) {
                const n = r.removedNodes[k];
                if (n.nodeType !== 1 || skipTag[n.tagName] || ours(n)) continue;
                if (!touched) touched = new Map();
                if (!g) { g = { rem: [], add: [] }; touched.set(t, g); }
                g.rem.push(n);
            }
            for (let k = 0; k < r.addedNodes.length; k++) {
                const n = r.addedNodes[k];
                if (n.nodeType !== 1 || skipTag[n.tagName] || ours(n)) continue;
                if (!touched) touched = new Map();
                if (!g) { g = { rem: [], add: [] }; touched.set(t, g); }
                g.add.push(n);
            }
        }
        if (!touched) return;
        touched.forEach(function (g, t) {
            if (!g.rem.length || skipTag[t.tagName] && t.tagName !== 'BODY') return;
            if (isEmpty(t)) {
                // a) the box itself was emptied and keeps its place
                let n = 0;
                g.rem.forEach(function (x) { n += count(x); });
                if (n < MIN_ELEMENTS) return;
                const h = slotPx(t) || t.offsetHeight || 0;
                if (h < MIN_SLOT_PX) return;
                rec.put(t, g.rem.slice(), n, locOf(t), h);
                return;
            }
            // b) the post element was replaced by a NEW empty placeholder (or by a light element around one)
            for (let k = 0; k < g.add.length; k++) {
                const a = g.add[k];
                if (a.parentElement !== t) continue;
                const leaf = leafOf(a);
                if (!leaf) continue;
                let best = null;
                let bn = 0;
                g.rem.forEach(function (x) {
                    if (x.isConnected) return;
                    const c = count(x) + (sigOf(x) === sigOf(a) ? 1e9 : 0);
                    if (c > bn) { bn = c; best = x; }
                });
                if (!best) continue;
                bn = count(best);
                if (bn < MIN_ELEMENTS) continue;
                const q = follow(best, leaf.path);
                let nodes = null;
                let n = 0;
                if (q && sigOf(q) === sigOf(leaf.p)) {
                    nodes = kids(q).filter(function (c) { return !skipTag[c.tagName]; });
                    n = count(q) - 1;
                } else if (!leaf.path.length) {
                    nodes = [best];
                    n = bn;
                }
                if (!nodes || !nodes.length || n < MIN_ELEMENTS) continue;
                rec.put(leaf.p, nodes, n, locOf(leaf.p), slotPx(leaf.p));
                g.rem.splice(g.rem.indexOf(best), 1);
            }
        });
    };
    try {
        const mo = new MutationObserver(function (list) { try { onMut(list); } catch (e) { } });
        mo.observe(document, { childList: true, subtree: true });
        rec.mo = mo;
    } catch (e) { return; }
    try { Object.defineProperty(W, '__saveAsMhtRec', { value: rec, configurable: true, enumerable: false, writable: true }); } catch (e) { W.__saveAsMhtRec = rec; }
})();