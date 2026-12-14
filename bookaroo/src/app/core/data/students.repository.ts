import { Student } from '../models/student.model';

export type AvatarParts = Pick<Student, 'avatar' | 'avatarColour' | 'avatarExtra'>;

// A "repository" is the app's helper for fetching information.
// Screens only talk to this helper, so they never need to know whether the
// information is pretend or comes from a real database.
export abstract class StudentsRepository {
  abstract list(): Promise<Student[]>;
  abstract updateAvatar(studentId: string, parts: AvatarParts): Promise<Student | null>;
}
