(function () {
  'use strict';

  var BASE_W = 640;
  var BASE_H = 400;
  var EPSILON = 1e-4;
  var LABELS = { fitWindow: '창 맞춤', fullscreen: '전체화면' };

  function scaleFor(width, height, dpr) {
    var dots = Math.floor(Math.min(width / BASE_W, height / BASE_H) * dpr + EPSILON);
    var scale = dots / dpr;
    return scale > 1 + EPSILON ? scale : 0;
  }

  function init(options) {
    var btn = document.getElementById('btn-fullscreen');
    var wrap = document.getElementById('canvas-wrap');
    var topBar = document.querySelector('.top-bar');
    var hint = document.querySelector('.hint');
    var touch = matchMedia('(hover: none), (pointer: coarse)');
    var fit = false;

    function fullscreenElement() {
      return document.fullscreenElement || document.webkitFullscreenElement;
    }

    function fitScale() {
      if (touch.matches) return 0;
      var body = getComputedStyle(document.body);
      var stage = getComputedStyle(wrap);
      var width = innerWidth - parseFloat(body.paddingLeft) - parseFloat(body.paddingRight);
      var height = innerHeight - parseFloat(body.paddingTop) - parseFloat(body.paddingBottom) -
        parseFloat(stage.marginTop) - parseFloat(stage.marginBottom) -
        topBar.getBoundingClientRect().height - hint.getBoundingClientRect().height;
      return scaleFor(width, height, devicePixelRatio);
    }

    function setButton(icon) {
      if (btn.dataset.icon === icon && btn.title === LABELS[icon]) return;
      btn.dataset.icon = icon;
      btn.innerHTML = window.ICONS[icon];
      btn.title = LABELS[icon];
      btn.setAttribute('aria-label', LABELS[icon]);
    }

    function applyFit() {
      document.body.classList.toggle('fit-window', fit);
      wrap.style.left = wrap.style.top = '';
      if (!fit) return;
      var dpr = devicePixelRatio;
      var rect = wrap.getBoundingClientRect();
      wrap.style.left = Math.round(rect.left * dpr) / dpr - rect.left + 'px';
      wrap.style.top = Math.round(rect.top * dpr) / dpr - rect.top + 'px';
    }

    function update() {
      if (fullscreenElement()) return;
      var scale = fitScale();
      if (!scale) fit = false;
      if (fit) {
        document.body.style.setProperty('--fit-w', BASE_W * scale + 'px');
        document.body.style.setProperty('--fit-h', BASE_H * scale + 'px');
      }
      applyFit();
      setButton(scale && !fit ? 'fitWindow' : 'fullscreen');
    }

    function setFit(on) {
      fit = on;
      update();
    }

    async function enterFullscreen() {
      try {
        await (wrap.requestFullscreen || wrap.webkitRequestFullscreen).call(wrap);
      } catch (e) {
        setFit(false);
        return;
      }
      if (navigator.keyboard && navigator.keyboard.lock) {
        try { await navigator.keyboard.lock(['Escape']); } catch (e) {}
      }
    }

    function onFullscreenChange() {
      if (fullscreenElement()) {
        fit = false;
        applyFit();
        return;
      }
      if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock();
      setFit(false);
    }

    function watchPixelRatio() {
      matchMedia('(resolution: ' + devicePixelRatio + 'dppx)').addEventListener('change', function () {
        update();
        watchPixelRatio();
      }, { once: true });
    }

    btn.addEventListener('click', function () {
      btn.blur();
      if (!fit && fitScale()) setFit(true);
      else enterFullscreen();
    });
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenerror', function () { setFit(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && fullscreenElement()) options.onFullscreenEsc();
    });
    window.addEventListener('resize', update);
    touch.addEventListener('change', update);
    new ResizeObserver(update).observe(hint);
    watchPixelRatio();
    update();
  }

  window.ScreenSize = { init: init };
})();
