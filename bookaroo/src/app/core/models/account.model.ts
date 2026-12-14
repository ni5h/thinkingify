import { Student } from './student.model';

// The grown-up who signed in with Google.
export interface Parent {
  name: string;
  email: string;
  isAdmin: boolean; // can approve children and add schools
}

// What the server says about who is using this device.
export interface SessionInfo {
  practiceMode: boolean;
  googleClientId: string;
  parent: Parent | null;
  children: Student[];
  student: Student | null; // the child using Bookaroo right now
}

export interface NewChild {
  name: string;
  school: string;
  className: string;
  section: string;
  consent: boolean;
}

// What the approvals page shows.
export interface ChildToApprove {
  child: Student;
  parentName: string;
  parentEmail: string;
}

export interface AdminInfo {
  schools: string[];
  children: ChildToApprove[];
}
