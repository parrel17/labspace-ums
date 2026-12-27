/* One interactive workstation per live directory entry. */
(() => {
  'use strict';
  let canvas = document.getElementById('lab-scene');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const base = document.currentScript.src;
  const rendererURL = new URL('lab-renderer.js?v=87', base);
  const canOffload = window.Worker && canvas.transferControlToOffscreen && location.protocol !== 'file:';
  const expand = document.getElementById('lab-expand');
  let visible = false;
  let loaded = false;
  let refresh = () => {};
  let plane = null;

  function loadOnce() {
    if (loaded) return;
    loaded = true;
    if (reduced.matches) return fallback();
    start().catch(error => {
      console.warn('Lab preview unavailable', error);
      fallback();
    });
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) loadOnce();
    refresh();
  });
  observer.observe(canvas);

  function fallback() {
    canvas.hidden = true;
    canvas.parentElement.classList.add('is-static');
    observer.disconnect();
  }

  function present(projection) {
    if (projection === null) {
      requestAnimationFrame(() => document.querySelector('.lab-model').classList.add('is-ready'));
      return;
    }
    plane = projection;
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.onload = resolve;
      script.onerror = reject;
      script.src = src;
      document.head.append(script);
    });
  }

  async function start() {
    if (canOffload) {
      let worker, surface;
      try {
        worker = new Worker(rendererURL);
        surface = canvas.transferControlToOffscreen();
        await new Promise((resolve, reject) => {
          worker.onerror = event => {
            event.preventDefault();
            reject(event.error || new Error(event.message));
          };
          worker.onmessage = ({ data }) => data.ready ? resolve() : present(data.plane);
          worker.postMessage(surface, [surface]);
        });
      } catch {
        worker?.terminate();
        worker = null;
        // A transferred canvas can't get a second context. No UI handlers are
        // bound yet, so replace only the surface before using the same scene.
        if (surface) {
          observer.unobserve(canvas);
          const fresh = canvas.cloneNode(false);
          canvas.replaceWith(fresh);
          canvas = fresh;
          observer.observe(canvas);
        }
      }
      if (worker) {
        worker.onerror = null;
        init(state => worker.postMessage(state));
        return;
      }
    }
    await Promise.all([loadScript(new URL('vendor/lab-three.min.js', base)), loadScript(rendererURL)]);
    init(window.createLabRenderer(window.LabThree, canvas, present));
  }

  function init(update) {
    const home = 0.36;
    const model = canvas.parentElement;
    const tour = document.getElementById('lab-tour');
    const stage = document.getElementById('tour-stage');
    const options = document.getElementById('tour-rooms');
    const all = document.getElementById('tour-all');
    const help = document.getElementById('tour-help');
    const room = document.getElementById('tour-room');
    const list = document.getElementById('hero-snapshot-list');
    let rows = [];
    let selected = -1;
    let targetYaw = home, targetPitch = 0.34;
    let drag = null;
    let width = 0, height = 0;
    let codes = [];

    refresh = () => update({
      width, height, ratio: Math.min(2, Math.max(1.5, devicePixelRatio)),
      visible: visible && !document.hidden && width > 0 && height > 0,
      reduced: reduced.matches, open: tour.open, codes, selected, targetYaw, targetPitch
    });
    function resize() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      refresh();
    }

    function describe() {
      const row = rows[selected];
      room.textContent = row?.querySelector('.snapshot-title').textContent || '';
      help.textContent = row
        ? row.querySelector('.snapshot-sub').textContent + ' · ' + row.querySelector('.lab-status-pill').textContent.trim()
        : help.dataset.intro;
      [all,...options.children].forEach((button,i) => {
        const active = i-1===selected;
        button.classList.toggle('is-active',active);
        button.setAttribute('aria-pressed',String(active));
      });
    }
    function select(index) {
      selected = index;
      targetYaw = index<0 ? home : (1.5-index)*0.15;
      targetPitch = index<0 ? 0.34 : 0.24;
      if (tour.open) describe();
      refresh();
    }
    function updateRooms() {
      rows = Array.from(list.querySelectorAll('[data-jump-lab]')).slice(0,4);
      codes = rows.map(row => row.dataset.jumpLab);
      rows.forEach((row,i) => {
        if (options.children[i]) {
          options.children[i].textContent = row.dataset.jumpLab;
          return;
        }
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'chip-btn';
        button.textContent = row.dataset.jumpLab;
        button.addEventListener('click', () => select(i));
        options.append(button);
      });
      while (options.children.length>rows.length) options.lastElementChild.remove();
      if (selected>=rows.length) select(-1);
      if (tour.open) describe();
      refresh();
    }
    list.addEventListener('labsupdated',updateRooms);
    updateRooms();

    function preview(e) {
      if (tour.open || e.pointerType==='touch') return;
      const index = rows.indexOf(e.target.closest('.snapshot-row'));
      if (index>=0 && index!==selected) select(index);
    }
    list.addEventListener('pointerover',preview);
    list.addEventListener('focusin',preview);
    list.addEventListener('pointerleave',() => { if (!tour.open) select(-1); });
    list.addEventListener('focusout',e => { if (!list.contains(e.relatedTarget)) select(-1); });

    all.addEventListener('click',() => select(-1));
    expand.addEventListener('click',() => {
      stage.append(canvas);
      tour.showModal();
      plane = null;
      select(-1);
      resize();
    });
    tour.addEventListener('close',() => {
      drag = null;
      model.prepend(canvas);
      select(-1);
      resize();
    });
    tour.addEventListener('click',e => {
      if (e.target!==tour) return;
      const r = tour.getBoundingClientRect();
      if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) tour.close();
    });
    tour.addEventListener('keydown',e => {
      if (e.key!=='ArrowLeft' && e.key!=='ArrowRight') return;
      e.preventDefault();
      const buttons = [all,...options.children];
      const index = (selected+1+(e.key==='ArrowLeft' ? -1 : 1)+buttons.length)%buttons.length;
      select(index-1);
      buttons[index].focus();
    });
    document.getElementById('tour-schedule').addEventListener('click',() => {
      const action = rows[selected] || document.getElementById('btn-hero-explore');
      tour.close();
      action.click();
    });

    function screenAt(e) {
      if (!plane) return -1;
      const [origin,right,bottom] = plane;
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX-rect.left)/rect.width;
      const y = (e.clientY-rect.top)/rect.height;
      const coord = i => origin[i]+x*(right[i]-origin[i])+y*(bottom[i]-origin[i]);
      if (Math.abs(coord(1)-1.89)>0.6) return -1;
      const worldX = coord(0);
      return rows.findIndex((_,i) => Math.abs(worldX-(i-1.5)*2.19)<0.96);
    }
    function move(e) {
      if (reduced.matches || !visible) return;
      const rect = canvas.getBoundingClientRect();
      if (tour.open) {
        if (!drag) {
          canvas.classList.toggle('over-screen',screenAt(e)>=0);
          return;
        }
        if (e.pointerId!==drag.id) return;
        if (!drag.moved && Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6) return;
        drag.moved = true;
        canvas.classList.remove('over-screen');
        targetYaw = Math.max(-1.08,Math.min(1.08,drag.yaw-(e.clientX-drag.x)*3/rect.width));
        targetPitch = Math.max(0.1,Math.min(1.17,drag.pitch+(e.clientY-drag.y)*1.8/rect.height));
      } else {
        const x = Math.min(1, Math.max(0, (e.clientX-rect.left)/rect.width));
        const y = Math.min(1, Math.max(0, (e.clientY-rect.top)/rect.height));
        targetYaw = home + (x-0.5)*1.06;
        targetPitch = 0.42 + (0.5-y)*0.54;
      }
      refresh();
    }
    canvas.addEventListener('pointermove',move,{passive:true});
    canvas.addEventListener('pointerdown',e => {
      if (!tour.open) return move(e);
      if (!e.isPrimary || e.button!==0) return;
      drag = { id:e.pointerId,x:e.clientX,y:e.clientY,yaw:targetYaw,pitch:targetPitch };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointerup',e => {
      if (!tour.open || drag?.id!==e.pointerId || drag.moved) return;
      const index = screenAt(e);
      if (index>=0) select(index);
    });
    canvas.addEventListener('lostpointercapture',() => { drag = null; });
    canvas.addEventListener('pointerleave',() => { if (!tour.open) select(-1); });
    reduced.addEventListener('change',() => select(selected));
    document.addEventListener('visibilitychange', refresh);
    new ResizeObserver(resize).observe(canvas);
    resize();
    expand.hidden = false;
  }
})();
