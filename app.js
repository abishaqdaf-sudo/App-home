import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, updateProfile, sendEmailVerification, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { firebaseConfig, SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const $ = (s) => document.querySelector(s);
const firebaseApp = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const firebaseAuth = getAuth(firebaseApp);
let firebaseUser = null;
// Supabase memakai Firebase ID token sebagai Third-Party Auth JWT.
// Aktifkan integrasi Firebase di Supabase Dashboard sebelum deploy.
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  accessToken: async () => firebaseUser ? await firebaseUser.getIdToken() : null
});
let currentUser = null, currentProfile = null, signUpMode = false, activeCommentPost = null;
let notificationChannel = null, messageChannel = null, activeChatUser = null;
let presenceChannel = null, typingChannel = null, typingStopTimer = null, remoteTypingTimer = null;
let onlineUserIds = new Set(), typingSubscribed = false, typingSignalActive = false;
let activeStoryItems = [], activeStoryIndex = 0, storyViewerTimer = null, activeHighlightMode = false;
let liveLocalStream=null, liveChannel=null, liveStreamId=null, liveHost=false, livePeers=new Map(), liveViewerPc=null, liveCommentChannel=null, liveCommentStreamId=null, liveViewerId=null;
let liveCoHostPeers=new Map(), liveCoHostPc=null, liveCoHostStream=null, liveCoHostId=null;

