import { NextFunction, Request, Response } from 'express';

type FilterOperator = 'gt' | 'gte' | 'lt' | 'lte';

export interface QueryBuilderConfig {
  searchableFields?: string[];
  filterableFields?: string[];
  sortableFields?: string[];
  selectableFields?: string[];
  defaultSort?: string;
  maxPageSize?: number;
  include?: Record<string, boolean | Record<string, unknown>>;
}

export interface QueryBuilderResult {
  where: Record<string, unknown>;
  orderBy: Array<Record<string, 'asc' | 'desc'>>;
  select?: Record<string, true>;
  include?: Record<string, boolean | Record<string, unknown>>;
  skip?: number;
  take?: number;
  page: number;
  pageSize: number;
  usedPagination: boolean;
}

const VALID_OPERATORS: ReadonlySet<FilterOperator> = new Set(['gt', 'gte', 'lt', 'lte']);

function toPositiveInt(value: unknown): number | undefined {
  if (typeof value !== 'string' || value.trim() === '') return undefined;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return undefined;
  return parsed;
}

function toNonNegativeInt(value: unknown): number | undefined {
  if (typeof value !== 'string' || value.trim() === '') return undefined;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return parsed;
}

function toScalarValue(value: unknown): string | number | boolean {
  if (typeof value !== 'string') return String(value);
  if (value === 'true') return true;
  if (value === 'false') return false;
  const numeric = Number(value);
  if (!Number.isNaN(numeric) && value.trim() !== '') return numeric;
  return value;
}

function parseSort(sortValue: unknown, allowedSorts: Set<string>): Array<Record<string, 'asc' | 'desc'>> {
  if (typeof sortValue !== 'string' || sortValue.trim() === '') return [];

  return sortValue
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((rawField) => {
      const isDesc = rawField.startsWith('-');
      const field = isDesc ? rawField.slice(1) : rawField;
      if (!allowedSorts.has(field)) return undefined;
      return { [field]: isDesc ? 'desc' : 'asc' } as Record<string, 'asc' | 'desc'>;
    })
    .filter((value): value is Record<string, 'asc' | 'desc'> => Boolean(value));
}

function parseFields(
  fieldsValue: unknown,
  selectableFields: Set<string>
): Record<string, true> | undefined {
  if (typeof fieldsValue !== 'string' || fieldsValue.trim() === '') return undefined;

  const fields = fieldsValue
    .split(',')
    .map((field) => field.trim())
    .filter((field) => selectableFields.has(field));

  if (fields.length === 0) return undefined;

  return fields.reduce<Record<string, true>>((acc, field) => {
    acc[field] = true;
    return acc;
  }, {});
}

function parseInclude(
  includeValue: unknown,
  includeConfig: Record<string, boolean | Record<string, unknown>>
): Record<string, boolean | Record<string, unknown>> | undefined {
  if (typeof includeValue !== 'string' || includeValue.trim() === '') return undefined;

  const requested = includeValue
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

  if (requested.length === 0) return undefined;

  const include: Record<string, boolean | Record<string, unknown>> = {};
  for (const relation of requested) {
    if (includeConfig[relation]) {
      include[relation] = includeConfig[relation];
    }
  }

  return Object.keys(include).length > 0 ? include : undefined;
}

function readFilterEntries(query: Request['query']): Record<string, unknown> {
  const filters: Record<string, unknown> = {};

  const rawFilter = query.filter;
  if (rawFilter && typeof rawFilter === 'object' && !Array.isArray(rawFilter)) {
    for (const [key, value] of Object.entries(rawFilter)) {
      filters[key] = value;
    }
  }

  for (const [queryKey, queryValue] of Object.entries(query)) {
    const filterMatch = queryKey.match(/^filter\[([^\]]+)\](?:\[([^\]]+)\])?$/);
    if (!filterMatch) continue;

    const [, field, operator] = filterMatch;
    if (!operator) {
      filters[field] = queryValue;
      continue;
    }

    const existingField = filters[field];
    if (!existingField || typeof existingField !== 'object' || Array.isArray(existingField)) {
      filters[field] = { [operator]: queryValue };
      continue;
    }

    (filters[field] as Record<string, unknown>)[operator] = queryValue;
  }

  return filters;
}

