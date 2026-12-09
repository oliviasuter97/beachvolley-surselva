const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let currentLang = 'de';

// Loader — shown briefly for the ball animation to be visible;
// tie this to real asset readiness once the site has heavier assets.
const loader = document.getElementById('loader');
if (loader) {
  const hide = () => loader.classList.add('hide');
  setTimeout(hide, reduced ? 0 : 1100);
}

// Overlay header — transparent over the hero photo, solid navy once scrolled.
const overlayHeader = document.getElementById('siteHeader');
if (overlayHeader) {
  const updateHeaderScroll = () => overlayHeader.classList.toggle('scrolled', window.scrollY > 40);
  updateHeaderScroll();
  window.addEventListener('scroll', updateHeaderScroll, { passive: true });
}

// Language toggle — DE default, EN swaps every [data-de]/[data-en] pair.
const langBtns = document.querySelectorAll('.lang-btn');
const bookMessages = {
  de: 'Hallo, ich möchte gerne einen Platz buchen.',
  en: 'Hi, I would like to book a court.',
};
function updateBookLinks(lang) {
  const defaultMsg = bookMessages[lang] || bookMessages.de;
  document.querySelectorAll('.book-cta').forEach((el) => {
    const custom = el.dataset[lang === 'en' ? 'enMsg' : 'deMsg'];
    el.href = 'https://wa.me/41787464683?text=' + encodeURIComponent(custom || defaultMsg);
  });
}
langBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const lang = btn.dataset.lang;
    langBtns.forEach((b) => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.i18n').forEach((el) => {
      const text = el.dataset[lang];
      if (text) el.textContent = text;
    });
    document.documentElement.lang = lang;
    currentLang = lang;
    updateBookLinks(lang);
  });
});
updateBookLinks('de');

// Hero "Probetraining anfragen" CTA — jumps to the contact form and
// pre-selects "Probetraining" in the interest dropdown.
const heroTrialCta = document.getElementById('heroTrialCta');
if (heroTrialCta) {
  heroTrialCta.addEventListener('click', () => {
    const interesseSelect = document.querySelector('#contactForm select[name="interesse"]');
    if (interesseSelect) interesseSelect.value = 'Probetraining';
  });
}

// Mobile drawer — the toggle button sits in the fixed header, which is
// raised above the drawer/backdrop in z-index so it stays visible and
// clickable (as a close "X") even while the drawer is open.
const drawerToggle = document.getElementById('drawerToggle');
const drawer = document.getElementById('drawer');
const drawerBackdrop = document.getElementById('drawerBackdrop');
if (drawerToggle && drawer) {
  const setDrawerOpen = (open) => {
    drawer.classList.toggle('open', open);
    drawerToggle.classList.toggle('open', open);
    drawerToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (drawerBackdrop) drawerBackdrop.classList.toggle('open', open);
  };
  drawerToggle.addEventListener('click', () => setDrawerOpen(!drawer.classList.contains('open')));
  drawer.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => setDrawerOpen(false));
  });
  if (drawerBackdrop) drawerBackdrop.addEventListener('click', () => setDrawerOpen(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setDrawerOpen(false); });
}

// Hero ball — follows the cursor around the hero, standing in for the
// pointer itself (the hero sets cursor:none). Eased with lerp so it
// trails smoothly rather than snapping to the raw mouse position.
// Disabled on touch (no real cursor there) and under reduced motion.
const ball = document.getElementById('hero-ball');
const courtArea = document.getElementById('courtArea');
if (ball && courtArea) {
  let targetX = courtArea.clientWidth / 2;
  let targetY = courtArea.clientHeight / 2;
  let ballX = targetX;
  let ballY = targetY;
  let raf = null;
  ball.style.transform = `translate(${ballX - 26}px, ${ballY - 26}px)`;

  courtArea.addEventListener('mousemove', (e) => {
    const rect = courtArea.getBoundingClientRect();
    targetX = e.clientX - rect.left;
    targetY = e.clientY - rect.top;
    ball.classList.add('following');
    // Hide the ball over real clickable elements so it doesn't show
    // alongside the normal pointer at the same time.
    ball.classList.toggle('hover-ui', !!e.target.closest('a, button'));
    if (!raf) raf = requestAnimationFrame(tick);
  });
  courtArea.addEventListener('mouseleave', () => {
    ball.classList.remove('following');
  });

  function tick() {
    const dx = targetX - ballX;
    const dy = targetY - ballY;
    ballX += dx * 0.16;
    ballY += dy * 0.16;
    // Only translate the wrapper — it also holds the "Folg mir!" doodle,
    // and rotating the whole thing (as this used to) spun the text along
    // with the ball, making it visibly judder on quick direction changes.
    // The ball's own spin comes from the continuous CSS animation on the
    // icon image instead.
    ball.style.transform = `translate(${ballX - 26}px, ${ballY - 26}px)`;
    if (Math.abs(dx) > 0.3 || Math.abs(dy) > 0.3) {
      raf = requestAnimationFrame(tick);
    } else {
      raf = null;
    }
  }
}

