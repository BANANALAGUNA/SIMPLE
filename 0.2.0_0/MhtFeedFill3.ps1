# MhtFeedFill3.ps1 - patch for the "Save As MHT" extension (folder 0.2.0_0), file dist\worker.js. Needs MhtFeedFill2 (keeps it).
# 1) Facebook feed, empty space at the end: while the scroll pass jumps through the page, Facebook empties the last posts
#    and gives the empty box its height (min-height) and the mark data-virtualized="true" only seconds later. The content
#    caught at the moment of emptying was thrown away ("box without height"). Now a box already marked as unloaded is kept
#    at once, and any other emptied box is kept aside; right before the capture the boxes that became places of a post
#    (mark or height) get their content back.
# 2) YouTube: the avatars of the last comments (and replies) were empty: <yt-img-shadow class="empty"> gets its picture
#    only when it comes close to the screen. The address is taken from the data of the element (MAIN world), the picture
#    is loaded before the capture and put back to the old state after it.
# 3) Report in the saved file: meta save-as-mht-debug -> mo.markedLow, mo.adopted, mo.pend; meta save-as-mht-avatars.
# Only point changes; the script checks that no function disappears.
# Put this file into the folder 0.2.0_0 (next to manifest.json) and run:
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\MhtFeedFill3.ps1
# Roll back:
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\MhtFeedFill3.ps1 -Rollback
# The script finds dist\worker.js (or worker.js) by itself. A path can be given: -Worker "<path to worker.js>"
param(
    [switch]$Rollback,
    [string]$Root = $PSScriptRoot,
    [string]$Worker = ''
)
$ErrorActionPreference = 'Stop'
$PatchName = 'MhtFeedFill3'
if (-not $Root) { $Root = (Get-Location).Path }
$Need = 'function\s+mhtGhostSlotsInPage'
function Get-WorkerCandidates([string[]]$places) {
    $res = @()
    foreach ($pl in $places) {
        if (-not $pl -or -not (Test-Path -LiteralPath $pl)) { continue }
        foreach ($direct in @((Join-Path $pl 'dist\worker.js'), (Join-Path $pl 'worker.js'))) {
            if (Test-Path -LiteralPath $direct) { $res += Get-Item -LiteralPath $direct }
        }
        $res += @(Get-ChildItem -LiteralPath $pl -Recurse -Depth 3 -Filter 'worker.js' -ErrorAction SilentlyContinue |
            Where-Object { -not $_.PSIsContainer -and $_.Name -eq 'worker.js' })
    }
    $seen = @{}
    $all = @()
    foreach ($c in $res) { if (-not $seen.ContainsKey($c.FullName)) { $seen[$c.FullName] = 1; $all += $c } }
    return $all
}
function Find-Worker([string]$start) {
    $places = @($start, (Get-Location).Path)
    $good = @(Get-WorkerCandidates $places | Where-Object { [System.IO.File]::ReadAllText($_.FullName) -match $Need })
    if ($good.Count -eq 0) {
        $parent = Split-Path -Parent $start
        if ($parent) { $good = @(Get-WorkerCandidates ($places + $parent) | Where-Object { [System.IO.File]::ReadAllText($_.FullName) -match $Need }) }
    }
    if ($good.Count -eq 1) { return $good[0].FullName }
    if ($good.Count -gt 1) {
        # prefer the one that sits in <folder with manifest.json>\dist
        $withManifest = @($good | Where-Object { $_.Directory.Name -eq 'dist' -and (Test-Path -LiteralPath (Join-Path $_.Directory.Parent.FullName 'manifest.json')) })
        if ($withManifest.Count -eq 1) { return $withManifest[0].FullName }
        $list = ($good | ForEach-Object { '  ' + $_.FullName }) -join "`n"
        throw ("Several worker.js found, run again with -Worker `"<path>`":`n" + $list)
    }
    throw ("worker.js of the extension (with function mhtGhostSlotsInPage) was not found near $start" +
        "`nPut the script into the extension folder (where manifest.json is) or run with -Worker `"<path to worker.js>`"")
}
if ($Worker) {
    if (-not (Test-Path -LiteralPath $Worker)) { throw "Not found: $Worker" }
    $Worker = (Get-Item -LiteralPath $Worker).FullName
} else {
    $Worker = Find-Worker $Root
}
$WorkerDir = Split-Path -Parent $Worker
$Manifest = $null
foreach ($m in @((Join-Path (Split-Path -Parent $WorkerDir) 'manifest.json'), (Join-Path $WorkerDir 'manifest.json'))) {
    if (Test-Path -LiteralPath $m) { $Manifest = (Get-Item -LiteralPath $m).FullName; break }
}
$Recorder = Join-Path $WorkerDir 'mht-slot-recorder.js'
Write-Host "[$PatchName] worker.js: $Worker"
if ($Manifest) { Write-Host "[$PatchName] manifest.json: $Manifest" } else { Write-Host "[$PatchName] manifest.json: not found next to worker.js" -ForegroundColor DarkYellow }
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$Stamp = Get-Date -Format 'yyyyMMdd-HHmmss'

function Get-Backups([string]$file) {
    $dir = Split-Path -Parent $file
    $name = Split-Path -Leaf $file
    return @(Get-ChildItem -LiteralPath $dir -Filter ("$name.$PatchName.*.bak") -ErrorAction SilentlyContinue | Sort-Object Name -Descending)
}
function New-Backup([string]$file) {
    $bak = "$file.$PatchName.$Stamp.bak"
    Copy-Item -LiteralPath $file -Destination $bak -Force
    return $bak
}

if ($Rollback) {
    $b = Get-Backups $Worker | Select-Object -First 1
    if ($b) { Copy-Item -LiteralPath $b.FullName -Destination $Worker -Force; Write-Host "[$PatchName] worker.js restored from $($b.Name)" -ForegroundColor Yellow }
    else { Write-Host "[$PatchName] no backup of worker.js found" -ForegroundColor DarkYellow }
    Write-Host "Reload the extension on chrome://extensions"
    return
}

function Read-Text([string]$file) {
    $t = [System.IO.File]::ReadAllText($file, $Utf8NoBom)
    if ($t.Length -gt 0 -and $t[0] -eq [char]0xFEFF) { $t = $t.Substring(1) }
    return $t
}
function Get-Slug([string]$s) { return ($s -replace '\s', '') }
# whitespace-free matcher: the slug has no whitespace at all, map[i] = position of slug char i in the original text
function New-SlugIndex([string]$text) {
    $sb = New-Object System.Text.StringBuilder ($text.Length)
    $map = New-Object 'System.Collections.Generic.List[int]' ($text.Length)
    for ($i = 0; $i -lt $text.Length; $i++) {
        $ch = $text[$i]
        if (-not [char]::IsWhiteSpace($ch)) { [void]$sb.Append($ch); $map.Add($i) }
    }
    return [pscustomobject]@{ Slug = $sb.ToString(); Map = $map }
}
function Find-Anchor($index, [string]$anchor) {
    $a = Get-Slug $anchor
    $idx = $index.Slug.IndexOf($a, [System.StringComparison]::Ordinal)
    if ($idx -lt 0) { throw "[$PatchName] anchor not found: $anchor" }
    if ($index.Slug.IndexOf($a, $idx + 1, [System.StringComparison]::Ordinal) -ge 0) { throw "[$PatchName] anchor is not unique: $anchor" }
    return [pscustomobject]@{ Start = $index.Map[$idx]; End = $index.Map[$idx + $a.Length - 1] + 1 }
}
function Test-Contains([string]$text, [string]$what) {
    return ((Get-Slug $text).IndexOf((Get-Slug $what), [System.StringComparison]::Ordinal) -ge 0)
}
function Use-Eol([string]$code, [string]$like) {
    $code = $code -replace "`r`n", "`n"
    if ($like.Contains("`r`n")) { $code = $code -replace "`n", "`r`n" }
    return $code
}
function Test-JsSyntax([string]$file, [bool]$module) {
    $node = Get-Command node -ErrorAction SilentlyContinue
    if (-not $node) { return $true }
    $ext = '.js'
    if ($module) { $ext = '.mjs' }
    $tmp = Join-Path ([System.IO.Path]::GetTempPath()) ("mht-check-$Stamp$ext")
    Copy-Item -LiteralPath $file -Destination $tmp -Force
    $ok = $true
    $eap = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        & $node.Source --check $tmp
        if ($LASTEXITCODE -ne 0) { $ok = $false }
    } catch { Write-Host "[$PatchName] node check could not run: $_" -ForegroundColor DarkYellow }
    $ErrorActionPreference = $eap
    Remove-Item -LiteralPath $tmp -Force -ErrorAction SilentlyContinue
    return $ok
}
# replaces the text between two anchors (from the start of $from to the start of $to, or to the end of $to when $withTo)
function Set-Between([string]$text, [string]$from, [string]$to, [bool]$withTo, [string]$code) {
    $ix = New-SlugIndex $text
    $a = Find-Anchor $ix $from
    $b = Find-Anchor $ix $to
    if ($b.Start -le $a.Start) { throw "[$PatchName] anchors are in a wrong order: $from / $to" }
    $end = $b.Start
    if ($withTo) { $end = $b.End }
    return [pscustomobject]@{ Text = $text.Substring(0, $a.Start) + (Use-Eol $code $text) + $text.Substring($end); Old = $text.Substring($a.Start, $end - $a.Start) }
}
function Set-Anchor([string]$text, [string]$anchor, [string]$code) {
    $ix = New-SlugIndex $text
    $a = Find-Anchor $ix $anchor
    return $text.Substring(0, $a.Start) + (Use-Eol $code $text) + $text.Substring($a.End)
}


function Get-FunctionNames([string]$t) {
    $set = New-Object 'System.Collections.Generic.HashSet[string]'
    foreach ($m in [regex]::Matches($t, '(?:^|[^\w$.])function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(')) { [void]$set.Add($m.Groups[1].Value) }
    return $set
}
# end of the top level function that starts at $start: the next top level 'function' / 'async function' (at the start of a line)
function Get-TopFunctionEnd([string]$t, [int]$start) {
    $m = [regex]::new('\n(?:export\s+)?(?:async\s+)?function[\s*]').Match($t, $start + 1)
    if ($m.Success) { return $m.Index + 1 }
    return $t.Length
}
# whitespace-free anchor inside $span; $last = take the last occurrence instead of requiring a unique one
function Set-InSpan([string]$span, [string]$anchor, [string]$code, [bool]$last) {
    $ix = New-SlugIndex $span
    $a = Get-Slug $anchor
    if ($last) {
        $i = $ix.Slug.LastIndexOf($a, [System.StringComparison]::Ordinal)
        if ($i -lt 0) { throw "[$PatchName] anchor not found in mhtLinkifyInPage: $anchor" }
        $s = $ix.Map[$i]; $e = $ix.Map[$i + $a.Length - 1] + 1
    } else {
        $p = Find-Anchor $ix $anchor
        $s = $p.Start; $e = $p.End
    }
    return $span.Substring(0, $s) + (Use-Eol $code $span) + $span.Substring($e)
}

$e0F = @'
function mhtVsInPage(op, opts) {
'@

$e0A = @'
st.moLow = (st.moLow || 0) + 1;
'@

$e0R = @'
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
'@

$e1F = @'
function mhtVsInPage(op, opts) {
'@

$e1A = @'
const cur = old;
'@

$e1R = @'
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
                if (!slotLike(k)) { r.notSlot++; again.push(p); continue; }
                if (cur.map.has(k)) continue;
                const h = Math.max(k.offsetHeight || 0, inlinePx(k, 'min-height'), inlinePx(k, 'height'));
                if (cur.put(k, p.nodes, p.n, locOf(k), h)) r.adopted++;
            } catch (e) { }
        }
        cur.pend = again.reverse().slice(-400).concat(cur.pend);
        cur.pendAdopted = (cur.pendAdopted || 0) + r.adopted;
        cur.pendLast = r;
        return r;
    };
