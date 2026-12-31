// One active interface per browser tab. Missing preferences (including
// saves from the first edition) always start in English.
export let german=false;
export const t=(en,de)=>german?de:en;
export function setLanguage(value){
  german=value===1;
}
export function lineText(line,options){
  const choice=options?.subtitleLanguage;
  const useGerman=choice===2||(!choice&&german);
  return useGerman?line.de:line.speech;
}
export const lineRole=line=>line.mode==='data'?line.role+t(' · Data',' · Daten'):line.role;
export const showLine=(line,options)=>line&&(line.mode==='data'||options.captions)?line:null;