// Beach hero video — the source file is ~60MB, far too heavy for mobile
// data. Only autoplay on wide viewports where a hover-capable pointer
// signals a desktop/laptop; phones and tablets keep the poster photo.
const beachVideo = document.getElementById('beachVideo');
if (beachVideo) {
  const canAutoplayVideo = !reduced && window.matchMedia('(min-width: 901px) and (hover: hover)').matches;
  if (canAutoplayVideo) {
    beachVideo.setAttribute('preload', 'auto');
    beachVideo.play().catch(() => {});
  } else {
    beachVideo.removeAttribute('autoplay');
  }
}

// Beach-Anlage video caption — a short teaser label over the poster photo,
// hidden once playback actually starts and shown again if paused/stopped.
const beachAnlageVideo = document.getElementById('beachAnlageVideo');
const beachVideoWrap = document.getElementById('beachVideoWrap');
if (beachAnlageVideo && beachVideoWrap) {
  beachAnlageVideo.addEventListener('play', () => beachVideoWrap.classList.add('playing'));
  beachAnlageVideo.addEventListener('pause', () => beachVideoWrap.classList.remove('playing'));
  beachAnlageVideo.addEventListener('ended', () => beachVideoWrap.classList.remove('playing'));
}

// Serve sound — a short synthesized "thwok", no audio file needed.
// Plays on the hero ball and on primary buttons. Needs a user gesture
// to unlock audio in most browsers, which a click already provides.
let audioCtx = null;
function playServeSound() {
  if (reduced) return;
  audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const now = audioCtx.currentTime;

  // Impact: short filtered noise burst
  const bufferSize = audioCtx.sampleRate * 0.12;
  const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  const noise = audioCtx.createBufferSource();
  noise.buffer = noiseBuffer;
  const noiseFilter = audioCtx.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  noiseFilter.frequency.value = 900;
  noiseFilter.Q.value = 0.7;
  const noiseGain = audioCtx.createGain();
  noiseGain.gain.setValueAtTime(0.5, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  noise.connect(noiseFilter).connect(noiseGain).connect(audioCtx.destination);
  noise.start(now);

  // Body: quick downward pitch thump
  const osc = audioCtx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.exponentialRampToValueAtTime(70, now + 0.15);
  const oscGain = audioCtx.createGain();
  oscGain.gain.setValueAtTime(0.35, now);
  oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
  osc.connect(oscGain).connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.2);
}
document.querySelectorAll('#hero-ball, .btn-primary').forEach((el) => {
  el.addEventListener('click', playServeSound);
});

// Press photo lightbox — the grayscale news rings go full-color and large.
const pressModal = document.getElementById('pressModal');
const pressModalPhoto = document.getElementById('pressModalPhoto');
const pressModalCaption = document.getElementById('pressModalCaption');
const pressModalClose = document.getElementById('pressModalClose');
document.querySelectorAll('.press-ring[data-photo]').forEach((btn) => {
  btn.addEventListener('click', () => {
    pressModalPhoto.src = btn.dataset.photo;
    const source = btn.querySelector('.press-ring-source').textContent;
    const date = btn.querySelector('.press-ring-date').textContent;
    pressModalCaption.textContent = `${source}, ${date}`;
    pressModal.classList.add('open');
    pressModal.setAttribute('aria-hidden', 'false');
  });
});
function closePressModal() {
  if (!pressModal) return;
  pressModal.classList.remove('open');
  pressModal.setAttribute('aria-hidden', 'true');
}
if (pressModalClose) pressModalClose.addEventListener('click', closePressModal);
if (pressModal) pressModal.addEventListener('click', (e) => { if (e.target === pressModal) closePressModal(); });

