/*
  Explorhadas · comportamiento de la página
  - Sin librerías externas, sin cookies, sin enviar datos a ningún sitio.
  - Si este archivo falla, la página se sigue leyendo entera (solo se pierden adornos).
*/
(function () {
  "use strict";

  var barra = document.getElementById("barra-fija");
  var portada = document.getElementById("inicio");
  var reserva = document.getElementById("reserva");


  /* Carrusel de fotos: cinta que avanza sola y sin fin.
     Se puede arrastrar con el ratón o el dedo; un clic (o toque) sobre las fotos
     la para o la reanuda, igual que el botón de pausa. Si la persona pide menos movimiento, no avanza sola. */
  var carrusel = document.getElementById("carrusel");
  var pausa = document.querySelector(".carrusel__pausa");
  if (carrusel && window.requestAnimationFrame) {
    var originales = Array.prototype.slice.call(carrusel.children);
    originales.forEach(function (li) {
      var copia = li.cloneNode(true);
      copia.setAttribute("aria-hidden", "true");
      copia.querySelector("img").alt = "";
      carrusel.appendChild(copia);
    });
    carrusel.classList.add("carrusel--vivo");

    var quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var pausado = quieto, arrastre = null;
    var x = 0, antes = 0, VELOCIDAD = 40; /* píxeles por segundo */

    var mitad = function () { return carrusel.scrollWidth / 2; };
    var colocar = function () {
      var m = mitad();
      if (m > 0) { x = ((x % m) + m) % m; }
      carrusel.style.transform = "translate3d(" + (-x) + "px,0,0)";
    };
    var pintarPausa = function () {
      if (!pausa) return;
      pausa.textContent = pausado ? "\u25B6" : "\u275A\u275A";
      pausa.setAttribute("aria-label", pausado ? "Reanudar el carrusel" : "Pausar el carrusel");
    };
    var paso = function (t) {
      var dt = antes ? Math.min(t - antes, 100) / 1000 : 0;
      antes = t;
      if (!pausado && !arrastre) { x += VELOCIDAD * dt; colocar(); }
      requestAnimationFrame(paso);
    };

    carrusel.addEventListener("pointerdown", function (e) {
      arrastre = { inicio: e.clientX, x: x, id: e.pointerId, movido: false };
      carrusel.classList.add("arrastrando");
    });
    carrusel.addEventListener("pointermove", function (e) {
      if (!arrastre || e.pointerId !== arrastre.id) return;
      var dx = e.clientX - arrastre.inicio;
      if (Math.abs(dx) > 6) arrastre.movido = true;
      if (arrastre.movido && !carrusel.hasPointerCapture(e.pointerId)) carrusel.setPointerCapture(e.pointerId);
      x = arrastre.x - dx; colocar();
    });
    var soltar = function () { arrastre = null; carrusel.classList.remove("arrastrando"); };
    carrusel.addEventListener("pointerup", function () {
      /* Clic sin arrastrar: parar o seguir */
      if (arrastre && !arrastre.movido) { pausado = !pausado; pintarPausa(); }
      soltar();
    });
    carrusel.addEventListener("pointercancel", soltar);

    if (pausa) {
      pausa.addEventListener("click", function () { pausado = !pausado; pintarPausa(); });
      pausa.hidden = false;
    }
    pintarPausa();
    colocar();
    requestAnimationFrame(paso);
  }

  if (!("IntersectionObserver" in window)) return;

  /* Botón fijo en el móvil: aparece al dejar atrás la portada
        y se esconde cuando ya se ve la llamada final */
  if (barra && portada && reserva) {
    barra.hidden = false;
    var pasadaPortada = false;
    var veoReserva = false;
    var pintarBarra = function () {
      barra.classList.toggle("visible", pasadaPortada && !veoReserva);
    };
    new IntersectionObserver(function (e) {
      pasadaPortada = !e[0].isIntersecting;
      pintarBarra();
    }, { threshold: 0.15 }).observe(portada);
    new IntersectionObserver(function (e) {
      veoReserva = e[0].isIntersecting;
      pintarBarra();
    }).observe(reserva);
  }

  /* Portada: la foto se queda fija al fondo y se va oscureciendo al bajar. */
  if (portada && window.requestAnimationFrame) {
    var pendiente = false;
    var oscurecer = function () {
      pendiente = false;
      var avance = Math.min(Math.max(window.scrollY / portada.offsetHeight, 0), 1);
      portada.style.setProperty("--oscuro", (avance * 0.85).toFixed(3));
    };
    window.addEventListener("scroll", function () {
      if (!pendiente) { pendiente = true; window.requestAnimationFrame(oscurecer); }
    }, { passive: true });
    oscurecer();
  }
})();
