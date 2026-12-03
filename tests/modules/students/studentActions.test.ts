import { describe, expect, it } from 'vitest';
import { trainingStatusOptions } from '@/modules/students/utils/studentActions';
import type { StudentCard, TrainingStatus } from '@/store/api/endpoints/studentsApi';

const cardWithStatus = (trainingStatus: TrainingStatus): StudentCard => ({
  id: 'student-1',
  email: 'student@example.com',
  firstName: 'Олена',
  lastName: 'Коваль',
  role: 'STUDENT',
  status: 'ACTIVE',
  organizationId: 'org-1',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  student: {
    id: 'profile-1',
    userId: 'student-1',
    organizationId: 'org-1',
    trainingStatus,
    category: 'B',
    transmission: 'MANUAL',
  },
});

describe('trainingStatusOptions', () => {
  it('allows new students to start, drop, or archive training', () => {
    expect(trainingStatusOptions(cardWithStatus('NEW'))).toEqual([
      'ACTIVE',
      'DROPPED',
      'ARCHIVED',
    ]);
  });

  it('allows active students to drop or archive', () => {
    expect(trainingStatusOptions(cardWithStatus('ACTIVE'))).toEqual(['DROPPED', 'ARCHIVED']);
  });

  it('allows practice students to move to exam, drop, or archive', () => {
    expect(trainingStatusOptions(cardWithStatus('PRACTICE'))).toEqual([
      'EXAM',
      'DROPPED',
      'ARCHIVED',
    ]);
  });

  it('does not offer a manual transition from archived', () => {
    expect(trainingStatusOptions(cardWithStatus('ARCHIVED'))).toEqual([]);
  });
});
