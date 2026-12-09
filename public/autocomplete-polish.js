/* Bolds the typed letters in city suggestions and adds an x clear button.
   Works with the existing .sugg list; does not change app.js. */
(function () {
  function inputFor(sugg) {
    var box = sugg.closest(".ctl") || sugg.closest(".fld") || sugg.parentElement;
    return box ? box.querySelector("input") : null;
  }
  function polish(sugg) {
    var input = inputFor(sugg); if (!input) return;
    var q = input.value.trim();
    sugg.querySelectorAll("li[data-v]").forEach(function (li) {
      if (li.dataset.hl === q) return;
      var target = li.querySelector(".cn b") || li;
      var text = target.textContent;
      if (q && text.toLowerCase().indexOf(q.toLowerCase()) === 0) {
        var s = document.createElement("strong");
        s.textContent = text.slice(0, q.length);
        target.textContent = "";
        target.append(s, document.createTextNode(text.slice(q.length)));
      }
      li.dataset.hl = q;
    });
  }
  function watch(sugg) {
    if (sugg.dataset.watched) return; sugg.dataset.watched = "1";
    new MutationObserver(function () { polish(sugg); }).observe(sugg, { childList: true });
    polish(sugg);
  }
  function addClear(ctl) {
    var input = ctl.querySelector("input"); if (!input || ctl.querySelector(".ctl-clear")) return;
    var b = document.createElement("button");
    b.type = "button"; b.className = "ctl-clear"; b.setAttribute("aria-label", "Clear"); b.innerHTML = "&times;";
    function sync() { ctl.classList.toggle("has-value", input.value.length > 0); }
    b.addEventListener("pointerdown", function (e) {
      e.preventDefault(); input.value = ""; sync();
      input.dispatchEvent(new Event("input", { bubbles: true })); input.focus();
    });
    input.addEventListener("input", sync); input.addEventListener("change", sync);
    ctl.appendChild(b); sync();
  }
  function scan() {
    document.querySelectorAll(".sugg").forEach(watch);
    document.querySelectorAll(".ctl").forEach(addClear);
  }
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("focusin", function (e) {
    if (e.target.matches && e.target.matches(".ctl input")) {
      setTimeout(function () { e.target.scrollIntoView({ block: "center", behavior: "smooth" }); }, 250);
    }
  });
  scan();
})();
