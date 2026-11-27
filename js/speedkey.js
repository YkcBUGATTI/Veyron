/* ==========================================================================
   Bugatti Veyron · Centered Dual-Dial Speed Key Telemetry & Physics Engine
   ========================================================================== */
(function () {
  'use strict';

  var sec = document.getElementById('speedkey');
  if (!sec) return;

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Localized labels sourced from HTML data-* attributes */
  var LBL = {
    std: sec.getAttribute('data-lbl-std') || 'STANDARD',
    hdl: sec.getAttribute('data-lbl-hdl') || 'HANDLING',
    top: sec.getAttribute('data-lbl-top') || 'TOP SPEED',
    brake: sec.getAttribute('data-lbl-brake') || 'AIRBRAKE · 55°',
    open: sec.getAttribute('data-lbl-open') || 'OPEN',
    closed: sec.getAttribute('data-lbl-closed') || 'CLOSED',
    locked: sec.getAttribute('data-lbl-locked') || 'LOCKED ≤375 KM/H',
    unlocked: sec.getAttribute('data-lbl-unlocked') || 'KEY UNLOCKED · 407',
    gearPrefix: sec.getAttribute('data-lbl-gear-prefix') || '7-DSG · ',
    neutral: sec.getAttribute('data-lbl-neutral') || '7-DSG · N',
    load: sec.getAttribute('data-lbl-load') || 'LOAD'
  };

  /* DOM handles */
  var speedArc = document.getElementById('skSpeedArc');
  var speedNum = document.getElementById('skSpeedNum');
  var gearMeta = document.getElementById('skGearMeta');

  var gaugeArc = document.getElementById('skGaugeArc');
  var gaugeNum = document.getElementById('skGaugeNum');
  var loadMeta = document.getElementById('skLoadMeta');

  var skCenter = document.getElementById('skCenter');
  var badgeText = document.getElementById('skBadgeText');
  var keyStateText = document.getElementById('skKeyStateText');

  var telRide = document.getElementById('telRide');
  var telWing = document.getElementById('telWing');
  var telDiffuser = document.getElementById('telDiffuser');
  var telCool = document.getElementById('telCool');

  var barRide = document.getElementById('barRide');
  var barWing = document.getElementById('barWing');
  var barDiffuser = document.getElementById('barDiffuser');
  var barCool = document.getElementById('barCool');

  var modeBtns = Array.prototype.slice.call(sec.querySelectorAll('.rail-btn[data-mode]'));
  var keyBtn = document.getElementById('speedKeyBtn');
  var brakeBtn = document.getElementById('airbrakeBtn');
  var slider = document.getElementById('speedSlider');
  var speedValText = document.getElementById('speedValText');

  var ARC_LEN = 310;
  var state = {
    speed: 220,
    speedKey: false,
    airbrake: false,
    mode: 'standard',
    power: 191,
    gear: '4',
    wing: 0,
    ride: '125 / 125',
    rideBar: 1,
    diffuser: LBL.open,
    diffuserBar: 1,
    coolPct: 26,
    userInteracted: false,
    sweepFrac: 1
  };

  function computeGear(v) {
    if (v <= 0) return 'N';
    if (v <= 85) return '1';
    if (v <= 135) return '2';
    if (v <= 185) return '3';
    if (v <= 240) return '4';
    if (v <= 305) return '5';
    if (v <= 365) return '6';
    return '7';
  }

  function nudgeKeyButton() {
    if (!keyBtn) return;
    keyBtn.classList.add('is-nudge');
    clearTimeout(nudgeKeyButton._t);
    nudgeKeyButton._t = setTimeout(function () {
      keyBtn.classList.remove('is-nudge');
    }, 480);
  }

  function computePhysics() {
    if (!state.speedKey && state.speed > 375) {
      state.speed = 375;
      nudgeKeyButton();
    }
    if (state.speed < 200) {
      state.airbrake = false;
    }

    state.gear = computeGear(state.speed);

    if (state.airbrake) {
      state.power = 0;
      state.wing = 55;
      state.ride = '80 / 95';
      state.rideBar = 0.64;
      state.diffuser = LBL.open;
      state.diffuserBar = 1;
      state.coolPct = Math.round(Math.max(22, 18 + (state.speed / 407) * 44));
      state.mode = state.speed > 220 ? 'handling' : 'standard';
      return;
    }

    if (state.speed === 0) {
      state.power = 0;
    } else {
      var ratio = state.speed / 407;
      state.power = Math.min(1001, Math.max(0, Math.round(983 * Math.pow(ratio, 2.75) + 18 * ratio)));
    }
    state.coolPct = Math.round(8 + (state.power / 1001) * 92);

    if (state.speedKey && state.speed > 375) {
      state.mode = 'topspeed';
      state.ride = '65 / 70';
      state.rideBar = 0.52;
      state.wing = 2;
      state.diffuser = LBL.closed;
      state.diffuserBar = 0.15;
    } else if (state.speed > 220) {
      state.mode = 'handling';
      state.ride = '80 / 95';
      state.rideBar = 0.64;
      state.wing = 15;
      state.diffuser = LBL.open;
      state.diffuserBar = 1;
    } else {
      state.mode = 'standard';
      state.ride = '125 / 125';
      state.rideBar = 1;
      state.wing = 0;
      state.diffuser = LBL.open;
      state.diffuserBar = 1;
    }
  }

  function renderUI() {
    var shownSpeed = Math.round(state.speed * state.sweepFrac);
    var shownPower = Math.round(state.power * state.sweepFrac);
    var isTop = !state.airbrake && state.mode === 'topspeed';
    var isBrake = state.airbrake;

    sec.classList.toggle('is-topspeed', isTop);
    sec.classList.toggle('is-brake', isBrake);

    /* Left Speed Dial (0-420 km/h) */
    if (speedArc) {
      var sOff = ARC_LEN * (1 - shownSpeed / 420);
      speedArc.setAttribute('stroke-dashoffset', sOff.toFixed(1));
      speedArc.classList.toggle('is-topspeed', isTop);
      speedArc.classList.toggle('is-brake', isBrake);
    }
    if (speedNum) {
      speedNum.textContent = String(shownSpeed);
    }
    if (gearMeta) {
      gearMeta.textContent = state.gear === 'N' ? LBL.neutral : (LBL.gearPrefix + state.gear);
    }

    /* Right Power Dial (0-1,001 PS) */
    if (gaugeArc) {
      var pOff = ARC_LEN * (1 - shownPower / 1001);
      gaugeArc.setAttribute('stroke-dashoffset', pOff.toFixed(1));
      gaugeArc.classList.toggle('is-topspeed', isTop);
      gaugeArc.classList.toggle('is-brake', isBrake);
    }
    if (gaugeNum) {
      gaugeNum.textContent = String(shownPower);
    }
    if (loadMeta) {
      var loadPct = Math.round((shownPower / 1001) * 100);
      loadMeta.textContent = loadPct + '% ' + LBL.load;
    }

    /* Center Status Pillar */
    if (skCenter) {
      skCenter.classList.toggle('is-topspeed', isTop);
      skCenter.classList.toggle('is-brake', isBrake);
      skCenter.classList.toggle('is-key', state.speedKey);
    }
    if (badgeText) {
      badgeText.textContent = isBrake ? LBL.brake : (isTop ? LBL.top : (state.mode === 'handling' ? LBL.hdl : LBL.std));
    }
    if (keyStateText) {
      keyStateText.textContent = state.speedKey ? LBL.unlocked : LBL.locked;
    }

    /* 4-Column Hairline Telemetry Strip */
    if (telRide) {
      telRide.innerHTML = state.ride + '<em>mm</em>';
      telRide.classList.toggle('is-amber', isTop);
    }
    if (telWing) {
      telWing.innerHTML = state.wing + '<em>°</em>';
      telWing.classList.toggle('is-crimson', isBrake);
      telWing.classList.toggle('is-amber', isTop);
    }
    if (telDiffuser) {
      telDiffuser.textContent = state.diffuser;
      telDiffuser.classList.toggle('is-amber', state.diffuser === LBL.closed);
    }
    if (telCool) {
      telCool.innerHTML = state.coolPct + '<em>%</em>';
      telCool.classList.toggle('is-amber', state.coolPct >= 80 && !isBrake);
    }

    if (barRide) barRide.style.setProperty('--bar', state.rideBar.toFixed(2));
    if (barWing) barWing.style.setProperty('--bar', Math.max(0.06, state.wing / 55).toFixed(2));
    if (barDiffuser) barDiffuser.style.setProperty('--bar', state.diffuserBar.toFixed(2));
    if (barCool) barCool.style.setProperty('--bar', (state.coolPct / 100).toFixed(2));

    /* Dock controls */
    modeBtns.forEach(function (btn) {
      var on = btn.getAttribute('data-mode') === state.mode;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    if (keyBtn) {
      keyBtn.classList.toggle('is-active', state.speedKey);
      keyBtn.setAttribute('aria-pressed', state.speedKey ? 'true' : 'false');
    }

    if (brakeBtn) {
      brakeBtn.classList.toggle('is-active', state.airbrake);
      brakeBtn.setAttribute('aria-pressed', state.airbrake ? 'true' : 'false');
    }

    if (slider) {
      slider.value = String(state.speed);
      var pct = ((state.speed / 407) * 100).toFixed(1) + '%';
      slider.style.setProperty('--pct', pct);
    }
    if (speedValText) {
      speedValText.textContent = String(state.speed);
    }
  }

  function runFirstSweep() {
    if (prefersReduced || state.userInteracted) return;
    state.sweepFrac = 0;
    var start = performance.now();
    var dur = 640;
    function step(now) {
      if (state.userInteracted) {
        state.sweepFrac = 1;
        renderUI();
        return;
      }
      var t = Math.min(1, (now - start) / dur);
      state.sweepFrac = 1 - Math.pow(1 - t, 3);
      renderUI();
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function updateAll() {
    computePhysics();
    renderUI();
  }

  /* Interactions */
  modeBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.userInteracted = true;
      state.sweepFrac = 1;
      var m = btn.getAttribute('data-mode');
      state.airbrake = false;
      if (m === 'standard') {
        if (state.speed > 220) state.speed = 180;
      } else if (m === 'handling') {
        if (state.speed <= 220 || state.speed > 375) state.speed = 300;
      } else if (m === 'topspeed') {
        state.speedKey = true;
        state.speed = 407;
      }
      updateAll();
    });
  });

  if (keyBtn) {
    keyBtn.addEventListener('click', function () {
      state.userInteracted = true;
      state.sweepFrac = 1;
      state.speedKey = !state.speedKey;
      state.airbrake = false;
      if (state.speedKey) {
        if (state.speed <= 375) state.speed = 407;
      } else {
        if (state.speed > 375) state.speed = 375;
      }
      updateAll();
    });
  }

  if (brakeBtn) {
    brakeBtn.addEventListener('click', function () {
      state.userInteracted = true;
      state.sweepFrac = 1;
      if (!state.airbrake) {
        if (state.speed < 200) state.speed = 320;
        state.airbrake = true;
      } else {
        state.airbrake = false;
      }
      updateAll();
    });
  }

  if (slider) {
    slider.addEventListener('input', function () {
      state.userInteracted = true;
      state.sweepFrac = 1;
      state.speed = parseInt(slider.value, 10) || 0;
      updateAll();
    });
  }

  var sweptOnce = false;
  if ('IntersectionObserver' in window) {
    var sio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && !sweptOnce) {
          sweptOnce = true;
          runFirstSweep();
          sio.unobserve(sec);
        }
      });
    }, { threshold: 0.15 });
    sio.observe(sec);
  }

  updateAll();
})();