// Event detail modal — clicking a program tag opens a short info panel
// with a WhatsApp link to ask about that specific event.
//
// TO UPDATE EACH SEASON: edit the "de"/"en" facts below for new dates,
// locations and deadlines — each line (separated by \n) becomes its own
// bullet point in the popup, so keep each one short. "formUrl" is optional —
// set it when an event has its own sign-up form (e.g. a Google Form, created
// independently, not tied to any other club website), and leave it out for
// events that just take a WhatsApp question. "flyerUrl" is optional too —
// a local file path (e.g. under docs/) to a downloadable PDF with the full
// rules/programme; never link a PDF hosted on volleysurselva.ch directly,
// since that site will eventually be taken down — download it and add it
// to this project's docs/ folder instead. The matching date badge on the
// card itself lives in home.html (search for data-event="..." there) and
// needs updating too.
const eventDetails = {
  'camp-junior': {
    formUrl: 'https://docs.google.com/forms/d/e/1FAIpQLScMeIJMsxH9-g2saJaOBJJpndllK1HNWhUVWlPBVfHV5NAuEg/viewform',
    de: { title: 'Junior Beachvolleyball-Camp', desc: 'Camp 1: 2.–6. August 2027, Camp 2: 9.–13. August 2027\nFür Jg. 10–18 (max. 48 pro Woche), auch für Anfänger:innen\nGrundangebot: Training, T-Shirt, Ball, Badi-Eintritt, ab CHF 310.-\nOptional buchbar: Verpflegung, Zelt-Übernachtung, Rafting', msg: 'Hallo, ich interessiere mich für das Junior Beachvolleyball-Camp.' },
    en: { title: 'Junior Beachvolleyball Camp', desc: 'Camp 1: 2–6 August 2027, Camp 2: 9–13 August 2027\nAges 10–18 (max. 48 per week), beginners welcome\nBase package: training, T-shirt, ball, pool entry, from CHF 310\nOptional add-ons: meals, tent accommodation, rafting', msg: "Hi, I'm interested in the Junior Beachvolleyball Camp." },
  },
  'camp-auffahrt': {
    de: { title: 'Beach-Camp Auffahrt', desc: 'Jeweils über Auffahrt (Mai), für Erwachsene ab 18\nGeleitete Trainings 10–12 & 14–16 Uhr, alle Niveaus, max. 8 pro Feld\nZelt, Camper oder eigene Anreise, Verpflegung wählbar\nGrundleistung ab CHF 320.- für 4 Tage', msg: 'Hallo, ich interessiere mich für das Beach-Camp Auffahrt.' },
    en: { title: 'Beach Camp Auffahrt', desc: 'Held each year over the Ascension weekend (May), for adults 18+\nGuided training 10am–12pm & 2–4pm, all levels, max. 8 per court\nTent, camper or your own arrangement, meals optional\nBase package from CHF 320 for 4 days', msg: "Hi, I'm interested in the Beach Camp Auffahrt." },
  },
  'weihnachtsturnier': {
    formUrl: 'https://docs.google.com/forms/d/e/1FAIpQLSd5TWvphdp09jTAKo2AsAb9VvEyswhdAYy5AHTGlIZAuaCCUA/viewform',
    flyerUrl: 'docs/weihnachtsturnier-ausschreibung-2026.pdf',
    de: { title: '26. Weihnachts-Mixed-Volleyballturnier', desc: 'Sonntag, 20. Dezember 2026 · Turnhallen der Schulhäuser Ilanz\nFreaks: Spieler:innen mit Lizenz bis NLA B\nPlausch: max. 1 lizenzierter Mann oder 2 lizenzierte Frauen pro Team\nAnmeldeschluss: 7. Dezember', msg: 'Hallo, ich habe eine Frage zum Weihnachtsturnier am 20. Dezember.' },
    en: { title: '26th Christmas Mixed Tournament', desc: 'Sunday, 20 December 2026 · school gyms in Ilanz\nFreaks: licensed players up to NLA B\nPlausch: max. 1 licensed man or 2 licensed women per team\nSign-up deadline: 7 December', msg: "Hi, I have a question about the Christmas tournament on 20 December." },
  },
  'a2-turnier': {
    de: { title: 'A2 Beachturnier', desc: 'Jährlich seit 2014, jeweils im Juli\nVier Felder in Ilanz\nZwei Tage Beachvolleyball auf A2-Niveau mit Schweizer Teams', msg: 'Hallo, ich interessiere mich für das A2 Beachturnier.' },
    en: { title: 'A2 Beach Tournament', desc: 'Run annually since 2014, usually in July\nFour courts in Ilanz\nTwo days of beach volleyball at A2 level with Swiss teams', msg: "Hi, I'm interested in the A2 Beach Tournament." },
  },
};
const eventModal = document.getElementById('eventModal');
const eventModalClose = document.getElementById('eventModalClose');
function openEventModal(key) {
  const data = eventDetails[key];
  if (!data || !eventModal) return;
  const lang = data[currentLang] || data.de;
  document.getElementById('eventModalTitle').textContent = lang.title;
  const descList = document.getElementById('eventModalDesc');
  descList.innerHTML = '';
  lang.desc.split('\n').forEach((line) => {
    const li = document.createElement('li');
    li.textContent = line;
    descList.appendChild(li);
  });
  const waLink = document.getElementById('eventModalCta');
  waLink.href = 'https://wa.me/41787464683?text=' + encodeURIComponent(lang.msg);
  const formLink = document.getElementById('eventModalFormCta');
  if (data.formUrl) {
    formLink.href = data.formUrl;
    formLink.hidden = false;
    waLink.classList.remove('btn-primary');
    waLink.classList.add('btn-secondary');
  } else {
    formLink.hidden = true;
    waLink.classList.remove('btn-secondary');
    waLink.classList.add('btn-primary');
  }
  const flyerLink = document.getElementById('eventModalFlyerCta');
  if (data.flyerUrl) {
    flyerLink.href = data.flyerUrl;
    flyerLink.hidden = false;
  } else {
    flyerLink.hidden = true;
  }
  eventModal.classList.add('open');
  eventModal.setAttribute('aria-hidden', 'false');
}
function closeEventModal() {
  if (!eventModal) return;
  eventModal.classList.remove('open');
  eventModal.setAttribute('aria-hidden', 'true');
}
document.querySelectorAll('.event-card').forEach((btn) => {
  btn.addEventListener('click', () => openEventModal(btn.dataset.event));
});
const eventModalFormCta = document.getElementById('eventModalFormCta');
if (eventModalFormCta) eventModalFormCta.addEventListener('click', closeEventModal);
if (eventModalClose) eventModalClose.addEventListener('click', closeEventModal);
if (eventModal) eventModal.addEventListener('click', (e) => { if (e.target === eventModal) closeEventModal(); });

