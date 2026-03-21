import { QueryBuilderConfig } from '../../middleware/queryBuilder';

export const questionsQueryValidation: QueryBuilderConfig = {
  searchableFields: ['questionText', 'explanation'],
  filterableFields: ['id', 'questionType', 'marks', 'examId', 'createdAt'],
  sortableFields: ['createdAt', 'updatedAt', 'marks', 'questionType'],
  selectableFields: [
    'id',
    'questionType',
    'questionText',
    'optionA',
    'optionB',
    'optionC',
    'optionD',
    'correctOption',
    'correctOptions',
    'natAnswer',
    'correctBoolean',
    'explanation',
    'marks',
    'examId',
    'organizationId',
    'createdAt',
    'updatedAt',
  ],
  defaultSort: '-createdAt',
  maxPageSize: 100,
  include: {
    exam: { select: { id: true, title: true } },
  },
};
