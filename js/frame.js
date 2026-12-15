/* DBB EXPLORER frame.
 *
 * Each page keeps its own content in <div class="dbb-content"> and loads this
 * script right after it (not deferred). The script builds the window chrome
 * (title bar, toolbar, sidebar nav, status bar) and moves the content inside,
 * so the nav lives in one place. Without JavaScript the content still shows,
 * just without the frame.
 *
 * <body> attributes:
 *   data-dbb-nav="public" | "tools"   which sidebar list to show
 *   data-dbb-current="/login.html"    which nav entry is the current page
 */
(function () {
  'use strict';

  // 12x12 pixel icons: "#" is a filled pixel in currentColor.
  var BITMAPS = {
    back: '.....#......|....##......|...###......|..##########|.###########|############|############|.###########|..##########|...###......|....##......|.....#......',
    home: '.....##.....|....####....|...######...|..########..|.##########.|############|.##########.|.###....###.|.###....###.|.###....###.|.###....###.|.###....###.',
    menu: '............|############|############|............|............|############|############|............|............|############|############|............',
    note: '....########|....########|....##....##|....##....##|....##....##|....##....##|....##....##|..####..####|.#####.#####|######.#####|.####...###.|............',
    page: '.#######....|.#.....##...|.#.....#.#..|.#.....####.|.#........#.|.#.######.#.|.#........#.|.#.######.#.|.#........#.|.#.######.#.|.#........#.|.##########.',
    disk: '############|#.########.#|#.########.#|#.########.#|#..........#|#..........#|#.########.#|#.#......#.#|#.#......#.#|#.#......#.#|#.#......#.#|############',
    lock: '....####....|...#....#...|..#......#..|..#......#..|..#......#..|.##########.|.##########.|.####..####.|.####..####.|.#####.####.|.##########.|.##########.',
    tool: '........###.|.......##...|.......##..#|......######|.....#####..|....###.....|...###......|..###.......|.###........|###.........|##..........|............'
  };

  function icon(name, size) {
    var rows = BITMAPS[name].split('|');
    var rects = '';
    rows.forEach(function (row, y) {
      var x = 0;
      while (x < row.length) {
        if (row[x] === '#') {
          var w = 1;
          while (row[x + w] === '#') w++;
          rects += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="1"/>';
          x += w;
        } else x++;
      }
    });
    size = size || 24;
    return '<svg class="dbb-icon" width="' + size + '" height="' + size + '" viewBox="0 0 12 12" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true" focusable="false">' + rects + '</svg>';
  }

  var NAV = {
    public: [
      { href: '/', label: 'Home', icon: 'home' },
      { href: '/#tracks', label: 'Hot Tracks', icon: 'note' },
      { href: '/#player', label: 'Player', icon: 'disk' }
    ],
    tools: [
      { href: '/', label: 'Home', icon: 'home' },
      { href: '/downloads.html', label: 'Downloads', icon: 'disk' },
      { href: '/convert.html', label: 'IVR Converter', icon: 'tool' },
      { href: '/adventure.html', label: 'Adventure Audio', icon: 'note' },
      { href: '/brainstorm/', label: 'Brainstorm', icon: 'page' },
      { href: '/harmony/', label: 'Harmony Helper', icon: 'note' }
    ]
  };

  var body = document.body;
  var content = document.querySelector('.dbb-content');
  if (!content || document.querySelector('.dbb-frame')) return;

  var navName = body.getAttribute('data-dbb-nav') || 'public';
  var current = body.getAttribute('data-dbb-current') || location.pathname;
  var links = NAV[navName] || NAV.public;

  var navHtml = links.map(function (l) {
    var cur = l.href === current ? ' aria-current="page"' : '';
    return '<li><a class="dbb-nav-link" href="' + l.href + '"' + cur + '>' + icon(l.icon, 18) + '<span>' + l.label + '</span></a></li>';
  }).join('');

  var address = 'http://dabingabongo.com' + (current === '/' ? '/' : current);

  var frame = document.createElement('div');
  frame.className = 'dbb-frame';
  frame.innerHTML =
    '<div class="dbb-chrome">' +
      '<header class="dbb-titlebar">' +
        '<span class="dbb-titlebar-logo">' + icon('note', 20) + '</span>' +
        '<span class="dbb-titlebar-name">DBB EXPLORER</span>' +
        '<span class="dbb-clock" aria-hidden="true"></span>' +
        '<span class="dbb-winbtns" aria-hidden="true"><span class="dbb-winbtn">_</span><span class="dbb-winbtn">&#9633;</span><span class="dbb-winbtn">x</span></span>' +
      '</header>' +
      '<div class="dbb-toolbar">' +
        '<a class="dbb-tool" href="/" data-dbb-back>' + icon('back') + '<span class="dbb-tool-label">Back</span></a>' +
        '<a class="dbb-tool" href="/">' + icon('home') + '<span class="dbb-tool-label">Home</span></a>' +
        '<div class="dbb-address"><span class="dbb-address-label">Address</span><span class="dbb-address-field">' + address + '</span></div>' +
        '<button class="dbb-tool dbb-menu-btn" type="button" aria-expanded="false" aria-controls="dbb-nav">' + icon('menu') + '<span class="dbb-tool-label">Menu</span></button>' +
      '</div>' +
    '</div>' +
    '<div class="dbb-body">' +
      '<aside class="dbb-sidebar">' +
        '<nav class="dbb-nav" id="dbb-nav" aria-label="Main">' +
          '<h2 class="dbb-nav-head">' + (navName === 'tools' ? 'TOOLS' : 'FAVORITES') + '</h2>' +
          '<ul class="dbb-nav-list">' + navHtml + '</ul>' +
        '</nav>' +
        (navName === 'public'
          ? '<section class="dbb-lcd" aria-hidden="true">' +
              '<h2 class="dbb-lcd-head">NOW PLAYING</h2>' +
              '<span class="dbb-lcd-screen" data-dbb-lcd>-- NO DISC --</span>' +
            '</section>'
          : '') +
      '</aside>' +
      '<main class="dbb-viewport" id="dbb-main" tabindex="-1"><div class="dbb-page"></div></main>' +
    '</div>' +
    '<footer class="dbb-statusbar">' +
      '<span class="dbb-status-text">Done</span>' +
      '<span class="dbb-status-zone" aria-hidden="true">Internet zone</span>' +
    '</footer>';

  var skip = document.createElement('a');
  skip.className = 'dbb-skip';
  skip.href = '#dbb-main';
  skip.textContent = 'Skip to page content';

  content.parentNode.insertBefore(frame, content);
  frame.parentNode.insertBefore(skip, frame);
  frame.querySelector('.dbb-page').appendChild(content);

  // Clock
  var clock = frame.querySelector('.dbb-clock');
  function tick() {
    var d = new Date();
    var h = d.getHours(), m = d.getMinutes();
    var ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    clock.textContent = h + ':' + (m < 10 ? '0' : '') + m + ' ' + ampm;
  }
  tick();
  setInterval(tick, 15000);

  // Back goes back when there is somewhere on this site to go back to.
  frame.querySelector('[data-dbb-back]').addEventListener('click', function (e) {
    if (document.referrer && document.referrer.indexOf(location.origin) === 0 && history.length > 1) {
      e.preventDefault();
      history.back();
    }
  });

  // Mobile menu
  var menuBtn = frame.querySelector('.dbb-menu-btn');
  var nav = frame.querySelector('.dbb-nav');
  menuBtn.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  // Status bar shows where a link goes, like an old browser.
  var status = frame.querySelector('.dbb-status-text');
  document.addEventListener('mouseover', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    status.textContent = a ? a.href : 'Done';
  });

  // Pages can show a track name in the sidebar LCD.
  var lcd = frame.querySelector('[data-dbb-lcd]');
  window.dbbSetNowPlaying = function (text) {
    if (lcd) lcd.textContent = text || '-- NO DISC --';
  };

  // WordArt titles: if the longest word is wider than the page (narrow
  // phones, or a larger system font size), shrink the title until it fits
  // rather than letting the word spill out or break mid-word.
  function fitWordart() {
    var titles = document.querySelectorAll('.dbb-wordart');
    for (var i = 0; i < titles.length; i++) {
      var el = titles[i];
      el.style.fontSize = '';
      var avail = el.clientWidth;
      // A throwaway inline copy measures the widest single word.
      var probe = document.createElement('span');
      probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:inherit;letter-spacing:inherit;text-transform:inherit';
      el.appendChild(probe);
      var widest = 0;
      var words = el.textContent.trim().split(/\s+/);
      for (var w = 0; w < words.length; w++) {
        probe.textContent = words[w];
        widest = Math.max(widest, probe.getBoundingClientRect().width);
      }
      el.removeChild(probe);
      if (avail && widest > avail) {
        var size = parseFloat(getComputedStyle(el).fontSize);
        el.style.fontSize = Math.floor(size * avail / widest * 0.97) + 'px';
      }
    }
  }
  fitWordart();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWordart);
  window.addEventListener('load', fitWordart);
  var fitTimer;
  window.addEventListener('resize', function () {
    clearTimeout(fitTimer);
    fitTimer = setTimeout(fitWordart, 100);
  });
})();
