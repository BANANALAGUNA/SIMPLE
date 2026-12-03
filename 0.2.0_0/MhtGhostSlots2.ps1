# MhtGhostSlots2.ps1 - patch for the "Save As MHT" extension (folder 0.2.0_0)
# Fixes: posts of virtual feeds (Facebook groups and others) stayed blank in the saved .mht.
# The site swaps the whole post element for a NEW empty placeholder element; patches MhtVirtualSlots / MhtGhostSlots
# followed only the old element and gave up. Now a slot is followed by its place in the tree.
# Put this file into the folder 0.2.0_0 (next to manifest.json) and run:
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\MhtGhostSlots2.ps1
# Roll back:
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\MhtGhostSlots2.ps1 -Rollback
param(
    [switch]$Rollback,
    [string]$Root = $PSScriptRoot
)
$ErrorActionPreference = 'Stop'
$PatchName = 'MhtGhostSlots2'
if (-not $Root) { $Root = (Get-Location).Path }
$Target = Join-Path $Root 'dist\worker.js'
if (-not (Test-Path -LiteralPath $Target)) { throw "worker.js not found: $Target (put the script into the folder 0.2.0_0)" }
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$DistDir = Split-Path -Parent $Target

if ($Rollback) {
    $bak = Get-ChildItem -LiteralPath $DistDir -Filter ("worker.js.$PatchName.*.bak") | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if (-not $bak) { throw "No backup of $PatchName found in $DistDir" }
    Copy-Item -LiteralPath $bak.FullName -Destination $Target -Force
    Write-Host "[$PatchName] rolled back from $($bak.Name)" -ForegroundColor Yellow
    Write-Host "Reload the extension on chrome://extensions"
    return
}

$text = [System.IO.File]::ReadAllText($Target, $Utf8NoBom)
if ($text.Length -gt 0 -and $text[0] -eq [char]0xFEFF) { $text = $text.Substring(1) }
if ($text.Contains("patch $PatchName")) {
    Write-Host "[$PatchName] already applied, nothing to do." -ForegroundColor Green
    return
}

# --- whitespace-free matcher: the slug has no whitespace at all, map[i] = position of slug char i in the original text ---
$sb = New-Object System.Text.StringBuilder ($text.Length)
$map = New-Object 'System.Collections.Generic.List[int]' ($text.Length)
for ($i = 0; $i -lt $text.Length; $i++) {
    $ch = $text[$i]
    if (-not [char]::IsWhiteSpace($ch)) { [void]$sb.Append($ch); $map.Add($i) }
}
$slug = $sb.ToString()
function Get-Slug([string]$s) { return ($s -replace '\s', '') }
function Find-Anchor([string]$anchor) {
    $a = Get-Slug $anchor
    $idx = $slug.IndexOf($a, [System.StringComparison]::Ordinal)
    if ($idx -lt 0) { throw "[$PatchName] anchor not found: $anchor" }
    if ($slug.IndexOf($a, $idx + 1, [System.StringComparison]::Ordinal) -ge 0) { throw "[$PatchName] anchor is not unique: $anchor" }
    return [pscustomobject]@{ Start = $map[$idx]; End = $map[$idx + $a.Length - 1] + 1 }
}

# --- the region to replace: whole sections MhtVirtualSlots + MhtGhostSlots ---
$from = Find-Anchor '// === MHT virtual slots'
$to = Find-Anchor '// === END MhtGhostSlots ==='
if ($to.Start -le $from.Start) { throw "[$PatchName] anchors are in a wrong order" }
$region = Get-Slug ($text.Substring($from.Start, $to.End - $from.Start))
foreach ($must in @('function mhtVsInPage', 'async function mhtGhostSlotsInPage', 'async function mhtGhostSlots(tabId)', 'async function mhtVsCleanup')) {
    if ($region.IndexOf((Get-Slug $must), [System.StringComparison]::Ordinal) -lt 0) { throw "[$PatchName] unexpected content between the anchors (missing: $must)" }
}

