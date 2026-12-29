/* Triad Ops Hub lock for sub pages.
   Load it first thing in <head>:  <script src="../triad-auth.js"></script>
   A device that hasn't entered the hub passcode is sent to the hub,
   then brought straight back to this page after unlocking.
   This keeps casual visitors out; it is not real security (the code is public). */
(function(){
  var ok = false;
  try{ ok = localStorage.getItem("cwtriad_pass_ok") === "1"; }catch(e){ ok = true; }
  if(!ok){
    document.documentElement.style.visibility = "hidden";
    location.replace("https://djbrowncw.github.io/cw-ops-desk-triad/?next=" + encodeURIComponent(location.href));
  }
})();
