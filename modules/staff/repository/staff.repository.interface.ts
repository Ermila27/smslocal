// modules/staff/repository/staff.repository.interface.ts

import type {
  Staff,
  StaffRole,
  CreateStaffRepositoryDto,
  UpdateStaffRepositoryDto,
  StaffListQueryParams,
  PaginatedResult,
} from '../types';

/* -------------------------------------------------------------------------- */
/*                           STAFF REPOSITORY API                             */
/* -------------------------------------------------------------------------- */

export interface IStaffRepository {
  /* ---------------------------------------------------------------------- */
  /*                                CREATION                                */
  /* ---------------------------------------------------------------------- */

  create(
    data: CreateStaffRepositoryDto
  ): Promise<Staff>;

  /* ---------------------------------------------------------------------- */
  /*                             EXISTENCE CHECKS                           */
  /* ---------------------------------------------------------------------- */

  isUsernameTaken(
    username: string
  ): Promise<boolean>;

  /* ---------------------------------------------------------------------- */
  /*                              SINGLE ENTITY                             */
  /* ---------------------------------------------------------------------- */

  findById(
    staffId: string
  ): Promise<Staff | null>;

  findByUsername(
    username: string
  ): Promise<Staff | null>;

  /* ---------------------------------------------------------------------- */
  /*                              LIST QUERIES                              */
  /* ---------------------------------------------------------------------- */

  getStaffList(
    params: StaffListQueryParams
  ): Promise<PaginatedResult<Staff>>;

  getPaginated(
    params: StaffListQueryParams
  ): Promise<PaginatedResult<Staff>>;

  getAll(
    role?: StaffRole
  ): Promise<Staff[]>;

  getStaffByRole(
    role: StaffRole
  ): Promise<Staff[]>;

  /* ---------------------------------------------------------------------- */
  /*                              DETAIL QUERY                              */
  /* ---------------------------------------------------------------------- */

  findByUserId(
    userId: string
  ): Promise<Staff | null>;

  /* ---------------------------------------------------------------------- */
  /*                                 UPDATE                                 */
  /* ---------------------------------------------------------------------- */

  update(
    staffId: string,
    data: UpdateStaffRepositoryDto
  ): Promise<Staff>;

  /* ---------------------------------------------------------------------- */
  /*                             STATE CHANGES                              */
  /* ---------------------------------------------------------------------- */

  softDelete(
    staffId: string
  ): Promise<void>;

  setActive(
    staffId: string,
    isActive: boolean
  ): Promise<Staff>;
}
