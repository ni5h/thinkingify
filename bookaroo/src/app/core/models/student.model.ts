// A "model" describes the SHAPE of one thing in your product.
// This says: every student in Bookaroo has these parts.
export interface Student {
  id: string;
  name: string;
  school: string;
  className: string; // like "4"
  section: string;   // like "B"
  avatar: string;    // the animal in their avatar
  avatarColour?: string; // the circle behind the animal
  avatarExtra?: string;  // the little extra in the corner, like 👑
  status: 'approved' | 'waiting' | 'declined'; // have they been allowed in yet?
}

// What you can see about OTHER students. Their school and whether they've been
// approved stay private.
export type PublicStudent = Omit<Student, 'school' | 'status'>;
