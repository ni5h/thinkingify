import { Injectable, signal } from '@angular/core';
import { Student } from '../models/student.model';

// Remembers which child is using Bookaroo right now.
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly student = signal<Student | null>(null);
  private readonly pretend = signal(false);

  // Screens read who's using the app through this.
  readonly current = this.student.asReadonly();
  // True when it's a pretend student from practice mode, not a real child.
  readonly practising = this.pretend.asReadonly();

  // A real child, chosen by their parent. The server has already checked them.
  enter(child: Student): void {
    this.pretend.set(false);
    this.student.set(child);
  }

  // Practice mode: lets a pretend student in, but only if they're approved.
  // Answers true if they got in and false if they have to wait.
  signInAs(student: Student): boolean {
    if (student.status !== 'approved') {
      this.leave();
      return false;
    }
    this.pretend.set(true);
    this.student.set(student);
    return true;
  }

  // Shows the newest version of the student, like after a new avatar.
  refresh(student: Student): void {
    if (this.student()?.id === student.id) this.student.set(student);
  }

  leave(): void {
    this.pretend.set(false);
    this.student.set(null);
  }
}
