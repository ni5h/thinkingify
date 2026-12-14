import { Injectable, signal } from '@angular/core';
import { Student } from '../models/student.model';

// Remembers who is using Bookaroo right now.
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly student = signal<Student | null>(null);

  // Screens read who's signed in through this.
  readonly current = this.student.asReadonly();

  // Lets a student in, but only if their school has approved them.
  // Answers true if they got in and false if they have to wait.
  signInAs(student: Student): boolean {
    if (student.status !== 'approved') {
      this.student.set(null);
      return false;
    }
    this.student.set(student);
    return true;
  }

  // Shows the newest version of the signed-in student, like after a new avatar.
  refresh(student: Student): void {
    if (this.student()?.id === student.id) this.student.set(student);
  }

  signOut(): void {
    this.student.set(null);
  }
}
