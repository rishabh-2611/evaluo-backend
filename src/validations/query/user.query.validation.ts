import { QueryBuilderConfig } from '../../middleware/queryBuilder';

export const adminUsersQueryValidation: QueryBuilderConfig = {
  searchableFields: ['name', 'email'],
  filterableFields: ['id', 'name', 'email', 'role', 'createdAt'],
  sortableFields: ['name', 'email', 'role', 'createdAt', 'updatedAt'],
  selectableFields: ['id', 'email', 'name', 'role', 'organizationId', 'createdAt', 'updatedAt'],
  defaultSort: '-createdAt',
  maxPageSize: 100,
  include: {
    organization: { select: { id: true, name: true } },
  },
};

export const organizationUsersQueryValidation: QueryBuilderConfig = {
  searchableFields: ['name', 'email'],
  filterableFields: ['id', 'name', 'email', 'role', 'createdAt'],
  sortableFields: ['name', 'email', 'role', 'createdAt', 'updatedAt'],
  selectableFields: ['id', 'email', 'name', 'role', 'organizationId', 'createdAt', 'updatedAt'],
  defaultSort: '-createdAt',
  maxPageSize: 100,
  include: {
    organization: { select: { id: true, name: true } },
  },
};

export const superAdminUsersQueryValidation: QueryBuilderConfig = {
  searchableFields: ['name', 'email'],
  filterableFields: ['id', 'name', 'email', 'role', 'organizationId', 'createdAt'],
  sortableFields: ['name', 'email', 'role', 'createdAt', 'updatedAt'],
  selectableFields: ['id', 'email', 'name', 'role', 'organizationId', 'createdAt', 'updatedAt'],
  defaultSort: '-createdAt',
  maxPageSize: 100,
  include: {
    organization: { select: { id: true, name: true } },
  },
};
