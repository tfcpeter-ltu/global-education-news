import Workspace from './workspace';
import AuthGate from './auth-gate';
import StudentEntryBanner from './student-entry-banner';
export default function Home(){return <><StudentEntryBanner/><AuthGate><Workspace/></AuthGate></>;}
