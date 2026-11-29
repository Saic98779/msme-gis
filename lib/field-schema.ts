import type { MsmeUnit } from "./types"

export type FieldType = "text" | "bool" | "list"

export interface FieldDef {
  key: keyof MsmeUnit
  label: string
  type?: FieldType
  key_identity?: boolean
}

export interface FieldGroup {
  title: string
  fields: FieldDef[]
}

export const FIELD_GROUPS: FieldGroup[] = [
  {
    title: "Unit Identity",
    fields: [
      { key: "masterUnitName", label: "Unit Name", key_identity: true },
      { key: "masterNameOfEnterprenuer", label: "Entrepreneur", key_identity: true },
      { key: "masterMobile", label: "Mobile", key_identity: true },
      { key: "udyamUdyamRegistrationNo", label: "Udyam Reg. No", key_identity: true },
      { key: "masterEmail", label: "Email" },
      { key: "catalogueRegistrationNumber", label: "Registration No" },
    ],
  },
  {
    title: "Address",
    fields: [
      { key: "masterAddressHouseNo", label: "House No" },
      { key: "masterAddressStreetName", label: "Street" },
      { key: "masterAddressLocation", label: "Location" },
      { key: "masterVillage", label: "Village", key_identity: true },
      { key: "masterMandal", label: "Mandal", key_identity: true },
      { key: "masterDistrict", label: "District", key_identity: true },
      { key: "masterCommDistrict", label: "Comm. District" },
      { key: "masterPincode", label: "Pincode" },
      { key: "masterAddress", label: "Full Address" },
      { key: "masterLatitude", label: "Latitude" },
      { key: "masterLongitude", label: "Longitude" },
    ],
  },
  {
    title: "Entrepreneur",
    fields: [
      { key: "udyamGender", label: "Gender" },
      { key: "masterSocialCategory", label: "Social Category" },
      { key: "masterWomenEnterprenuer", label: "Women Entrepreneur" },
      { key: "masterDifferentlyAbled", label: "Differently Abled" },
    ],
  },
  {
    title: "Enterprise",
    fields: [
      { key: "masterMsmeType", label: "MSME Type" },
      { key: "masterMsmeCategory", label: "Category" },
      { key: "masterMsmeConstitution", label: "Constitution" },
      { key: "masterSector", label: "Sector" },
      { key: "masterProductName", label: "Product" },
      { key: "masterLineofactivity", label: "Line of Activity" },
      { key: "masterCommencementDate", label: "Commencement Date" },
      { key: "udyamIncorporationDate", label: "Incorporation Date" },
      { key: "masterNoOfEmployees", label: "Total Employees" },
      { key: "masterNoOfMaleEmp", label: "Male Employees" },
      { key: "masterNoOfFemales", label: "Female Employees" },
    ],
  },
  {
    title: "Finance",
    fields: [
      { key: "masterInvestmentLakhs", label: "Investment (₹ Lakhs)" },
      { key: "masterTurnover", label: "Turnover (₹)" },
    ],
  },
]

export const ALL_FIELDS: FieldDef[] = FIELD_GROUPS.flatMap((g) => g.fields)

export function fieldLabel(key: keyof MsmeUnit): string {
  return ALL_FIELDS.find((f) => f.key === key)?.label ?? String(key)
}

export function displayValue(v: unknown, type?: FieldType): string {
  if (type === "bool") return v === true ? "Yes" : v === false ? "No" : "—"
  if (Array.isArray(v)) return v.length ? v.join(", ") : "—"
  const s = v === null || v === undefined ? "" : String(v).trim()
  return s === "" || s.toLowerCase() === "null" ? "—" : s
}
