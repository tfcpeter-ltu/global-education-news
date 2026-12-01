import CounselingPortal from "../counseling-portal";
import StudentEntryBanner from "../student-entry-banner";
export default async function Page({ searchParams }: { searchParams: Promise<{ student?: string }> }) {
 const query=await searchParams;
 const studentId=typeof query.student==='string'&&/^[0-9a-f-]{36}$/i.test(query.student)?query.student:undefined;
 return <><StudentEntryBanner/><CounselingPortal studentId={studentId}/></>;
}
