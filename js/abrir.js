/*
  Explorhadas · apertura de la versión privada
  El texto y las fotos de la página están cifrados (AES-GCM, clave derivada con PBKDF2).
  La clave viaja en el enlace, detrás de la almohadilla (#): esa parte nunca se envía al servidor.
  Sin la clave, en GitHub solo hay archivos ilegibles.
*/
(function () {
  "use strict";

  var sutil = window.crypto && window.crypto.subtle;
  var caja = document.getElementById("acceso");
  var form = document.getElementById("acceso-form");
  var campo = document.getElementById("acceso-clave");
  var error = document.getElementById("acceso-error");

  function mostrarFormulario(mensaje) {
    caja.hidden = false;
    error.textContent = mensaje || "";
    campo.focus();
  }

  function bajar(ruta) {
    return fetch(ruta, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("No se pudo cargar " + ruta);
      return r.arrayBuffer();
    });
  }

  function descifrar(clave, datos) {
    var iv = new Uint8Array(datos, 0, 12);
    return sutil.decrypt({ name: "AES-GCM", iv: iv }, clave, new Uint8Array(datos, 12));
  }

  function derivar(texto, info) {
    var sal = Uint8Array.from(atob(info.sal), function (c) { return c.charCodeAt(0); });
    return sutil.importKey("raw", new TextEncoder().encode(texto), "PBKDF2", false, ["deriveKey"])
      .then(function (base) {
        return sutil.deriveKey(
          { name: "PBKDF2", salt: sal, iterations: info.iteraciones, hash: "SHA-256" },
          base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
      });
  }

  // Pone la foto en todas las copias que haya (el carrusel duplica sus fotos)
  var listas = {};
  function colocar(nombre) {
    var imgs = document.querySelectorAll('img[data-c="' + nombre + '"]');
    for (var j = 0; j < imgs.length; j++) {
      imgs[j].src = listas[nombre];
      imgs[j].removeAttribute("data-c");
    }
  }

  function cargarFotos(clave) {
    var nombres = [];
    Array.prototype.forEach.call(document.querySelectorAll("img[data-c]"), function (img) {
      var n = img.getAttribute("data-c");
      if (nombres.indexOf(n) < 0) nombres.push(n);
    });
    var i = 0;
    function siguiente() {
      var nombre = nombres[i++];
      if (!nombre) return Promise.resolve();
      return bajar("c/" + nombre + ".bin")
        .then(function (d) { return descifrar(clave, d); })
        .then(function (plano) {
          listas[nombre] = URL.createObjectURL(new Blob([plano], { type: "image/jpeg" }));
          colocar(nombre);
        })
        .catch(function () {})
        .then(siguiente);
    }
    // Varias a la vez, en el orden en que aparecen en la página
    var hilos = [];
    for (var n = 0; n < 6; n++) hilos.push(siguiente());
    return Promise.all(hilos).then(function () {
      Object.keys(listas).forEach(colocar);
    });
  }

  function abrir(texto) {
    var clave;
    return bajar("c/clave.json")
      .then(function (d) { return JSON.parse(new TextDecoder().decode(d)); })
      .then(function (info) { return derivar(texto, info); })
      .then(function (k) { clave = k; return bajar("c/pagina.bin"); })
      .then(function (d) { return descifrar(clave, d); })
      .then(function (plano) {
        try { sessionStorage.setItem("explorhadas-clave", texto); } catch (e) {}
        var doc = new DOMParser().parseFromString(new TextDecoder().decode(plano), "text/html");
        document.title = doc.title;
        document.body.replaceWith(document.importNode(doc.body, true));
        cargarFotos(clave);
        var s = document.createElement("script");
        s.src = "js/web.js?v=3";
        document.body.appendChild(s);
      });
  }

  if (!sutil || !window.fetch || !window.TextDecoder) {
    mostrarFormulario("Este navegador es demasiado antiguo para abrir la página.");
    return;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    error.textContent = "Abriendo…";
    abrir(campo.value.trim()).catch(function () {
      mostrarFormulario("Esa contraseña no es correcta.");
    });
  });

  var guardada = "";
  try { guardada = sessionStorage.getItem("explorhadas-clave") || ""; } catch (e) {}
  var enEnlace = decodeURIComponent(location.hash.slice(1));
  var candidatas = [enEnlace, guardada].filter(function (c, i, t) { return c && t.indexOf(c) === i; });
  (function probar(i) {
    if (i >= candidatas.length) { mostrarFormulario(i ? "El enlace no tiene la clave correcta." : ""); return; }
    abrir(candidatas[i]).catch(function () { probar(i + 1); });
  })(0);
})();