function toast(message){const el=$("#toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600)}
function safeText(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function initials(name="D"){return name.trim().slice(0,1).toUpperCase()||"D"}
function avatarHTML(profile){return profile?.avatar_url?`<div class="avatar"><img src="${safeText(profile.avatar_url)}" alt=""></div>`:`<div class="avatar">${safeText(initials(profile?.display_name))}</div>`}
function closeMobileMenu(){document.body.classList.remove("menu-open");$("#mobile-menu-toggle")?.setAttribute("aria-expanded","false")}
function openMobileMenu(){if(!currentUser)return;document.body.classList.add("menu-open");$("#mobile-menu-toggle")?.setAttribute("aria-expanded","true")}
function showAuth(){closeMobileMenu();document.body.classList.remove("is-authenticated");$("#auth-view").classList.remove("hidden");$("#app-view").classList.add("hidden")}
function showApp(){document.body.classList.add("is-authenticated");$("#auth-view").classList.add("hidden");$("#app-view").classList.remove("hidden")}
async function loadProfile(){
  const {data,error}=await supabase.from("profiles").select("*").eq("id",currentUser.id).maybeSingle();
  if(error) throw error;
  currentProfile=data;
  if(!data){const name=currentUser.displayName||currentUser.email.split("@")[0];const res=await supabase.from("profiles").upsert({id:currentUser.id,display_name:name}).select().single();if(res.error)throw res.error;currentProfile=res.data}
  $("#mini-name").textContent=currentProfile.display_name||"Pengguna";$("#mini-email").textContent=currentUser.email;$("#mini-avatar").innerHTML=currentProfile.avatar_url?`<img src="${safeText(currentProfile.avatar_url)}" alt="Foto profil">`:safeText(initials(currentProfile.display_name));
}
async function refresh(){
  if(!currentUser)return;
  await Promise.all([loadFeed(),loadSuggestions(),loadStories()]);
}
async function loadStories(){
  const host=$("#stories-list");
  if(!host||!currentUser)return;
  host.innerHTML='<span class="muted tiny">Memuat Stories...</span>';
  const {data:stories,error}=await supabase.from("stories")
    .select("id,user_id,media_url,media_type,caption,created_at,expires_at")
    .gt("expires_at",new Date().toISOString()).order("created_at",{ascending:true}).limit(120);
  if(error){
    console.error("Dehagram loadStories:",error);
    host.innerHTML='<span class="muted tiny">Stories belum siap. Jalankan SQL stories_migration.sql di Supabase.</span>';
    return;
  }
  const userIds=[...new Set((stories||[]).map(x=>x.user_id))];
  let profiles=[];
  if(userIds.length){
    const result=await supabase.from("profiles").select("id,display_name,avatar_url").in("id",userIds);
    if(result.error){host.innerHTML=`<span class="muted tiny">Gagal memuat profil Story: ${safeText(result.error.message)}</span>`;return;}
    profiles=result.data||[];
  }
  const profileMap=new Map(profiles.map(x=>[x.id,x]));
  const groups=new Map();
  (stories||[]).forEach(story=>{
    if(!groups.has(story.user_id))groups.set(story.user_id,[]);
    groups.get(story.user_id).push(story);
  });
  const own=(groups.get(currentUser.id)||[]);
  groups.delete(currentUser.id);
  const ordered=[...(own.length?[[currentUser.id,own]]:[]),...groups.entries()];
  const ownTile=own.length
    ?`<div class="story-own-wrap"><button type="button" class="story-tile" data-story-user="${safeText(currentUser.id)}"><span class="story-ring">${avatarHTML(currentProfile)}</span><span>Cerita Anda</span></button><button type="button" class="story-add-mini" data-add-story aria-label="Tambah Story">＋</button></div>`
    :`<button type="button" class="story-tile story-add-tile" data-add-story><span class="story-ring story-add-ring">${avatarHTML(currentProfile)}<i>＋</i></span><span>Tambah Story</span></button>`;
  const tiles=ordered.filter(([id])=>id!==currentUser.id).map(([id,items])=>{
    const profile=profileMap.get(id)||{};
    return `<button type="button" class="story-tile" data-story-user="${safeText(id)}"><span class="story-ring">${avatarHTML(profile)}</span><span>${safeText(profile.display_name||"Anggota")}</span></button>`;
  }).join("");
  host.innerHTML=ownTile+tiles||'<span class="muted tiny">Belum ada Story. Jadilah yang pertama berbagi.</span>';
  await loadHighlights();
}


async function loadHighlights(){
  const host=$("#stories-list"); if(!host||!currentUser)return;
  const {data,error}=await supabase.from("story_highlights").select("id,title,cover_url,created_at").eq("user_id",currentUser.id).order("created_at",{ascending:true});
  if(error){console.warn("Highlight belum dapat dimuat:",error.message);return;}
  if(!data?.length)return;
  const shelf=document.createElement("div");shelf.className="highlight-shelf";
  shelf.innerHTML=`<div class="highlight-shelf-title">Highlight Anda</div><div class="highlight-shelf-items">${data.map(x=>`<button type="button" class="highlight-tile" data-open-highlight="${safeText(x.id)}"><span class="highlight-cover">${x.cover_url?`<img src="${safeText(x.cover_url)}" alt="">`:"✦"}</span><span>${safeText(x.title)}</span><small class="highlight-edit" data-highlight-delete="${safeText(x.id)}">Hapus</small></button>`).join("")}</div>`;
  host.appendChild(shelf);
}
async function openHighlight(id){
  const {data,error}=await supabase.from("story_highlight_items").select("id,highlight_id,user_id,media_url,media_type,caption,created_at").eq("highlight_id",id).order("created_at",{ascending:true});
  if(error){toast("Gagal membuka Highlight: "+error.message);return;}
  if(!data?.length){toast("Highlight belum memiliki cerita.");return;}
  activeHighlightMode=true;activeStoryItems=data;activeStoryIndex=0;
  if(!$("#story-view-dialog").open)$("#story-view-dialog").showModal();
  await renderActiveStory();
}
async function saveStoryToHighlight(){
  const story=activeStoryItems[activeStoryIndex];if(!story||story.user_id!==currentUser.id)return;
  $("#highlight-message").textContent="";
  $("#highlight-form").onsubmit=async e=>{
    e.preventDefault();const title=$("#highlight-title").value.trim(),cover=$("#highlight-cover").value.trim();if(!title)return;
    $("#highlight-message").textContent="Menyimpan...";
    const {data:existing,error:findError}=await supabase.from("story_highlights").select("id").eq("user_id",currentUser.id).eq("title",title).maybeSingle();
    if(findError){$("#highlight-message").textContent="Gagal memeriksa Highlight: "+findError.message;return;}
    let highlightId=existing?.id;
    if(!highlightId){
      const {data:newHighlight,error:createError}=await supabase.from("story_highlights").insert({user_id:currentUser.id,title,cover_url:cover||null}).select("id").single();
      if(createError){$("#highlight-message").textContent="Gagal membuat Highlight: "+createError.message;return;}highlightId=newHighlight.id;
    }else if(cover){
      const {error:updateError}=await supabase.from("story_highlights").update({cover_url:cover}).eq("id",highlightId).eq("user_id",currentUser.id);
      if(updateError){$("#highlight-message").textContent="Gagal memperbarui sampul: "+updateError.message;return;}
    }
    const {error:saveError}=await supabase.from("story_highlight_items").upsert({highlight_id:highlightId,user_id:currentUser.id,source_story_id:story.id,media_url:story.media_url,media_type:story.media_type,caption:story.caption,created_at:story.created_at},{onConflict:"highlight_id,source_story_id"});
    if(saveError){$("#highlight-message").textContent="Gagal menyimpan: "+saveError.message;return;}
    $("#highlight-dialog").close();$("#highlight-form").reset();toast("Story berhasil disimpan ke Highlight.");await loadStories();
  };
  $("#highlight-dialog").showModal();
}
async function deleteHighlight(id){
  if(!confirm("Hapus Highlight ini beserta cerita yang tersimpan di dalamnya?"))return;
  const {error}=await supabase.from("story_highlights").delete().eq("id",id).eq("user_id",currentUser.id);
  if(error){toast("Gagal menghapus Highlight: "+error.message);return;}toast("Highlight dihapus.");await loadStories();
}

function stopStoryViewerTimer(){if(storyViewerTimer){clearTimeout(storyViewerTimer);storyViewerTimer=null;}}
function closeStoryViewer(){stopStoryViewerTimer();const dialog=$("#story-view-dialog");if(dialog?.open)dialog.close();activeStoryItems=[];activeStoryIndex=0;activeHighlightMode=false;}
async function openStoryUser(userId){
  const {data:items,error}=await supabase.from("stories").select("id,user_id,media_url,media_type,caption,created_at,expires_at")
    .eq("user_id",userId).gt("expires_at",new Date().toISOString()).order("created_at",{ascending:true});
  if(error){toast("Gagal membuka Story: "+error.message);return;}
  if(!items?.length){toast("Story sudah berakhir.");await loadStories();return;}
  activeHighlightMode=false;activeStoryItems=items;activeStoryIndex=0;
  if(!$("#story-view-dialog").open)$("#story-view-dialog").showModal();
  await renderActiveStory();
}
async function renderActiveStory(){
  stopStoryViewerTimer();
  const story=activeStoryItems[activeStoryIndex];
  if(!story){closeStoryViewer();await loadStories();return;}
  const isOwner=story.user_id===currentUser.id;
  $("#story-save-highlight").classList.toggle("hidden",!isOwner||activeHighlightMode);
  const {data:owner}=await supabase.from("profiles").select("id,display_name,avatar_url").eq("id",story.user_id).maybeSingle();
  $("#story-view-owner").innerHTML=`${avatarHTML(owner||{})}<div><strong>${safeText(owner?.display_name||"Anggota Dehagram")}</strong><small>${new Date(story.created_at).toLocaleString("id-ID")}</small></div>`;
  $("#story-view-progress").innerHTML=activeStoryItems.map((_,i)=>`<span class="story-progress-segment"><i class="${i<activeStoryIndex?'done':i===activeStoryIndex?'current':''}"></i></span>`).join("");
  $("#story-view-media").innerHTML=story.media_type==="video"
    ?`<video src="${safeText(story.media_url)}" controls autoplay playsinline class="story-view-video"></video>`
    :`<img src="${safeText(story.media_url)}" alt="Story" class="story-view-image">`;
  $("#story-view-caption").textContent=story.caption||"";
  $("#story-delete").classList.toggle("hidden",!isOwner||activeHighlightMode);
  $("#story-view-prev").disabled=activeStoryIndex===0;
  $("#story-view-next").textContent=activeStoryIndex===activeStoryItems.length-1?"×":"›";
  if(!isOwner&&!activeHighlightMode){
    const {error:viewError}=await supabase.from("story_views").upsert({story_id:story.id,viewer_id:currentUser.id,viewed_at:new Date().toISOString()},{onConflict:"story_id,viewer_id"});
    if(viewError)console.warn("Story view not recorded:",viewError.message);
  }
  if(isOwner&&!activeHighlightMode){
    const {data:views,error}=await supabase.from("story_views").select("viewer_id,viewed_at").eq("story_id",story.id).order("viewed_at",{ascending:false});
    if(error){$("#story-view-count").textContent="Daftar penonton belum dapat dimuat.";$("#story-viewers").innerHTML="";}
    else{
      const ids=[...new Set((views||[]).map(v=>v.viewer_id))];
      let names=[];
      if(ids.length){const result=await supabase.from("profiles").select("id,display_name").in("id",ids);if(!result.error)names=result.data||[];}
      const nameMap=new Map(names.map(p=>[p.id,p.display_name||"Anggota"]));
      $("#story-view-count").textContent=`Dilihat ${ids.length} orang`;
      $("#story-viewers").innerHTML=ids.length?`<span>${ids.map(id=>safeText(nameMap.get(id)||"Anggota")).join(" · ")}</span>`:'<span>Belum ada yang melihat.</span>';
    }
  }else if(activeHighlightMode){$("#story-view-count").textContent="Highlight tersimpan";$("#story-viewers").innerHTML="";}else{$("#story-view-count").textContent="Story teman";$("#story-viewers").innerHTML="";}
  if(activeHighlightMode){$("#story-interactions").innerHTML="";}else await renderStoryInteractions(story,isOwner);
  const video=$("#story-view-media video");
  if(video){video.onended=()=>nextStory();}
  else storyViewerTimer=setTimeout(()=>nextStory(),7000);
}
async function renderStoryInteractions(story,isOwner){
  const panel=$("#story-interactions");
  if(!panel)return;
  if(isOwner){
    const [{data:reactions,error:reactionError},{data:replies,error:replyError}]=await Promise.all([
      supabase.from("story_reactions").select("user_id,reaction").eq("story_id",story.id),
      supabase.from("story_replies").select("id,sender_id,body,created_at").eq("story_id",story.id).order("created_at",{ascending:false}).limit(8)
    ]);
    if(reactionError||replyError){panel.innerHTML='<small>Interaksi Story belum dapat dimuat.</small>';return;}
    const ids=[...new Set([...(reactions||[]).map(x=>x.user_id),...(replies||[]).map(x=>x.sender_id)])];
    let profiles=[];if(ids.length){const r=await supabase.from("profiles").select("id,display_name").in("id",ids);if(!r.error)profiles=r.data||[];}
    const names=new Map(profiles.map(x=>[x.id,x.display_name||"Anggota"]));
    const counts={};(reactions||[]).forEach(x=>counts[x.reaction]=(counts[x.reaction]||0)+1);
    const summary=Object.entries(counts).map(([emoji,count])=>`${emoji} ${count}`).join(" · ")||"Belum ada reaksi";
    panel.innerHTML=`<div class="story-interaction-summary">${safeText(summary)}</div><div class="story-reply-list">${(replies||[]).map(x=>`<div><strong>${safeText(names.get(x.sender_id)||"Anggota")}</strong> ${safeText(x.body)}</div>`).join("")||'<small>Belum ada balasan.</small>'}</div>`;
  }else{
    const {data:mine,error}=await supabase.from("story_reactions").select("reaction").eq("story_id",story.id).eq("user_id",currentUser.id).maybeSingle();
    if(error){panel.innerHTML='<small>Reaksi Story belum tersedia.</small>';return;}
    const selected=mine?.reaction||"";
    panel.innerHTML=`<div class="story-reaction-row">${["❤️","👍","😂","😮","👏"].map(emoji=>`<button type="button" class="story-reaction ${selected===emoji?'selected':''}" data-story-reaction="${emoji}" aria-label="Reaksi ${emoji}">${emoji}</button>`).join("")}</div><form id="story-reply-form" class="story-reply-form"><input id="story-reply-input" maxlength="1000" placeholder="Balas Story..." required><button type="submit" aria-label="Kirim balasan">Kirim</button></form><small id="story-reply-status" class="story-reply-status"></small>`;
    $("#story-reply-form").onsubmit=async e=>{
      e.preventDefault();const input=$("#story-reply-input");const body=input.value.trim();if(!body)return;
      const send=$("#story-reply-status");send.textContent="Mengirim...";
      const {error:sendError}=await supabase.from("story_replies").insert({story_id:story.id,sender_id:currentUser.id,body});
      if(sendError){send.textContent="Gagal mengirim: "+sendError.message;return;}
      input.value="";send.textContent="Balasan terkirim.";
    };
  }
}
async function setStoryReaction(story,emoji){
  const {data:existing,error:readError}=await supabase.from("story_reactions").select("reaction").eq("story_id",story.id).eq("user_id",currentUser.id).maybeSingle();
  if(readError){toast("Reaksi belum tersedia: "+readError.message);return;}
  let result;
  if(existing?.reaction===emoji)result=await supabase.from("story_reactions").delete().eq("story_id",story.id).eq("user_id",currentUser.id);
  else result=await supabase.from("story_reactions").upsert({story_id:story.id,user_id:currentUser.id,reaction:emoji},{onConflict:"story_id,user_id"});
  if(result.error){toast("Gagal menyimpan reaksi: "+result.error.message);return;}
  await renderStoryInteractions(story,false);
}
async function nextStory(){stopStoryViewerTimer();if(activeStoryIndex<activeStoryItems.length-1){activeStoryIndex++;await renderActiveStory();}else{closeStoryViewer();await loadStories();}}
async function previousStory(){if(activeStoryIndex>0){activeStoryIndex--;await renderActiveStory();}}
function openCreateStory(){if(!currentUser){toast("Silakan masuk terlebih dahulu.");return;}$("#story-message").textContent="";$("#story-create-dialog").showModal();}


function myId(){return currentProfile?.id||currentUser?.id||currentUser?.uid||null}
let activeEditPost=null;
function openEditPost(btn){
  activeEditPost=btn.dataset.postEdit;
  $("#edit-post-caption").value=btn.dataset.caption||"";
  $("#edit-post-visibility").value=btn.dataset.visibility||"public";
  $("#edit-post-message").textContent="";
  $("#edit-post-dialog").showModal();
}
function ownerActionsHTML(p){
  if(String(p.user_id)!==String(myId()))return "";
  return `<div class="post-owner-actions"><button type="button" class="text-btn" data-post-edit="${p.id}" data-caption="${safeText(p.caption||"")}" data-visibility="${safeText(p.visibility||"public")}">Edit</button><button type="button" class="text-btn danger-text" data-post-delete="${p.id}" data-media="${safeText(p.media_url)}">Hapus</button></div>`;
}
// Daftar semua postingan milik sendiri (termasuk yang privat) di halaman Profil.
function ownPostHTML(p){
  const media=p.media_type==="video"?`<video class="post-video" src="${safeText(p.media_url)}" controls playsinline></video>`:`<img class="post-media" src="${safeText(p.media_url)}" alt="Postingan">`;
  const label={public:"Publik",followers:"Pengikut",private:"Hanya saya"}[p.visibility]||"Publik";
  return `<article class="post-card" data-post="${p.id}"><div class="post-head">${avatarHTML(currentProfile)}<div><strong>${safeText(currentProfile.display_name)}</strong><div class="muted">${new Date(p.created_at).toLocaleString("id-ID")} · ${label}${p.edited_at?" · diedit":""}</div></div>${ownerActionsHTML(p)}</div>${media}<div class="post-caption">${safeText(p.caption||"")}</div></article>`;
}
// Muat ulang halaman yang sedang dibuka, supaya pengguna tidak terlempar ke feed Beranda.
async function refreshPostViews(){
  const view=document.querySelector("[data-view].active")?.dataset.view;
  if(view==="profile")await setView("profile");else await loadFeed();
}
async function saveEditPost(e){
  e.preventDefault();if(!activeEditPost)return;
  const caption=$("#edit-post-caption").value.trim(),visibility=$("#edit-post-visibility").value;
  const message=$("#edit-post-message"),button=$("#edit-post-form button[type=submit]");
  message.textContent="Menyimpan...";button.disabled=true;
  try{
    // select() wajib: jika RLS menolak, Supabase tidak memberi error, hanya 0 baris.
    const {data,error}=await supabase.from("posts").update({caption,visibility,edited_at:new Date().toISOString()}).eq("id",activeEditPost).eq("user_id",myId()).select("id");
    if(error){message.textContent="Gagal menyimpan: "+error.message;return;}
    if(!data?.length){message.textContent="Perubahan tidak tersimpan. Postingan tidak ditemukan atau Anda tidak punya izin.";return;}
    $("#edit-post-dialog").close();activeEditPost=null;toast("Postingan diperbarui.");await refreshPostViews();
  }finally{button.disabled=false;}
}
async function deletePost(id,mediaUrl){
  if(!confirm("Hapus postingan ini? Tindakan ini tidak bisa dibatalkan."))return;
  const {error}=await supabase.from("posts").delete().eq("id",id).eq("user_id",myId());
  if(error){toast("Gagal menghapus: "+error.message);return;}
  const marker="/post-media/",idx=(mediaUrl||"").indexOf(marker);
  if(idx>-1){const path=decodeURIComponent(mediaUrl.slice(idx+marker.length).split("?")[0]);
    const rm=await supabase.storage.from("post-media").remove([path]);
    if(rm.error)console.warn("File media tidak terhapus:",rm.error.message);}
  toast("Postingan dihapus.");await refreshPostViews();
}
async function loadFeed(){
  const feed=$("#feed");
  feed.innerHTML='<div class="empty-state">Memuat postingan...</div>';
  try {
    // Ambil posts secara terpisah agar tidak bergantung pada relasi JOIN PostgREST.
    const {data:posts,error}=await supabase.from("posts")
      .select("id,user_id,media_url,media_type,caption,created_at,visibility,edited_at")
      .eq("visibility","public").order("created_at",{ascending:false}).limit(40);
    if(error) throw error;
    if(!posts?.length){feed.innerHTML='<div class="empty-state">Belum ada postingan publik. Posting yang berhasil diterbitkan akan tampil di sini.</div>';return;}

    const userIds=[...new Set(posts.map(p=>p.user_id).filter(Boolean))];
    const [{data:profiles,error:profileError},{data:likes,error:likesError},{data:mine,error:mineError},{data:comments,error:commentsError}]=await Promise.all([
      supabase.from("profiles").select("id,display_name,avatar_url").in("id",userIds),
      supabase.from("likes").select("post_id").in("post_id",posts.map(p=>p.id)),
      supabase.from("likes").select("post_id").eq("user_id",currentUser.id).in("post_id",posts.map(p=>p.id)),
      supabase.from("comments").select("id,post_id,user_id,body,created_at").in("post_id",posts.map(p=>p.id)).order("created_at",{ascending:true})
    ]);
    if(profileError) throw new Error("Gagal membaca profil penulis: "+profileError.message);
    if(likesError) console.warn("Feed: likes tidak dapat dimuat",likesError.message);
    if(mineError) console.warn("Feed: status suka tidak dapat dimuat",mineError.message);
    if(commentsError) console.warn("Feed: komentar tidak dapat dihitung",commentsError.message);
    const profileMap=new Map((profiles||[]).map(p=>[p.id,p]));
    const commentUserIds=[...new Set((comments||[]).map(c=>c.user_id).filter(Boolean))];
    if(commentUserIds.length){
      const {data:commentProfiles,error:commentProfileError}=await supabase.from("profiles").select("id,display_name,avatar_url").in("id",commentUserIds);
      if(!commentProfileError)(commentProfiles||[]).forEach(p=>profileMap.set(p.id,p));
    }
    const liked=new Set((mine||[]).map(x=>x.post_id));
    feed.innerHTML=posts.map(p=>{
      const profile=profileMap.get(p.user_id)||null;
      const name=profile?.display_name||"Anggota Dehagram";
      const media=p.media_type==="video"?`<video class="post-video" src="${safeText(p.media_url)}" controls playsinline></video>`:`<img class="post-media" src="${safeText(p.media_url)}" alt="Postingan">`;
      const count=(likes||[]).filter(x=>x.post_id===p.id).length;
      const postComments=(comments||[]).filter(x=>x.post_id===p.id);
      const commentCount=postComments.length;
      const visibleComments=postComments.slice(-3);
      const commentPreview=visibleComments.map(c=>`<div class="inline-comment"><strong>${safeText(profileMap.get(c.user_id)?.display_name||"Anggota Dehagram")}</strong><span>${safeText(c.body||"")}</span></div>`).join("");
      const moreComments=commentCount>3?`<button class="text-btn inline-more" data-comment="${p.id}">Lihat semua ${commentCount} komentar</button>`:"";
      return `<article class="post-card" data-post="${p.id}"><div class="post-head">${avatarHTML(profile)}<div><strong>${safeText(name)}</strong><div class="muted">${new Date(p.created_at).toLocaleString("id-ID")}${p.edited_at?" · diedit":""}</div></div>${ownerActionsHTML(p)}</div>${media}<div class="post-actions"><button class="action-btn ${liked.has(p.id)?"liked":""}" data-like="${p.id}" aria-label="Suka">${liked.has(p.id)?"♥":"♡"}</button><button class="action-btn" data-comment="${p.id}" aria-label="Komentar">♧</button></div><div class="post-caption"><strong>${safeText(name)}</strong>${safeText(p.caption||"")}</div><div class="post-meta">${count} suka · ${commentCount} komentar</div><div class="inline-comments">${commentPreview}${moreComments}<button class="text-btn inline-add" data-comment="${p.id}">Tulis komentar...</button></div></article>`;
    }).join("");
  } catch(error) {
    console.error("Dehagram loadFeed error:",error);
    feed.innerHTML=`<div class="empty-state"><strong>Feed gagal dimuat.</strong><br>${safeText(error.message||String(error))}<br><small>Periksa izin SELECT/RLS pada tabel posts dan profiles di Supabase.</small></div>`;
  }
}
async function loadSuggestions(){
  const {data,error}=await supabase.from("profiles").select("id,display_name,avatar_url").neq("id",currentUser.id).limit(5);
  if(error||!data?.length){$("#suggestions").innerHTML='<p class="muted tiny">Belum ada anggota lain.</p>';return}
  const {data:following}=await supabase.from("follows").select("following_id").eq("follower_id",currentUser.id);
  const set=new Set((following||[]).map(x=>x.following_id));
  $("#suggestions").innerHTML=data.map(p=>`<div class="suggestion"><div class="suggestion-user">${avatarHTML(p)}<strong>${safeText(p.display_name||"Anggota")}</strong></div><button class="follow-btn" data-follow="${p.id}">${set.has(p.id)?"Mengikuti":"Ikuti"}</button></div>`).join("");
}

async function loadFriendsView(query=""){
  const feed=$("#feed");
  feed.innerHTML='<div class="empty-state">Memuat anggota dan pertemanan...</div>';
  try{
    const [{data:incoming,error:incomingError},{data:accepted,error:acceptedError}] = await Promise.all([
      supabase.from("friend_requests").select("id,requester_id,recipient_id,created_at").eq("recipient_id",currentUser.id).eq("status","pending").order("created_at",{ascending:false}),
      supabase.from("friend_requests").select("id,requester_id,recipient_id,created_at").eq("status","accepted").or(`requester_id.eq.${currentUser.id},recipient_id.eq.${currentUser.id}`).order("created_at",{ascending:false})
    ]);
    if(incomingError) throw incomingError;
    if(acceptedError) throw acceptedError;
    const friendIds=[...new Set((accepted||[]).map(r=>r.requester_id===currentUser.id?r.recipient_id:r.requester_id))];
    const pendingIds=[...new Set((incoming||[]).map(r=>r.requester_id))];
    const ids=[...new Set([...friendIds,...pendingIds])];
    let profiles=[];
    if(ids.length){
      const result=await supabase.from("profiles").select("id,display_name,bio,avatar_url").in("id",ids);
      if(result.error) throw result.error;
      profiles=result.data||[];
    }
    const profileMap=new Map(profiles.map(p=>[p.id,p]));
    const incomingHTML=(incoming||[]).map(r=>{
      const p=profileMap.get(r.requester_id)||{};
      return `<div class="friend-row">${avatarHTML(p)}<div class="friend-info"><strong>${safeText(p.display_name||"Anggota Dehagram")}</strong><small class="muted">Meminta berteman</small></div><button class="primary-btn friend-action" data-friend-action="accept" data-request="${r.id}">Terima</button><button class="text-btn friend-action" data-friend-action="reject" data-request="${r.id}">Tolak</button></div>`;
    }).join("");
    const friendsHTML=(accepted||[]).map(r=>{
      const id=r.requester_id===currentUser.id?r.recipient_id:r.requester_id;
      const p=profileMap.get(id)||{};
      return `<div class="friend-row">${avatarHTML(p)}<div class="friend-info"><strong>${safeText(p.display_name||"Anggota Dehagram")}</strong><small class="muted">Teman Dehagram</small></div><button class="text-btn" data-profile-member="${id}">Lihat profil</button></div>`;
    }).join("");
    feed.innerHTML=`
      <section class="panel friends-panel">
        <h2>Permintaan pertemanan</h2>
        ${incomingHTML||'<p class="muted tiny">Belum ada permintaan pertemanan.</p>'}
      </section>
      <section class="panel friends-panel">
        <h2>Teman saya (${friendIds.length})</h2>
        ${friendsHTML||'<p class="muted tiny">Belum memiliki teman. Cari anggota untuk memulai.</p>'}
      </section>
      <section class="panel friends-panel">
        <h2>Cari anggota</h2>
        <input id="member-search" type="search" value="${safeText(query)}" placeholder="Cari nama anggota..." autocomplete="off">
        <div id="member-results"><p class="muted tiny">Ketik nama untuk mencari anggota.</p></div>
      </section>`;
    if(query) await searchMembers(query);
    $("#member-search").addEventListener("input",e=>searchMembers(e.target.value.trim()));
  }catch(error){
    feed.innerHTML=`<div class="empty-state">Fitur pertemanan belum siap.<br>${safeText(error.message||String(error))}<br><small>Jalankan SQL friends_migration.sql di Supabase terlebih dahulu.</small></div>`;
  }
}
async function searchMembers(query){
  const results=$("#member-results");
  if(!results)return;
  if(!query){results.innerHTML='<p class="muted tiny">Ketik nama untuk mencari anggota.</p>';return;}
  results.innerHTML='<p class="muted tiny">Mencari...</p>';
  const {data:members,error}=await supabase.from("profiles").select("id,display_name,bio,avatar_url").neq("id",currentUser.id).ilike("display_name",`%${query.replace(/[%_]/g,"\\$&")}%`).order("display_name").limit(20);
  if(error){results.innerHTML=`<p class="muted tiny">${safeText(error.message)}</p>`;return;}
  if(!members?.length){results.innerHTML='<p class="muted tiny">Anggota tidak ditemukan.</p>';return;}
  const ids=members.map(m=>m.id);
  const [{data:outgoing},{data:incoming},{data:accepted}] = await Promise.all([
    supabase.from("friend_requests").select("id,recipient_id,status").eq("requester_id",currentUser.id).in("recipient_id",ids).in("status",["pending","accepted"]),
    supabase.from("friend_requests").select("id,requester_id,status").eq("recipient_id",currentUser.id).in("requester_id",ids).in("status",["pending","accepted"]),
    supabase.from("friend_requests").select("id,requester_id,recipient_id").eq("status","accepted").or(`requester_id.eq.${currentUser.id},recipient_id.eq.${currentUser.id}`)
  ]);
  const outgoingMap=new Map((outgoing||[]).map(r=>[r.recipient_id,r.status]));
  const incomingMap=new Map((incoming||[]).map(r=>[r.requester_id,r.status]));
  const friendSet=new Set((accepted||[]).map(r=>r.requester_id===currentUser.id?r.recipient_id:r.requester_id));
  results.innerHTML=members.map(p=>{
    let action="";
    if(friendSet.has(p.id)) action='<span class="muted tiny">Sudah berteman</span>';
    else if(outgoingMap.get(p.id)==="pending") action='<span class="muted tiny">Permintaan terkirim</span>';
    else if(incomingMap.get(p.id)==="pending") action='<span class="muted tiny">Menunggu keputusan Anda</span>';
    else action=`<button class="follow-btn" data-friend-action="send" data-member="${p.id}">Tambah teman</button>`;
    return `<div class="friend-row">${avatarHTML(p)}<div class="friend-info"><strong>${safeText(p.display_name||"Anggota")}</strong><small class="muted">${safeText((p.bio||"").slice(0,70))}</small></div>${action}</div>`;
  }).join("");
}
async function handleFriendAction(button){
  const action=button.dataset.friendAction;
  button.disabled=true;
  try{
    if(action==="send"){
      const target=button.dataset.member;
      const {data:existing,error:checkError}=await supabase.from("friend_requests").select("id,status").or(`and(requester_id.eq.${currentUser.id},recipient_id.eq.${target}),and(requester_id.eq.${target},recipient_id.eq.${currentUser.id})`).in("status",["pending","accepted"]).limit(1);
      if(checkError)throw checkError;
      if(existing?.length){toast("Permintaan atau pertemanan sudah ada.");}
      else{
        const {error}=await supabase.from("friend_requests").insert({requester_id:currentUser.id,recipient_id:target,status:"pending"});
        if(error)throw error;
        toast("Permintaan pertemanan terkirim.");
      }
      await searchMembers($("#member-search")?.value.trim()||"");
    }else{
      const requestId=button.dataset.request;
      const next=action==="accept"?"accepted":"rejected";
      const {error}=await supabase.from("friend_requests").update({status:next,updated_at:new Date().toISOString()}).eq("id",requestId).eq("recipient_id",currentUser.id).eq("status","pending");
      if(error)throw error;
      toast(next==="accepted"?"Permintaan diterima.":"Permintaan ditolak.");
      await loadFriendsView($("#member-search")?.value.trim()||"");
      await updateNotificationBadge();
    }
  }catch(error){toast(error.message||"Aksi pertemanan gagal.");button.disabled=false;}
}

async function loadExplore(query="",type="all"){
  const feed=$("#feed");
  feed.innerHTML=`<section class="panel explore-panel">
    <div class="explore-intro"><h2>Jelajahi Dehagram</h2><p class="muted tiny">Temukan anggota, postingan, dan Reels dari komunitas.</p></div>
    <form id="explore-search-form" class="explore-search-form"><input id="explore-search" type="search" value="${safeText(query)}" placeholder="Cari anggota, postingan, atau #hashtag..." autocomplete="off"><button class="primary-btn" type="submit">Cari</button></form>
    <div class="explore-tabs"><button type="button" class="${type==='all'?'active':''}" data-explore-type="all">Semua</button><button type="button" class="${type==='posts'?'active':''}" data-explore-type="posts">Postingan</button><button type="button" class="${type==='reels'?'active':''}" data-explore-type="reels">Reels</button><button type="button" class="${type==='people'?'active':''}" data-explore-type="people">Anggota</button></div>
  </section><div id="explore-results" class="explore-results"><div class="empty-state">Memuat konten...</div></div>`;
  await searchExplore(query,type);
}
async function searchExplore(query="",type="all"){
  const host=$("#explore-results");if(!host)return;
  host.innerHTML='<div class="empty-state">Sedang mencari...</div>';
  const term=String(query||"").trim().replace(/^#/,'');
  const pattern=`%${term.replace(/[%_]/g,'\\$&')}%`;
  try{
    const wantPosts=type==='all'||type==='posts';
    const wantReels=type==='all'||type==='reels';
    const wantPeople=type==='all'||type==='people';
    const tasks=[];
    if(wantPosts){let q=supabase.from('posts').select('id,user_id,media_url,media_type,caption,created_at').eq('visibility','public').order('created_at',{ascending:false}).limit(36);if(term)q=q.ilike('caption',pattern);tasks.push(q);}
    if(wantReels){let q=supabase.from('reels').select('id,user_id,video_url,caption,created_at').order('created_at',{ascending:false}).limit(36);if(term)q=q.ilike('caption',pattern);tasks.push(q);}
    if(wantPeople){let q=supabase.from('profiles').select('id,display_name,bio,avatar_url').neq('id',currentUser.id).order('display_name').limit(24);if(term)q=q.ilike('display_name',pattern);tasks.push(q);}
    const results=await Promise.all(tasks);for(const r of results)if(r.error)throw r.error;
    let index=0;const posts=wantPosts?(results[index++].data||[]):[];const reels=wantReels?(results[index++].data||[]):[];const people=wantPeople?(results[index++].data||[]):[];
    const ids=[...new Set([...posts.map(x=>x.user_id),...reels.map(x=>x.user_id)].filter(Boolean))];
    let profiles=[];if(ids.length){const r=await supabase.from('profiles').select('id,display_name,avatar_url').in('id',ids);if(!r.error)profiles=r.data||[];}
    const pmap=new Map(profiles.map(x=>[x.id,x]));
    const peopleHTML=people.map(p=>`<button type="button" class="explore-person" data-profile-member="${safeText(p.id)}">${avatarHTML(p)}<span><strong>${safeText(p.display_name||'Anggota')}</strong><small>${safeText((p.bio||'Anggota Dehagram').slice(0,65))}</small></span><b>Profil</b></button>`).join('');
    const postHTML=posts.map(p=>`<button type="button" class="explore-media-card" data-explore-open-post="${safeText(p.id)}">${p.media_type==='video'?`<video src="${safeText(p.media_url)}" muted playsinline preload="metadata"></video><i>▶</i>`:`<img src="${safeText(p.media_url)}" alt="Postingan anggota" loading="lazy">`}<span>${safeText(p.caption||'')}</span><small>${safeText(pmap.get(p.user_id)?.display_name||'Anggota')}</small></button>`).join('');
    const reelHTML=reels.map(r=>`<button type="button" class="explore-media-card" data-explore-open-reel="${safeText(r.id)}"><video src="${safeText(r.video_url)}" muted playsinline preload="metadata"></video><i>▶</i><span>${safeText(r.caption||'')}</span><small>${safeText(pmap.get(r.user_id)?.display_name||'Anggota')}</small></button>`).join('');
    let html='';if(peopleHTML)html+=`<section class="explore-section"><h3>Anggota</h3><div class="explore-people-list">${peopleHTML}</div></section>`;
    if(postHTML)html+=`<section class="explore-section"><h3>Postingan</h3><div class="explore-grid">${postHTML}</div></section>`;
    if(reelHTML)html+=`<section class="explore-section"><h3>Reels</h3><div class="explore-grid explore-reels-grid">${reelHTML}</div></section>`;
    host.innerHTML=html||`<div class="empty-state">${term?'Belum ada hasil untuk pencarian tersebut.':'Belum ada konten untuk dijelajahi.'}</div>`;
    await loadTrending(host);
  }catch(error){host.innerHTML=`<div class="empty-state">Pencarian gagal: ${safeText(error.message||String(error))}</div>`;await loadTrending(host);}
}

async function loadTrending(host){
  if(!host||!currentUser)return;
  const since=new Date(Date.now()-7*24*60*60*1000).toISOString();
  try{
    const [postResult,reelResult]=await Promise.all([
      supabase.from('posts').select('id,caption,created_at').eq('visibility','public').gte('created_at',since).order('created_at',{ascending:false}).limit(150),
      supabase.from('reels').select('id,caption,created_at').gte('created_at',since).order('created_at',{ascending:false}).limit(150)
    ]);
    if(postResult.error)throw postResult.error;
    if(reelResult.error)throw reelResult.error;
    const all=[...(postResult.data||[]),...(reelResult.data||[])];
    const counts=new Map();
    for(const item of all){
      const tags=String(item.caption||'').match(/#[\p{L}\p{N}_]{2,}/gu)||[];
      for(const raw of tags){const tag=raw.toLowerCase();counts.set(tag,(counts.get(tag)||0)+1);}
    }
    const trending=[...counts.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,10);
    const section=document.createElement('section');section.className='trending-panel panel';
    section.innerHTML=`<div class="trending-heading"><div><h3>Sedang ramai</h3><p class="muted tiny">Hashtag dari postingan dan Reels 7 hari terakhir</p></div><span class="trending-period">7 hari</span></div>${trending.length?`<div class="trending-tags">${trending.map(([tag,count],i)=>`<button type="button" class="trending-tag" data-trending-tag="${safeText(tag.slice(1))}"><b>${i+1}</b><span>${safeText(tag)}</span><small>${count} konten</small></button>`).join('')}</div>`:'<p class="muted tiny">Belum ada hashtag yang ramai. Tambahkan hashtag pada caption postingan atau Reels.</p>'}`;
    const recentPosts=(postResult.data||[]).filter(x=>x.id);
    if(recentPosts.length){
      const ids=recentPosts.map(x=>x.id);
      const likeResult=await supabase.from('likes').select('post_id').in('post_id',ids);
      if(!likeResult.error){
        const likeCounts=new Map();for(const like of (likeResult.data||[]))likeCounts.set(like.post_id,(likeCounts.get(like.post_id)||0)+1);
        const popular=[...recentPosts].sort((a,b)=>(likeCounts.get(b.id)||0)-(likeCounts.get(a.id)||0)).slice(0,4);
        if(popular.length){const popularSection=document.createElement('section');popularSection.className='trending-popular';popularSection.innerHTML=`<h3>Postingan populer</h3><div class="trending-popular-list">${popular.map(post=>`<button type="button" class="trending-popular-item" data-explore-open-post="${safeText(post.id)}"><span>${safeText((post.caption||'Postingan tanpa keterangan').slice(0,90))}</span><small>♥ ${likeCounts.get(post.id)||0} suka</small></button>`).join('')}</div>`;section.appendChild(popularSection);}
      }
    }
    host.prepend(section);
  }catch(error){console.warn('Trending belum dapat dimuat:',error.message||error);}
}

async function updateNotificationBadge(){
  if(!currentUser)return;
  const [{count,error},{count:messageCount,error:messageError}]=await Promise.all([
    supabase.from("notifications").select("id",{count:"exact",head:true}).eq("recipient_id",currentUser.id).eq("is_read",false),
    supabase.from("messages").select("id",{count:"exact",head:true}).eq("recipient_id",currentUser.id).is("read_at",null)
  ]);
  if(error)console.warn("Badge notifikasi:",error.message);
  if(messageError)console.warn("Badge pesan:",messageError.message);
  document.querySelectorAll("[data-notification-badge]").forEach(el=>{
    el.textContent=count>99?"99+":String(count||"");
    el.classList.toggle("hidden",!count);
  });
  document.querySelectorAll("[data-message-badge]").forEach(el=>{
    el.textContent=messageCount>99?"99+":String(messageCount||"");
    el.classList.toggle("hidden",!messageCount);
  });
}
async function markIncomingMessagesDelivered(){
  if(!currentUser)return;
  const {error}=await supabase.from("messages").update({delivered_at:new Date().toISOString()})
    .eq("recipient_id",currentUser.id).is("delivered_at",null);
  if(error)console.warn("Status pesan diterima:",error.message);
}
async function loadNotifications(){
  const feed=$("#feed");
  feed.innerHTML='<div class="empty-state">Memuat notifikasi...</div>';
  const {data:items,error}=await supabase.from("notifications")
    .select("id,recipient_id,actor_id,kind,post_id,is_read,created_at")
    .eq("recipient_id",currentUser.id).order("created_at",{ascending:false}).limit(60);
  if(error){
    feed.innerHTML=`<div class="empty-state">Notifikasi gagal dimuat.<br>${safeText(error.message)}<br><small>Pastikan migrasi notifikasi sudah dijalankan di Supabase.</small></div>`;
    return;
  }
  if(!items?.length){feed.innerHTML='<div class="empty-state">Belum ada notifikasi. Aktivitas suka, komentar, dan pengikut baru akan muncul di sini.</div>';await updateNotificationBadge();return;}
  const actorIds=[...new Set(items.map(n=>n.actor_id).filter(Boolean))];
  let profiles=[];
  if(actorIds.length){const r=await supabase.from("profiles").select("id,display_name,avatar_url").in("id",actorIds);if(!r.error)profiles=r.data||[];}
  const names=new Map(profiles.map(p=>[p.id,p.display_name||"Anggota Dehagram"]));
  const icons={like:"♥",comment:"💬",follow:"＋",message:"✉",friend_request:"♧",friend_accepted:"✓",story_reply:"↩",story_reaction:"❤️"};
  const verbs={like:"menyukai postingan Anda",comment:"mengomentari postingan Anda",follow:"mulai mengikuti Anda",message:"mengirim pesan kepada Anda",friend_request:"mengirim permintaan pertemanan",friend_accepted:"menerima permintaan pertemanan Anda",story_reply:"membalas Story Anda",story_reaction:"bereaksi pada Story Anda"};
  feed.innerHTML=`<div class="notification-toolbar"><strong>Aktivitas terbaru</strong><button class="text-btn" id="mark-all-read">Tandai semua dibaca</button></div>`+items.map(n=>{
    const actor=safeText(names.get(n.actor_id)||"Anggota Dehagram");
    const unread=!n.is_read;
    return `<button class="notification-item ${unread?"unread":""}" data-notification="${n.id}" data-post-target="${n.post_id||""}"><span class="notification-icon kind-${n.kind}">${icons[n.kind]||"•"}</span><span class="notification-copy"><span><strong>${actor}</strong> ${verbs[n.kind]||"melakukan aktivitas"}</span><small>${new Date(n.created_at).toLocaleString("id-ID")}</small></span>${unread?'<i class="unread-dot"></i>':''}</button>`;
  }).join("");
  const markBtn=$("#mark-all-read");
  if(markBtn)markBtn.onclick=async()=>{
    const {error:updateError}=await supabase.from("notifications").update({is_read:true}).eq("recipient_id",currentUser.id).eq("is_read",false);
    if(updateError){toast(updateError.message);return;} await loadNotifications();await updateNotificationBadge();
  };
  feed.querySelectorAll("[data-notification]").forEach(btn=>btn.addEventListener("click",async()=>{
    const {error:updateError}=await supabase.from("notifications").update({is_read:true}).eq("id",btn.dataset.notification).eq("recipient_id",currentUser.id);
    if(updateError){toast(updateError.message);return;}
    await updateNotificationBadge();
    if(btn.dataset.postTarget){await setView("home");}
    else {btn.classList.remove("unread");btn.querySelector(".unread-dot")?.remove();}
  }));
  await updateNotificationBadge();
}
function subscribeNotifications(){
  if(notificationChannel){supabase.removeChannel(notificationChannel);notificationChannel=null;}
  notificationChannel=supabase.channel("dehagram-notifications-"+currentUser.id)
    .on("postgres_changes",{event:"INSERT",schema:"public",table:"notifications",filter:"recipient_id=eq."+currentUser.id},()=>{
      updateNotificationBadge();
      if($("#page-title")?.textContent==="Notifikasi")loadNotifications();
    }).subscribe();
  updateNotificationBadge();
}
function updateOnlineIndicators(){
  document.querySelectorAll('[data-online-user]').forEach(el=>{
    el.classList.toggle('is-online',onlineUserIds.has(el.dataset.onlineUser));
    el.setAttribute('aria-label',onlineUserIds.has(el.dataset.onlineUser)?'Online':'Offline');
  });
  const status=$('#chat-presence-status');
  if(status&&activeChatUser)status.textContent=onlineUserIds.has(activeChatUser)?'Online':'Offline';
}
function subscribePresence(){
  if(presenceChannel){supabase.removeChannel(presenceChannel);presenceChannel=null;}
  if(!currentUser)return;
  onlineUserIds=new Set();
  presenceChannel=supabase.channel('dehagram-presence',{config:{private:true,presence:{key:currentUser.id}}})
    .on('presence',{event:'sync'},()=>{
      const state=presenceChannel?.presenceState?.()||{};
      onlineUserIds=new Set(Object.keys(state));
      updateOnlineIndicators();
    })
    .subscribe(async status=>{
      if(status==='SUBSCRIBED'){
        const result=await presenceChannel.track({user_id:currentUser.id,online_at:new Date().toISOString()});
        if(result!=='ok')console.warn('Presence Dehagram:',result);
      }
    });
}
function closeTypingChannel(){
  if(typingStopTimer)clearTimeout(typingStopTimer);
  if(remoteTypingTimer)clearTimeout(remoteTypingTimer);
  typingStopTimer=null;remoteTypingTimer=null;typingSignalActive=false;typingSubscribed=false;
  if(typingChannel){supabase.removeChannel(typingChannel);typingChannel=null;}
}
function showRemoteTyping(isTyping){
  const indicator=$('#chat-typing-indicator');
  if(!indicator)return;
  indicator.hidden=!isTyping;
  if(remoteTypingTimer)clearTimeout(remoteTypingTimer);
  if(isTyping)remoteTypingTimer=setTimeout(()=>{if(indicator)indicator.hidden=true;},2200);
}
function subscribeTyping(otherId){
  closeTypingChannel();
  if(!currentUser||!otherId)return;
  const pair=[currentUser.id,otherId].sort();
  const topic=`dehagram-typing:${pair[0]}:${pair[1]}`;
  typingChannel=supabase.channel(topic,{config:{private:true}})
    .on('broadcast',{event:'typing'},({payload})=>{
      if(payload?.user_id===otherId)showRemoteTyping(Boolean(payload.is_typing));
    })
    .subscribe(status=>{typingSubscribed=status==='SUBSCRIBED';});
}
async function sendTypingSignal(isTyping){
  if(!typingChannel||!typingSubscribed||!currentUser)return;
  if(!isTyping&&!typingSignalActive)return;
  typingSignalActive=isTyping;
  const result=await typingChannel.send({type:'broadcast',event:'typing',payload:{user_id:currentUser.id,is_typing:isTyping}});
  if(result!=='ok')console.warn('Sinyal mengetik:',result);
}

async function loadChatHome(){
  const feed=$("#feed");
  feed.innerHTML='<div class="empty-state">Memuat daftar percakapan...</div>';
  const {data:relations,error}=await supabase.from("friend_requests").select("requester_id,recipient_id").eq("status","accepted").or(`requester_id.eq.${currentUser.id},recipient_id.eq.${currentUser.id}`);
  if(error){feed.innerHTML=`<div class="empty-state">Gagal memuat teman: ${safeText(error.message)}</div>`;return;}
  const ids=[...new Set((relations||[]).map(r=>r.requester_id===currentUser.id?r.recipient_id:r.requester_id))];
  if(!ids.length){feed.innerHTML='<div class="panel"><h2>Pesan pribadi</h2><p class="muted">Chat hanya tersedia dengan teman yang sudah saling menerima permintaan.</p><button class="primary-btn" id="chat-find-friends">Cari teman</button></div>';$("#chat-find-friends").onclick=()=>setView("friends");return;}
  await markIncomingMessagesDelivered();
  const [{data:profiles,error:profileError},{data:messages,error:messageError},{data:unreadRows,error:unreadError}]=await Promise.all([
    supabase.from("profiles").select("id,display_name,avatar_url").in("id",ids),
    supabase.from("messages").select("id,sender_id,recipient_id,body,created_at,read_at,delivered_at").or(`sender_id.eq.${currentUser.id},recipient_id.eq.${currentUser.id}`).order("created_at",{ascending:false}).limit(250),
    supabase.from("messages").select("sender_id").eq("recipient_id",currentUser.id).is("read_at",null).in("sender_id",ids)
  ]);
  if(profileError||messageError||unreadError){feed.innerHTML=`<div class="empty-state">Gagal memuat percakapan: ${safeText((profileError||messageError||unreadError).message)}</div>`;return;}
  const unreadBySender=new Map();
  (unreadRows||[]).forEach(row=>unreadBySender.set(row.sender_id,(unreadBySender.get(row.sender_id)||0)+1));
  const latest=new Map();
  (messages||[]).forEach(m=>{const other=m.sender_id===currentUser.id?m.recipient_id:m.sender_id;if(!latest.has(other))latest.set(other,m);});
  const byId=new Map((profiles||[]).map(x=>[x.id,x]));
  const ordered=ids.sort((a,b)=>(new Date(latest.get(b)?.created_at||0))-(new Date(latest.get(a)?.created_at||0)));
  feed.innerHTML=`<section class="panel chat-home"><div class="section-heading"><h2>Pesan pribadi</h2><span class="muted tiny">Khusus teman</span></div><div class="chat-contact-list">${ordered.map(id=>{const person=byId.get(id)||{display_name:'Anggota'};const m=latest.get(id);return `<button class="chat-contact" data-open-chat="${id}"><span class="chat-avatar-wrap">${avatarHTML(person)}<i class="chat-online-dot ${onlineUserIds.has(id)?'is-online':''}" data-online-user="${id}"></i></span><span class="chat-contact-copy"><strong>${safeText(person.display_name||'Anggota Dehagram')}</strong><small>${m?(m.sender_id===currentUser.id?'Anda: ':'')+safeText(m.body.slice(0,65)): 'Mulai percakapan'}</small></span><span class="chat-contact-time">${m?new Date(m.created_at).toLocaleDateString('id-ID',{day:'2-digit',month:'short'}):''}${unreadBySender.get(id)?`<b class="chat-unread-badge">${unreadBySender.get(id)>99?'99+':unreadBySender.get(id)}</b>`:''}</span></button>`;}).join('')}</div></section>`;
  feed.querySelectorAll('[data-open-chat]').forEach(b=>b.onclick=()=>openChat(b.dataset.openChat));
  subscribeMessages();
}
async function openChat(otherId){
  activeChatUser=otherId;
  const feed=$("#feed");
  const {data:person,error:personError}=await supabase.from("profiles").select("id,display_name,avatar_url").eq("id",otherId).single();
  if(personError){toast(personError.message);return;}
  feed.innerHTML=`<section class="panel chat-panel"><div class="chat-topbar"><button class="text-btn" id="chat-back">← Pesan</button><div class="chat-avatar-wrap">${avatarHTML(person)}<i class="chat-online-dot ${onlineUserIds.has(otherId)?'is-online':''}" data-online-user="${otherId}"></i></div><div class="chat-person-copy"><strong>${safeText(person.display_name||'Anggota Dehagram')}</strong><small id="chat-presence-status">${onlineUserIds.has(otherId)?'Online':'Offline'}</small></div></div><div id="chat-message-list" class="chat-message-list"><p class="muted tiny">Memuat pesan...</p></div><div id="chat-typing-indicator" class="chat-typing-indicator" hidden>Sedang mengetik…</div><form id="chat-send-form" class="chat-send-form"><input id="chat-message-input" maxlength="5000" autocomplete="off" placeholder="Tulis pesan..." required><button class="primary-btn" type="submit">Kirim</button></form><p class="tiny muted chat-safety-note">Jangan bagikan kata sandi, alamat rumah, atau informasi pribadi.</p></section>`;
  $("#chat-back").onclick=()=>{activeChatUser=null;closeTypingChannel();loadChatHome();};
  subscribeTyping(otherId);
  const messageInput=$("#chat-message-input");
  messageInput.addEventListener('input',()=>{
    const hasText=Boolean(messageInput.value.trim());
    if(typingStopTimer)clearTimeout(typingStopTimer);
    if(hasText)sendTypingSignal(true);else sendTypingSignal(false);
    if(hasText)typingStopTimer=setTimeout(()=>sendTypingSignal(false),1600);
  });
  await loadChatMessages(otherId);
  $("#chat-send-form").onsubmit=async e=>{e.preventDefault();const input=$("#chat-message-input"),body=input.value.trim();if(!body)return;if(typingStopTimer)clearTimeout(typingStopTimer);await sendTypingSignal(false);const send=$("#chat-send-form button");send.disabled=true;const {error}=await supabase.from("messages").insert({sender_id:currentUser.id,recipient_id:otherId,body});send.disabled=false;if(error){toast(error.message);return;}input.value="";await loadChatMessages(otherId);};
  updateOnlineIndicators();
  subscribeMessages();
}
async function loadChatMessages(otherId){
  const list=$("#chat-message-list");if(!list)return;
  const {data,error}=await supabase.from("messages").select("id,sender_id,recipient_id,body,created_at,read_at,delivered_at").or(`and(sender_id.eq.${currentUser.id},recipient_id.eq.${otherId}),and(sender_id.eq.${otherId},recipient_id.eq.${currentUser.id})`).order("created_at",{ascending:true}).limit(300);
  if(error){list.innerHTML=`<p class="muted">Gagal memuat pesan: ${safeText(error.message)}</p>`;return;}
  list.innerHTML=(data||[]).map(m=>{
    const status=m.read_at?"Dibaca":m.delivered_at?"Diterima":"Terkirim";
    return `<div class="chat-bubble ${m.sender_id===currentUser.id?'mine':'theirs'}"><div>${safeText(m.body)}</div><time>${new Date(m.created_at).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}${m.sender_id===currentUser.id?' · '+status:''}</time></div>`;
  }).join('')||'<p class="muted tiny chat-empty">Belum ada pesan. Mulai percakapan dengan sopan.</p>';
  list.scrollTop=list.scrollHeight;
  const unread=(data||[]).filter(m=>m.sender_id===otherId&&!m.read_at).map(m=>m.id);
  if(unread.length){
    const now=new Date().toISOString();
    await supabase.from("messages").update({delivered_at:now,read_at:now}).in("id",unread);
    await updateNotificationBadge();
  }
}
function subscribeMessages(){
  if(messageChannel){supabase.removeChannel(messageChannel);messageChannel=null;}
  if(!currentUser)return;
  messageChannel=supabase.channel('dehagram-messages-'+currentUser.id+'-'+(activeChatUser||'list'))
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'recipient_id=eq.'+currentUser.id},async(payload)=>{
      const msg=payload.new;
      if(msg?.id&&!msg.delivered_at)await supabase.from("messages").update({delivered_at:new Date().toISOString()}).eq("id",msg.id).eq("recipient_id",currentUser.id);
      if(activeChatUser && (msg.sender_id===activeChatUser || msg.recipient_id===activeChatUser))await loadChatMessages(activeChatUser);
      else if($('#page-title')?.textContent==='Pesan')await loadChatHome();
      await updateNotificationBadge();
    })
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'messages',filter:'recipient_id=eq.'+currentUser.id},()=>{
      if(activeChatUser)loadChatMessages(activeChatUser);
      else if($('#page-title')?.textContent==='Pesan')loadChatHome();
      updateNotificationBadge();
    })
    .on('postgres_changes',{event:'*',schema:'public',table:'messages',filter:'sender_id=eq.'+currentUser.id},()=>{
      if(activeChatUser)loadChatMessages(activeChatUser);
      else if($('#page-title')?.textContent==='Pesan')loadChatHome();
    })
    .subscribe();
}

async function loadReels(){
  const feed=$("#feed");feed.innerHTML='<div class="empty-state">Memuat Reels...</div>';
  const {data:reels,error}=await supabase.from("reels").select("id,user_id,video_url,caption,created_at").order("created_at",{ascending:false}).limit(40);
  if(error){feed.innerHTML=`<div class="empty-state">Reels belum siap. Jalankan reels_migration.sql di Supabase.<br>${safeText(error.message)}</div>`;return;}
  if(!reels?.length){feed.innerHTML='<div class="empty-state">Belum ada Reels. Jadilah yang pertama membagikan video!<br><button class="primary-btn reels-first-create" type="button">＋ Buat Reels</button></div>';feed.querySelector('.reels-first-create')?.addEventListener('click',openCreateReel);return;}
  const ids=reels.map(r=>r.id),users=[...new Set(reels.map(r=>r.user_id))];
  const [{data:profiles},{data:likes},{data:mine},{data:comments},{data:views},{data:saved}]=await Promise.all([
    supabase.from("profiles").select("id,display_name,avatar_url").in("id",users),
    supabase.from("reel_likes").select("reel_id").in("reel_id",ids),
    supabase.from("reel_likes").select("reel_id").eq("user_id",currentUser.id).in("reel_id",ids),
    supabase.from("reel_comments").select("id,reel_id,user_id,body,created_at").in("reel_id",ids).order("created_at",{ascending:true}),
    supabase.from("reel_views").select("reel_id").in("reel_id",ids),
    supabase.from("saved_reels").select("reel_id").eq("user_id",currentUser.id).in("reel_id",ids)
  ]);
  const pm=new Map((profiles||[]).map(x=>[x.id,x])),liked=new Set((mine||[]).map(x=>x.reel_id)),savedIds=new Set((saved||[]).map(x=>x.reel_id));
  feed.innerHTML=`<div class="reels-toolbar"><span class="muted tiny">Video pendek komunitas Dehagram</span><button class="primary-btn" id="reel-create-open">＋ Buat Reels</button></div>`+reels.map(r=>{
    const owner=pm.get(r.user_id)||{},my=r.user_id===currentUser.id;
    const lc=(likes||[]).filter(x=>x.reel_id===r.id).length,cc=(comments||[]).filter(x=>x.reel_id===r.id).length,vc=(views||[]).filter(x=>x.reel_id===r.id).length;
    const commentRows=(comments||[]).filter(x=>x.reel_id===r.id).slice(-3).map(c=>`<div class="reel-comment"><strong>${safeText(pm.get(c.user_id)?.display_name||"Anggota")}</strong> ${safeText(c.body)}</div>`).join("");
    return `<article class="reel-card" data-reel-card="${r.id}"><div class="reel-owner">${avatarHTML(owner)}<div><strong>${safeText(owner.display_name||"Anggota Dehagram")}</strong><small>${new Date(r.created_at).toLocaleString("id-ID")}</small></div>${my?'<span class="reel-own-label">Reels Anda</span>':''}</div><video class="reel-video" src="${safeText(r.video_url)}" controls playsinline preload="metadata"></video><div class="reel-caption">${safeText(r.caption||"")}</div><div class="reel-actions"><button type="button" class="action-btn ${liked.has(r.id)?'liked':''}" data-reel-like="${r.id}">${liked.has(r.id)?'♥':'♡'} <small>${lc}</small></button><button type="button" class="action-btn" data-reel-comment="${r.id}">💬 <small>${cc}</small></button><span class="reel-views">▶ ${vc} tayangan</span></div><div class="reel-share-actions"><button type="button" class="text-btn" data-reel-story="${r.id}">Bagikan ke Story</button><button type="button" class="text-btn" data-reel-save="${r.id}">${savedIds.has(r.id)?'Tersimpan':'Simpan'}</button><button type="button" class="text-btn" data-reel-profile="${r.user_id}">Profil anggota</button></div><div class="reel-comments">${commentRows}</div><form class="reel-comment-form" data-reel-comment-form="${r.id}"><input name="body" maxlength="1000" placeholder="Tulis komentar..." required><button type="submit">Kirim</button></form></article>`;
  }).join("");
  $("#reel-create-open").onclick=openCreateReel;
}
async function shareReelToStory(id){
  const {data:reel,error}=await supabase.from("reels").select("id,video_url,caption").eq("id",id).single();
  if(error||!reel){toast("Tidak dapat membuka Reels: "+(error?.message||"data tidak ditemukan"));return;}
  const caption=(reel.caption||"").slice(0,150);
  const {error:insertError}=await supabase.from("stories").insert({user_id:currentUser.id,media_url:reel.video_url,media_type:"video",caption:caption?"Reels: "+caption:"Reels dari Dehagram"});
  if(insertError){toast("Gagal membagikan ke Story: "+insertError.message);return;}
  toast("Reels berhasil dibagikan ke Story selama 24 jam.");await loadStories();
}
async function toggleSavedReel(id){
  const {data,error}=await supabase.from("saved_reels").select("reel_id").eq("reel_id",id).eq("user_id",currentUser.id).maybeSingle();
  if(error){toast("Jalankan reel_sharing_profile_migration.sql terlebih dahulu.");return;}
  const result=data?await supabase.from("saved_reels").delete().eq("reel_id",id).eq("user_id",currentUser.id):await supabase.from("saved_reels").insert({reel_id:id,user_id:currentUser.id});
  if(result.error){toast(result.error.message);return;}toast(data?"Reels dihapus dari tersimpan.":"Reels disimpan.");await loadReels();
}
async function renderProfileReels(userId,host,{savedOnly=false}={}){
  let query=supabase.from("reels").select("id,user_id,video_url,caption,created_at").eq("user_id",userId).order("created_at",{ascending:false}).limit(30);
  if(savedOnly){const {data:saves,error}=await supabase.from("saved_reels").select("reel_id,created_at").eq("user_id",userId).order("created_at",{ascending:false});if(error){host.insertAdjacentHTML("beforeend",'<p class="muted tiny">Fitur Reels tersimpan belum siap. Jalankan SQL pembaruan.</p>');return;}const ids=(saves||[]).map(x=>x.reel_id);if(!ids.length){host.insertAdjacentHTML("beforeend",'<p class="muted tiny">Belum ada Reels tersimpan.</p>');return;}query=supabase.from("reels").select("id,user_id,video_url,caption,created_at").in("id",ids).order("created_at",{ascending:false});}
  const {data,error}=await query;if(error){host.insertAdjacentHTML("beforeend",`<p class="muted tiny">Gagal memuat Reels: ${safeText(error.message)}</p>`);return;}
  host.insertAdjacentHTML("beforeend",`<h3 class="profile-reel-heading">${savedOnly?'Reels tersimpan':'Reels anggota'}</h3>`+((data||[]).map(r=>`<article class="profile-reel-item"><video controls playsinline preload="metadata" src="${safeText(r.video_url)}"></video><p>${safeText(r.caption||"")}</p></article>`).join("")||'<p class="muted tiny">Belum ada Reels.</p>'));
}
function openCreateReel(){if(!currentUser)return toast("Silakan masuk terlebih dahulu.");$("#reel-message").textContent="";$("#reel-create-dialog").showModal();}
async function toggleReelLike(id){
  const {data,error}=await supabase.from("reel_likes").select("reel_id").eq("reel_id",id).eq("user_id",currentUser.id).maybeSingle();
  if(error){toast(error.message);return;}
  const result=data?await supabase.from("reel_likes").delete().eq("reel_id",id).eq("user_id",currentUser.id):await supabase.from("reel_likes").insert({reel_id:id,user_id:currentUser.id});
  if(result.error)toast(result.error.message);else await loadReels();
}
async function addReelView(id){
  await supabase.from("reel_views").upsert({reel_id:id,viewer_id:currentUser.id},{onConflict:"reel_id,viewer_id",ignoreDuplicates:true});
}

function closeLiveResources(){
  if(liveChannel){supabase.removeChannel(liveChannel);liveChannel=null;}
  if(liveCommentChannel){supabase.removeChannel(liveCommentChannel);liveCommentChannel=null;liveCommentStreamId=null;}
  for(const pc of livePeers.values())pc.close();livePeers.clear();
  if(liveViewerPc){liveViewerPc.close();liveViewerPc=null;}
  for(const pc of liveCoHostPeers.values())pc.close();liveCoHostPeers.clear();
  if(liveCoHostPc){liveCoHostPc.close();liveCoHostPc=null;}
  if(liveCoHostStream){liveCoHostStream.getTracks().forEach(t=>t.stop());liveCoHostStream=null;}
  liveCoHostId=null;
  if(liveLocalStream){liveLocalStream.getTracks().forEach(t=>t.stop());liveLocalStream=null;}
  liveStreamId=null;liveHost=false;liveViewerId=null;
}
async function loadLiveView(){
  closeLiveResources();const host=$('#feed');
  host.innerHTML=`<section class="live-intro panel"><div><span class="live-kicker">DEHAGRAM LIVE</span><h2>Siaran langsung bersama teman</h2><p class="muted">Bagikan momen secara real-time dengan komunitas.</p></div><button class="primary-btn" id="start-live">🔴 Mulai Live</button></section><div class="live-list-heading"><h3>Sedang berlangsung</h3><button class="text-btn" id="refresh-live">Muat ulang</button></div><div id="live-list" class="live-list"><p class="muted tiny">Memuat siaran...</p></div>`;
  $('#start-live').onclick=startLive;$('#refresh-live').onclick=loadLiveList;await loadLiveList();
}
async function loadLiveList(){
  const box=$('#live-list');if(!box)return;box.innerHTML='<p class="muted tiny">Memuat siaran...</p>';
  const {data,error}=await supabase.from('live_streams').select('id,host_id,title,started_at').eq('status','live').order('started_at',{ascending:false}).limit(30);
  if(error){box.innerHTML=`<p class="muted">Live belum siap: ${safeText(error.message)}. Pastikan SQL live_streaming_migration.sql sudah dijalankan.</p>`;return;}
  if(!data?.length){box.innerHTML='<div class="empty-state">Belum ada siaran langsung. Jadilah yang pertama memulai Live!</div>';return;}
  const ids=[...new Set(data.map(x=>x.host_id))];const {data:profiles}=await supabase.from('profiles').select('id,display_name,avatar_url').in('id',ids);const map=new Map((profiles||[]).map(x=>[x.id,x]));
  box.innerHTML=data.map(x=>{const p=map.get(x.host_id)||{};return `<article class="live-list-card"><div class="live-thumb">🔴<b>LIVE</b></div><div class="live-list-meta">${avatarHTML(p)}<div><strong>${safeText(x.title)}</strong><small>${safeText(p.display_name||'Anggota Dehagram')} · ${new Date(x.started_at).toLocaleString('id-ID')}</small></div></div><button class="primary-btn" data-join-live="${safeText(x.id)}" data-live-host="${safeText(x.host_id)}">Tonton Live</button></article>`}).join('');
}
async function startLive(){
  if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection){toast('Browser ini belum mendukung kamera Live. Gunakan HTTPS dan browser terbaru.');return;}
  const title=prompt('Judul siaran langsung:','Live bersama Dehagram');if(title===null)return;
  try{liveLocalStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:720}},audio:true});}catch(e){toast('Izin kamera/mikrofon gagal: '+e.message);return;}
  const {data,error}=await supabase.from('live_streams').insert({host_id:currentUser.id,title:title.trim().slice(0,100)||'Siaran langsung'}).select().single();
  if(error){liveLocalStream.getTracks().forEach(t=>t.stop());liveLocalStream=null;toast('Gagal memulai Live: '+error.message);return;}
  liveStreamId=data.id;liveHost=true;await showLiveRoom(data,true);
}
async function showLiveRoom(stream,isHost){
  liveStreamId=stream.id;liveHost=isHost;
  const host=$('#feed');host.innerHTML=`<section class="live-room panel"><div class="live-room-head"><div><span class="live-pill">● LIVE</span><strong>${safeText(stream.title)}</strong></div><div class="live-head-actions">${isHost?'<button class="text-btn" id="invite-cohost">＋ Undang co-host</button>':''}<button class="text-btn" id="leave-live">${isHost?'Akhiri siaran':'Keluar'}</button></div></div><div class="live-video-wrap"><video id="live-video" autoplay playsinline ${isHost?'muted':''}></video><div id="live-cohost-tile" class="live-cohost-tile hidden"><video id="live-cohost-video" autoplay playsinline></video><span>Co-host</span></div><span class="live-viewer-count" id="live-viewer-count">● Terhubung</span></div><div class="live-room-body"><div class="live-live-actions"><div class="live-reaction-actions" aria-label="Kirim reaksi">${["❤️","👏","😂","🔥","😍"].map(emoji=>`<button type="button" class="live-reaction-btn" data-live-reaction="${emoji}" aria-label="Kirim ${emoji}">${emoji}</button>`).join("")}</div><div class="live-gift-actions"><span>🎁 Kirim apresiasi:</span>${[["🌹","Mawar"],["⭐","Bintang"],["💚","Hati"]].map(([emoji,label])=>`<button type="button" class="live-gift-btn" data-live-gift="${emoji}" data-gift-label="${label}">${emoji} ${label}</button>`).join("")}</div></div><div id="live-gift-feed" class="live-gift-feed" aria-live="polite"></div><div class="live-comments" id="live-comments"><p class="muted tiny">Selamat datang di Live.</p></div><form id="live-comment-form" class="live-comment-form"><input name="body" maxlength="500" placeholder="Tulis komentar..." required><button class="primary-btn">Kirim</button></form><p class="tiny muted live-limit-note">Live WebRTC beta: kualitas dan jumlah penonton bergantung pada jaringan. Rekomendasi maksimal 4 penonton per siaran. Hadiah di sini adalah apresiasi virtual tanpa pembayaran.</p></div></section>`;
  if(isHost){$('#live-video').srcObject=liveLocalStream;$('#live-video').muted=true;}else{$('#live-video').srcObject=null;}
  $('#leave-live').onclick=()=>endLive(isHost);
  if(isHost)$('#invite-cohost').onclick=inviteLiveCohost;
  const channel=supabase.channel('dehagram-live-'+stream.id,{config:{broadcast:{self:false}}});liveChannel=channel;
  channel.on('broadcast',{event:'signal'},async({payload})=>{
    if(payload.to!==currentUser.id)return;
    if(isHost){await handleHostSignal(payload,channel);}else{await handleViewerSignal(payload,channel);}
  }).on('broadcast',{event:'cohost-invite'},async({payload})=>{
    if(isHost||payload?.to!==currentUser.id)return;
    const hostName=currentProfile?.display_name||'Host';
    if(!confirm(`${hostName} mengundang Anda menjadi co-host. Terima undangan?`))return;
    await acceptLiveCohost(channel,payload.from);
  }).on('broadcast',{event:'cohost-signal'},async({payload})=>{
    if(!payload||payload.to!==currentUser.id)return;
    if(isHost)await handleHostCohostSignal(payload,channel);else await handleGuestCohostSignal(payload,channel);
  }).on('broadcast',{event:'live-reaction'},({payload})=>{
    if(payload?.emoji)showLiveReaction(payload.emoji,payload.name||"Anggota");
  }).subscribe(async status=>{if(status==='SUBSCRIBED'&&!isHost){await channel.send({type:'broadcast',event:'signal',payload:{kind:'join',from:currentUser.id,to:stream.host_id}});}});
  if(!isHost)liveViewerId=stream.host_id;
  await loadLiveComments(stream.id);
  liveCommentChannel=supabase.channel('dehagram-live-comments-'+stream.id)
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'live_comments',filter:'stream_id=eq.'+stream.id},async payload=>appendLiveComment(payload.new))
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'live_gifts',filter:'stream_id=eq.'+stream.id},async payload=>appendLiveGift(payload.new))
    .subscribe();
  await loadLiveGifts(stream.id);
  $('#live-comment-form').onsubmit=async e=>{e.preventDefault();const body=e.target.body.value.trim();if(!body)return;const {error}=await supabase.from('live_comments').insert({stream_id:stream.id,user_id:currentUser.id,body});if(error)toast(error.message);else e.target.reset();};
  host.querySelectorAll('[data-live-reaction]').forEach(btn=>btn.onclick=async()=>{const emoji=btn.dataset.liveReaction;const name=currentProfile?.display_name||"Anggota";showLiveReaction(emoji,name);await channel.send({type:'broadcast',event:'live-reaction',payload:{emoji,name}});});
  host.querySelectorAll('[data-live-gift]').forEach(btn=>btn.onclick=async()=>{const {error}=await supabase.from('live_gifts').insert({stream_id:stream.id,sender_id:currentUser.id,emoji:btn.dataset.liveGift,label:btn.dataset.giftLabel});if(error)toast('Hadiah belum dapat dikirim: '+error.message);});
}
async function inviteLiveCohost(){
  const id=prompt('Masukkan User ID teman yang sedang menonton Live ini. Teman harus sudah bergabung sebagai penonton:');
  if(!id)return;const target=id.trim();
  if(!/^[0-9a-f-]{30,40}$/i.test(target)){toast('User ID tidak valid. Salin ID akun teman dari profil/admin Supabase.');return;}
  if(target===currentUser.id){toast('Anda tidak bisa mengundang akun sendiri.');return;}
  const {data:profile,error}=await supabase.from('profiles').select('display_name').eq('id',target).maybeSingle();
  if(error||!profile){toast('Akun tidak ditemukan. Pastikan User ID benar.');return;}
  await liveChannel.send({type:'broadcast',event:'cohost-invite',payload:{to:target,from:currentUser.id}});
  toast('Undangan co-host dikirim ke '+(profile.display_name||'teman')+'. Pastikan dia sedang menonton Live.');
}
async function acceptLiveCohost(channel,hostId){
  if(!navigator.mediaDevices?.getUserMedia){toast('Perangkat tidak mendukung kamera/mikrofon.');return;}
  try{liveCoHostStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640}},audio:true});}
  catch(e){toast('Izin kamera/mikrofon co-host gagal: '+e.message);return;}
  liveCoHostId=hostId;
  await channel.send({type:'broadcast',event:'cohost-signal',payload:{kind:'join',from:currentUser.id,to:hostId}});
  toast('Anda bergabung sebagai co-host. Siapkan kamera dan mikrofon.');
}
async function handleHostCohostSignal(payload,channel){
  if(payload.kind==='join'){
    if(liveCoHostPeers.has(payload.from))return;
    const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});liveCoHostPeers.set(payload.from,pc);
    liveLocalStream?.getTracks().forEach(t=>pc.addTrack(t,liveLocalStream));
    pc.ontrack=e=>{const tile=$('#live-cohost-tile'),video=$('#live-cohost-video');if(tile&&video){tile.classList.remove('hidden');video.srcObject=e.streams[0];}};
    pc.onicecandidate=e=>{if(e.candidate)channel.send({type:'broadcast',event:'cohost-signal',payload:{kind:'ice',to:payload.from,from:currentUser.id,candidate:e.candidate}});};
    pc.onconnectionstatechange=()=>{if(['failed','closed','disconnected'].includes(pc.connectionState)){pc.close();liveCoHostPeers.delete(payload.from);const tile=$('#live-cohost-tile');if(tile)tile.classList.add('hidden');}};
    const offer=await pc.createOffer();await pc.setLocalDescription(offer);
    await channel.send({type:'broadcast',event:'cohost-signal',payload:{kind:'offer',to:payload.from,from:currentUser.id,description:pc.localDescription}});
  }else{
    const pc=liveCoHostPeers.get(payload.from);if(!pc)return;
    if(payload.kind==='answer')await pc.setRemoteDescription(payload.description);
    if(payload.kind==='ice'&&payload.candidate)try{await pc.addIceCandidate(payload.candidate)}catch(e){console.warn(e)}
  }
}
async function handleGuestCohostSignal(payload,channel){
  if(payload.kind==='offer'){
    if(liveCoHostPc)return;const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});liveCoHostPc=pc;
    liveCoHostStream?.getTracks().forEach(t=>pc.addTrack(t,liveCoHostStream));
    pc.onicecandidate=e=>{if(e.candidate)channel.send({type:'broadcast',event:'cohost-signal',payload:{kind:'ice',to:liveCoHostId,from:currentUser.id,candidate:e.candidate}});};
    await pc.setRemoteDescription(payload.description);const answer=await pc.createAnswer();await pc.setLocalDescription(answer);
    await channel.send({type:'broadcast',event:'cohost-signal',payload:{kind:'answer',to:liveCoHostId,from:currentUser.id,description:pc.localDescription}});
  }else if(payload.kind==='ice'&&liveCoHostPc&&payload.candidate){try{await liveCoHostPc.addIceCandidate(payload.candidate)}catch(e){console.warn(e)}}
}