document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeEventModal(); closePressModal(); } });

// Contact form — submits via FormSubmit.co (no server of our own needed),
// which forwards it straight to Roman's inbox. Shows an inline confirmation
// instead of leaving the page.
const contactForm = document.getElementById('contactForm');
if (contactForm) {
  const contactBtn = contactForm.querySelector('button[type="submit"]');
  const contactNote = contactForm.querySelector('.fine');
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    contactBtn.disabled = true;
    contactBtn.textContent = currentLang === 'en' ? 'Sending …' : 'Wird gesendet …';
    fetch('https://formsubmit.co/ajax/roman.cantieni@hotmail.com', {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new FormData(contactForm),
    })
      .then((res) => { if (!res.ok) throw new Error('send failed'); return res.json(); })
      .then(() => {
        contactForm.hidden = true;
        const success = document.getElementById('contactSuccess');
        if (success) success.hidden = false;
      })
      .catch(() => {
        contactBtn.disabled = false;
        contactBtn.textContent = currentLang === 'en' ? 'Send message' : 'Nachricht senden';
        if (contactNote) {
          contactNote.textContent = currentLang === 'en'
            ? 'That did not work. Please email roman.cantieni@hotmail.com directly instead.'
            : 'Das hat leider nicht geklappt. Schreib stattdessen direkt an roman.cantieni@hotmail.com.';
          contactNote.style.color = '#c0392b';
        }
      });
  });
}

// Gallery — endless loop. The track's own photos are duplicated once so a
// 50%-width translate wraps seamlessly back to the start.
const galleryTrack = document.getElementById('galleryTrack');
if (galleryTrack && !reduced) {
  const originals = Array.from(galleryTrack.children);
  originals.forEach((img) => {
    const clone = img.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    galleryTrack.appendChild(clone);
  });
}

