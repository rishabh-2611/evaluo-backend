import { QueryBuilderConfig } from '../../middleware/queryBuilder';

export const organizationsQueryValidation: QueryBuilderConfig = {
  searchableFields: ['name', 'contactEmail', 'website', 'address', 'contactNumber'],
  filterableFields: ['id', 'name', 'contactEmail', 'createdAt'],
  sortableFields: ['name', 'createdAt', 'updatedAt'],
  selectableFields: [
    'id',
    'name',
    'logo',
    'website',
    'contactEmail',
    'address',
    'contactNumber',
    'createdAt',
    'updatedAt',
  ],
  defaultSort: '-createdAt',
  maxPageSize: 100,
  include: {
    users: { select: { id: true, name: true, email: true, role: true } },
    exams: { select: { id: true, title: true, status: true } },
    invites: { select: { id: true, email: true, role: true, status: true } },
    _count: { select: { users: true, exams: true } },
  },
};
