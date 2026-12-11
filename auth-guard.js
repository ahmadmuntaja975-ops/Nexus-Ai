(async()=>{
  const client=window.nexusSupabase;
  if(!client){window.location.replace("auth.html");return;}
  const {data,error}=await client.auth.getSession();
  if(error||!data.session){window.location.replace("auth.html");return;}
  window.nexusUser=data.session.user;
  document.body.classList.remove("auth-pending");
  window.dispatchEvent(new CustomEvent("nexus-auth-ready",{detail:{user:data.session.user}}));
  client.auth.onAuthStateChange((event,session)=>{
    if(event==="SIGNED_OUT"||!session)window.location.replace("auth.html");
  });
})();
