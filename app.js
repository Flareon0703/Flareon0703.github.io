// Loads the public repo list from GitHub and builds the project cards.
// If the request fails (offline or rate limit), the static cards stay.
(function () {
  'use strict';

  var USER = 'Flareon0703';
  var SITES_BASE = 'https://flareon0703.github.io/';
  var API = 'https://api.github.com/users/' + USER + '/repos?per_page=100&sort=updated';

  // Projects that are live at flareon0703.github.io/<repo>/
  var LIVE = { polyfc: true, chess: true, revix: true };

  // Curated text and category for known repos, in display order.
  var CURATED = [
    {
      repo: 'polyfc', cat: 'games', title: 'POLYFC',
      blurb: 'A 3D low-poly 7-a-side football game in the browser. Manager Mode, Player Career, World Cup, Freeplay and Goalkeeper Mode.'
    },
    {
      repo: 'chess', cat: 'games', title: 'Chess',
      blurb: 'Play chess in the browser against a friend or a bot.'
    },
    {
      repo: 'FunkStation', cat: 'games', title: 'FunkStation',
      blurb: 'A bootable Batocera 44 gaming system for Friday Night Funkin\u2019 mods. It has a six-system Gaming Mode, the FunkEngine, a mod library, themes and a Desktop Mode (alpha).'
    },
    {
      repo: 'revix', cat: 'learning', title: 'REVIX',
      blurb: 'A GCSE learning and revision platform for Year 10 and Year 11. It teaches a topic, checks what you know, marks exam-style answers and schedules later reviews.'
    },
    {
      repo: 'stepwise-tutor', cat: 'learning', title: 'Stepwise Tutor',
      blurb: 'A Windows desktop tutor that turns maths and science problems into guided, interactive steps. You bring your own AI key.'
    },
    {
      repo: 'Newmen-BT-Bridge', cat: 'tools', title: 'Newmen BT Bridge',
      blurb: 'An Android app that turns a Retroid Pocket 4 Pro into a low-latency USB-to-Bluetooth keyboard bridge for the wired Newmen GM326 on Windows. It includes a GD Gaming Mode for Geometry Dash. Hardware validation is still pending.'
    }
  ];

  // Keyword rules for repos that are not in the curated list.
  var RULES = [
    { cat: 'games', re: /game|chess|funk|fnf|rhythm|rpg|arcade|puzzle|football|soccer|polyfc/i },
    { cat: 'learning', re: /learn|tutor|revix|study|quiz|school|gcse|exam|maths?|science/i },
    { cat: 'tools', re: /tool|bridge|utility|cli|helper|bot|driver|keyboard|script|server/i }
  ];

  var GRIDS = {
    games: document.getElementById('games-grid'),
    learning: document.getElementById('learning-grid'),
    tools: document.getElementById('tools-grid'),
    more: document.getElementById('more-grid')
  };
  var MORE_SECTION = document.getElementById('more-section');
  var SYNC_NOTE = document.getElementById('sync-note');

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function pickCategory(repo) {
    var haystack = (repo.name || '') + ' ' + (repo.description || '');
    for (var i = 0; i < RULES.length; i++) {
      if (RULES[i].re.test(haystack)) return RULES[i].cat;
    }
    return 'more';
  }

  function card(item) {
    var a = el('article', 'card');
    a.appendChild(el('span', 'tag' + (item.live ? ' tag-live' : ''), item.tag));

    a.appendChild(el('h3', null, item.title));
    a.appendChild(el('p', null, item.blurb));
    a.appendChild(el('p', 'meta', item.meta));

    var links = el('p', 'links');
    if (item.live) {
      var play = el('a', 'btn', item.cat === 'games' ? 'Play' : 'Open site');
      play.href = SITES_BASE + item.repo + '/';
      play.rel = 'noopener';
      links.appendChild(play);
    }
    var code = el('a', 'btn btn-ghost', 'Code');
    code.href = 'https://github.com/' + USER + '/' + item.repo;
    code.rel = 'noopener';
    links.appendChild(code);
    a.appendChild(links);
    return a;
  }

  function render(repos) {
    var byName = {};
    repos.forEach(function (r) { byName[r.name.toLowerCase()] = r; });

    var groups = { games: [], learning: [], tools: [], more: [] };
    var used = {};

    CURATED.forEach(function (c) {
      var repo = byName[c.repo.toLowerCase()];
      if (!repo || repo.fork) return;
      used[repo.name.toLowerCase()] = true;
      groups[c.cat].push({
        repo: repo.name,
        title: c.title,
        blurb: c.blurb,
        cat: c.cat,
        live: !!LIVE[c.repo.toLowerCase()],
        tag: TAG(c.cat, LIVE[c.repo.toLowerCase()]),
        meta: META(repo)
      });
    });

    repos.forEach(function (repo) {
      var key = repo.name.toLowerCase();
      if (used[key] || repo.fork) return;
      if (key === USER.toLowerCase() + '.github.io') return; // this site
      var cat = pickCategory(repo);
      var live = !!LIVE[key] || /^https:\/\/flareon0703\.github\.io\//i.test(repo.homepage || '');
      groups[cat].push({
        repo: repo.name,
        title: repo.name.replace(/[-_]/g, ' ').replace(/\b\w/g, function (m) { return m.toUpperCase(); }),
        blurb: repo.description || 'No description yet.',
        cat: cat,
        live: live,
        tag: TAG(cat, live),
        meta: META(repo)
      });
    });

    Object.keys(groups).forEach(function (cat) {
      var grid = GRIDS[cat];
      if (!grid) return;
      grid.textContent = '';
      groups[cat].forEach(function (item) { grid.appendChild(card(item)); });
      var section = grid.closest('section');
      if (section) section.hidden = groups[cat].length === 0;
    });

    MORE_SECTION.hidden = groups.more.length === 0;
    if (SYNC_NOTE) {
      SYNC_NOTE.textContent = 'Project list synced from GitHub (' + repos.length + ' public repos).';
    }
  }

  function TAG(cat, live) {
    if (live) return cat === 'games' ? 'Playable' : 'Live site';
    return 'Repository';
  }

  function META(repo) {
    var bits = [];
    if (repo.language) bits.push(repo.language);
    if (repo.license && repo.license.name) {
      bits.push(repo.license.name.replace(/\s+License$/i, ' License'));
    }
    return bits.join(' \u00b7 ');
  }

  if (!window.fetch) return;

  fetch(API, { headers: { Accept: 'application/vnd.github+json' } })
    .then(function (res) {
      if (!res.ok) throw new Error('GitHub answered ' + res.status);
      return res.json();
    })
    .then(function (repos) {
      if (Array.isArray(repos)) render(repos);
    })
    .catch(function () {
      if (SYNC_NOTE) SYNC_NOTE.textContent = 'Could not reach GitHub, so this is the saved list.';
    });
})();
