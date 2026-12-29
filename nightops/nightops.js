/* Shared code for the Triad Night Ops forms. */
var ENDPOINT = "https://script.google.com/macros/s/AKfycby3bAwpQBnvPWilYCO1C1Y1d1lmmYvpPzMLeKby3q3TfYooGTOLChwSm7zQ_0EWygHfiA/exec";
var POST_KEY = "triad-ops-post-2026"; // must match POST_KEY in the Apps Script

/* Passcode lock: see ../triad-auth.js (loaded in each page head). */

function $(id){ return document.getElementById(id); }
function val(id){ var el = $(id); return el ? String(el.value || "").trim() : ""; }
function ticked(name){
  return Array.prototype.slice.call(document.querySelectorAll('input[name="' + name + '"]:checked'))
    .map(function(c){ return c.value; }).join(", ");
}
function pad(n){ return (n < 10 ? "0" : "") + n; }

var NightOps = { photos: [] };

NightOps.init = function(cfg){
  var now = new Date();
  document.querySelectorAll("[data-today]").forEach(function(el){
    el.value = now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
  });
  document.querySelectorAll("[data-now]").forEach(function(el){
    el.value = pad(now.getHours()) + ":" + pad(now.getMinutes());
  });
  try{ var who = localStorage.getItem("cwtriad_night_name"); if(who && cfg.nameField && !val(cfg.nameField)) $(cfg.nameField).value = who; }catch(e){}

  /* 1-10 score buttons */
  document.querySelectorAll(".score").forEach(function(box){
    var hidden = $(box.getAttribute("data-for"));
    for(var i = 1; i <= 10; i++){
      var b = document.createElement("button"); b.type = "button"; b.textContent = i;
      b.onclick = function(){
        box.querySelectorAll("button").forEach(function(x){ x.classList.remove("on"); });
        this.classList.add("on"); hidden.value = this.textContent; box.classList.remove("bad");
        if(cfg.onScore) cfg.onScore(+this.textContent);
      };
      box.appendChild(b);
    }
  });

  /* photos: shrink on the phone before upload */
  var pin = $("photoIn");
  if(pin) pin.addEventListener("change", function(){
    var files = Array.prototype.slice.call(pin.files || []);
    pin.value = "";
    files.forEach(function(f){
      if(NightOps.photos.length >= 4 || !/^image\//.test(f.type)) return;
      var img = new Image(), url = URL.createObjectURL(f);
      img.onload = function(){
        var max = 1600, w = img.width, h = img.height, s = Math.min(1, max / Math.max(w, h));
        var c = document.createElement("canvas"); c.width = Math.round(w * s); c.height = Math.round(h * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        if(NightOps.photos.length >= 4) return;
        NightOps.photos.push({ name: "photo-" + (NightOps.photos.length + 1) + ".jpg", type: "image/jpeg",
          data: c.toDataURL("image/jpeg", 0.8).split(",")[1] });
        drawThumbs();
      };
      img.src = url;
    });
  });
  function drawThumbs(){
    var t = $("thumbs"); if(!t) return;
    t.innerHTML = "";
    NightOps.photos.forEach(function(p, i){
      var d = document.createElement("div");
      d.innerHTML = '<img alt="Photo ' + (i + 1) + '" src="data:image/jpeg;base64,' + p.data + '"><button type="button" aria-label="Remove photo">&times;</button>';
      d.querySelector("button").onclick = function(){ NightOps.photos.splice(i, 1); drawThumbs(); };
      t.appendChild(d);
    });
    var c = $("photoCount"); if(c) c.textContent = NightOps.photos.length + " of 4";
  }

  document.addEventListener("input", function(e){ if(e.target.classList) e.target.classList.remove("bad"); });
  document.addEventListener("change", function(e){ if(e.target.classList) e.target.classList.remove("bad"); });

  $("f").addEventListener("submit", function(e){
    e.preventDefault();
    var msg = $("msg"); msg.className = "msg err"; msg.textContent = "";
    var bad = [];
    (cfg.required || []).forEach(function(id){
      var el = $(id);
      if(!val(id)){
        var box = document.querySelector('.score[data-for="' + id + '"]');
        if(box){ box.classList.add("bad"); bad.push(box); } else { el.classList.add("bad"); bad.push(el); }
      }
    });
    if(cfg.validate) bad = bad.concat(cfg.validate() || []);
    if(bad.length){ msg.textContent = "Please fill in the highlighted fields."; bad[0].scrollIntoView({behavior:"smooth", block:"center"}); return; }

    var payload = cfg.build();
    payload.formType = cfg.formType; payload.key = POST_KEY; payload.photos = NightOps.photos;
    try{ if(cfg.nameField) localStorage.setItem("cwtriad_night_name", val(cfg.nameField)); }catch(err){}

    var btn = $("sendbtn"), label = btn.textContent; btn.disabled = true; btn.textContent = "Sending...";
    fetch(ENDPOINT, {method:"POST", body:JSON.stringify(payload), headers:{"Content-Type":"text/plain;charset=utf-8"}})
      .then(function(r){ return r.json(); })
      .then(function(res){
        if(!res || !res.ok) throw new Error(res && res.error ? res.error : "Something went wrong");
        $("okText").textContent = cfg.okText(payload);
        $("f").classList.add("hidden"); $("okview").classList.remove("hidden");
        window.scrollTo(0, 0);
      })
      .catch(function(err){ msg.textContent = "Not sent: " + err.message + ". Try again, or text the details to the ops line."; })
      .then(function(){ btn.disabled = false; btn.textContent = label; });
  });
  var again = $("again"); if(again) again.onclick = function(){ location.reload(); };
};
