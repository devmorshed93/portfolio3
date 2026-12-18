(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.Fireworks = factory();
  }
}(this, function () {
  function toNumber(value) {
    var num = parseInt(value, 10);
    return isNaN(num) ? null : num;
  }

  function Fireworks(element, options) {
    if (!element) {
      throw new Error('Fireworks requires a DOM element.');
    }

    this.element = element;
    this.options = options || {};
    this.options.opacity = typeof this.options.opacity === 'number' ? this.options.opacity : 1;

    this.fixedWidth = typeof this.options.width !== 'undefined';
    this.fixedHeight = typeof this.options.height !== 'undefined';

    this.particles = [];
    this.rockets = [];
    this.maxParticles = 400;

    this.screenWidth = this.getWidth();
    this.screenHeight = this.getHeight();

    this.canvas = document.createElement('canvas');
    this.canvas.id = 'fireworksField';
    this.canvas.width = this.screenWidth;
    this.canvas.height = this.screenHeight;
    this.canvas.style.width = this.screenWidth + 'px';
    this.canvas.style.height = this.screenHeight + 'px';
    this.canvas.style.position = 'absolute';
    this.canvas.style.top = '0px';
    this.canvas.style.left = '0px';
    this.canvas.style.opacity = this.options.opacity;
    this.canvas.style.zIndex = '0';

    this.context = this.canvas.getContext('2d');

    this.launchTimer = null;
    this.loopTimer = null;
    this.running = false;

    this.ensurePositioning();
    this.start();
  }

  Fireworks.prototype.ensurePositioning = function () {
    var style = window.getComputedStyle(this.element);
    if (style.position === 'static') {
      this.element.style.position = 'relative';
    }
  };

  Fireworks.prototype.getWidth = function () {
    var width = this.fixedWidth ? toNumber(this.options.width) : toNumber(this.element.clientWidth);
    if (!width || width < 1) {
      width = toNumber(this.element.offsetWidth) || 1;
    }
    return width;
  };

  Fireworks.prototype.getHeight = function () {
    var height = this.fixedHeight ? toNumber(this.options.height) : toNumber(this.element.clientHeight);
    if (!height || height < 1) {
      height = toNumber(this.element.offsetHeight) || 1;
    }
    return height;
  };

  Fireworks.prototype.start = function () {
    var self = this;
    if (self.running) {
      return;
    }

    self.running = true;

    if (!self.canvas.parentNode) {
      self.element.appendChild(self.canvas);
    }

    function Particle(pos) {
      this.pos = {
        x: pos ? pos.x : 0,
        y: pos ? pos.y : 0
      };
      this.vel = {
        x: 0,
        y: 0
      };
      this.shrink = 0.97;
      this.size = 2;
      this.resistance = 1;
      this.gravity = 0;
      this.flick = false;
      this.alpha = 1;
      this.fade = 0;
      this.color = 0;
    }

    Particle.prototype.update = function () {
      this.vel.x *= this.resistance;
      this.vel.y *= this.resistance;
      this.vel.y += this.gravity;
      this.pos.x += this.vel.x;
      this.pos.y += this.vel.y;
      this.size *= this.shrink;
      this.alpha -= this.fade;
    };

    Particle.prototype.render = function (c) {
      if (!this.exists()) {
        return;
      }

      c.save();
      c.globalCompositeOperation = 'lighter';

      var x = this.pos.x,
          y = this.pos.y,
          r = this.size / 2;

      var gradient = c.createRadialGradient(x, y, 0.1, x, y, r);
      gradient.addColorStop(0.1, 'rgba(255,255,255,' + this.alpha + ')');
      gradient.addColorStop(0.8, 'hsla(' + this.color + ', 100%, 50%, ' + this.alpha + ')');
      gradient.addColorStop(1, 'hsla(' + this.color + ', 100%, 50%, 0.1)');

      c.fillStyle = gradient;

      c.beginPath();
      c.arc(this.pos.x, this.pos.y, this.flick ? Math.random() * this.size : this.size, 0, Math.PI * 2, true);
      c.closePath();
      c.fill();

      c.restore();
    };

    Particle.prototype.exists = function () {
      return this.alpha >= 0.1 && this.size >= 1;
    };

    function Rocket(x) {
      Particle.apply(this, [{
        x: x,
        y: self.screenHeight
      }]);

      this.explosionColor = 0;
    }

    Rocket.prototype = new Particle();
    Rocket.prototype.constructor = Rocket;

    Rocket.prototype.explode = function () {
      var count = Math.random() * 10 + 80;

      for (var i = 0; i < count; i++) {
        var particle = new Particle(this.pos);
        var angle = Math.random() * Math.PI * 2;
        var speed = Math.cos(Math.random() * Math.PI / 2) * 15;

        particle.vel.x = Math.cos(angle) * speed;
        particle.vel.y = Math.sin(angle) * speed;
        particle.size = 10;
        particle.gravity = 0.2;
        particle.resistance = 0.92;
        particle.shrink = Math.random() * 0.05 + 0.93;
        particle.flick = true;
        particle.color = this.explosionColor;

        self.particles.push(particle);
      }
    };

    Rocket.prototype.render = function (c) {
      if (!this.exists()) {
        return;
      }

      c.save();
      c.globalCompositeOperation = 'lighter';

      var x = this.pos.x,
          y = this.pos.y,
          r = this.size / 2;

      var gradient = c.createRadialGradient(x, y, 0.1, x, y, r);
      gradient.addColorStop(0.1, 'rgba(255, 255, 255 ,' + this.alpha + ')');
      gradient.addColorStop(1, 'rgba(0, 0, 0, ' + this.alpha + ')');

      c.fillStyle = gradient;

      c.beginPath();
      c.arc(this.pos.x, this.pos.y, this.flick ? Math.random() * this.size / 2 + this.size / 2 : this.size, 0, Math.PI * 2, true);
      c.closePath();
      c.fill();

      c.restore();
    };

    function updateSize() {
      var newWidth = self.getWidth();
      var newHeight = self.getHeight();

      if (self.screenWidth !== newWidth) {
        self.canvas.width = self.screenWidth = newWidth;
        self.canvas.style.width = newWidth + 'px';
      }
      if (self.screenHeight !== newHeight) {
        self.canvas.height = self.screenHeight = newHeight;
        self.canvas.style.height = newHeight + 'px';
      }
    }

    function loop() {
      updateSize();

      self.context.fillStyle = 'rgba(0, 0, 0, 0.05)';
      self.context.fillRect(0, 0, self.screenWidth, self.screenHeight);

      var existingRockets = [];

      for (var i = 0; i < self.rockets.length; i++) {
        self.rockets[i].update();
        self.rockets[i].render(self.context);

        var distance = Math.sqrt(Math.pow(self.screenWidth - self.rockets[i].pos.x, 2) + Math.pow(self.screenHeight - self.rockets[i].pos.y, 2));
        var randomChance = self.rockets[i].pos.y < (self.screenHeight * 2 / 3) ? (Math.random() * 100 <= 1) : false;

        if (self.rockets[i].pos.y < self.screenHeight / 5 || self.rockets[i].vel.y >= 0 || distance < 50 || randomChance) {
          self.rockets[i].explode();
        } else {
          existingRockets.push(self.rockets[i]);
        }
      }

      self.rockets = existingRockets;

      var existingParticles = [];

      for (i = 0; i < self.particles.length; i++) {
        self.particles[i].update();

        if (self.particles[i].exists()) {
          self.particles[i].render(self.context);
          existingParticles.push(self.particles[i]);
        }
      }

      self.particles = existingParticles;

      while (self.particles.length > self.maxParticles) {
        self.particles.shift();
      }
    }

    function launchFrom(x) {
      if (self.rockets.length < 10) {
        var rocket = new Rocket(x);
        rocket.explosionColor = Math.floor(Math.random() * 360 / 10) * 10;
        rocket.vel.y = Math.random() * -3 - 4;
        rocket.vel.x = Math.random() * 6 - 3;
        rocket.size = 8;
        rocket.shrink = 0.999;
        rocket.gravity = 0.01;
        self.rockets.push(rocket);
      }
    }

    function launch() {
      launchFrom(self.screenWidth / 2);
    }

    self.launchTimer = setInterval(launch, 800);
    self.loopTimer = setInterval(loop, 1000 / 50);
  };

  Fireworks.prototype.stop = function () {
    if (this.launchTimer) {
      clearInterval(this.launchTimer);
      this.launchTimer = null;
    }
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    this.running = false;
  };

  Fireworks.prototype.destroy = function () {
    this.stop();
    if (this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
  };

  function createFireworks(element, options) {
    return new Fireworks(element, options);
  }

  return {
    Fireworks: Fireworks,
    createFireworks: createFireworks
  };
}));

