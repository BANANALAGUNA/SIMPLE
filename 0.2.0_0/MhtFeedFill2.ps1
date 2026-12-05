# MhtFeedFill2.ps1 - patch for the "Save As MHT" extension (folder 0.2.0_0), file dist\worker.js. Needs MhtFeedFill (keeps it).
# 1) Facebook feed: the last posts before the place you stopped scrolling had no mark (data-virtualized) at all, so they were
#    neither empty places nor "shown" places and were not copied; the site unloaded them while the scroll pass jumped up and
#    they stayed empty in the saved file. Now the items of the same list that are built like the marked posts are found by
#    the shape of the list and copied before the first jump.
# 2) A box the site empties and gives its height a moment later is looked at again (it was skipped before).
# 3) The report in the saved file (meta save-as-mht-debug) shows the list: ghost.lists[].marks (e = empty place,
#    l = shown post with a mark, t = shown post without a mark, copied) and mo (what was kept while the site unloaded posts).
# 4) Saving did not start at all (no save dialog) when the title of the tab had an invisible format character, e.g. the
#    zero width joiner inside some emoji (YouTube video titles): Chrome answers "Invalid filename". Such characters are
#    taken out of the file name now, and a name never starts with a space or a dot.
# Only point changes; the script checks that no function disappears.
# Put this file into the folder 0.2.0_0 (next to manifest.json) and run:
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\MhtFeedFill2.ps1
# Roll back:
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\MhtFeedFill2.ps1 -Rollback
# The script finds dist\worker.js (or worker.js) by itself. A path can be given: -Worker "<path to worker.js>"
param(
    [switch]$Rollback,
    [string]$Root = $PSScriptRoot,
    [string]$Worker = ''
)
$ErrorActionPreference = 'Stop'
$PatchName = 'MhtFeedFill2'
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
function sanitizeFilename(filename) {
'@
$e0A = @'
function sanitizeFilename(filename) {
    return filename.replace(/[<>:"/\\|?*\x00-\x1F~]/g, '_');
}
'@
$e0R = @'
function sanitizeFilename(filename) {
    // (patch MhtFeedFill2) Chrome refuses the whole download ('Invalid filename': no save dialog at all) when the name has a
    // control or format character (e.g. the zero width joiner inside some emoji) or starts with a space / dot
    let s = String(filename == null ? '' : filename).replace(/[<>:"/\\|?*\x00-\x1F~]/g, '_');
    try { s = s.replace(/[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Zl}\p{Zp}]/gu, ''); } catch (e) { s = s.replace(/[\x7F-\x9F\u00AD\u061C\u200B-\u200F\u202A-\u202E\u2028\u2029\u2060-\u2064\u2066-\u206F\uFEFF]/g, ''); }
    s = s.replace(/\s+/g, ' ').replace(/^[\s.]+|[\s.]+$/g, '');
    if (/^(?:con|prn|aux|nul|com\d|lpt\d)$/i.test(s)) s = '_' + s;
    return s || 'page';
}
'@
$e1F = @'
async function mhtGhostSlotsInPage(opts) {
'@
$e1A = @'
const findSlots = function () {
'@
$e1R = @'
let listDiag = null; // patch MhtFeedFill2: what the list of posts looked like (goes into the report)
    const findSlots = function () {
'@
$e2F = @'
async function mhtGhostSlotsInPage(opts) {
'@
$e2A = @'
const weak = [];
'@
$e2R = @'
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
'@
$e3F = @'
async function mhtGhostSlotsInPage(opts) {
'@
$e3A = @'
rep.strong = slots.filter(function (x) { return x.strong; }).length;
'@
$e3R = @'
rep.strong = slots.filter(function (x) { return x.strong; }).length;
    rep.lists = listDiag; // patch MhtFeedFill2
'@
$e4F = @'
function mhtVsInPage(op, opts) {
'@
$e4A = @'
if (h < opts.minSlotPx) return;
'@
$e4R = @'
if (h < opts.minSlotPx) {
                        // (patch MhtFeedFill2) the site may give the empty box its height a moment later: look again
                        st.moLow = (st.moLow || 0) + 1;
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
'@
$e5F = @'
function mhtVsInPage(op, opts) {
'@
$e5A = @'
st.put(t, g.nodes, g.n, locOf(t), h);
'@
$e5R = @'
if (st.put(t, g.nodes, g.n, locOf(t), h)) st.moA = (st.moA || 0) + 1; // patch MhtFeedFill2: counted for the report
'@
$e6F = @'
function mhtVsInPage(op, opts) {
'@
$e6A = @'
st.put(p, nodes, cnt, locOf(p), Math.max(inlinePx(p, 'min-height'), inlinePx(p, 'height')));
'@
$e6R = @'
if (st.put(p, nodes, cnt, locOf(p), Math.max(inlinePx(p, 'min-height'), inlinePx(p, 'height')))) st.moB = (st.moB || 0) + 1; // patch MhtFeedFill2
'@
$e7F = @'
function mhtVsInPage(op, opts) {
'@
$e7A = @'
d.ghost = cur.ghostRep || null;
'@
$e7R = @'
d.ghost = cur.ghostRep || null;
            d.mo = { emptied: cur.moA || 0, replaced: cur.moB || 0, late: cur.moLate || 0, lowBoxes: cur.moLow || 0 }; // patch MhtFeedFill2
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
if (-not $pre.Contains('(patch MhtFeedFill)')) { throw "[$PatchName] apply MhtFeedFill.ps1 first (it is not in $Worker)" }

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