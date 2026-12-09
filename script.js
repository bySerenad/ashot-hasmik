(() => {
  'use strict';

  // ==================== ENVELOPE INTRO & MUSIC ====================
  const envelopeIntro = document.getElementById('envelopeIntro');
  const openEnvelopeBtn = document.getElementById('openEnvelopeBtn');
  const bgMusic = document.getElementById('bgMusic');
  const musicToggleBtn = document.getElementById('musicToggleBtn');
  const musicLabel = document.getElementById('musicLabel');

  let isMusicPlaying = false;
  let audioFileAvailable = Boolean(bgMusic);
  let audioCtx = null;
  let synthTimer = null;

  bgMusic?.addEventListener('error', () => {
    audioFileAvailable = false;
  });

  // Gentle romantic piano-like arpeggio fallback when assets/music.mp3 is not present
  const ROMANTIC_MELODY_HZ = [
    261.63, 329.63, 392.0, 493.88, 392.0, 329.63, // Cmaj7
    220.0, 261.63, 329.63, 440.0, 329.63, 261.63,  // Am7
    174.61, 220.0, 261.63, 392.0, 261.63, 220.0,   // Fmaj9
    196.0, 246.94, 293.66, 392.0, 293.66, 246.94   // G6
  ];
  let melodyStep = 0;

  function playPianoNote(freq) {
    if (!audioCtx || audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;

    const osc = audioCtx.createOscillator();
    const oscWarm = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    oscWarm.type = 'sine';
    oscWarm.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1250, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);

    osc.connect(filter);
    oscWarm.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    oscWarm.start(now);
    osc.stop(now + 1.95);
    oscWarm.stop(now + 1.95);
  }

  function startSynthMusic() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    if (synthTimer) return;

    playPianoNote(ROMANTIC_MELODY_HZ[melodyStep % ROMANTIC_MELODY_HZ.length]);
    melodyStep += 1;

    synthTimer = window.setInterval(() => {
      if (!isMusicPlaying) return;
      playPianoNote(ROMANTIC_MELODY_HZ[melodyStep % ROMANTIC_MELODY_HZ.length]);
      melodyStep += 1;
    }, 620);
  }

  function stopSynthMusic() {
    if (synthTimer) {
      window.clearInterval(synthTimer);
      synthTimer = null;
    }
    if (audioCtx && audioCtx.state === 'running') {
      audioCtx.suspend();
    }
  }

  function updateMusicUi(playing) {
    isMusicPlaying = playing;
    if (!musicToggleBtn) return;
    musicToggleBtn.classList.toggle('is-playing', playing);
    if (musicLabel) {
      musicLabel.textContent = playing ? 'Երաժշտություն' : 'Դադար';
    }
  }

  async function startMusic() {
    updateMusicUi(true);

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass && !audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    if (audioFileAvailable && bgMusic && !bgMusic.error) {
      try {
        bgMusic.volume = 0.55;
        await bgMusic.play();
        if (audioCtx && audioCtx.state === 'running') {
          audioCtx.suspend();
        }
        return;
      } catch {
        audioFileAvailable = false;
      }
    }
    startSynthMusic();
  }

  function toggleMusic() {
    if (isMusicPlaying) {
      if (audioFileAvailable && bgMusic && !bgMusic.paused) {
        bgMusic.pause();
      }
      stopSynthMusic();
      updateMusicUi(false);
    } else {
      startMusic();
    }
  }

  musicToggleBtn?.addEventListener('click', toggleMusic);

  function openInvitation() {
    if (!envelopeIntro || envelopeIntro.classList.contains('is-opening')) return;

    envelopeIntro.classList.add('is-opening');
    startMusic();

    window.setTimeout(() => {
      envelopeIntro.classList.add('is-fading');
      document.body.classList.remove('is-locked');
      if (musicToggleBtn) {
        musicToggleBtn.hidden = false;
      }
      window.dispatchEvent(new Event('scroll'));
    }, 820);

    window.setTimeout(() => {
      envelopeIntro.hidden = true;
    }, 1520);
  }

  openEnvelopeBtn?.addEventListener('click', openInvitation);

  // Support data-bg="path/to/image.jpg" on .section-burgundy
  document.querySelectorAll('.section-burgundy[data-bg]').forEach((section) => {
    const bg = section.getAttribute('data-bg')?.trim();
    if (bg) {
      section.style.setProperty('--burgundy-bg', `url("${bg}")`);
    }
  });

  // Target wedding date: August 8, 2027 at 15:00 local time
  // Automatically advances by 1 year if that date has already passed.
  function getTargetWeddingDate() {
    const now = new Date();
    let year = now.getFullYear();
    let target = new Date(2027, 1, 27, 11, 0, 0); // Month 7 = August
    if (target.getTime() <= now.getTime()) {
      target = new Date(year + 1, 7, 8, 15, 0, 0);
    }
    return target;
  }

  const targetDate = getTargetWeddingDate();
  const daysEl = document.getElementById('cd-days');
  const hoursEl = document.getElementById('cd-hours');
  const minutesEl = document.getElementById('cd-minutes');
  const secondsEl = document.getElementById('cd-seconds');

  function padTwo(value) {
    return String(value).padStart(2, '0');
  }

  function updateCountdown() {
    const now = Date.now();
    const diff = Math.max(0, targetDate.getTime() - now);

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    if (daysEl) daysEl.textContent = String(days);
    if (hoursEl) hoursEl.textContent = String(hours);
    if (minutesEl) minutesEl.textContent = padTwo(minutes);
    if (secondsEl) secondsEl.textContent = padTwo(seconds);
  }

  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  // Scroll reveal animations
  const revealNodes = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );
    revealNodes.forEach((el) => observer.observe(el));
  } else {
    revealNodes.forEach((el) => el.classList.add('is-visible'));
  }

  // SVG stroke draw animation on scroll (for non-timeline decorative curves)
  const svgPaths = document.querySelectorAll('.draw-on-scroll');
  svgPaths.forEach((path) => {
    if (path.id === 'timelineThreadPath') return;
    const length = path.getTotalLength();
    path.style.strokeDasharray = `${length}`;
    path.style.strokeDashoffset = `${length}`;

    if ('IntersectionObserver' in window) {
      const pathObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              path.style.strokeDashoffset = '0';
              pathObserver.unobserve(path);
            }
          });
        },
        { threshold: 0.12 }
      );
      pathObserver.observe(path);
    } else {
      path.style.strokeDashoffset = '0';
    }
  });

  // Scroll-driven heart ("8") gliding down the red timeline thread
  const scrollHeart = document.getElementById('scrollHeart');
  const threadSvg = document.getElementById('timelineThread');
  const threadPath = document.getElementById('timelineThreadPath');
  const calendarBlock = document.querySelector('.calendar-block');
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (scrollHeart && threadSvg && threadPath && !prefersReducedMotion) {
    const totalLength = threadPath.getTotalLength();
    const firstPt = threadPath.getPointAtLength(0);
    const maxProgress = 0.935; // Stop gracefully near the bottom of the cream section
    let currentProgress = 0;
    let targetProgress = 0;
    let rafId = null;

    // Ensure the full thread path is clearly visible as a track for the heart
    threadPath.style.strokeDasharray = 'none';
    threadPath.style.strokeDashoffset = '0';

    function getHeartAnchorMetrics() {
      const slot = scrollHeart.parentElement;
      const slotRect = slot.getBoundingClientRect();
      const svgRect = threadSvg.getBoundingClientRect();
      return {
        homeCenterX: slotRect.left + slotRect.width / 2,
        homeCenterY: slotRect.top + slotRect.height / 2,
        svgLeft: svgRect.left,
        svgTop: svgRect.top,
        svgWidth: svgRect.width,
        svgHeight: svgRect.height
      };
    }

    function computeTargetProgress() {
      const svgRect = threadSvg.getBoundingClientRect();
      const slotRect = scrollHeart.parentElement.getBoundingClientRect();
      const viewportH = window.innerHeight || 800;

      // Start gliding when the calendar heart reaches 44% of viewport height
      const startLine = viewportH * 0.44;
      const endLine = viewportH * 0.48;
      const startY = slotRect.top + slotRect.height / 2;
      const endY = svgRect.top + svgRect.height * 0.94;
      const span = Math.max(1, endY - startY + (startLine - endLine));

      const raw = (startLine - startY) / span;
      return Math.max(0, Math.min(1, raw));
    }

    function renderHeartAt(progress) {
      // At rest (progress === 0), keep exact zero transform so it sits centered in the slot
      if (progress <= 0.0005) {
        scrollHeart.style.transform = 'translate3d(0px, 0px, 0) rotate(0deg) scale(1)';
        return;
      }

      const metrics = getHeartAnchorMetrics();
      const vb = threadSvg.viewBox.baseVal;
      const vbW = vb.width || 440;
      const vbH = vb.height || 820;
      const lengthAt = progress * maxProgress * totalLength;
      const pt = threadPath.getPointAtLength(lengthAt);
      const ptAhead = threadPath.getPointAtLength(Math.min(totalLength, lengthAt + 6));

      const targetX = metrics.svgLeft + (pt.x / vbW) * metrics.svgWidth;
      const targetY = metrics.svgTop + (pt.y / vbH) * metrics.svgHeight;

      // Seamlessly blend any sub-pixel gap between slot center and SVG path start
      const firstY = metrics.svgTop + (firstPt.y / vbH) * metrics.svgHeight;
      const initialGapY = firstY - metrics.homeCenterY;
      const blend = Math.max(0, 1 - progress / 0.05);

      const dx = targetX - metrics.homeCenterX;
      const dy = targetY - metrics.homeCenterY - initialGapY * blend;

      // Subtle sway tilt along the curve without making the "8" hard to read
      const slopeX = ptAhead.x - pt.x;
      const tiltDeg = Math.max(-13, Math.min(13, slopeX * 1.4));
      const scale = 1 - Math.min(0.08, progress * 0.08);

      scrollHeart.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) rotate(${tiltDeg.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
    }

    function animateHeart() {
      rafId = null;
      const diff = targetProgress - currentProgress;
      if (Math.abs(diff) < 0.0005) {
        currentProgress = targetProgress;
        renderHeartAt(currentProgress);
        return;
      }
      currentProgress += diff * 0.22;
      renderHeartAt(currentProgress);
      rafId = window.requestAnimationFrame(animateHeart);
    }

    function onScrollOrResize() {
      // Ensure calendar block is immediately visible once scrolling starts near it
      if (calendarBlock && !calendarBlock.classList.contains('is-visible')) {
        const rect = calendarBlock.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.9) {
          calendarBlock.classList.add('is-visible');
        }
      }
      targetProgress = computeTargetProgress();
      if (!rafId) {
        rafId = window.requestAnimationFrame(animateHeart);
      }
    }

    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    onScrollOrResize();
  }

  // RSVP Modal, Web3Forms submission & LocalStorage persistence
  const STORAGE_KEY = 'ashot_hasmik_rsvp_v1';
  const modal = document.getElementById('rsvpModal');
  const openBtn = document.getElementById('openRsvpBtn');
  const closeBtn = document.getElementById('closeRsvpBtn');
  const form = document.getElementById('rsvpForm');
  const accessKeyInput = document.getElementById('rsvpAccessKey');
  const guestNameInput = document.getElementById('guestName');
  const guestsCountWrap = document.getElementById('guestsCountWrap');
  const guestsCountInput = document.getElementById('guestsCount');
  const notesInput = document.getElementById('guestNotes');
  const errorEl = document.getElementById('rsvpError');
  const submitBtn = document.getElementById('rsvpSubmitBtn');
  const savedBadge = document.getElementById('rsvpSavedBadge');

  const DEFAULT_ACCESS_KEY = '1ca4b960-4285-4072-8df0-864034d60721';

  function syncAccessKey() {
    const selectedSide = form?.querySelector('input[name="guest_side"]:checked');
    const key = selectedSide?.dataset.accessKey || DEFAULT_ACCESS_KEY;
    if (accessKeyInput) {
      accessKeyInput.value = key;
    }
    return key;
  }

  function toggleGuestsCountField() {
    const selected = form?.querySelector('input[name="attending"]:checked');
    if (!guestsCountWrap) return;
    guestsCountWrap.hidden = !selected || selected.dataset.decline === 'true';
  }

  function renderSavedState(data) {
    if (!savedBadge || !openBtn) return;
    const count = Number(data.guestsCount) || 1;
    const statusText = data.declined
      ? 'Շնորհակալություն պատասխանի համար'
      : count > 1
        ? `Սպասում ենք ձեզ, ${data.guestName} (${count} հյուր)`
        : `Սպասում ենք ձեզ, ${data.guestName}`;

    savedBadge.textContent = statusText;
    savedBadge.hidden = false;
    openBtn.textContent = 'Փոխել պատասխանը';
  }

  function loadSavedRsvp() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data && data.guestName) {
        if (guestNameInput) guestNameInput.value = data.guestName;
        if (guestsCountInput && data.guestsCount) guestsCountInput.value = String(data.guestsCount);
        if (data.guestSide) {
          const sideRadio = form?.querySelector(`input[name="guest_side"][value="${data.guestSide}"]`);
          if (sideRadio) sideRadio.checked = true;
        }
        if (notesInput && data.notes) notesInput.value = data.notes;
        const radio = form?.querySelector(`input[name="attending"][value="${data.attending}"]`);
        if (radio) radio.checked = true;
        syncAccessKey();
        toggleGuestsCountField();
        renderSavedState(data);
      }
    } catch {
      // Ignore storage parse errors
    }
  }

  function openModal() {
    if (!modal) return;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    guestNameInput?.focus();
  }

  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    if (errorEl) errorEl.hidden = true;
  }

  openBtn?.addEventListener('click', openModal);
  closeBtn?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (event) => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modal && !modal.hidden) closeModal();
  });

  form?.querySelectorAll('input[name="attending"]').forEach((radio) => {
    radio.addEventListener('change', toggleGuestsCountField);
  });

  form?.querySelectorAll('input[name="guest_side"]').forEach((radio) => {
    radio.addEventListener('change', syncAccessKey);
  });

  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const guestName = guestNameInput?.value.trim() || '';
    if (!guestName) {
      if (errorEl) {
        errorEl.textContent = 'Լրացրեք ձեր անունը';
        errorEl.hidden = false;
      }
      guestNameInput?.focus();
      return;
    }

    const selectedRadio = form.querySelector('input[name="attending"]:checked');
    const attending = selectedRadio?.value || 'Հաճույքով կգամ';
    const declined = selectedRadio?.dataset.decline === 'true';
    const guestsCount = declined ? 0 : Math.max(1, parseInt(guestsCountInput?.value || '1', 10) || 1);

    if (!declined && (!guestsCountInput?.value || guestsCount < 1)) {
      if (errorEl) {
        errorEl.textContent = 'Նշեք հյուրերի քանակը (առնվազն 1)';
        errorEl.hidden = false;
      }
      guestsCountInput?.focus();
      return;
    }

    if (errorEl) errorEl.hidden = true;

    const activeAccessKey = syncAccessKey();
    const formData = new FormData(form);
    formData.set('access_key', activeAccessKey);
    if (declined) {
      formData.delete('guests_count');
    } else {
      formData.set('guests_count', String(guestsCount));
    }
    const formObject = Object.fromEntries(formData.entries());

    const defaultBtnText = submitBtn?.textContent || 'Ուղարկել պատասխանը';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Ուղարկվում է...';
    }

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify(formObject)
      });
      const result = await response.json();
      console.log('Web3Forms response:', response.status, result);

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Չհաջողվեց ուղարկել հարցումը։');
      }

      const payload = {
        guestName,
        attending,
        declined,
        guestsCount,
        guestSide:
          form.querySelector('input[name="guest_side"]:checked')?.value ||
          'Փեսայի կողմից (Աշոտ)',
        notes: notesInput?.value.trim() || '',
        updatedAt: new Date().toISOString()
      };

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // Ignore storage quota errors
      }

      renderSavedState(payload);
      closeModal();
    } catch (err) {
      if (window.location.protocol === 'file:' && err instanceof TypeError) {
        form.submit();
        return;
      }
      if (errorEl) {
        errorEl.textContent =
          err instanceof Error && err.message
            ? `Սխալ․ ${err.message}`
            : 'Չհաջողվեց ուղարկել պատասխանը։ Ստուգեք ինտերնետը և փորձեք կրկին։';
        errorEl.hidden = false;
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = defaultBtnText;
      }
    }
  });

  // Prevent placeholder #serenad link from jumping page until real URL is set
  const serenadLogoLink = document.getElementById('serenadLogoLink');
  serenadLogoLink?.addEventListener('click', (event) => {
    if (serenadLogoLink.getAttribute('href') === '#serenad') {
      event.preventDefault();
    }
  });

  loadSavedRsvp();
})();
