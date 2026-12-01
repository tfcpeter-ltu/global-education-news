export const admissionsZones = ["preparing", "candidate", "graduated"] as const;
export type AdmissionsZone = typeof admissionsZones[number];
export const admissionsLabels: Record<AdmissionsZone, string> = {
  preparing: "準備升學名單",
  candidate: "候選名單",
  graduated: "畢業名單",
};
export function admissionsZone(student: { admissionsZone?: unknown; cohort?: unknown }): AdmissionsZone | "unverified" {
  const explicit = student.admissionsZone;
  if (admissionsZones.some(x => x === explicit)) return explicit as AdmissionsZone;
  const grade = typeof student.cohort === "string" ? student.cohort.trim() : "";
  if (/^(已畢業|高中畢業|畢業)$/.test(grade)) return "graduated";
  if (/^高三(?:[（(]諮詢表自填[）)])?$/.test(grade)) return "preparing";
  if (/^(國三|高一|高二)(?:[（(]諮詢表自填[）)])?$/.test(grade)) return "candidate";
  return "unverified";
}
