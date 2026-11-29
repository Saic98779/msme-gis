// Internal record = Enterprise Master row (POST /api/v1/enterprise-master/search).
// Field names kept verbatim from the API so no mapping layer is needed.
export interface MsmeUnit {
  id?: string // mongo id — used as the update path param
  identifierNumber?: number // stable numeric id

  masterUnitName?: string
  masterUnitNameClean?: string
  masterUnitNameOriginal?: string
  masterNameOfEnterprenuer?: string
  masterMobile?: string | number
  masterEmail?: string

  masterAddress?: string
  masterAddressHouseNo?: string
  masterAddressStreetName?: string
  masterAddressLocation?: string
  masterDistrict?: string
  masterMandal?: string
  masterVillage?: string
  masterPincode?: string | number
  masterCommDistrict?: string
  masterLatitude?: string | number
  masterLongitude?: string | number
  districtAllotted?: string

  masterSector?: string
  masterMsmeCategory?: string
  masterMsmeType?: string
  masterMsmeConstitution?: string
  masterProductName?: string
  masterLineofactivity?: string
  masterInvestmentLakhs?: string | number
  masterTurnover?: string | number
  masterNoOfEmployees?: string | number
  masterNoOfFemales?: string | number
  masterNoOfMaleEmp?: string | number
  masterSocialCategory?: string
  masterWomenEnterprenuer?: string
  masterDifferentlyAbled?: string
  masterCommencementDate?: string

  udyamUdyamRegistrationNo?: string
  udyamGender?: string
  udyamIncorporationDate?: string
  udyamDic?: string
  udyamState?: string | number

  cataloguePresentStatus?: string
  catalogueUnitStatus?: string
  catalogueRegistrationNumber?: string
  dataSource?: string

  // duplicate signals computed by the backend
  strictDuplicateKey?: string
  masterUnitNameKey?: string
  unitNameOccurrences?: number
  unitNameDuplicate?: boolean
  isDuplicate?: boolean

  [k: string]: unknown
}

export interface EnterprisePage {
  content: MsmeUnit[]
  pageNumber: number
  pageSize: number
  totalElements: number
  totalPages: number
}

export interface ApiResponse<T = unknown> {
  data: T
  code?: number
  message?: string
  success?: boolean
  timestamp?: string
}

export interface PageResult<T> {
  content: T[]
  totalElements: number
  totalPages: number
  page: number
  size: number
}

export interface EnterpriseSearchRequest {
  filters?: Record<string, unknown>
  unitName?: string
  mobileNumber?: string
  district?: string
  page?: number // 1-based (API convention)
  size?: number
}

export interface AddressParseResult {
  mandalStatus?: string
  mandal?: string
  multipleMandals?: string[]
  villageStatus?: string
  village?: string
  multipleVillages?: string[]
}

// ----- Duplicate grouping -----
export interface DuplicateCandidate {
  unit: MsmeUnit
  score: number
}

export interface DuplicateGroup {
  groupId: string
  matchReason: string
  confidence: number
  candidates: DuplicateCandidate[]
}
