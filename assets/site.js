/* Setup builder for the agents homepage. No dependencies, no network calls
   except fetching ./AGENTS.md from this same site. */
(function () {
  'use strict';

  var REPO = 'https://github.com/Kazybekkh/agents';
  var CLONE_URL = REPO + '.git';
  var RAW_URL = 'https://raw.githubusercontent.com/Kazybekkh/agents/main/AGENTS.md';
  var DATE = '$(date +%Y%m%d)';

  function usesCodex(s) { return s.agent === 'codex' || s.agent === 'both'; }
  function usesClaude(s) { return s.agent === 'claude' || s.agent === 'both'; }
  function agentName(s) {
    return { codex: 'Codex', claude: 'Claude Code', both: 'Codex and Claude Code' }[s.agent];
  }

  /* Result tree: what exists after setup. Each entry is [path, explanation]. */
  function buildTree(s) {
    var t = [];
    if (s.scope === 'global') {
      if (s.method === 'link') {
        t.push(['~/agents/AGENTS.md', 'the clone — the single source']);
        if (usesCodex(s)) t.push(['~/.codex/AGENTS.md → ~/agents/AGENTS.md', 'symlink Codex reads']);
        if (usesClaude(s)) t.push(['~/.claude/CLAUDE.md', 'keeps its content, plus the line @~/agents/AGENTS.md']);
      } else {
        if (usesCodex(s)) t.push(['~/.codex/AGENTS.md', 'downloaded copy']);
        if (usesClaude(s)) t.push(['~/.claude/CLAUDE.md', 'downloaded copy, or appended to your existing file']);
      }
    } else {
      t.push(['your-project/AGENTS.md', s.method === 'link' ? 'copied from ~/agents, committed with the project' : 'downloaded copy, committed with the project']);
      if (usesClaude(s)) t.push(['your-project/CLAUDE.md, .claude/CLAUDE.md or CLAUDE.local.md', 'first one that exists gets an import line; none exists: Claude reads AGENTS.md directly']);
    }
    return t;
  }

  function indent(lines) { return lines.map(function (l) { return l ? '  ' + l : l; }); }

  /* Wrap steps so they run only when the source file exists. Prints a warning
     otherwise; never uses exit, so an interactive shell stays open. */
  function guard(src, who, body) {
    var cloned = src === '~/agents/AGENTS.md';
    var test = cloned ? '[ -z "$AGENTS_OK" ]' : '[ ! -f ' + src + ' ]';
    var why = cloned ? '~/agents is not usable (see the warning above)' : src + ' not found';
    return ['if ' + test + '; then',
      '  echo "' + why + ': nothing changed for ' + who + '"',
      'else'].concat(indent(body), ['fi']);
  }

  function codexGlobal(link) {
    var src = link ? '~/agents/AGENTS.md' : '~/Downloads/AGENTS.md';
    var install = link
      ? ['ln -s ~/agents/AGENTS.md ~/.codex/AGENTS.md', 'readlink ~/.codex/AGENTS.md   # should print the path to ~/agents/AGENTS.md']
      : ['mv -n ~/Downloads/AGENTS.md ~/.codex/AGENTS.md'];
    var body = [
      '# Back up any existing global file (never overwrites an earlier backup)',
      'if [ -e ~/.codex/AGENTS.md ] || [ -L ~/.codex/AGENTS.md ]; then mv -n ~/.codex/AGENTS.md ~/.codex/AGENTS.md.bak-' + DATE + '; fi'
    ].concat(install);
    if (link) {
      body = ['if [ "$(readlink ~/.codex/AGENTS.md)" = "$HOME/agents/AGENTS.md" ]; then',
        '  echo "~/.codex/AGENTS.md already links to ~/agents/AGENTS.md"',
        'else'].concat(indent(body), ['fi']);
    }
    return [
      'mkdir -p ~/.codex',
      '# Codex reads AGENTS.override.md instead of AGENTS.md when it exists',
      '[ -e ~/.codex/AGENTS.override.md ] && echo "Note: ~/.codex/AGENTS.override.md exists and takes precedence"'
    ].concat(guard(src, 'Codex', body));
  }

  function claudeGlobal(link) {
    if (link) {
      return guard('~/agents/AGENTS.md', 'Claude Code', [
        'mkdir -p ~/.claude',
        '[ -e ~/.claude/CLAUDE.md ] && cp -n ~/.claude/CLAUDE.md ~/.claude/CLAUDE.md.bak-' + DATE,
        "grep -qxF '@~/agents/AGENTS.md' ~/.claude/CLAUDE.md 2>/dev/null || printf '\\n@~/agents/AGENTS.md\\n' >> ~/.claude/CLAUDE.md",
        "grep -nF '@~/agents/AGENTS.md' ~/.claude/CLAUDE.md   # should show the import line"
      ]);
    }
    return guard('~/Downloads/CLAUDE.md', 'Claude Code', [
      'mkdir -p ~/.claude',
      'if [ -e ~/.claude/CLAUDE.md ]; then',
      '  cp -n ~/.claude/CLAUDE.md ~/.claude/CLAUDE.md.bak-' + DATE,
      "  if grep -qxF '# Global agent instructions' ~/.claude/CLAUDE.md; then",
      '    echo "~/.claude/CLAUDE.md already contains the template heading. Nothing appended: review it and merge ~/Downloads/CLAUDE.md by hand."',
      '  else',
      '    # End the existing file with a newline, add a blank line, then append',
      '    [ -s ~/.claude/CLAUDE.md ] && [ -n "$(tail -c 1 ~/.claude/CLAUDE.md)" ] && printf \'\\n\' >> ~/.claude/CLAUDE.md',
      "    printf '\\n' >> ~/.claude/CLAUDE.md",
      '    cat ~/Downloads/CLAUDE.md >> ~/.claude/CLAUDE.md',
      '  fi',
      'else',
      '  mv -n ~/Downloads/CLAUDE.md ~/.claude/CLAUDE.md',
      'fi'
    ]);
  }

  function claudeProject() {
    return [
      '# Claude Code reads ./AGENTS.md directly only when none of CLAUDE.md, .claude/CLAUDE.md',
      '# or CLAUDE.local.md exists (v2.1.277+). Otherwise, append an import line to the first one that',
      '# exists. Imports resolve relative to the importing file. Existing content is never replaced.',
      'if [ ! -f AGENTS.md ]; then',
      '  echo "No ./AGENTS.md here: skipped the Claude Code import"',
      'else'
    ].concat(indent([
      'if [ -e CLAUDE.md ]; then TARGET=CLAUDE.md; IMPORT=@AGENTS.md',
      'elif [ -e .claude/CLAUDE.md ]; then TARGET=.claude/CLAUDE.md; IMPORT=@../AGENTS.md',
      'elif [ -e CLAUDE.local.md ]; then TARGET=CLAUDE.local.md; IMPORT=@AGENTS.md   # personal file: applies only to you',
      'else TARGET=; fi',
      'if [ -n "$TARGET" ]; then',
      '  grep -qxF "$IMPORT" "$TARGET" || printf \'\\n%s\\n\' "$IMPORT" >> "$TARGET"',
      '  echo "Claude Code import: $IMPORT in $TARGET"',
      'else',
      '  echo "No CLAUDE.md files: Claude Code reads ./AGENTS.md directly"',
      'fi'
    ]), ['fi']);
  }

  /* Use ~/agents only if it is a clone of this repository and has AGENTS.md. */
  var CLONE_LINES = [
    '[ -d ~/agents ] || git clone ' + CLONE_URL + ' ~/agents',
    '# Use ~/agents only if it is a clone of github.com/Kazybekkh/agents that contains AGENTS.md',
    'AGENTS_OK=',
    'case "$(git -C ~/agents remote get-url origin 2>/dev/null)" in',
    '  https://github.com/Kazybekkh/agents|https://github.com/Kazybekkh/agents.git|git@github.com:Kazybekkh/agents|git@github.com:Kazybekkh/agents.git)',
    '    if [ -f ~/agents/AGENTS.md ]; then AGENTS_OK=1',
    '    else echo "Warning: ~/agents has no AGENTS.md. Check it, or move it aside and clone again."; fi ;;',
    '  *) echo "Warning: ~/agents is not a clone of github.com/Kazybekkh/agents. Not using it: move it aside and clone again." ;;',
    'esac'
  ];

  function buildSetup(s) {
    var L = [];
    var link = s.method === 'link';
    if (s.scope === 'global') {
      if (link) {
        L.push('# 1. Get the template once. Update it later with: git -C ~/agents pull --ff-only');
        L = L.concat(CLONE_LINES);
      } else {
        L.push('# 1. Download ' + (usesClaude(s) && usesCodex(s) ? 'AGENTS.md and CLAUDE.md' : usesClaude(s) ? 'CLAUDE.md' : 'AGENTS.md') + ' with the buttons on this page.');
        L.push('#    These commands assume your browser saved them to ~/Downloads.');
      }
      if (usesCodex(s)) {
        L.push('', '# 2. Codex: ' + (link ? 'link' : 'install') + ' the global instructions file');
        L = L.concat(codexGlobal(link));
      }
      if (usesClaude(s)) {
        L.push('', '# ' + (usesCodex(s) ? '3' : '2') + '. Claude Code: ' + (link ? 'import the file from' : 'add it to') + ' your user-level CLAUDE.md (existing content is kept)');
        L = L.concat(claudeGlobal(link));
      }
      if (!link) L.push('', '# A downloaded copy does not update. Choose "Clone and link" to stay current.');
    } else {
      var src = link ? '~/agents/AGENTS.md' : '~/Downloads/AGENTS.md';
      L.push('cd /path/to/your/project');
      if (link) L = L.concat(CLONE_LINES);
      else L.push('# Download AGENTS.md with the button on this page (assumed saved to ~/Downloads)');
      L.push('if [ -e AGENTS.md ]; then echo "AGENTS.md already exists here: merge by hand"');
      L.push(link
        ? 'elif [ -z "$AGENTS_OK" ]; then echo "~/agents is not usable (see the warning above): nothing copied"'
        : 'elif [ ! -f ' + src + ' ]; then echo "' + src + ' not found: nothing copied"');
      L.push('else ' + (link ? 'cp ' : 'mv -n ') + src + ' AGENTS.md; fi');
      if (usesCodex(s)) {
        L.push('', '# Codex reads AGENTS.md files from the project root (usually the Git root) down to your working directory.');
      }
      if (usesClaude(s)) {
        L.push('');
        L = L.concat(claudeProject());
      }
      L.push('', 'git diff --stat; git status --short   # review, then commit with your project');
    }
    L.push('', '# Start a new session: agents read instruction files when a session starts.');
    return L.join('\n');
  }

  function buildPrompt(s) {
    var P = [];
    var where = s.scope === 'global' ? 'for every project on this machine' : 'for the project in the current directory';
    P.push('Set up my reusable agent instructions for ' + agentName(s) + ', ' + where + '.');
    P.push('Source of truth: AGENTS.md in ' + REPO + ' (plain Markdown, no secrets).');
    P.push('');
    P.push('First, show me what currently exists at each target path below and the exact commands you plan to run. Wait for my OK before changing anything.');
    P.push('');
    var n = 1;
    function step(text) { P.push(n + '. ' + text); n += 1; }

    if (s.method === 'link') {
      step('If ~/agents does not exist, clone ' + CLONE_URL + ' there. If it exists, first check that its origin remote is github.com/Kazybekkh/agents (HTTPS or SSH form). If it is not a clone of that repository, stop and tell me: do not pull it, read it, or use its AGENTS.md. If it is the right repository and its working tree is clean, run git -C ~/agents pull --ff-only. If it has no AGENTS.md, stop and tell me; do not create links, imports or copies that point to a missing file.');
    } else {
      step('Download ' + RAW_URL + ' to a temporary file. Do not clone the repository.');
    }

    if (s.scope === 'global') {
      if (usesCodex(s)) {
        step('Codex: if ~/.codex/AGENTS.override.md exists, stop and tell me, because Codex reads it instead of AGENTS.md.');
        step('Codex: if ~/.codex/AGENTS.md exists, show me its contents and move it to ~/.codex/AGENTS.md.bak-<date> without overwriting an earlier backup.');
        step(s.method === 'link'
          ? 'Codex: create the symlink ~/.codex/AGENTS.md pointing to ~/agents/AGENTS.md.'
          : 'Codex: save the downloaded file as ~/.codex/AGENTS.md.');
      }
      if (usesClaude(s)) {
        step('Claude Code: if ~/.claude/CLAUDE.md exists, back it up as ~/.claude/CLAUDE.md.bak-<date> and keep all of its content.');
        step(s.method === 'link'
          ? 'Claude Code: add the line @~/agents/AGENTS.md to ~/.claude/CLAUDE.md, unless it is already there. Put it on its own line, outside any code block.'
          : 'Claude Code: if ~/.claude/CLAUDE.md does not exist, create it from the downloaded file. If it exists and already contains the line "# Global agent instructions", append nothing and ask me to review and merge. Otherwise make sure it ends with a newline, add one blank line, then append the downloaded file so its heading starts on its own line.');
      }
    } else {
      step('If ./AGENTS.md already exists, stop and show me both versions so I can merge them. Otherwise ' +
        (s.method === 'link' ? 'copy ~/agents/AGENTS.md' : 'save the downloaded file') + ' to ./AGENTS.md.');
      if (usesClaude(s)) {
        step('Claude Code: any of ./CLAUDE.md, ./.claude/CLAUDE.md or ./CLAUDE.local.md stops Claude Code from reading AGENTS.md directly. Take the first of those that exists, in that order, and append an import line unless it is already there: @AGENTS.md for ./CLAUDE.md, @../AGENTS.md for ./.claude/CLAUDE.md (imports resolve relative to the importing file), @AGENTS.md for ./CLAUDE.local.md. Never replace existing content. If none exists, change nothing; Claude Code reads ./AGENTS.md directly.');
      }
    }

    var checks = [];
    if (s.scope === 'global' && usesCodex(s)) checks.push(s.method === 'link' ? 'the symlink target' : 'that ~/.codex/AGENTS.md matches the source byte for byte');
    if (s.scope === 'global' && usesClaude(s)) checks.push(s.method === 'link' ? 'the import line in ~/.claude/CLAUDE.md' : 'that ~/.claude/CLAUDE.md contains the full file');
    if (s.scope === 'project') checks.push('that ./AGENTS.md matches the source byte for byte');
    step('Verify ' + checks.join(' and ') + ', then report every command you ran and its output.');

    P.push('');
    P.push('Rules: never overwrite or delete existing instructions; do not read secrets or credential files; do not commit, push, or change settings unless I ask.' +
      (s.scope === 'project' ? ' Leave the changes uncommitted for my review.' : ''));
    return P.join('\n');
  }

  var api = { buildTree: buildTree, buildSetup: buildSetup, buildPrompt: buildPrompt };
  if (typeof module === 'object' && module.exports) { module.exports = api; }
  if (typeof document === 'undefined') { return; }

  /* ---------- Browser wiring ---------- */
  var form = document.getElementById('options');
  var statusEl = document.getElementById('status');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  var fileBytes = null; // ArrayBuffer of AGENTS.md
  var statusTimer = null;

  function state() {
    var fd = new FormData(form);
    return { agent: fd.get('agent'), scope: fd.get('scope'), method: fd.get('method') };
  }

  function say(msg) {
    statusEl.textContent = msg;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(function () { statusEl.textContent = ''; }, 6000);
  }

  function render() {
    var s = state();
    var tree = document.getElementById('tree');
    tree.textContent = '';
    buildTree(s).forEach(function (row) {
      var li = document.createElement('li');
      var p = document.createElement('span'); p.className = 'path'; p.textContent = row[0];
      var w = document.createElement('span'); w.className = 'why'; w.textContent = row[1];
      li.appendChild(p); li.appendChild(w); tree.appendChild(li);
    });
    document.getElementById('setup-code').textContent = buildSetup(s);
    document.getElementById('prompt-code').textContent = buildPrompt(s);

    var isProject = s.scope === 'project';
    document.getElementById('method-link-label').textContent = isProject ? 'Copy from a clone' : 'Clone and link';
    document.getElementById('method-link-sub').textContent = isProject ? 'Keeps ~/agents for later updates' : 'Updates with git pull';

    var claudeTab = document.getElementById('tab-claude');
    var showClaude = s.agent !== 'codex';
    claudeTab.hidden = !showClaude;
    if (!showClaude && claudeTab.getAttribute('aria-selected') === 'true') { select(tabs[0], false); }
  }

  function select(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () { select(tab, false); });
    tab.addEventListener('keydown', function (e) {
      var visible = tabs.filter(function (t) { return !t.hidden; });
      var i = visible.indexOf(tab);
      var next = null;
      if (e.key === 'ArrowRight') next = visible[(i + 1) % visible.length];
      else if (e.key === 'ArrowLeft') next = visible[(i - 1 + visible.length) % visible.length];
      else if (e.key === 'Home') next = visible[0];
      else if (e.key === 'End') next = visible[visible.length - 1];
      if (next) { e.preventDefault(); select(next, true); }
    });
  });

  form.addEventListener('change', render);
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  function selectText(el) {
    var range = document.createRange();
    range.selectNodeContents(el);
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  function legacyCopy(el) {
    selectText(el);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    return ok;
  }

  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var el = document.getElementById(btn.getAttribute('data-copy'));
      var text = el.textContent;
      var done = function () { say('Copied to the clipboard.'); };
      var fail = function () {
        if (legacyCopy(el)) { done(); return; }
        selectText(el);
        say('Your browser blocked the clipboard. The text is selected: press Cmd+C or Ctrl+C.');
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done, fail);
      } else {
        fail();
      }
    });
  });

  document.getElementById('download-claude').addEventListener('click', function () {
    if (!fileBytes) { say('AGENTS.md has not loaded, so CLAUDE.md cannot be built.'); return; }
    var blob = new Blob([fileBytes], { type: 'text/markdown' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'CLAUDE.md';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    say('CLAUDE.md downloaded: the same bytes as AGENTS.md.');
  });

  function setFileControls(enabled) {
    document.querySelectorAll('[data-needs-file]').forEach(function (b) { b.disabled = !enabled; });
  }

  setFileControls(false);
  render();

  fetch('AGENTS.md', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
    .then(function (buf) {
      fileBytes = buf;
      var text = new TextDecoder('utf-8').decode(buf);
      document.getElementById('agents-code').textContent = text;
      document.getElementById('claude-code').textContent = text;
      setFileControls(true);
    })
    .catch(function () {
      var msg = 'Could not load AGENTS.md on this page. Open it directly from the "Raw AGENTS.md" link, or serve this folder over HTTP instead of opening the file.';
      document.getElementById('agents-code').textContent = msg;
      document.getElementById('claude-code').textContent = msg;
    });
})();
