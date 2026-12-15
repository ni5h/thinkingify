import { inject, Injectable } from '@angular/core';
import { Student } from '../../models/student.model';
import { AvatarParts, AvatarResult, StudentsRepository } from '../students.repository';
import { ApiClient } from './api-client.service';

@Injectable()
export class HttpStudentsRepository extends StudentsRepository {
  private readonly api = inject(ApiClient);

  list(): Promise<Student[]> {
    return this.api.read('/practice/students');
  }

  async updateAvatar(parts: AvatarParts): Promise<AvatarResult> {
    const result = await this.api.write<Student>('PATCH', '/me/avatar', parts);
    return result.ok ? { ok: true, student: result.data } : result;
  }
}
