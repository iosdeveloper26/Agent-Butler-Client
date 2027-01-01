(function () {
  var name = typeof PRODUCT_NAME === "string" ? PRODUCT_NAME : "Modequay";

  document.querySelectorAll("[data-product-name]").forEach(function (el) {
    el.textContent = name;
  });
  document.title = name;
  var desc = document.querySelector('meta[name="description"]');
  if (desc) {
    desc.setAttribute(
      "content",
      name + " 把常见 coding agent 与 harness 能力有序整合，为开发者提供完整、极简的 coding 服务。"
    );
  }

  var nav = document.querySelector(".nav");
  var toggle = document.querySelector(".nav-toggle");
  if (nav && toggle) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.querySelectorAll(".nav-links a").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  var canvas = document.getElementById("agent-field");
  if (!canvas) return;

  var ctx = canvas.getContext("2d");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var nodes = [];
  var packets = [];
  var width = 0;
  var height = 0;
  var dpr = 1;
  var running = true;
  var last = 0;
  var time = 0;

  function nodeCount() {
    return window.innerWidth < 760 ? 16 : 28;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
    draw(0);
  }

  function seed() {
    var count = nodeCount();
    nodes = [];
    packets = [];
    for (var i = 0; i < count; i++) {
      nodes.push({
        x: (0.08 + Math.random() * 0.84) * width,
        y: (0.08 + Math.random() * 0.84) * height,
        vx: (Math.random() - 0.5) * 0.18,
        vy: (Math.random() - 0.5) * 0.18,
        r: i % 5 === 0 ? 2.4 : 1.5,
        hub: i % 5 === 0
      });
    }
    for (var p = 0; p < Math.round(count * 0.7); p++) {
      packets.push(makePacket());
    }
  }

  function neighbors(index) {
    var origin = nodes[index];
    var list = [];
    for (var i = 0; i < nodes.length; i++) {
      if (i === index) continue;
      var dx = nodes[i].x - origin.x;
      var dy = nodes[i].y - origin.y;
      var dist = Math.hypot(dx, dy);
      if (dist < 210) list.push({ i: i, dist: dist });
    }
    list.sort(function (a, b) { return a.dist - b.dist; });
    return list.slice(0, 3);
  }

  function makePacket() {
    var from = Math.floor(Math.random() * nodes.length);
    var near = neighbors(from);
    var to = near.length ? near[Math.floor(Math.random() * near.length)].i : (from + 1) % nodes.length;
    return {
      from: from,
      to: to,
      t: Math.random(),
      speed: 0.12 + Math.random() * 0.18
    };
  }

  function step(dt) {
    nodes.forEach(function (node) {
      node.x += node.vx * dt * 60;
      node.y += node.vy * dt * 60;
      if (node.x < 20 || node.x > width - 20) node.vx *= -1;
      if (node.y < 20 || node.y > height - 20) node.vy *= -1;
    });
    packets.forEach(function (packet, index) {
      packet.t += packet.speed * dt;
      if (packet.t >= 1) packets[index] = makePacket();
    });
  }

  function drawGrid() {
    var gap = 42;
    ctx.strokeStyle = "rgba(138, 160, 168, 0.06)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var x = 0; x <= width; x += gap) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (var y = 0; y <= height; y += gap) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    drawGrid();

    for (var i = 0; i < nodes.length; i++) {
      var near = neighbors(i);
      for (var n = 0; n < near.length; n++) {
        if (near[n].i < i) continue;
        var a = nodes[i];
        var b = nodes[near[n].i];
        var alpha = Math.max(0.04, 0.22 - near[n].dist / 1100);
        ctx.strokeStyle = "rgba(111, 191, 176," + alpha + ")";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    if (!reduce) {
      packets.forEach(function (packet) {
        var a = nodes[packet.from];
        var b = nodes[packet.to];
        if (!a || !b) return;
        var x = a.x + (b.x - a.x) * packet.t;
        var y = a.y + (b.y - a.y) * packet.t;
        ctx.fillStyle = "rgba(201, 161, 91, 0.9)";
        ctx.beginPath();
        ctx.arc(x, y, 1.7, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    nodes.forEach(function (node) {
      ctx.fillStyle = node.hub ? "rgba(201, 161, 91, 0.9)" : "rgba(232, 238, 240, 0.55)";
      ctx.beginPath();
      ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function loop(now) {
    if (!running) return;
    if (!last) last = now;
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    if (!reduce) step(dt);
    draw();
    window.requestAnimationFrame(loop);
  }

  resize();
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      running = false;
      last = 0;
    } else if (!running) {
      running = true;
      window.requestAnimationFrame(loop);
    }
  });

  if (reduce) {
    draw();
  } else {
    window.requestAnimationFrame(loop);
  }
})();
