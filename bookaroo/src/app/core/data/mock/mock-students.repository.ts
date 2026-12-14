import { Injectable } from '@angular/core';
import { Student } from '../../models/student.model';
import { AvatarParts, StudentsRepository } from '../students.repository';

// 🎭 The pretend students! These are all made up, so no real kid's information
// is ever in the app. Neo, you can change their names and emojis.
const PRETEND_SCHOOL = 'Maple Tree School';

const PRETEND_STUDENTS: Student[] = [
  { id: 's1', name: 'Aarav', school: PRETEND_SCHOOL, className: '4', section: 'A', avatar: '🦊', status: 'approved' },
  { id: 's2', name: 'Meher', school: PRETEND_SCHOOL, className: '4', section: 'B', avatar: '🦉', status: 'approved' },
  { id: 's3', name: 'Tara', school: PRETEND_SCHOOL, className: '5', section: 'A', avatar: '🐬', status: 'approved' },
  { id: 's4', name: 'Rohan', school: PRETEND_SCHOOL, className: '5', section: 'C', avatar: '🐯', status: 'approved' },
  { id: 's5', name: 'Zoya', school: PRETEND_SCHOOL, className: '6', section: 'B', avatar: '🦋', status: 'approved' },
  // Zoravar's school hasn't said yes yet, so Bookaroo must keep the door closed.
  { id: 's6', name: 'Zoravar', school: PRETEND_SCHOOL, className: '4', section: 'C', avatar: '🐢', status: 'waiting' },
];

@Injectable()
export class MockStudentsRepository extends StudentsRepository {
  list(): Promise<Student[]> {
    return Promise.resolve(PRETEND_STUDENTS);
  }

  async updateAvatar(studentId: string, parts: AvatarParts): Promise<Student | null> {
    const at = PRETEND_STUDENTS.findIndex((s) => s.id === studentId);
    if (at < 0) return null;
    PRETEND_STUDENTS[at] = { ...PRETEND_STUDENTS[at], ...parts };
    return PRETEND_STUDENTS[at];
  }
}
