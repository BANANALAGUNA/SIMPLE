# MhtFeedFill4.ps1 - patch for the "Save As MHT" extension (folder 0.2.0_0), file dist\worker.js. Needs MhtFeedFill3 (keeps it).
# 1) Facebook group feed, empty posts at the end: Facebook empties an INNER wrapper of the post (and hides it), the box of
#    the post gets its height / mark data-virtualized="true" seconds later. The content caught then was kept (MhtFeedFill3)
#    but tied to the wrapper, which never looks like a place of a post, so it was not put back. Now the place is the empty
#    box around the wrapper, and the copy keeps a shown copy of the wrapper (same layout as on the site).
# 2) Empty space at the end of the page after the last photo: an invisible helper link over a photo (it opens the original)
#    was measured from the whole picture, not from the part seen in its frame, and stuck out below the end of the page.
#    Now the link covers only the seen part, and right before the capture every helper link is cut to the size of the page
#    (or scroll box) without the links; a link fully outside is removed.
# 3) Report in the saved file: meta save-as-mht-debug -> mo.adopted, mo.pend.up; meta save-as-mht-links.
# Only point changes; the script checks that no function disappears.
# Put this file into the folder 0.2.0_0 (next to manifest.json) and run:
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\MhtFeedFill4.ps1
# Roll back:
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\MhtFeedFill4.ps1 -Rollback
# The script finds dist\worker.js (or worker.js) by itself. A path can be given: -Worker "<path to worker.js>"
param(
    [switch]$Rollback,
    [string]$Root = $PSScriptRoot,
    [string]$Worker = ''
)
$ErrorActionPreference = 'Stop'
$PatchName = 'MhtFeedFill4'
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
if (!slotLike(k)) { r.notSlot++; again.push(p); continue; }
                if (cur.map.has(k)) continue;
                const h = Math.max(k.offsetHeight || 0, inlinePx(k, 'min-height'), inlinePx(k, 'height'));
                if (cur.put(k, p.nodes, p.n, locOf(k), h)) r.adopted++;
'@

$e0R = @'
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
'@

$e1F = @'
function mhtVsInPage(op, opts) {
'@

$e1A = @'
cur.pendLast = r;
'@

$e1R = @'
if (r.waiting || !cur.pendLast) cur.pendLast = r; // patch MhtFeedFill4: the last pass that had something to do
'@

$e2F = @'
function mhtLinkify2InPage(opts) {
'@

$e2A = @'
// --- c) big photos / videos of a post
'@

$e2R = @'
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
'@

$e3F = @'
function mhtLinkify2InPage(opts) {
'@

$e3A = @'
const cr = rectOf(card);
'@

$e3R = @'
const cr = rectOf(card);
            const vis = seenPart(m, card, r); // patch MhtFeedFill4
            if (!vis || vis.width < MINW || vis.height < MINH) { why('media-cut'); continue; }
'@

$e4F = @'
function mhtLinkify2InPage(opts) {
'@

$e4A = @'
if (!plan || !addJob(plan, r, href, 'media'))
'@

$e4R = @'
if (!plan || !addJob(plan, vis, href, 'media'))
'@

$e5F = @'
async function mhtLinkify2(tabId, pageUrl) {
'@

$e5A = @'
console.warn('SaveAsMHT: adding links 2 failed', e);
    }
'@

$e5R = @'
console.warn('SaveAsMHT: adding links 2 failed', e);
    }
    await mhtLinkGuard(tabId); // patch MhtFeedFill4
'@

$e6F = @'
async function mhtLinkify2(tabId, pageUrl) {
'@

$e6A = @'
// === END MhtLinks2 ===
'@

$e6R = @'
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
'@

$e7F = @'
async function mhtLinkify(tabId, pageUrl) {
'@

$e7A = @'
console.warn('SaveAsMHT: adding links failed', e);
    }
'@

$e7R = @'
console.warn('SaveAsMHT: adding links failed', e);
    }
    await mhtLinkGuard(tabId); // patch MhtFeedFill4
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
if (-not $pre.Contains('(patch MhtFeedFill3)')) { throw "[$PatchName] apply MhtFeedFill3.ps1 first (it is not in $Worker)" }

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
Write-Host "The report goes into the saved file: meta save-as-mht-debug (mo.adopted, mo.pend.up) and meta save-as-mht-links (helper links cut to the page)."