// Sponsor strip — same seamless-loop trick as the gallery, just horizontal
// and slower so the logos stay readable as they drift past.
//
// The loop relies on the track being exactly 2x one "set" wide, so the
// -50% keyframe always lands on an identical frame. A single clone pass
// only guarantees that for narrower viewports — on a wide monitor the
// one-set width can be less than the viewport itself, leaving a visible
// empty gap right before the loop restarts. Repeating the logos into a
// wider "set" first (then cloning that whole thing once) keeps the same
// -50% math valid while giving enough width margin for very wide screens;
// the duration is scaled up to match so the drift speed doesn't change.
function makeSeamlessLoop(track, baseDurationSec, repeat = 3) {
  if (!track) return;
  const originals = Array.from(track.children);
  for (let r = 1; r < repeat; r++) {
    originals.forEach((img) => {
      const dup = img.cloneNode(true);
      dup.setAttribute('aria-hidden', 'true');
      track.appendChild(dup);
    });
  }
  Array.from(track.children).forEach((img) => {
    const clone = img.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.appendChild(clone);
  });
  track.style.animationDuration = `${baseDurationSec * repeat}s`;
}
const sponsorTrack = document.getElementById('sponsorTrack');
const sponsorBarTrack = document.getElementById('sponsorBarTrack');
if (!reduced) {
  makeSeamlessLoop(sponsorTrack, 28);
  makeSeamlessLoop(sponsorBarTrack, 22);
}

// Fixed sponsor bar — slides up once the visitor has scrolled past the
// hero, giving sponsors persistent visibility while browsing (not just at
// the very bottom of the page), and hides again over the footer's own
// sponsor section so it isn't duplicated. Not user-dismissible by design.
const sponsorBar = document.getElementById('sponsorBar');
if (sponsorBar) {
  const footerSponsorStrip = document.querySelector('.sponsor-strip');
  const updateSponsorBar = () => {
    const pastHero = window.scrollY > window.innerHeight * 0.6;
    let overFooterSponsors = false;
    if (footerSponsorStrip) {
      const r = footerSponsorStrip.getBoundingClientRect();
      overFooterSponsors = r.top < window.innerHeight && r.bottom > 0;
    }
    const show = pastHero && !overFooterSponsors;
    sponsorBar.classList.toggle('show', show);
    document.body.classList.toggle('sponsor-bar-visible', show);
  };
  window.addEventListener('scroll', updateSponsorBar, { passive: true });
  updateSponsorBar();
}

// Scroll reveal
if (!reduced) {
  const revealEls = document.querySelectorAll('.reveal');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, { threshold: 0.15 });
  revealEls.forEach((el) => io.observe(el));
} else {
  document.querySelectorAll('.reveal').forEach((el) => el.classList.add('visible'));
}

// Camp/retreat promo — surfaces once per session once the visitor has
// scrolled through about half the page, but never while the contact form
// is on screen (that's its own call-to-action, no need to compete with it).
const campPromo = document.getElementById('campPromo');
const kontaktSection = document.getElementById('kontakt');
if (campPromo) {
  let dismissed = sessionStorage.getItem('campPromoDismissed') === '1';
  const updatePromo = () => {
    if (dismissed) return;
    const depth = (window.scrollY + window.innerHeight) / document.documentElement.scrollHeight;
    let overForm = false;
    if (kontaktSection) {
      const r = kontaktSection.getBoundingClientRect();
      overForm = r.top < window.innerHeight && r.bottom > 0;
    }
    campPromo.classList.toggle('show', depth >= 0.5 && !overForm);
  };
  const hidePromo = () => {
    dismissed = true;
    campPromo.classList.remove('show');
    sessionStorage.setItem('campPromoDismissed', '1');
  };
  document.getElementById('campPromoClose').addEventListener('click', hidePromo);
  document.getElementById('campPromoCta').addEventListener('click', hidePromo);
  if (!dismissed) {
    campPromo.hidden = false;
    window.addEventListener('scroll', updatePromo, { passive: true });
    updatePromo();
  }
}