function buildWhere(
  query: Request['query'],
  searchableFields: Set<string>,
  filterableFields: Set<string>
): Record<string, unknown> {
  const andClauses: Array<Record<string, unknown>> = [];

  if (typeof query.search === 'string' && query.search.trim() !== '' && searchableFields.size > 0) {
    const searchText = query.search.trim();
    andClauses.push({
      OR: Array.from(searchableFields).map((field) => ({
        [field]: { contains: searchText, mode: 'insensitive' },
      })),
    });
  }

  const rawFilters = readFilterEntries(query);
  for (const [field, rawValue] of Object.entries(rawFilters)) {
    if (!filterableFields.has(field)) continue;

    if (rawValue && typeof rawValue === 'object' && !Array.isArray(rawValue)) {
      const operatorFilter: Record<string, unknown> = {};
      for (const [operator, operatorValue] of Object.entries(rawValue)) {
        if (!VALID_OPERATORS.has(operator as FilterOperator)) continue;
        operatorFilter[operator] = toScalarValue(operatorValue);
      }
      if (Object.keys(operatorFilter).length > 0) {
        andClauses.push({ [field]: operatorFilter });
      }
      continue;
    }

    andClauses.push({ [field]: toScalarValue(rawValue) });
  }

  if (andClauses.length === 0) return {};
  return { AND: andClauses };
}

export function buildQueryFromRequest(
  req: Request,
  config: QueryBuilderConfig
): QueryBuilderResult {
  const searchableFields = new Set(config.searchableFields ?? []);
  const filterableFields = new Set(config.filterableFields ?? []);
  const sortableFields = new Set(config.sortableFields ?? []);
  const selectableFields = new Set(config.selectableFields ?? []);
  const includeConfig = config.include ?? {};

  const where = buildWhere(req.query, searchableFields, filterableFields);

  const sortInput = req.query.sort ?? config.defaultSort;
  const orderBy = parseSort(sortInput, sortableFields);

  const select = parseFields(req.query.fields, selectableFields);
  const parsedInclude = parseInclude(req.query.include, includeConfig);
  const include = select ? undefined : parsedInclude;

  const maxPageSize = config.maxPageSize ?? 100;
  const page = toPositiveInt(req.query.page) ?? 1;
  const pageSize = Math.min(toPositiveInt(req.query.page_size) ?? 20, maxPageSize);

  const explicitLimit = toPositiveInt(req.query.limit);
  const explicitOffset = toNonNegativeInt(req.query.offset) ?? 0;

  let take: number | undefined;
  let skip: number | undefined;
  let resolvedPage = page;
  let resolvedPageSize = pageSize;
  let usedPagination = false;

  if (explicitLimit !== undefined) {
    const boundedLimit = Math.min(explicitLimit, maxPageSize);
    take = boundedLimit;
    skip = explicitOffset;
    resolvedPageSize = boundedLimit;
    resolvedPage = Math.floor(explicitOffset / boundedLimit) + 1;
    usedPagination = true;
  } else if (req.query.page !== undefined || req.query.page_size !== undefined) {
    take = pageSize;
    skip = (page - 1) * pageSize;
    usedPagination = true;
  }

  return {
    where,
    orderBy,
    select,
    include,
    skip,
    take,
    page: resolvedPage,
    pageSize: resolvedPageSize,
    usedPagination,
  };
}

export function buildPagination(total: number, parsedQuery: QueryBuilderResult) {
  return {
    total,
    page: parsedQuery.page,
    page_size: parsedQuery.usedPagination ? parsedQuery.pageSize : total,
  };
}

export function createQueryBuilder(config: QueryBuilderConfig) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    req.queryBuilder = buildQueryFromRequest(req, config);
    next();
  };
}
