function initials(nameOrEmail){
  const value=(nameOrEmail||"NEXUS User").trim();
  const parts=value.includes("@")?[value.split("@")[0]]:value.split(/\s+/);
  return parts.slice(0,2).map(x=>x[0]).join("").toUpperCase()||"NX";
}
window.addEventListener("nexus-auth-ready",({detail})=>{
  const user=detail.user;
  const name=user.user_metadata?.full_name||user.email?.split("@")[0]||"NEXUS User";
  const email=user.email||"";
  const short=initials(name);
  ["#profileName","#settingsName"].forEach(s=>{const el=document.querySelector(s);if(el)el.textContent=name;});
  ["#profileEmail","#settingsEmail"].forEach(s=>{const el=document.querySelector(s);if(el)el.textContent=email;});
  ["#profileAvatar","#topAvatar"].forEach(s=>{const el=document.querySelector(s);if(el)el.textContent=short;});
  const welcome=document.querySelector("#welcomeName");if(welcome)welcome.textContent=name;
  document.querySelector("#logoutBtn")?.addEventListener("click",async()=>{
    const btn=document.querySelector("#logoutBtn");btn.disabled=true;
    const {error}=await window.nexusSupabase.auth.signOut();
    if(error){alert("Sign out failed: "+error.message);btn.disabled=false;}
    else window.location.replace("auth.html");
  });
});