// Team slider — a horizontal, snap-scrolling strip of team photos with
// prev/next arrows and dots. Clicking a slide opens the detail modal below
// with standings and roster for the teams that have them.
//
// TO UPDATE EACH SEASON: "standings" and "roster" are entered by hand below
// (no official results source offers an embeddable live widget, so this
// can't update itself — someone has to copy the numbers over). Update the
// rows, "season" and "coach" directly here. Teams without standings
// (youth/Plausch groups) just need "league"/"category" and "training" kept
// current. The matching card in home.html (search for data-team="...")
// only needs updating if a team's name, league or training time changes.
const teamData = {
  damen: {
    photo: 'images/teams/damen.jpg',
    name: 'Volley Surselva Damen',
    league: { de: '4. Liga, Gruppe A', en: '4th league, Group A' },
    training: { de: 'Di, 19:30 bis 21:15', en: 'Tue, 19:30 to 21:15' },
    signupHref: '#kontakt',
    season: '2025/26',
    standings: [
      ['1', 'VBC Davos', '14', '14', '41'],
      ['2', 'Volley Surselva', '14', '10', '29'],
      ['3', 'VBC Viamala Thusis 2', '14', '8', '27'],
      ['4', 'VBC Bonaduz 2', '14', '9', '26'],
      ['5', 'Volley Untervaz', '14', '9', '25'],
      ['6', 'VBC Galina 3', '14', '4', '13'],
      ['7', 'VBC Chur 3', '14', '2', '7'],
      ['8', 'VBC Galina 4', '14', '0', '0'],
    ],
    roster: [
      ['1', 'Ramona', 'Mitte'], ['5', 'Kayleen', 'Diagonal'], ['7', 'Laura', 'Aussen'], ['8', 'Alina', 'Pass'],
      ['10', 'Binia', 'Mitte'], ['11', 'Iva', 'Aussen'], ['12', 'Hannah', 'Aussen'], ['13', 'Celine', 'Mitte'],
    ],
    coach: 'Roman Cantieni',
  },
  herren1: {
    photo: null,
    name: 'Volley Surselva 1',
    league: { de: '4. Liga', en: '4th league' },
    training: { de: 'Fr, 20:15 bis 22:00', en: 'Fri, 20:15 to 22:00' },
    signupHref: '#kontakt',
    season: '2022/23',
    standings: [
      ['1', 'VBC Galina 3', '10', '9', '25'],
      ['2', 'VBC Chur 3', '10', '7', '22'],
      ['3', 'Volley Surselva 1', '10', '6', '17'],
      ['4', 'VBC Galina 2', '10', '5', '16'],
      ['5', 'VBC Chur 4', '10', '2', '6'],
      ['6', 'Volley Surselva 2', '10', '1', '4'],
    ],
    roster: [
      ['3', 'Roman', 'Universal'], ['13', 'Mac', 'Universal'], ['', 'Julien', 'Universal'], ['', 'Stefan', 'Mitte'],
      ['', 'Matia', 'Aussen'], ['', 'Nicolas', 'Mitte'], ['', 'Maksym', 'Mitte'], ['', 'Noah', 'Aussen'],
    ],
    coach: 'Roman Cantieni',
  },
  herren2: {
    photo: 'images/teams/herren-2.jpg',
    name: 'Volley Surselva 2',
    league: { de: '4. Liga, Gruppe A', en: '4th league, Group A' },
    training: { de: 'Do, 19:00 bis 21:00', en: 'Thu, 19:00 to 21:00' },
    signupHref: '#kontakt',
    season: '2023/24',
    standings: [
      ['1', 'VBC Galina 3', '10', '9', '25'],
      ['2', 'VBC Chur 3', '10', '7', '22'],
      ['3', 'Volley Surselva 1', '10', '6', '17'],
      ['4', 'VBC Galina 2', '10', '5', '16'],
      ['5', 'VBC Chur 4', '10', '2', '6'],
      ['6', 'Volley Surselva 2', '10', '1', '4'],
    ],
    roster: [
      ['4', 'Philipp', 'Mitte'], ['8', 'Alex', 'Dia/Pass'], ['12', 'Raphael', 'Dia'], ['16', 'Dominik', 'Pass'],
      ['20', 'Ezat', 'Mitte'], ['21', 'Dante', 'Aussen'], ['', 'Amin', 'Dia'], ['', 'Luca', 'Mitte'], ['', 'Sascha', ''],
    ],
    coach: 'Alex Cola',
  },
  minis: {
    photo: null,
    name: 'Minis',
    category: { de: 'Jg. 2009 u. jünger', en: 'Born 2009 or later' },
    training: { de: 'Fr, 18:00 bis 19:30', en: 'Fri, 18:00 to 19:30' },
    signupHref: 'anmeldung-jugend.html',
  },
  juniors: {
    photo: null,
    name: 'Juniors',
    category: { de: 'Jg. 2007 u. jünger', en: 'Born 2007 or later' },
    training: { de: 'Fr, 19:00 bis 20:15', en: 'Fri, 19:00 to 20:15' },
    signupHref: 'anmeldung-jugend.html',
  },
  u18frauen: {
    photo: null,
    name: 'U18 Frauen',
    category: { de: 'U18', en: 'U18' },
    training: { de: 'Do, 18:00 bis 20:00', en: 'Thu, 18:00 to 20:00' },
    coach: 'Yannik Meuli',
    signupHref: 'anmeldung-jugend.html',
    desc: {
      de: 'Grossfeld (6:6) für Mädchen Jg. 2007 und jünger, inklusive Teilnahme an regionalen U18-Turnieren im GSGL-Verband.',
      en: 'Full-court (6v6) for girls born 2007 or later, including regional U18 tournaments within the GSGL league.',
    },
  },
  plausch: {
    photo: null,
    name: 'Plausch Dienstag',
    category: { de: 'Für alle', en: 'Open to all' },
    training: { de: 'Di, Zeit folgt', en: 'Tue, Time TBA' },
    signupHref: '#kontakt',
    desc: {
      de: 'Kein Leistungsdruck, kein Spielbetrieb. Einfach spielen. Für alle ab 16, egal ob Neuling oder seit Jahren raus. Talentschule Ilanz. Erstes Mal gratis.',
      en: "No pressure, no league matches. Just play. For everyone 16 and up, whether you're new or getting back into it after years away. Talentschule Ilanz. First time is free.",
    },
  },
};
const standingsHead = { de: ['Rg', 'Team', 'Sp', 'S', 'Pkt'], en: ['Rk', 'Team', 'Pl', 'W', 'Pts'] };
const rosterHead = { de: ['Nr', 'Name', 'Position'], en: ['No', 'Name', 'Position'] };
function renderTeamTable(el, head, rows) {
  el.innerHTML = '';
  const thead = document.createElement('thead');
  thead.innerHTML = `<tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>`;
  const tbody = document.createElement('tbody');
  rows.forEach((row) => {
    const tr = document.createElement('tr');
    tr.innerHTML = row.map((cell) => `<td>${cell}</td>`).join('');
    tbody.appendChild(tr);
  });
  el.appendChild(thead);
  el.appendChild(tbody);
}
const teamSliderTrack = document.getElementById('teamSliderTrack');
if (teamSliderTrack) {
  const slides = Array.from(teamSliderTrack.children);
  const dots = Array.from(document.querySelectorAll('.team-slider-dot'));
  const prevBtn = document.getElementById('teamPrev');
  const nextBtn = document.getElementById('teamNext');

  prevBtn?.addEventListener('click', () => teamSliderTrack.scrollBy({ left: -teamSliderTrack.clientWidth * 0.85, behavior: 'smooth' }));
  nextBtn?.addEventListener('click', () => teamSliderTrack.scrollBy({ left: teamSliderTrack.clientWidth * 0.85, behavior: 'smooth' }));

  // Mouse drag-to-scroll (touch already swipes natively via overflow-x).
  // Tracks whether the pointer actually moved so a plain click still opens
  // the team modal as before, while a real drag doesn't.
  let dragPointerId = null;
  let dragStartX = 0;
  let dragStartScroll = 0;
  let dragMoved = false;
  teamSliderTrack.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    dragPointerId = e.pointerId;
    dragStartX = e.clientX;
    dragStartScroll = teamSliderTrack.scrollLeft;
    dragMoved = false;
    teamSliderTrack.style.scrollBehavior = 'auto';
    teamSliderTrack.classList.add('dragging');
  });
  teamSliderTrack.addEventListener('pointermove', (e) => {
    if (dragPointerId === null || e.pointerId !== dragPointerId) return;
    const dx = e.clientX - dragStartX;
    if (Math.abs(dx) > 5) dragMoved = true;
    teamSliderTrack.scrollLeft = dragStartScroll - dx;
  });
  function endDrag(e) {
    if (dragPointerId === null || (e && e.pointerId !== dragPointerId)) return;
    dragPointerId = null;
    teamSliderTrack.style.scrollBehavior = '';
    teamSliderTrack.classList.remove('dragging');
    if (dragMoved) {
      const suppressClick = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
      teamSliderTrack.addEventListener('click', suppressClick, { capture: true, once: true });
    }
  }
  teamSliderTrack.addEventListener('pointerup', endDrag);
  teamSliderTrack.addEventListener('pointercancel', endDrag);
  teamSliderTrack.addEventListener('pointerleave', endDrag);

  dots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const i = Number(dot.dataset.index);
      slides[i]?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
    });
  });
  if (!reduced && slides.length) {
    const slideIo = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          const idx = slides.indexOf(e.target);
          dots.forEach((d, i) => d.classList.toggle('active', i === idx));
        }
      });
    }, { root: teamSliderTrack, threshold: 0.6 });
    slides.forEach((s) => slideIo.observe(s));
  }

  const teamModal = document.getElementById('teamModal');
  const teamModalClose = document.getElementById('teamModalClose');
  let activeTeamKey = null;
  function openTeamModal(key) {
    const data = teamData[key];
    if (!data || !teamModal) return;
    activeTeamKey = key;
    const lang = currentLang === 'en' ? 'en' : 'de';
    document.getElementById('teamModalPhoto').style.backgroundImage = data.photo ? `url('${data.photo}')` : 'none';
    document.getElementById('teamModalTitle').textContent = data.name;

    const descEl = document.getElementById('teamModalDesc');
    if (data.desc) {
      descEl.textContent = data.desc[lang];
      descEl.hidden = false;
    } else {
      descEl.hidden = true;
    }

    const infoBox = document.getElementById('teamModalInfoBox');
    const info = data.league || data.category;
    if (info) {
      document.getElementById('teamModalInfoLabel').textContent = data.league
        ? (lang === 'en' ? 'League' : 'Liga')
        : (lang === 'en' ? 'Category' : 'Kategorie');
      document.getElementById('teamModalInfoValue').textContent = info[lang];
      infoBox.hidden = false;
    } else {
      infoBox.hidden = true;
    }
    document.getElementById('teamModalTrainingValue').textContent = data.training[lang];
    const coachBox = document.getElementById('teamModalCoachBox');
    if (data.coach) {
      document.getElementById('teamModalCoachValue').textContent = data.coach;
      coachBox.hidden = false;
    } else {
      coachBox.hidden = true;
    }

    const leagueBlock = document.getElementById('teamModalLeagueBlock');
    if (data.standings) {
      renderTeamTable(document.getElementById('teamModalStandings'), standingsHead[lang], data.standings);
      renderTeamTable(document.getElementById('teamModalRoster'), rosterHead[lang], data.roster);
      const standLabel = lang === 'en' ? `As posted for the ${data.season} season.` : `Stand Saison ${data.season}.`;
      document.getElementById('teamModalStand').textContent = standLabel;
      leagueBlock.hidden = false;
    } else {
      leagueBlock.hidden = true;
    }
    document.getElementById('teamModalSignupLink').href = data.signupHref;
    teamModal.classList.add('open');
    teamModal.setAttribute('aria-hidden', 'false');
  }
  function closeTeamModal() {
    if (!teamModal) return;
    teamModal.classList.remove('open');
    teamModal.setAttribute('aria-hidden', 'true');
  }
  slides.forEach((slide) => {
    slide.addEventListener('click', () => openTeamModal(slide.dataset.team));
  });
  const teamModalSignupLink = document.getElementById('teamModalSignupLink');
  if (teamModalSignupLink) {
    teamModalSignupLink.addEventListener('click', () => {
      closeTeamModal();
      const data = teamData[activeTeamKey];
      if (data && data.signupHref === '#kontakt') {
        const interesseSelect = document.querySelector('#contactForm select[name="interesse"]');
        if (interesseSelect) interesseSelect.value = 'Indoor-Team';
        const nachricht = document.querySelector('#contactForm textarea[name="nachricht"]');
        if (nachricht && !nachricht.value) {
          nachricht.value = (currentLang === 'en' ? 'Interested in: ' : 'Interesse am Team: ') + data.name;
        }
      }
    });
  }
  if (teamModalClose) teamModalClose.addEventListener('click', closeTeamModal);
  if (teamModal) teamModal.addEventListener('click', (e) => { if (e.target === teamModal) closeTeamModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeTeamModal(); });
}
