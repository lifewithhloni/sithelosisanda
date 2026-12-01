/* SitheloSisanda Plumbing: site script. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Mobile menu (disclosure) ---------- */
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('primary-nav');
  if (toggle && nav) {
    var label = toggle.querySelector('.menu-label');
    toggle.hidden = false;

    var setOpen = function (open) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      nav.classList.toggle('is-open', open);
      label.textContent = open ? 'Close menu' : 'Open menu';
    };

    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });
    var wide = window.matchMedia('(min-width: 75em)');
    var onWide = function () { if (wide.matches) setOpen(false); };
    if (wide.addEventListener) wide.addEventListener('change', onWide);
  }

  /* ---------- How it works: draw the pipe line once ---------- */
  var steps = document.querySelector('.steps');
  if (steps) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      steps.classList.add('is-drawn');
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            steps.classList.add('is-drawn');
            io.disconnect();
          }
        });
      }, { threshold: 0.3 });
      io.observe(steps);
    }
  }

  /* ---------- Scroll reveals: fade up once at ~15% visibility ----------
     Elements are only hidden once html.js-anim is set here, with IntersectionObserver active.
     Anything already on screen is left visible; staggering applies within one batch per grid, capped at 300ms. */
  var revealEls = document.querySelectorAll('.section-head, .service-grid > li, .step, .trust-item, .job');
  if (revealEls.length && !reduceMotion && 'IntersectionObserver' in window) {
    var STEP = 50, CAP = 300, DUR = 500;
    var finish = function (t) {
      t.classList.remove('reveal', 'is-revealed');
      t.style.transitionDelay = '';
    };
    var reveal = function (t, delay) {
      if (!t.classList.contains('reveal') || t.classList.contains('is-revealed')) return;
      t.style.transitionDelay = delay + 'ms';
      t.classList.add('is-revealed');
      // Hand back to the normal styles afterwards, so hover feedback works as usual
      window.setTimeout(function () { finish(t); }, delay + DUR + 100);
    };
    var revealIO = new IntersectionObserver(function (entries) {
      var parent = null, n = 0;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var t = entry.target;
        if (t.parentNode !== parent) { parent = t.parentNode; n = 0; }
        reveal(t, Math.min(n * STEP, CAP));
        n++;
        revealIO.unobserve(t);
      });
    }, { threshold: 0.15 });

    var vh = window.innerHeight || document.documentElement.clientHeight;
    Array.prototype.forEach.call(revealEls, function (t) {
      var r = t.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) return; // already in view: never hide it
      t.classList.add('reveal');
      revealIO.observe(t);
    });
    document.documentElement.classList.add('js-anim');

    // Keyboard safety: anything that receives focus is shown at once
    document.addEventListener('focusin', function (e) {
      var t = e.target.closest && e.target.closest('.reveal');
      if (t) { revealIO.unobserve(t); finish(t); }
    });
  }

  /* ---------- Quote form: client-side validation + demo message only ---------- */
  var form = document.getElementById('quote-form');
  if (!form) return;

  var submitBtn = form.querySelector('.btn-submit');
  var summary = document.getElementById('error-summary');
  var summaryList = summary.querySelector('ul');
  var status = document.getElementById('form-status');
  submitBtn.disabled = false;

  var MSG = {
    empty: 'Please fill in this field.',
    phone: 'Please enter a valid phone number.',
    email: 'Please enter a valid email address.',
    consent: 'Please tick the box so we can respond to your request.'
  };

  var radioValue = function (name) {
    var checked = form.querySelector('input[name="' + name + '"]:checked');
    return checked ? checked.value : '';
  };
  var val = function (id) { return document.getElementById(id).value.trim(); };

  // Each rule: field id (for focus), wrapper, error element, label, check() -> message or ''
  var rules = [
    { id: 'f-name', label: 'Full name', check: function () { return val('f-name') ? '' : MSG.empty; } },
    { id: 'f-phone', label: 'Phone number', check: function () {
        var v = val('f-phone');
        if (!v) return MSG.empty;
        var digits = v.replace(/\D/g, '');
        return (/^[+\d\s()\-]+$/.test(v) && digits.length >= 9 && digits.length <= 15) ? '' : MSG.phone;
      } },
    { id: 'f-email', label: 'Email address', check: function () {
        var v = val('f-email');
        return (!v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) ? '' : MSG.email;
      } },
    { id: 'f-suburb', label: 'Suburb or area', check: function () { return val('f-suburb') ? '' : MSG.empty; } },
    { id: 'f-service', label: 'What do you need help with?', check: function () { return val('f-service') ? '' : MSG.empty; } },
    { id: 'f-urgency', focusSel: 'input[name="urgency"]', label: 'How urgent is it?', check: function () { return radioValue('urgency') ? '' : MSG.empty; } },
    { id: 'f-message', label: 'Tell us about the problem', check: function () { return val('f-message') ? '' : MSG.empty; } },
    { id: 'f-contact', focusSel: 'input[name="contact"]', label: 'How should we contact you?', check: function () { return radioValue('contact') ? '' : MSG.empty; } },
    { id: 'f-consent', label: 'Consent', check: function () { return document.getElementById('f-consent').checked ? '' : MSG.consent; } }
  ];

  var showError = function (rule, message) {
    var el = document.getElementById(rule.id);
    var wrapper = el.closest('.field');
    var err = document.getElementById(rule.id + '-error');
    var target = rule.focusSel ? form.querySelectorAll(rule.focusSel) : [el];
    wrapper.classList.toggle('is-invalid', !!message);
    err.textContent = message;
    err.hidden = !message;
    Array.prototype.forEach.call(target, function (t) {
      if (message) t.setAttribute('aria-invalid', 'true'); else t.removeAttribute('aria-invalid');
    });
  };

  var validate = function () {
    var errors = [];
    rules.forEach(function (rule) {
      var message = rule.check();
      showError(rule, message);
      if (message) errors.push({ rule: rule, message: message });
    });
    return errors;
  };

  var focusRule = function (rule) {
    var t = rule.focusSel ? form.querySelector(rule.focusSel) : document.getElementById(rule.id);
    if (t) t.focus();
  };

  var renderSummary = function (errors) {
    summaryList.textContent = '';
    errors.forEach(function (item) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#' + item.rule.id;
      a.textContent = item.rule.label + ': ' + item.message;
      a.addEventListener('click', function (e) { e.preventDefault(); focusRule(item.rule); });
      li.appendChild(a);
      summaryList.appendChild(li);
    });
    summary.hidden = errors.length === 0;
  };

  var el = function (tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };

  var showDemoMessage = function () {
    status.textContent = '';
    status.appendChild(el('h3', '', 'Demo only – not sent'));
    status.appendChild(el('p', '', 'This demo form does not send or store anything. The form has been cleared.'));
    status.appendChild(el('p', 'small', 'On the live site, visitors would see:'));
    var preview = el('div', 'preview ph');
    preview.appendChild(el('p', 'preview-title', "Thanks, we've got your request."));
    var body = el('p', '', "We'll be in touch using the contact method you chose. If it's urgent, please call ");
    body.appendChild(el('span', 'tel', '065 919 8190'));
    body.appendChild(document.createTextNode('.'));
    preview.appendChild(body);
    status.appendChild(preview);
  };

  var attempted = false;

  form.addEventListener('submit', function (e) {
    e.preventDefault(); // never submit: there is no action and no recipient
    attempted = true;
    status.textContent = '';
    var errors = validate();
    renderSummary(errors);
    if (errors.length) {
      summary.focus();
      return;
    }
    form.reset();          // clear entered data; nothing is kept anywhere
    attempted = false;
    showDemoMessage();
  });

  // Re-check a field as the user corrects it, after a first submit attempt
  var recheck = function (e) {
    if (!attempted) return;
    var wrapper = e.target.closest('.field');
    rules.forEach(function (rule) {
      var ruleEl = document.getElementById(rule.id);
      if (ruleEl && ruleEl.closest('.field') === wrapper) showError(rule, rule.check());
    });
  };
  form.addEventListener('input', recheck);
  form.addEventListener('change', recheck);
})();
