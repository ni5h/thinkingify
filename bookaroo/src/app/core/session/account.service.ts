import { inject, Injectable, signal } from '@angular/core';
import { ApiClient, WriteResult } from '../data/http/api-client.service';
import { AdminInfo, NewChild, SessionInfo } from '../models/account.model';
import { SessionService } from './session.service';

// 🔑 The grown-up side of signing in: Google, choosing a child, adding a child.
// The sign-in itself is kept in a cookie that this code can't read, so nothing
// on the page can steal it.
@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly api = inject(ApiClient);
  private readonly session = inject(SessionService);
  private readonly latest = signal<SessionInfo | null>(null);

  readonly info = this.latest.asReadonly();

  // Asks the server who is signed in on this device.
  async load(): Promise<SessionInfo> {
    const info = await this.api.read<SessionInfo>('/session');
    this.apply(info);
    return info;
  }

  signInWithGoogle(idToken: string): Promise<WriteResult<SessionInfo>> {
    this.session.leave();
    return this.save('POST', '/session/google', { idToken });
  }

  // Choose which child is reading.
  pickChild(studentId: string): Promise<WriteResult<SessionInfo>> {
    this.session.leave();
    return this.save('PUT', '/session/student', { studentId });
  }

  addChild(child: NewChild): Promise<WriteResult<SessionInfo>> {
    return this.save('POST', '/family/children', child);
  }

  async signOut(): Promise<WriteResult<void>> {
    const result = await this.api.write('DELETE', '/session');
    if (result.ok) {
      this.session.leave();
      this.latest.set(null);
    }
    return result;
  }

  schools(): Promise<string[]> {
    return this.api.read('/family/schools');
  }

  adminInfo(): Promise<AdminInfo> {
    return this.api.read('/admin');
  }

  addSchool(name: string): Promise<WriteResult<AdminInfo>> {
    return this.api.write('POST', '/admin/schools', { name });
  }

  setChildStatus(childId: string, status: 'approved' | 'declined'): Promise<WriteResult<AdminInfo>> {
    return this.api.write('PATCH', `/admin/children/${encodeURIComponent(childId)}`, { status });
  }

  private async save(method: 'POST' | 'PUT', path: string, body: unknown): Promise<WriteResult<SessionInfo>> {
    const result = await this.api.write<SessionInfo>(method, path, body);
    if (result.ok) this.apply(result.data);
    return result;
  }

  private apply(info: SessionInfo): void {
    this.latest.set(info);
    if (this.session.practising()) return; // a pretend student stays until they leave
    if (info.student) this.session.enter(info.student);
    else this.session.leave();
  }
}