(function ($, Fireworks) {
  if (!Fireworks || !Fireworks.createFireworks) {
    $.fn.fireworks = function () {
      return this;
    };
    return;
  }

  $.fn.fireworks = function (options) {
    return this.each(function () {
      var instance = Fireworks.createFireworks(this, options);
      $(this).data('fireworks', instance);
    });
  };

  $.fn.fireworksDestroy = function () {
    return this.each(function () {
      var instance = $(this).data('fireworks');
      if (instance && typeof instance.destroy === 'function') {
        instance.destroy();
      }
      $(this).removeData('fireworks');
    });
  };
}(jQuery, window.Fireworks));

$(function() {
  $("#demo-fireworks").fireworks({
    opacity: 0.85
  });
});

/* =========================================================
   Portfolio interactions
   ========================================================= */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- typing roles ---------- */
  var typedEl = document.getElementById("typedRole");
  var roles = [
    "modern WordPress websites.",
    "Elementor landing pages.",
    "responsive web designs.",
    "websites that grow businesses."
  ];
  if (typedEl) {
    if (reduceMotion) {
      typedEl.textContent = roles[0];
    } else {
      var roleIndex = 0, charIndex = 0, deleting = false;
      (function typeLoop() {
        var word = roles[roleIndex];
        charIndex += deleting ? -1 : 1;
        typedEl.textContent = word.slice(0, charIndex);
        var delay = deleting ? 34 : 68;
        if (!deleting && charIndex === word.length) { delay = 1700; deleting = true; }
        else if (deleting && charIndex === 0) {
          deleting = false;
          roleIndex = (roleIndex + 1) % roles.length;
          delay = 380;
        }
        setTimeout(typeLoop, delay);
      })();
    }
  }

  /* ---------- nav, progress, back to top ---------- */
  var nav = document.getElementById("siteNav");
  var progress = document.querySelector(".scroll-progress");
  function onScroll() {
    var y = window.scrollY || 0;
    if (nav) nav.classList.toggle("scrolled", y > 30);
    if (progress) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var navToggle = document.getElementById("navToggle");
  var navLinks = document.getElementById("navLinks");
  if (navToggle && navLinks) {
    navToggle.addEventListener("click", function () {
      var open = navLinks.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    navLinks.addEventListener("click", function (event) {
      if (event.target.closest("a")) navLinks.classList.remove("open");
    });
  }

  var backTop = document.getElementById("backTop");
  if (backTop) {
    backTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* ---------- reveal on scroll (throw-in) + counters ---------- */
  function animateCounter(el) {
    var target = parseInt(el.getAttribute("data-target"), 10) || 0;
    if (reduceMotion) { el.textContent = target; return; }
    var start = null, duration = 1500;
    function step(timestamp) {
      if (!start) start = timestamp;
      var p = Math.min((timestamp - start) / duration, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  var revealEls = document.querySelectorAll(".reveal, .skill");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry, i) {
        if (entry.isIntersecting) {
          var el = entry.target;
          setTimeout(function () { el.classList.add("in"); }, (i % 4) * 90);
          el.querySelectorAll(".counter").forEach(animateCounter);
          observer.unobserve(el);
        }
      });
    }, { threshold: 0.16, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { observer.observe(el); });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add("in");
      el.querySelectorAll(".counter").forEach(animateCounter);
    });
  }

  /* ---------- hero mouse parallax ---------- */
  var hero = document.getElementById("demo-fireworks");
  if (hero && !reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    var layers = hero.querySelectorAll("[data-depth]");
    var rafId = null;
    hero.addEventListener("mousemove", function (event) {
      var rect = hero.getBoundingClientRect();
      var x = (event.clientX - rect.left) / rect.width - 0.5;
      var y = (event.clientY - rect.top) / rect.height - 0.5;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(function () {
        layers.forEach(function (layer) {
          var depth = parseFloat(layer.getAttribute("data-depth")) || 0;
          layer.style.transform = "translate3d(" + (x * depth) + "px," + (y * depth) + "px,0)";
        });
      });
    });
    hero.addEventListener("mouseleave", function () {
      layers.forEach(function (layer) { layer.style.transform = ""; });
    });
  }

  /* ---------- 3D tilt cards ---------- */
  if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll(".tilt").forEach(function (card) {
      card.addEventListener("mousemove", function (event) {
        var rect = card.getBoundingClientRect();
        var x = (event.clientX - rect.left) / rect.width - 0.5;
        var y = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.transform =
          "perspective(900px) rotateY(" + (x * 10) + "deg) rotateX(" + (-y * 10) +
          "deg) translateY(-6px)";
      });
      card.addEventListener("mouseleave", function () { card.style.transform = ""; });
    });

    /* ---------- magnetic buttons ---------- */
    document.querySelectorAll(".magnetic").forEach(function (el) {
      el.addEventListener("mousemove", function (event) {
        var rect = el.getBoundingClientRect();
        var x = event.clientX - rect.left - rect.width / 2;
        var y = event.clientY - rect.top - rect.height / 2;
        el.style.transform = "translate(" + x * 0.22 + "px," + y * 0.28 + "px)";
      });
      el.addEventListener("mouseleave", function () { el.style.transform = ""; });
    });

    /* ---------- cursor glow ---------- */
    var glow = document.querySelector(".cursor-glow");
    if (glow) {
      window.addEventListener("mousemove", function (event) {
        glow.style.left = event.clientX + "px";
        glow.style.top = event.clientY + "px";
      }, { passive: true });
    }
  }

  /* ---------- contact form -> email ---------- */
  var form = document.getElementById("contactForm");
  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = new FormData(form);
      var subject = encodeURIComponent("New project enquiry — " + data.get("type"));
      var body = encodeURIComponent(
        "Name: " + data.get("name") + "\n" +
        "Email: " + data.get("email") + "\n" +
        "Project type: " + data.get("type") + "\n\n" +
        data.get("message")
      );
      window.location.href = "mailto:morshedmar07@gmail.com?subject=" + subject + "&body=" + body;
    });

    /* Same form, sent as a WhatsApp message instead of email */
    var whatsappBtn = document.getElementById("whatsappSend");
    if (whatsappBtn) {
      whatsappBtn.addEventListener("click", function () {
        if (!form.reportValidity()) return;
        var data = new FormData(form);
        var text = encodeURIComponent(
          "Hello Morshed, I found your portfolio.\n\n" +
          "Name: " + data.get("name") + "\n" +
          "Email: " + data.get("email") + "\n" +
          "Project type: " + data.get("type") + "\n\n" +
          data.get("message")
        );
        window.open("https://wa.me/8801540097603?text=" + text, "_blank", "noopener");
      });
    }
  }

  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();

