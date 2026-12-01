import Workspace from './workspace';
import AuthGate from './auth-gate';

export default async function Home({searchParams}: {searchParams: Promise<{student?: string}>}) {
  const {student} = await searchParams;
  const studentId = typeof student === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(student) ? student : undefined;
  return <AuthGate requestedStudentId={studentId}><Workspace initialStudentId={studentId}/></AuthGate>;
}
