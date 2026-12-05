# MhtFeedFill.ps1 - patch for the "Save As MHT" extension (folder 0.2.0_0), file dist\worker.js
# Virtual feeds (Facebook group feed, profile posts, ...) are saved without empty places:
# 1) the posts the site shows right now (where you stopped scrolling) are copied before the scroll pass starts: the site
#    threw them away while the pass jumped through the page, and they stayed empty at the end of the saved page;
# 2) pictures / svg / form fields are no longer taken for empty post places (Facebook2: the avatars of the left list were
#    tried first, the pass gave up after 3 of them and never reached the posts); the places marked by the site come first,
#    and places that cannot be filled no longer stop the others;
# 3) 'Loading...' placeholders of a feed (grey skeleton forms) are hidden for the capture and shown again right after it
#    (only blocks without any text, picture or field).
# Only point changes inside mhtGhostSlotsInPage and mhtVsInPage; the script checks that no function disappears.
# Put this file into the folder 0.2.0_0 (next to manifest.json) and run:
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\MhtFeedFill.ps1
# Roll back:
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\MhtFeedFill.ps1 -Rollback
# The script finds dist\worker.js (or worker.js) by itself. A path can be given: -Worker "<path to worker.js>"
param(
    [switch]$Rollback,
    [string]$Root = $PSScriptRoot,
    [string]$Worker = ''
)
$ErrorActionPreference = 'Stop'
$PatchName = 'MhtFeedFill'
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
async function mhtGhostSlotsInPage(opts) {
'@
$e0A = @'
const strongList = document.querySelectorAll('[data-virtualized="true"],[data-virtual="true"]');
'@
$e0R = @'
// (patch MhtFeedFill) pictures, svg and form fields are never placeholder boxes
        const notBox = function (el) {
            return el.namespaceURI !== 'http://www.w3.org/1999/xhtml' || /^(?:IMG|PICTURE|SOURCE|VIDEO|AUDIO|CANVAS|IFRAME|OBJECT|EMBED|INPUT|TEXTAREA|SELECT|BUTTON|BR|HR)$/.test(el.tagName);
        };
        const strongList = document.querySelectorAll('[data-virtualized="true"],[data-virtual="true"]');
'@
$e1F = @'
async function mhtGhostSlotsInPage(opts) {
'@
$e1A = @'
if (skipTag[el.tagName] || ours(el) || !isEmpty(el) || !el.getClientRects().length) continue;
'@
$e1R = @'
if (skipTag[el.tagName] || ours(el) || notBox(el) || !isEmpty(el) || !el.getClientRects().length) continue;
'@
$e2F = @'
async function mhtGhostSlotsInPage(opts) {
'@
$e2A = @'
const weak = [];
'@
$e2R = @'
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
        const weak = [];
'@
$e3F = @'
async function mhtGhostSlotsInPage(opts) {
'@
$e3A = @'
if (seen.has(el) || skipTag[el.tagName] || !isEmpty(el)) continue;
'@
$e3R = @'
if (seen.has(el) || skipTag[el.tagName] || notBox(el) || !isEmpty(el)) continue;
'@
$e4F = @'
async function mhtGhostSlotsInPage(opts) {
'@
$e4A = @'
found.sort(function (a, b) { return (a.el.compareDocumentPosition(b.el) & 4) ? -1 : 1; });
'@
$e4R = @'
// (patch MhtFeedFill) the boxes marked by the site first, then the others (each group in the order of the page)
        found.sort(function (a, b) {
            if (a.strong !== b.strong) return a.strong ? -1 : 1;
            return (a.el.compareDocumentPosition(b.el) & 4) ? -1 : 1;
        });
'@
$e5F = @'
async function mhtGhostSlotsInPage(opts) {
'@
$e5A = @'
const f = findSlots();
'@
$e5R = @'
const f = findSlots().filter(function (x) { return !x.live; }); // patch MhtFeedFill
'@
$e6F = @'
async function mhtGhostSlotsInPage(opts) {
'@
$e6A = @'
const rep = { v: 3, slots: 0, strong: 0,
'@
$e6R = @'
const rep = { v: 4, live: 0, slots: 0, strong: 0,
'@
$e7F = @'
async function mhtGhostSlotsInPage(opts) {
'@
$e7A = @'
const shot = document.getElementById('__save_as_mht_shot__');
'@
$e7R = @'
// (patch MhtFeedFill) the boxes shown now are copied before the first jump
    slots.forEach(function (s) {
        if (!s.live) return;
        const n = current(s);
        if (filled(n) && harvest(s, n)) { s.pre = true; rep.live++; }
    });
    const shot = document.getElementById('__save_as_mht_shot__');
'@
$e8F = @'
async function mhtGhostSlotsInPage(opts) {
'@
$e8A = @'
let deadStreak = 0;
'@
$e8R = @'
let deadStreak = 0;
    // (patch MhtFeedFill) misses are counted for each kind of box: boxes that cannot be mounted do not stop the others
    const skipKind = {};
    const deadKind = { S: 0, W: 0 };
    const mountedKind = { S: 0, W: 0 };
'@
$e9F = @'
async function mhtGhostSlotsInPage(opts) {
'@
$e9A = @'
const s = slots[i];
'@
$e9R = @'
const s = slots[i];
            if (s.pre || skipKind[s.strong ? 'S' : 'W']) continue;
'@
$e10F = @'
async function mhtGhostSlotsInPage(opts) {
'@
$e10A = @'
if (rep.mounted === 0 && ++deadStreak >= (s.strong ? 4 : 3)) { rep.skipped = 'boxes are not mounted by scrolling'; break; }
'@
$e10R = @'
const kd = s.strong ? 'S' : 'W';
                    if (!mountedKind[kd] && ++deadKind[kd] >= (s.strong ? 4 : 3)) {
                        skipKind[kd] = true;
                        rep.skipped = (rep.skipped ? rep.skipped + '; ' : '') + (s.strong ? 'marked' : 'other') + ' boxes are not mounted by scrolling';
                    }
'@
$e11F = @'
async function mhtGhostSlotsInPage(opts) {
'@
$e11A = @'
rep.mounted++;
'@
$e11R = @'
rep.mounted++;
                mountedKind[s.strong ? 'S' : 'W']++;
'@
$e12F = @'
function mhtVsInPage(op, opts) {
'@
$e12A = @'
if (op === 'start') {
'@
$e12R = @'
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
'@
$e13F = @'
function mhtVsInPage(op, opts) {
'@
$e13A = @'
st.stop = function () { if (st.done) return;
'@
$e13R = @'
st.stop = function () {
            try { showLoaders(); } catch (e) { } // patch MhtFeedFill
            if (st.done) return;
'@
$e14F = @'
function mhtVsInPage(op, opts) {
'@
$e14A = @'
const out = { kept: keep.length,
'@
$e14R = @'
const loaders = hideLoaders(); // patch MhtFeedFill
        const out = { loaders: loaders, kept: keep.length,
'@

$Edits = @(
    @($e0F, $e0A, $e0R),
    @($e1F, $e1A, $e1R),
    @($e2F, $e2A, $e2R),
    @($e3F, $e3A, $e3R),
    @($e4F, $e4A, $e4R),
    @($e5F, $e5A, $e5R),
    @($e6F, $e6A, $e6R),
    @($e7F, $e7A, $e7R),
    @($e8F, $e8A, $e8R),
    @($e9F, $e9A, $e9R),
    @($e10F, $e10A, $e10R),
    @($e11F, $e11A, $e11R),
    @($e12F, $e12A, $e12R),
    @($e13F, $e13A, $e13R),
    @($e14F, $e14A, $e14R)
)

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