$code = @'
// === MHT virtual slots (patch MhtVirtualSlots, patch MhtGhostSlots2) ===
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
    const isEmpty = function (el) {
        return el.childElementCount === 0 && (el.textContent || '').trim() === '';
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
    if (op === 'start') {
        if (old && old.stop) { try { old.stop(); } catch (e) { } }
        const st = { map: new Map(), added: [], total: 0, mo: null, timer: 0, done: false, stop: null, slot: null, seen: new WeakSet(), anchors: new WeakSet() };
        st.locOf = locOf;
        st.resolve = resolve;
        st.slotLike = slotLike;
        st.sigOf = sigOf;
        st.stop = function () {
            if (st.done) return;
            st.done = true;
            try { st.mo.disconnect(); } catch (e) { }
            clearTimeout(st.timer);
            st.added.forEach(function (el) { try { el.remove(); } catch (e) { } });
            st.added.length = 0;
            st.map.clear();
            try { if (W[KEY] === st) delete W[KEY]; } catch (e) { W[KEY] = null; }
        };
        // keeps what a slot showed (the bigger copy wins); used by patch MhtGhostSlots too
        st.put = function (key, nodes, n, loc) {
            if (st.done || !key) return false;
            const prev = st.map.get(key);
            if (prev && prev.n > n * 1.1) return true;
            if (!prev && st.map.size >= opts.maxSlots) return false;
            if (st.total - (prev ? prev.n : 0) + n > opts.maxNodes) return false;
            if (prev) st.total -= prev.n;
            const l = loc || (prev && prev.loc) || null;
            st.map.set(key, { nodes: nodes, n: n, loc: l });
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
                    if (h < opts.minSlotPx) return;
                    st.put(t, g.nodes, g.n, locOf(t));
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
                st.put(p, nodes, cnt, locOf(p));
            });
        });
        st.mo.observe(document.documentElement, { childList: true, subtree: true });
        // fail-safe: the memory is given back even if the worker never calls the cleanup
        st.timer = setTimeout(st.stop, opts.keepMs || 300000);
        W[KEY] = st;
        return { on: true };
    }
    const cur = old;
    if (!cur || cur.done) return { slots: 0 };
    // writes the copies into the boxes that are empty now (one copy per place, the biggest one)
    const restorePass = function () {
        const rep = { slots: cur.map.size, restored: 0, alreadyFilled: 0, swapped: 0, detached: 0, nodes: 0 };
        const best = new Map();
        cur.map.forEach(function (rec, key) {
            let t = key.isConnected ? key : null;
            if (!t) {
                t = resolve(rec.loc);
                if (t && !(slotLike(t) || !isEmpty(t))) t = null;
                if (t) rep.swapped++;
            }
            if (!t) { rep.detached++; return; }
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
                c.setAttribute(INJ, '1');
                cur.added.push(c);
                frag.appendChild(c);
                put++;
            });
            if (!put) return;
            t.appendChild(frag);
            cur.seen.add(t);
            rep.restored++;
            rep.nodes += rec.n;
        });
        return rep;
    };
    if (op === 'restore') return restorePass();
    if (op === 'finish') {
        // a box that the site filled again by itself while the worker was busy: its own content wins
        let dropped = 0;
        const keep = [];
        cur.added.forEach(function (c) {
            const p = c.parentElement;
            if (!p || !c.isConnected) { try { c.remove(); } catch (e) { } return; }
            let own = false;
            for (let e = p.firstElementChild; e; e = e.nextElementSibling) {
                if (!e.hasAttribute(INJ)) { own = true; break; }
            }
            if (own) { c.remove(); dropped++; } else keep.push(c);
        });
        cur.added = keep;
        // a box that the site emptied again (or swapped for a new placeholder) after 'restore' gets its copy now
        const again = restorePass();
        return { kept: keep.length, dropped: dropped, again: again.restored, swapped: again.swapped };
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
    const isEmpty = function (el) {
        return el.childElementCount === 0 && (el.textContent || '').trim() === '';
    };
    const slotHeight = function (el) {
        return Math.max(inlinePx(el, 'min-height'), inlinePx(el, 'height'), el.offsetHeight || 0);
    };
    const sigOf = function (el) { return el.tagName + '|' + (el.getAttribute('class') || ''); };
    // 1) the ghost slots, in document order
    const findSlots = function () {
        const found = [];
        const seen = new Set();
        const strongList = document.querySelectorAll('[data-virtualized="true"],[data-virtual="true"]');
        for (let i = 0; i < strongList.length && found.length < opts.maxSlots; i++) {
            const el = strongList[i];
            if (skipTag[el.tagName] || ours(el) || !isEmpty(el) || !el.getClientRects().length) continue;
            if (slotHeight(el) < opts.minPx) continue;
            seen.add(el);
            found.push({ el: el, strong: true });
        }
        const weak = [];
        const groups = new Map();
        const cand = document.querySelectorAll('[style*="height"]');
        for (let i = 0; i < cand.length && i < 20000; i++) {
            const el = cand[i];
            if (seen.has(el) || skipTag[el.tagName] || el.firstElementChild || (el.textContent || '').trim()) continue;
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
        found.sort(function (a, b) { return (a.el.compareDocumentPosition(b.el) & 4) ? -1 : 1; });
        return found;
    };
    if (opts.mode === 'detect') {
        const f = findSlots();
        return { n: f.length, strong: f.filter(function (x) { return x.strong; }).length };
    }
    const rep = { v: 2, slots: 0, strong: 0, tried: 0, mounted: 0, replaced: 0, nudged: 0, copied: 0, nodes: 0, missed: 0, skipped: '', ms: 0 };
    const vs = W.__saveAsMhtVs;
    if (!vs || vs.done || !vs.map || !vs.put || !vs.locOf || !vs.resolve) { rep.skipped = 'no virtual slots store'; return rep; }
    // patch MhtVirtualSlots stops itself after a while: this pass needs more time
    try { clearTimeout(vs.timer); vs.timer = setTimeout(vs.stop, opts.keepMs); } catch (e) { }
    const slots = findSlots();
    rep.slots = slots.length;
    rep.strong = slots.filter(function (x) { return x.strong; }).length;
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
    const t0 = Date.now();
    let deadStreak = 0;
    try {
        for (let i = 0; i < slots.length; i++) {
            if (Date.now() - t0 > opts.maxMs) { rep.skipped = 'time is over'; break; }
            const s = slots[i];
            let n = current(s);
            const anchor = anchorOf(s);
            if (!n && !anchor) continue;
            if (!filled(n)) {
                rep.tried++;
                remember(n || anchor);
                bring(n || anchor);
                const ms = rep.mounted === 0 ? opts.waitFirstMs : (s.strong ? opts.waitMs : opts.waitWeakMs);
                n = await waitFilled(s, ms);
                if (!n) {
                    rep.missed++;
                    if (rep.mounted === 0 && ++deadStreak >= (s.strong ? 4 : 3)) { rep.skipped = 'boxes are not mounted by scrolling'; break; }
                    continue;
                }
                rep.mounted++;
            }
            const watch = anchorOf(s) || n;
            await waitQuiet(watch, opts.quietMs, 1200);
            n = current(s);
            if (busy(n)) { await waitQuiet(anchorOf(s) || n, opts.quietMs * 2, 1500); n = current(s); }
            harvest(s, n);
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
'@

# keep the line endings of the file
$code = $code -replace "`r`n", "`n"
if ($text.Contains("`r`n")) { $code = $code -replace "`n", "`r`n" }
$newText = $text.Substring(0, $from.Start) + $code + $text.Substring($to.End)

# --- backup, write, verify ---
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backup = Join-Path $DistDir ("worker.js.$PatchName.$stamp.bak")
Copy-Item -LiteralPath $Target -Destination $backup -Force
[System.IO.File]::WriteAllText($Target, $newText, $Utf8NoBom)

$check = [System.IO.File]::ReadAllText($Target, $Utf8NoBom)
$checkSlug = Get-Slug $check
$ok = $check.Contains("patch $PatchName") -and ($checkSlug.IndexOf((Get-Slug '// === END MhtGhostSlots ==='), [System.StringComparison]::Ordinal) -ge 0) -and ($checkSlug.IndexOf((Get-Slug 'await mhtGhostSlots(tab.id)'), [System.StringComparison]::Ordinal) -ge 0)
$node = Get-Command node -ErrorAction SilentlyContinue
if ($ok -and $node) {
    $tmp = Join-Path ([System.IO.Path]::GetTempPath()) ("mht-check-$stamp.mjs")
    [System.IO.File]::WriteAllText($tmp, $check, $Utf8NoBom)
    $eap = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        & $node.Source --check $tmp
        if ($LASTEXITCODE -ne 0) { $ok = $false; Write-Host "[$PatchName] syntax check failed" -ForegroundColor Red }
    } catch { Write-Host "[$PatchName] node check could not run: $_" -ForegroundColor Yellow }
    $ErrorActionPreference = $eap
    Remove-Item -LiteralPath $tmp -Force -ErrorAction SilentlyContinue
}
if (-not $ok) {
    Copy-Item -LiteralPath $backup -Destination $Target -Force
    throw "[$PatchName] verification failed, worker.js was restored from $backup"
}
Write-Host "[$PatchName] applied. Backup: $backup" -ForegroundColor Green
Write-Host "Reload the extension on chrome://extensions, then reload the page you want to save."