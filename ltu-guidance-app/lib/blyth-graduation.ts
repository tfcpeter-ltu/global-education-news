import type {BlythRoster} from './blyth-progress';

// OSSD entry year is distinct from the university intake year on a guidance case.
export function isBlythGraduate(profile: BlythRoster['profile'], today = new Date()): boolean {
  const local = today.toLocaleDateString('sv-SE', {timeZone:'Asia/Taipei'});
  const academicYear = Number(local.slice(0,4)) - (Number(local.slice(5,7)) < 9 ? 1 : 0);
  const entry = Number(profile.entryYear);
  return (Number.isInteger(entry) && entry >= 1990 && entry <= academicYear - 3)
    || /已超過三年/.test(profile.grade || '')
    || /^(已畢業|畢業)$/.test(profile.graduationStatus || '');
}

export function classifiedBlythRoster(roster: BlythRoster[], today = new Date()): BlythRoster[] {
  return roster.map(r => isBlythGraduate(r.profile, today) ? {...r, zone:'graduated'} : r);
}