async function sendLiveSignal(channel,payload){try{await channel.send({type:'broadcast',event:'signal',payload});}catch(e){console.warn('Live signaling:',e);}}
async function handleHostSignal(payload,channel){
  if(payload.kind==='join'){
    if(livePeers.size>=4){await sendLiveSignal(channel,{kind:'full',to:payload.from});return;}
    const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});livePeers.set(payload.from,pc);
    liveLocalStream.getTracks().forEach(track=>pc.addTrack(track,liveLocalStream));
    pc.onicecandidate=e=>{if(e.candidate)sendLiveSignal(channel,{kind:'ice',to:payload.from,candidate:e.candidate});};
    pc.onconnectionstatechange=()=>{if(['failed','closed','disconnected'].includes(pc.connectionState)){pc.close();livePeers.delete(payload.from);$('#live-viewer-count')?.replaceChildren(document.createTextNode('● '+livePeers.size+' penonton'));}};
    const offer=await pc.createOffer();await pc.setLocalDescription(offer);await sendLiveSignal(channel,{kind:'offer',to:payload.from,description:pc.localDescription});$('#live-viewer-count').textContent='● '+livePeers.size+' penonton';
  }else{const pc=livePeers.get(payload.from);if(!pc)return;if(payload.kind==='answer')await pc.setRemoteDescription(payload.description);if(payload.kind==='ice'&&payload.candidate)try{await pc.addIceCandidate(payload.candidate)}catch(e){console.warn(e)}}
}
async function handleViewerSignal(payload,channel){
  if(payload.kind==='full'){toast('Siaran sudah mencapai batas penonton beta.');await endLive(false);return;}
  if(payload.kind==='offer'){
    if(liveViewerPc)return;const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});liveViewerPc=pc;
    pc.ontrack=e=>{const video=$('#live-video');if(video)video.srcObject=e.streams[0];};
    pc.onicecandidate=e=>{if(e.candidate)sendLiveSignal(channel,{kind:'ice',to:liveViewerId,from:currentUser.id,candidate:e.candidate});};
    await pc.setRemoteDescription(payload.description);const answer=await pc.createAnswer();await pc.setLocalDescription(answer);await sendLiveSignal(channel,{kind:'answer',to:liveViewerId,from:currentUser.id,description:pc.localDescription});
  }else if(payload.kind==='ice'&&liveViewerPc&&payload.candidate){try{await liveViewerPc.addIceCandidate(payload.candidate)}catch(e){console.warn(e)}}
}
async function joinLive(id,hostId){
  const {data:stream,error}=await supabase.from('live_streams').select('*').eq('id',id).eq('status','live').single();if(error){toast('Siaran sudah berakhir atau tidak tersedia.');await loadLiveList();return;}
  if(hostId===currentUser.id){toast('Ini siaran Anda sendiri.');return;}await showLiveRoom(stream,false);
}
async function loadLiveComments(streamId){
  const {data,error}=await supabase.from('live_comments').select('id,user_id,body,created_at').eq('stream_id',streamId).order('created_at',{ascending:true}).limit(80);if(error){toast('Komentar live: '+error.message);return;}
  const ids=[...new Set((data||[]).map(x=>x.user_id))];let profiles=[];if(ids.length){const r=await supabase.from('profiles').select('id,display_name').in('id',ids);if(!r.error)profiles=r.data||[];}const names=new Map(profiles.map(x=>[x.id,x.display_name||'Anggota']));$('#live-comments').innerHTML=(data||[]).map(x=>`<p><strong>${safeText(names.get(x.user_id)||'Anggota')}</strong> ${safeText(x.body)}</p>`).join('')||'<p class="muted tiny">Belum ada komentar.</p>';
}
async function appendLiveComment(comment){const {data}=await supabase.from('profiles').select('display_name').eq('id',comment.user_id).maybeSingle();const box=$('#live-comments');if(!box)return;box.insertAdjacentHTML('beforeend',`<p><strong>${safeText(data?.display_name||'Anggota')}</strong> ${safeText(comment.body)}</p>`);box.scrollTop=box.scrollHeight;}
async function loadLiveGifts(streamId){
  const {data,error}=await supabase.from('live_gifts').select('id,sender_id,emoji,label,created_at').eq('stream_id',streamId).order('created_at',{ascending:true}).limit(40);
  if(error){console.warn('Live gifts:',error.message);return;}
  for(const gift of (data||[]))await appendLiveGift(gift,false);
}
async function appendLiveGift(gift,animate=true){
  const box=$('#live-gift-feed');if(!box)return;
  const {data}=await supabase.from('profiles').select('display_name').eq('id',gift.sender_id).maybeSingle();
  const item=document.createElement('div');item.className='live-gift-item';
  item.textContent=`${gift.emoji||'🎁'} ${data?.display_name||'Anggota'} mengirim ${gift.label||'apresiasi'}`;
  box.appendChild(item);while(box.children.length>6)box.firstElementChild.remove();
  if(animate){item.classList.add('is-new');showLiveReaction(gift.emoji||'🎁',data?.display_name||'Anggota');}
}
function showLiveReaction(emoji,name){
  const wrap=$('.live-video-wrap');if(!wrap)return;
  const el=document.createElement('span');el.className='live-floating-reaction';el.textContent=emoji;
  el.setAttribute('aria-label',`Reaksi ${name}: ${emoji}`);wrap.appendChild(el);
  window.setTimeout(()=>el.remove(),2200);
}
async function endLive(isHost){
  const id=liveStreamId;const wasHost=liveHost;closeLiveResources();
  if(wasHost&&id){const {error}=await supabase.from('live_streams').update({status:'ended',ended_at:new Date().toISOString()}).eq('id',id).eq('host_id',currentUser.id);if(error)toast('Siaran ditutup lokal, status server gagal diperbarui: '+error.message);else toast('Siaran langsung telah berakhir.');}
  await loadLiveView();
}

