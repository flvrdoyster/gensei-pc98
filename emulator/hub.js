(function () {
  'use strict';

  function withEuro(name) {
    var c = name.charCodeAt(name.length - 1) - 0xac00;
    var batchim = c >= 0 && c <= 11171 ? c % 28 : 0;
    return name + (batchim && batchim !== 8 ? '으로' : '로');
  }

  var ART_W = 1200;
  var ART_H = 630;
  var STAGE_RATIO = 1.5;

  function applyCrop(el, crop) {
    var c = crop.split(/\s+/).map(Number);
    var h = c[2] / STAGE_RATIO;
    el.style.backgroundSize = (ART_W / c[2] * 100) + '% auto';
    el.style.backgroundPosition = (ART_W > c[2] ? c[0] / (ART_W - c[2]) * 100 : 0) + '% ' + (ART_H > h ? c[1] / (ART_H - h) * 100 : 0) + '%';
  }

  function init() {
    var track = document.querySelector('.hub-select');
    if (!track) return;
    var pin = track.querySelector('.hub-pin');
    var menu = track.querySelector('.hub-menu');
    var items = [].slice.call(menu.querySelectorAll('li > a'));
    var stage = track.querySelector('.hub-stage');
    var strip = track.querySelector('.hub-strip');
    var go = track.querySelector('.hub-go');
    var sub = track.querySelector('.hub-sub');
    var hint = track.querySelector('.hub-hint');
    var n = items.length;
    var cur = -1;
    var ticking = false;

    function scrollSelects() { return getComputedStyle(pin).position === 'sticky'; }
    function tapSelects() { return getComputedStyle(go).display !== 'none'; }

    track.style.setProperty('--hub-count', n);
    items.forEach(function (a) {
      var art = document.createElement('i');
      art.style.backgroundImage = "url('" + a.getAttribute('data-art') + "')";
      if (a.hasAttribute('data-art-crop')) applyCrop(art, a.getAttribute('data-art-crop'));
      strip.appendChild(art);
    });

    function place(k, force) {
      if (k === cur && !force) return;
      cur = k;
      var a = items[k];
      var li = a.parentNode;
      menu.style.setProperty('--sel-top', li.offsetTop + 'px');
      menu.style.setProperty('--sel-h', li.offsetHeight + 'px');
      strip.style.transform = 'translateY(' + (-100 * k / n) + '%)';
      items.forEach(function (x, i) {
        x.classList.toggle('on', i === k);
        if (i === k) x.setAttribute('aria-current', 'true');
        else x.removeAttribute('aria-current');
      });
      stage.href = go.href = a.getAttribute('href');
      go.setAttribute('aria-label', withEuro(a.querySelector('img').alt) + ' 이동');
      sub.innerHTML = a.querySelector('span').innerHTML;
    }

    function syncRole() {
      var tap = tapSelects();
      items.forEach(function (a) {
        if (tap) a.setAttribute('role', 'button');
        else a.removeAttribute('role');
      });
    }

    function segmentTop(i) {
      var top = track.getBoundingClientRect().top + window.scrollY;
      var range = track.offsetHeight - window.innerHeight;
      return top + range * (i + 0.5) / n;
    }

    items.forEach(function (a, i) {
      a.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'mouse' && !scrollSelects()) place(i);
      });
      a.addEventListener('focus', function () {
        if (!tapSelects()) place(i);
      });
      a.addEventListener('click', function (e) {
        if (!tapSelects()) return;
        e.preventDefault();
        if (scrollSelects()) window.scrollTo({ top: segmentTop(i), behavior: 'instant' });
        place(i);
      });
    });

    document.addEventListener('keydown', function (e) {
      var i = items.indexOf(document.activeElement);
      if (e.key === ' ' && i !== -1 && tapSelects()) {
        e.preventDefault();
        items[i].click();
        return;
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      if (tapSelects()) return;
      if (i === -1) {
        if (document.activeElement !== document.body) return;
        i = cur;
      }
      e.preventDefault();
      items[(i + (e.key === 'ArrowDown' ? 1 : n - 1)) % n].focus();
    });

    function onScroll() {
      ticking = false;
      if (hint) hint.classList.toggle('gone', window.scrollY > 8);
      if (!scrollSelects()) return;
      var top = track.getBoundingClientRect().top + window.scrollY;
      var range = track.offsetHeight - window.innerHeight;
      var p = range > 0 ? (window.scrollY - top) / range : 0;
      place(Math.max(0, Math.min(n - 1, Math.floor(p * n))));
    }

    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
    window.addEventListener('resize', function () { syncRole(); place(cur, true); onScroll(); });
    syncRole();
    place(0, true);
    onScroll();

    function hideFooterLinks() {
      var footer = document.getElementById('footer');
      if (!footer) return;
      [].forEach.call(footer.querySelectorAll('a'), function (a) { a.tabIndex = -1; });
    }
    hideFooterLinks();

    var install = track.querySelector('.hub-install');
    var installBtn = install.querySelector('button');
    var installHint = install.querySelector('p');

    function syncInstall() {
      var row = document.getElementById('install-row');
      install.hidden = true;
      var hidden = !row || row.hidden || row.getBoundingClientRect().bottom + window.scrollY <= window.innerHeight;
      install.hidden = hidden;
      place(cur, true);
      var hint = document.getElementById('install-hint');
      var open = !hidden && !!hint && !hint.hidden;
      installHint.hidden = !open;
      installHint.textContent = open ? hint.textContent : '';
      installBtn.setAttribute('aria-expanded', String(open));
    }
    installBtn.addEventListener('click', function () {
      var link = document.getElementById('install-link');
      if (link) link.click();
    });
    window.addEventListener('resize', syncInstall);

    new MutationObserver(function () { hideFooterLinks(); watchInstall(); }).observe(document.body, { childList: true, subtree: true });

    var watched = null;
    var rowView = new IntersectionObserver(function (entries) {
      install.classList.toggle('away', entries[entries.length - 1].isIntersecting);
    });
    function watchInstall() {
      var footer = document.getElementById('footer');
      if (!footer || footer === watched) return;
      watched = footer;
      new MutationObserver(syncInstall).observe(footer, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
      rowView.disconnect();
      install.classList.remove('away');
      var row = document.getElementById('install-row');
      if (row) rowView.observe(row);
      syncInstall();
    }
    watchInstall();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
