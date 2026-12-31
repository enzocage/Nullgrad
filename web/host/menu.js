// The menu uses the original MP3 frames, decoded by the Web Audio
// graph only on demand. Times are for the unplayed duration labels.
export const songs={
  home:{name:'Contracts',file:'music/contracts',seconds:117},
  armory:{name:'Frigid Scope',file:'music/frigid-scope',seconds:154},
  missions:{name:'Frigid Scope (1)',file:'music/frigid-scope-1',seconds:151}
};
export const menuSong=file=>Object.values(songs).find(song=>song.file===file);

// Keep the parent score when inspecting a unit or choosing equipment.
export function musicScene(name,trail,inMatch){
  if(['play','result','archive','loading','film'].includes(name))return name;
  if(inMatch)return 'pause';
  if(name==='pack')return 'armory';
  if(name==='robots')return trail.at(-1)==='armory'?'armory':'missions';
  return songs[name]?name:'home';
}