async function setView(view){
  if(view!=="live"&&(liveStreamId||liveLocalStream||liveViewerPc)){const id=liveStreamId,wasHost=liveHost;closeLiveResources();if(wasHost&&id)await supabase.from("live_streams").update({status:"ended",ended_at:new Date().toISOString()}).eq("id",id).eq("host_id",currentUser.id);}
  if(view!=="messages"&&activeChatUser){activeChatUser=null;closeTypingChannel();}
  const titles={home:"Beranda",explore:"Jelajahi anggota",reels:"Reels",live:"Live Streaming",friends:"Teman",messages:"Pesan",notifications:"Notifikasi",profile:"Profil"};
  $("#page-title").textContent=titles[view]||"Beranda";
  document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  closeMobileMenu();
  if(view==="home"){await Promise.all([loadFeed(),loadStories()]);}
  if(view==="reels") await loadReels();
  if(view==="live") await loadLiveView();
  if(view==="explore") await loadExplore();
  if(view==="friends") await loadFriendsView();
  if(view==="messages") await loadChatHome();
  if(view==="notifications") await loadNotifications();
  if(view==="profile"){const {data,error}=await supabase.from("posts").select("*").eq("user_id",myId()).order("created_at",{ascending:false});$("#feed").innerHTML=`<div class="panel profile-main-card"><div class="profile-cover-banner" style="${currentProfile.cover_url?`background-image:url(\'${safeText(currentProfile.cover_url)}\')`:""}"></div><div class="profile-main-avatar">${avatarHTML(currentProfile)}</div><h2>${safeText(currentProfile.display_name)}</h2><p>${safeText(currentProfile.bio||"Belum ada bio.")}</p><button class="primary-btn" id="edit-profile">Edit profil</button><p class="muted tiny">${data?.length||0} postingan</p></div><div id="profile-reels-area" class="panel profile-reels-area"><div class="profile-reels-tabs"><button type="button" class="text-btn" id="profile-own-reels">Reels saya</button><button type="button" class="text-btn" id="profile-saved-reels">Reels tersimpan</button></div><div id="profile-reels-content"></div></div><section id="profile-posts"><h3>Postingan saya</h3>${error?`<div class="empty-state">Gagal memuat postingan: ${safeText(error.message)}</div>`:data?.length?data.map(ownPostHTML).join(""):'<div class="empty-state">Belum ada postingan.</div>'}</section>`;$("#edit-profile").onclick=openProfile;const area=$("#profile-reels-content");await renderProfileReels(currentUser.id,area);$("#profile-saved-reels").onclick=()=>{area.innerHTML="";renderProfileReels(currentUser.id,area,{savedOnly:true});};$("#profile-own-reels").onclick=()=>{area.innerHTML="";renderProfileReels(currentUser.id,area);};}
}

async function showMemberProfile(memberId){
  const [{data:profile,error},{data:posts},{data:memberReels}] = await Promise.all([
    supabase.from("profiles").select("id,display_name,bio,avatar_url,cover_url,created_at").eq("id",memberId).single(),
    supabase.from("posts").select("id,caption,media_url,media_type,created_at").eq("user_id",memberId).eq("visibility","public").order("created_at",{ascending:false}).limit(12),
    supabase.from("reels").select("id,user_id,video_url,caption,created_at").eq("user_id",memberId).order("created_at",{ascending:false}).limit(20)
  ]);
  if(error){toast(error.message);return;}
  const feed=$("#feed");
  feed.innerHTML=`<section class="panel member-profile"><div class="profile-cover-banner member-cover" style="${profile.cover_url?`background-image:url(\'${safeText(profile.cover_url)}\')`:""}"></div>${avatarHTML(profile)}<h2>${safeText(profile.display_name||"Anggota")}</h2><p>${safeText(profile.bio||"Belum ada bio.")}</p><button class="text-btn" id="back-friends">Kembali ke Teman</button></section>`+
    ((posts||[]).map(p=>`<article class="post-card"><div class="post-caption">${safeText(p.caption||"")}</div>${p.media_type==="video"?`<video class="post-video" controls src="${safeText(p.media_url)}"></video>`:`<img class="post-media" src="${safeText(p.media_url)}" alt="Postingan anggota">`}</article>`).join("")||'<p class="muted tiny">Belum ada postingan publik.</p>');
  const reelSection=document.createElement("section");reelSection.className="member-reels-grid";reelSection.innerHTML='<h3>Reels anggota</h3>'+((memberReels||[]).map(r=>`<article class="profile-reel-item"><video controls playsinline preload="metadata" src="${safeText(r.video_url)}"></video><p>${safeText(r.caption||"")}</p></article>`).join("")||'<p class="muted tiny">Belum ada Reels publik.</p>');feed.appendChild(reelSection);
  $("#back-friends").onclick=()=>loadFriendsView();
}

function openCreate(){if(!currentUser)return toast("Silakan masuk terlebih dahulu.");$("#post-message").textContent="";$("#create-dialog").showModal()}
function openProfile(){$("#profile-cover-file").value="";$("#profile-cover-preview").style.backgroundImage=currentProfile.cover_url?`url("${safeText(currentProfile.cover_url)}")`:"";$("#profile-name").value=currentProfile.display_name||"";$("#profile-bio").value=currentProfile.bio||"";$("#profile-message").textContent="";$("#profile-photo-file").value="";$("#profile-photo-preview").innerHTML=currentProfile.avatar_url?`<img src="${safeText(currentProfile.avatar_url)}" alt="Pratinjau foto">`:safeText(initials(currentProfile.display_name));$("#profile-dialog").showModal()}
async function toggleLike(postId,button){
  const {data}=await supabase.from("likes").select("post_id").eq("post_id",postId).eq("user_id",currentUser.id).maybeSingle();
  const result=data?await supabase.from("likes").delete().eq("post_id",postId).eq("user_id",currentUser.id):await supabase.from("likes").insert({post_id:postId,user_id:currentUser.id});
  if(result.error){toast(result.error.message);return} await loadFeed();await updateNotificationBadge();
}
async function openComments(postId){
  activeCommentPost=postId;
  const list=$("#comments-list");
  list.innerHTML='<p class="muted">Memuat komentar...</p>';
  $("#comment-dialog").showModal();

  // Ambil komentar secara mandiri agar kegagalan relasi profil tidak menyembunyikan isi komentar.
  const {data:comments,error}=await supabase.from("comments")
    .select("id,body,user_id,created_at")
    .eq("post_id",postId)
    .order("created_at",{ascending:true});
  if(error){
    list.innerHTML=`<p class="muted">Gagal memuat komentar: ${safeText(error.message)}</p>`;
    return;
  }
  if(!comments?.length){
    list.innerHTML='<p class="muted tiny">Belum ada komentar.</p>';
    return;
  }

  const userIds=[...new Set(comments.map(c=>c.user_id).filter(Boolean))];
  let profiles=[];
  if(userIds.length){
    const result=await supabase.from("profiles").select("id,display_name").in("id",userIds);
    if(!result.error) profiles=result.data||[];
  }
  const names=new Map(profiles.map(p=>[p.id,p.display_name]));
  list.innerHTML=comments.map(c=>
    `<div class="comment"><strong>${safeText(names.get(c.user_id)||"Anggota Dehagram")}</strong>${safeText(c.body)}</div>`
  ).join("");
}
$("#toggle-auth").onclick=()=>{signUpMode=!signUpMode;$("#name-field").classList.toggle("hidden",!signUpMode);$("#auth-submit").textContent=signUpMode?"Daftar dengan Email":"Masuk dengan Email";$("#toggle-auth").textContent=signUpMode?"Masuk":"Daftar";$("#auth-prompt").textContent=signUpMode?"Sudah punya akun?":"Belum punya akun?";$("#auth-message").textContent=""};
$("#auth-form").onsubmit=async e=>{
  e.preventDefault();const message=$("#auth-message");message.textContent="Memproses...";
  const email=$("#email").value.trim(),password=$("#password").value;
  try{
    if(signUpMode){
      const credential=await createUserWithEmailAndPassword(firebaseAuth,email,password);
      const displayName=$("#display-name").value.trim()||email.split("@")[0];
      await updateProfile(credential.user,{displayName});
      try{await sendEmailVerification(credential.user)}catch(verificationError){console.warn("Email verifikasi tidak terkirim:",verificationError)}
      message.textContent="Akun berhasil dibuat. Silakan periksa email untuk verifikasi.";
    }else{
      await signInWithEmailAndPassword(firebaseAuth,email,password);
      message.textContent="Login berhasil. Membuka Dehagram...";
    }
  }catch(error){message.textContent=authErrorMessage(error)}
};
const googleProvider=new GoogleAuthProvider();
googleProvider.setCustomParameters({prompt:"select_account"});
$("#google-login-btn").onclick=async()=>{
  const message=$("#auth-message");message.textContent="Membuka login Google...";
  try{await signInWithPopup(firebaseAuth,googleProvider);message.textContent="Login Google berhasil. Membuka Dehagram..."}
  catch(error){message.textContent=authErrorMessage(error)}
};
function authErrorMessage(error){
  const messages={"auth/email-already-in-use":"Email sudah terdaftar. Silakan masuk.","auth/invalid-email":"Format email tidak valid.","auth/weak-password":"Password minimal 6 karakter.","auth/invalid-credential":"Email atau password salah.","auth/user-not-found":"Akun tidak ditemukan. Silakan daftar terlebih dahulu.","auth/popup-closed-by-user":"Jendela login Google ditutup sebelum selesai.","auth/unauthorized-domain":"Domain website belum ditambahkan ke Firebase Authentication → Settings → Authorized domains."};
  return messages[error?.code]||error?.message||"Login gagal. Silakan coba lagi.";
}
function setSidebarCollapsed(collapsed){
  const isCollapsed=Boolean(collapsed&&currentUser);
  document.body.classList.toggle("sidebar-collapsed",isCollapsed);
  $("#sidebar-toggle")?.setAttribute("aria-expanded",String(!isCollapsed));
  $("#sidebar-reopen")?.setAttribute("aria-expanded",String(!isCollapsed));
  if(currentUser){
    localStorage.setItem("dehagram_sidebar_collapsed",isCollapsed?"1":"0");
  }
}
async function startApp(){
  if(!currentUser)return showAuth();
  try{
    await loadProfile();
    showApp();
    setSidebarCollapsed(localStorage.getItem("dehagram_sidebar_collapsed")==="1");
    subscribeNotifications();
    subscribePresence();
    await refresh();
  }catch(e){toast(e.message);showAuth()}
}
$("#logout-btn").onclick=async()=>{closeLiveResources();closeMobileMenu();if(notificationChannel){supabase.removeChannel(notificationChannel);notificationChannel=null;}if(messageChannel){supabase.removeChannel(messageChannel);messageChannel=null;}if(presenceChannel){supabase.removeChannel(presenceChannel);presenceChannel=null;}closeTypingChannel();onlineUserIds=new Set();await signOut(firebaseAuth);currentUser=null;showAuth()};
$("#story-form").onsubmit=async e=>{
  e.preventDefault();
  const file=$("#story-file").files[0];if(!file)return;
  const isVideo=file.type.startsWith("video/");
  const allowed=["image/jpeg","image/png","image/webp","image/gif","video/mp4","video/webm"];
  if(!allowed.includes(file.type)){$("#story-message").textContent="Format file tidak didukung. Gunakan JPG, PNG, WEBP, GIF, MP4, atau WEBM.";return;}
  const max=isVideo?30*1024*1024:10*1024*1024;
  if(file.size>max){$("#story-message").textContent=isVideo?"Ukuran video maksimal 30 MB.":"Ukuran foto maksimal 10 MB.";return;}
  $("#story-message").textContent="Mengunggah Story...";
  const ext=(file.name.split(".").pop()|| (isVideo?"mp4":"jpg")).toLowerCase();
  const path=`${currentUser.id}/${crypto.randomUUID()}.${ext}`;
  const upload=await supabase.storage.from("story-media").upload(path,file,{upsert:false,contentType:file.type});
  if(upload.error){$("#story-message").textContent="Gagal mengunggah: "+upload.error.message;return;}
  const {data:urlData}=supabase.storage.from("story-media").getPublicUrl(path);
  const {error}=await supabase.from("stories").insert({user_id:currentUser.id,media_url:urlData.publicUrl,media_type:isVideo?"video":"image",caption:$("#story-caption").value.trim()}).select().single();
  if(error){await supabase.storage.from("story-media").remove([path]);$("#story-message").textContent="Gagal menyimpan Story: "+error.message;return;}
  $("#story-create-dialog").close();$("#story-form").reset();toast("Story berhasil dibagikan dan akan tayang 24 jam.");await loadStories();
};
$("#story-view-close").onclick=closeStoryViewer;
$("#story-save-highlight").onclick=saveStoryToHighlight;
$("#story-view-dialog").addEventListener("close",()=>{stopStoryViewerTimer();activeStoryItems=[];activeStoryIndex=0;activeHighlightMode=false;});
$("#story-view-next").onclick=nextStory;
$("#story-view-prev").onclick=previousStory;
$("#story-delete").onclick=async()=>{
  const story=activeStoryItems[activeStoryIndex];if(!story||story.user_id!==currentUser.id)return;
  if(!confirm("Hapus Story ini?"))return;
  const {error}=await supabase.from("stories").delete().eq("id",story.id).eq("user_id",currentUser.id);
  if(error){toast("Gagal menghapus Story: "+error.message);return;}
  toast("Story dihapus.");
  activeStoryItems.splice(activeStoryIndex,1);
  if(activeStoryItems.length){activeStoryIndex=Math.min(activeStoryIndex,activeStoryItems.length-1);await renderActiveStory();}
  else closeStoryViewer();
  await loadStories();
};
$("#open-create").onclick=openCreate;$("#mobile-create").onclick=openCreate;$("#mobile-create-bottom").onclick=openCreate;$("#mobile-notifications").onclick=()=>setView("notifications");
$("#mobile-menu-toggle").onclick=()=>document.body.classList.contains("menu-open")?closeMobileMenu():openMobileMenu();
$("#sidebar-toggle")?.addEventListener("click",()=>setSidebarCollapsed(!document.body.classList.contains("sidebar-collapsed")));
$("#sidebar-reopen")?.addEventListener("click",()=>setSidebarCollapsed(false));
$("#sidebar-close").onclick=closeMobileMenu;$("#sidebar-backdrop").onclick=closeMobileMenu;
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeMobileMenu()});
$("#refresh-feed").onclick=refresh;$("#find-people").onclick=()=>setView("explore");
$("#admin-link").onclick=()=>toast("Panel admin akan diaktifkan setelah role administrator dikonfigurasi.");
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));
document.body.addEventListener("click",async e=>{
  const joinLiveButton=e.target.closest("[data-join-live]");if(joinLiveButton){await joinLive(joinLiveButton.dataset.joinLive,joinLiveButton.dataset.liveHost);return;}
  const reelShare=e.target.closest("[data-reel-story]");if(reelShare){await shareReelToStory(reelShare.dataset.reelStory);return;}
  const reelSave=e.target.closest("[data-reel-save]");if(reelSave){await toggleSavedReel(reelSave.dataset.reelSave);return;}
  const reelProfile=e.target.closest("[data-reel-profile]");if(reelProfile){await showMemberProfile(reelProfile.dataset.reelProfile);return;}
  const reelLike=e.target.closest("[data-reel-like]");if(reelLike){await toggleReelLike(reelLike.dataset.reelLike);return;}
  const reelComment=e.target.closest("[data-reel-comment]");if(reelComment){const card=reelComment.closest(".reel-card");card?.querySelector(".reel-comment-form input")?.focus();return;}
  const addStory=e.target.closest("[data-add-story]");if(addStory){openCreateStory();return;}
  const storyReaction=e.target.closest("[data-story-reaction]");if(storyReaction){const story=activeStoryItems[activeStoryIndex];if(story)await setStoryReaction(story,storyReaction.dataset.storyReaction);return;}
  const highlightDelete=e.target.closest("[data-highlight-delete]");if(highlightDelete){e.stopPropagation();await deleteHighlight(highlightDelete.dataset.highlightDelete);return;}
  const highlightOpen=e.target.closest("[data-open-highlight]");if(highlightOpen){await openHighlight(highlightOpen.dataset.openHighlight);return;}
  const storyUser=e.target.closest("[data-story-user]");if(storyUser){await openStoryUser(storyUser.dataset.storyUser);return;}
  const postEdit=e.target.closest("[data-post-edit]");if(postEdit){openEditPost(postEdit);return;}
  const postDelete=e.target.closest("[data-post-delete]");if(postDelete){await deletePost(postDelete.dataset.postDelete,postDelete.dataset.media);return;}
  const like=e.target.closest("[data-like]");if(like)await toggleLike(like.dataset.like,like);
  const comment=e.target.closest("[data-comment]");if(comment)await openComments(comment.dataset.comment);
  const friendAction=e.target.closest("[data-friend-action]");if(friendAction){await handleFriendAction(friendAction);return;}
  const trendingTag=e.target.closest("[data-trending-tag]");if(trendingTag){const tag=trendingTag.dataset.trendingTag;await loadExplore("#"+tag,"all");return;}
  const exploreType=e.target.closest("[data-explore-type]");if(exploreType){await loadExplore($("#explore-search")?.value||"",exploreType.dataset.exploreType);return;}
  const explorePost=e.target.closest("[data-explore-open-post]");if(explorePost){const id=explorePost.dataset.exploreOpenPost;await setView("home");document.querySelector(`[data-post="${id}"]`)?.scrollIntoView({behavior:"smooth",block:"center"});return;}
  const exploreReel=e.target.closest("[data-explore-open-reel]");if(exploreReel){const id=exploreReel.dataset.exploreOpenReel;await setView("reels");document.querySelector(`[data-reel-card="${id}"]`)?.scrollIntoView({behavior:"smooth",block:"center"});return;}
  const memberProfile=e.target.closest("[data-profile-member]");if(memberProfile){await showMemberProfile(memberProfile.dataset.profileMember);return;}
  const follow=e.target.closest("[data-follow]");if(follow){
    const id=follow.dataset.follow;const {data}=await supabase.from("follows").select("follower_id").eq("follower_id",currentUser.id).eq("following_id",id).maybeSingle();
    const res=data?await supabase.from("follows").delete().eq("follower_id",currentUser.id).eq("following_id",id):await supabase.from("follows").insert({follower_id:currentUser.id,following_id:id});
    if(res.error)toast(res.error.message);else {loadSuggestions();updateNotificationBadge();}
  }
});
document.addEventListener("submit",async e=>{
  const exploreForm=e.target.closest("#explore-search-form");if(exploreForm){e.preventDefault();await searchExplore($("#explore-search")?.value||"","all");return;}
  const form=e.target.closest("[data-reel-comment-form]");if(!form)return;e.preventDefault();
  const body=form.elements.body.value.trim();if(!body)return;
  const {error}=await supabase.from("reel_comments").insert({reel_id:form.dataset.reelCommentForm,user_id:currentUser.id,body});
  if(error){toast(error.message);return;}await loadReels();
});
document.addEventListener("play",e=>{const video=e.target.closest("video.reel-video");if(video&&video.dataset.viewTracked!=="yes"){video.dataset.viewTracked="yes";addReelView(video.closest("[data-reel-card]").dataset.reelCard);}},true);
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>$("#"+b.dataset.close).close());
$("#reel-form").onsubmit=async e=>{
  e.preventDefault();const file=$("#reel-file").files[0];if(!file)return;
  if(!file.type.startsWith("video/")){ $("#reel-message").textContent="Pilih file video.";return; }
  if(file.size>100*1024*1024){$("#reel-message").textContent="Ukuran video maksimal 100 MB.";return;}
  $("#reel-message").textContent="Mengunggah video...";
  const ext=(file.name.split(".").pop()||"mp4").toLowerCase(),path=`${currentUser.id}/${crypto.randomUUID()}.${ext}`;
  const up=await supabase.storage.from("reel-media").upload(path,file,{upsert:false,contentType:file.type});
  if(up.error){$("#reel-message").textContent="Gagal mengunggah: "+up.error.message;return;}
  const {data:urlData}=supabase.storage.from("reel-media").getPublicUrl(path);
  const ins=await supabase.from("reels").insert({user_id:currentUser.id,video_url:urlData.publicUrl,caption:$("#reel-caption").value.trim()});
  if(ins.error){await supabase.storage.from("reel-media").remove([path]);$("#reel-message").textContent="Gagal menyimpan Reels: "+ins.error.message;return;}
  $("#reel-create-dialog").close();$("#reel-form").reset();toast("Reels berhasil dibagikan.");await setView("reels");
};
$("#post-form").onsubmit=async e=>{
  e.preventDefault();const file=$("#post-file").files[0];if(!file)return;
  if(file.size>50*1024*1024){$("#post-message").textContent="Ukuran file maksimal 50 MB.";return}
  $("#post-message").textContent="Mengunggah...";
  const ext=file.name.split(".").pop().toLowerCase(),path=`${currentUser.id}/${crypto.randomUUID()}.${ext}`;
  const up=await supabase.storage.from("post-media").upload(path,file,{upsert:false,contentType:file.type});
  if(up.error){$("#post-message").textContent=up.error.message;return}
  const {data:urlData}=supabase.storage.from("post-media").getPublicUrl(path);
  const ins=await supabase.from("posts").insert({user_id:currentUser.id,media_url:urlData.publicUrl,media_type:file.type.startsWith("video/")?"video":"image",caption:$("#post-caption").value.trim()});
  if(ins.error){$("#post-message").textContent=ins.error.message;return}
  $("#create-dialog").close();$("#post-form").reset();toast("Postingan berhasil dibagikan.");await loadFeed();
};
$("#edit-post-form").onsubmit=saveEditPost;
$("#comment-form").onsubmit=async e=>{
  e.preventDefault();const body=$("#comment-input").value.trim();if(!body)return;
  const {error}=await supabase.from("comments").insert({post_id:activeCommentPost,user_id:currentUser.id,body});
  if(error){toast(error.message);return}$("#comment-input").value="";await openComments(activeCommentPost);await loadFeed();await updateNotificationBadge();
};
$("#profile-photo-file").onchange=()=>{
  const file=$("#profile-photo-file").files?.[0];if(!file)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)){toast("Gunakan foto JPG, PNG, atau WEBP.");$("#profile-photo-file").value="";return;}
  if(file.size>5*1024*1024){toast("Ukuran foto maksimal 5 MB.");$("#profile-photo-file").value="";return;}
  const reader=new FileReader();reader.onload=()=>{$("#profile-photo-preview").innerHTML=`<img src="${reader.result}" alt="Pratinjau foto">`;};reader.readAsDataURL(file);
};
$("#profile-cover-file").onchange=()=>{
  const file=$("#profile-cover-file").files?.[0];if(!file)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)){toast("Gunakan foto JPG, PNG, atau WEBP.");$("#profile-cover-file").value="";return;}
  if(file.size>5*1024*1024){toast("Ukuran foto sampul maksimal 5 MB.");$("#profile-cover-file").value="";return;}
  const reader=new FileReader();reader.onload=()=>{$("#profile-cover-preview").style.backgroundImage=`url("${reader.result}")`;};reader.readAsDataURL(file);
};
$("#profile-form").onsubmit=async e=>{
  e.preventDefault();const message=$("#profile-message");message.textContent="Menyimpan profil...";
  let avatarUrl=currentProfile.avatar_url||null,coverUrl=currentProfile.cover_url||null;const file=$("#profile-photo-file").files?.[0],coverFile=$("#profile-cover-file").files?.[0];let uploadedPath=null,coverPath=null;
  if(file){const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";uploadedPath=`${currentUser.id}/${crypto.randomUUID()}.${ext}`;
    const up=await supabase.storage.from("avatar-media").upload(uploadedPath,file,{upsert:false,contentType:file.type});
    if(up.error){message.textContent="Gagal upload foto: "+up.error.message;return;}
    avatarUrl=supabase.storage.from("avatar-media").getPublicUrl(uploadedPath).data.publicUrl;
  }
  if(coverFile){const ext=coverFile.type==="image/png"?"png":coverFile.type==="image/webp"?"webp":"jpg";coverPath=`${currentUser.id}/${crypto.randomUUID()}.${ext}`;
    const up=await supabase.storage.from("cover-media").upload(coverPath,coverFile,{upsert:false,contentType:coverFile.type});
    if(up.error){if(uploadedPath)await supabase.storage.from("avatar-media").remove([uploadedPath]);message.textContent="Gagal upload foto sampul: "+up.error.message;return;}
    coverUrl=supabase.storage.from("cover-media").getPublicUrl(coverPath).data.publicUrl;
  }
  const {data,error}=await supabase.from("profiles").update({cover_url:coverUrl,display_name:$("#profile-name").value.trim(),bio:$("#profile-bio").value.trim(),avatar_url:avatarUrl,updated_at:new Date().toISOString()}).eq("id",currentUser.id).select().single();
  if(error){if(uploadedPath)await supabase.storage.from("avatar-media").remove([uploadedPath]);if(coverPath)await supabase.storage.from("cover-media").remove([coverPath]);message.textContent=error.message;return;}
  const oldUrl=currentProfile.avatar_url,oldCoverUrl=currentProfile.cover_url;currentProfile=data;$("#mini-name").textContent=data.display_name;$("#mini-avatar").innerHTML=data.avatar_url?`<img src="${safeText(data.avatar_url)}" alt="Foto profil">`:safeText(initials(data.display_name));$("#profile-dialog").close();toast("Profil, foto profil, dan sampul berhasil diperbarui.");
  const active=document.querySelector('.nav-item.active')?.dataset.view;if(active==="profile")await setView("profile");
  if(coverFile&&oldCoverUrl&&oldCoverUrl.includes("/cover-media/")){const oldPath=oldCoverUrl.split("/cover-media/").pop().split("?")[0];if(oldPath)await supabase.storage.from("cover-media").remove([decodeURIComponent(oldPath)]);}
  if(file&&oldUrl&&oldUrl.includes("/avatar-media/")){const oldPath=oldUrl.split("/avatar-media/").pop().split("?")[0];if(oldPath)await supabase.storage.from("avatar-media").remove([decodeURIComponent(oldPath)]);}
};
onAuthStateChanged(firebaseAuth,async user=>{
  firebaseUser=user;currentUser=user;
  if(user){$("#auth-message").textContent="";await startApp()}else{currentProfile=null;showAuth()}
});
