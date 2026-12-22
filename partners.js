// "Worked with" logos — edit partners.json to add a client: {name, logo, url}
(function(){
  var box=document.getElementById('partnerlogos'); if(!box) return;
  fetch('partners.json?v='+Date.now()).then(function(r){return r.json()}).then(function(list){
    if(!list.length) return;
    list.forEach(function(p){
      var a=document.createElement(p.url?'a':'span');
      if(p.url){a.href=p.url;a.target='_blank';a.rel='noopener'}
      a.title=p.name;
      var img=new Image(); img.src=p.logo; img.alt=p.name; img.loading='lazy';
      a.appendChild(img); box.appendChild(a);
    });
    document.getElementById('partners').hidden=false;
  }).catch(function(){});
})();
