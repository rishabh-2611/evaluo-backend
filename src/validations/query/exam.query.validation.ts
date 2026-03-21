import { QueryBuilderConfig } from '../../middleware/queryBuilder';

export const examsQueryValidation: QueryBuilderConfig = {
  searchableFields: ['title', 'description'],
  filterableFields: ['id', 'title', 'status', 'createdAt', 'durationMinutes', 'passingScore'],
  sortableFields: ['title', 'status', 'createdAt', 'updatedAt', 'durationMinutes', 'passingScore'],
  selectableFields: [
    'id',
    'title',
    'description',
    'status',
    'startTime',
    'endTime',
    'durationMinutes',
    'passingScore',
    'negativeMarking',
    'negativeMarks',
    'organizationId',
    'creatorId',
    'createdAt',
    'updatedAt',
  ],
  defaultSort: '-createdAt',
  maxPageSize: 100,
  include: {
    creator: { select: { id: true, name: true, email: true } },
    questions: { select: { id: true, marks: true } },
    _count: { select: { questions: true, attempts: true } },
  },
};
