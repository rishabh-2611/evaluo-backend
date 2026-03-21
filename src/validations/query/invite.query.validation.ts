import { QueryBuilderConfig } from '../../middleware/queryBuilder';

export const adminInvitesQueryValidation: QueryBuilderConfig = {
  searchableFields: ['email'],
  filterableFields: ['email', 'role', 'status', 'createdAt'],
  sortableFields: ['email', 'role', 'status', 'createdAt', 'expiresAt'],
  selectableFields: ['id', 'email', 'role', 'organizationId', 'token', 'status', 'expiresAt', 'createdAt'],
  defaultSort: '-createdAt',
  maxPageSize: 100,
  include: {
    invitedBy: { select: { id: true, name: true, email: true } },
  },
};

export const organizationInvitesQueryValidation: QueryBuilderConfig = {
  searchableFields: ['email'],
  filterableFields: ['email', 'role', 'status', 'createdAt'],
  sortableFields: ['email', 'role', 'status', 'createdAt', 'expiresAt'],
  selectableFields: ['id', 'email', 'role', 'organizationId', 'token', 'status', 'expiresAt', 'createdAt'],
  defaultSort: '-createdAt',
  maxPageSize: 100,
  include: {
    invitedBy: { select: { id: true, name: true, email: true } },
  },
};