/* Colour upgrade: card spotlight + hero sparkle trail */
(function () {
  "use strict";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!window.matchMedia("(pointer: fine)").matches) return;

  document.querySelectorAll(".service-card, .work-card").forEach(function (card) {
    card.addEventListener("mousemove", function (event) {
      var rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", ((event.clientX - rect.left) / rect.width * 100) + "%");
      card.style.setProperty("--my", ((event.clientY - rect.top) / rect.height * 100) + "%");
    });
  });

  var hero = document.getElementById("demo-fireworks");
  if (!hero) return;
  var colours = ["#22d3ee", "#a78bfa", "#f472b6", "#ff934f", "#fbbf24"];
  var lastSparkle = 0;
  hero.addEventListener("mousemove", function (event) {
    var now = Date.now();
    if (now - lastSparkle < 90) return;
    lastSparkle = now;
    var rect = hero.getBoundingClientRect();
    var sparkle = document.createElement("span");
    sparkle.className = "sparkle";
    sparkle.style.left = (event.clientX - rect.left) + "px";
    sparkle.style.top = (event.clientY - rect.top) + "px";
    sparkle.style.setProperty("--sparkle-color", colours[Math.floor(Math.random() * colours.length)]);
    hero.appendChild(sparkle);
    setTimeout(function () { sparkle.remove(); }, 950);
  });
})();
