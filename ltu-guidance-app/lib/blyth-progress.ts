export type Assessment={title:string;score:number|null;weight?:number|null;raw?:string};
export type CourseRecord={key:string;title:string;code:string;snapshot:string;score:number|null;scoreKind:string;progress:number|null;status:string;statusNote:string;statusUpdatedAt?:number|null;present:boolean;needsReview?:boolean;assessments:Assessment[]};
export type CourseObservation={id:string;course_key:string;snapshot:string;source_time:string;data:CourseRecord};
export type BlythRoster={source_id:string;profile:{name:string;nameEn:string;school:string;grade:string;entryYear?:number;enrollmentStatus?:string;graduationStatus?:string};zone:'candidate'|'preparing'|'graduated';guidance_id:string|null;snapshot:string;updated_at:string};
export type ProgressArchive={roster:BlythRoster|null;observations:CourseObservation[]};
export function summarizeCourses(observations:CourseObservation[]){
 const groups=new Map<string,CourseObservation[]>();
 for(const o of observations){const items=groups.get(o.course_key)||[];items.push(o);groups.set(o.course_key,items);}
 return [...groups.entries()].map(([key,history])=>{
  history.sort((a,b)=>a.snapshot.localeCompare(b.snapshot)||a.source_time.localeCompare(b.source_time));
  const latest=history.at(-1)!,score=[...history].reverse().find(o=>typeof o.data.score==='number'),progress=[...history].reverse().find(o=>typeof o.data.progress==='number');
  const assessments=new Map<string,Assessment&{snapshot:string}>();
  for(const o of history)for(const a of o.data.assessments||[])if(typeof a.score==='number')assessments.set(a.title,{...a,snapshot:o.snapshot});
  return {key,latest,history,score:score?.data.score??null,scoreAsOf:score?.snapshot||'',progress:progress?.data.progress??null,progressAsOf:progress?.snapshot||'',assessments:[...assessments.values()]};
 });
}