'@

$e2F = @'
function mhtVsInPage(op, opts) {
'@

$e2A = @'
const r = restorePass();
'@

$e2R = @'
try { adoptPending(); } catch (e) { } // patch MhtFeedFill3
        const r = restorePass();
'@

$e3F = @'
function mhtVsInPage(op, opts) {
'@

$e3A = @'
const again = restorePass();
'@

$e3R = @'
try { adoptPending(); } catch (e) { } // patch MhtFeedFill3
        const again = restorePass();
'@

$e4F = @'
function mhtVsInPage(op, opts) {
'@

$e4A = @'
lowBoxes: cur.moLow || 0 };
'@

$e4R = @'
lowBoxes: cur.moLow || 0, markedLow: cur.moV || 0, adopted: cur.pendAdopted || 0, pend: cur.pendLast || null }; // + patch MhtFeedFill3
'@

$e5F = @'
async function mhtLazyThumbs(tabId) {
'@

$e5A = @'
if (r && (r.lazy || r.avatars)) console.log('SaveAsMHT: lazy thumbnails:', JSON.stringify(r));
'@

$e5R = @'
if (r && (r.lazy || r.avatars)) console.log('SaveAsMHT: lazy thumbnails:', JSON.stringify(r));
        await mhtYtAvatars(tabId); // patch MhtFeedFill3
'@

$e6F = @'
async function mhtLazyThumbsCleanup(tabId) {
'@

$e6A = @'
await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtLazyThumbsCleanupInPage });
'@

$e6R = @'
await chrome.scripting.executeScript({ target: { tabId: tabId }, func: mhtLazyThumbsCleanupInPage });
        await mhtYtAvatarsCleanup(tabId); // patch MhtFeedFill3
'@

$e7F = @'
async function mhtLazyThumbsCleanup(tabId) {
'@

$e7A = @'
// === MHT virtual rows (patch MhtVirtualRows) ===
'@

$e7R = @'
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
'@

$Edits = @(
    @($e0F, $e0A, $e0R),
    @($e1F, $e1A, $e1R),
    @($e2F, $e2A, $e2R),
    @($e3F, $e3A, $e3R),
    @($e4F, $e4A, $e4R),
    @($e5F, $e5A, $e5R),
    @($e6F, $e6A, $e6R),
    @($e7F, $e7A, $e7R)
)

$pre = Read-Text $Worker
if (-not $pre.Contains('(patch MhtFeedFill2)')) { throw "[$PatchName] apply MhtFeedFill2.ps1 first (it is not in $Worker)" }

$backups = @()
try {
    $text = Read-Text $Worker
    if ($text.Contains("(patch $PatchName)")) { Write-Host "[$PatchName] already applied, nothing to do." -ForegroundColor Green; return }
    $before = Get-FunctionNames $text
    foreach ($e in $Edits) {
        $fn = $e[0]; $anchor = $e[1]; $code = $e[2]
        $ix = New-SlugIndex $text
        $fa = Find-Anchor $ix $fn
        $fEnd = Get-TopFunctionEnd $text $fa.Start
        $span = $text.Substring($fa.Start, $fEnd - $fa.Start)
        try { $span = Set-InSpan $span $anchor $code $false }
        catch { throw "[$PatchName] in $($fn): $($_.Exception.Message)" }
        $text = $text.Substring(0, $fa.Start) + $span + $text.Substring($fEnd)
    }
    $after = Get-FunctionNames $text
    $lost = @($before | Where-Object { -not $after.Contains($_) })
    if ($lost.Count) { throw "[$PatchName] functions would disappear: $($lost -join ', ')" }
    $backups += New-Backup $Worker
    [System.IO.File]::WriteAllText($Worker, $text, $Utf8NoBom)
    if (-not (Test-JsSyntax $Worker $true)) { throw "[$PatchName] syntax check of worker.js failed" }
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Write-Host "[$PatchName] note: node.js is not installed, the syntax was not checked (the function check was done)" -ForegroundColor DarkYellow }
} catch {
    Write-Host "$_" -ForegroundColor Red
    foreach ($b in $backups) {
        $orig = $b -replace ('\.' + $PatchName + '\.\d{8}-\d{6}\.bak$'), ''
        Copy-Item -LiteralPath $b -Destination $orig -Force
        Write-Host "[$PatchName] restored $orig" -ForegroundColor Yellow
    }
    throw "[$PatchName] NOT applied, worker.js is as it was"
}
Write-Host "[$PatchName] applied ($($Edits.Count) changes). Backup: $($backups -join ', ')" -ForegroundColor Green
Write-Host "1) Reload the extension on chrome://extensions  2) RELOAD the page (F5)  3) scroll  4) save."
Write-Host "The report goes into the saved file: meta save-as-mht-debug (mo.adopted, mo.pend) and, on YouTube, meta save-as-mht-avatars."