// Single source of truth for all searchable diamond filters.
// Used by: prompt builder, AI schema, backend validator, SQL builder.

export const COLOR_GRADES   = ["D","E","F","G","H","I","J","K","L","M"];
export const CLARITY_GRADES = ["FL","IF","VVS1","VVS2","VS1","VS2","SI1","SI2","I1","I2","I3"];
export const CUT_GRADES     = ["Excellent","Very Good","Good","Fair","Poor"];
export const POLISH_GRADES  = ["Excellent","Very Good","Good","Fair","Poor"];
export const SYMMETRY_GRADES= ["Excellent","Very Good","Good","Fair","Poor"];
export const FLUOR_GRADES   = ["None","Faint","Medium","Strong","Very Strong"];
export const LAB_VALUES     = ["GIA","IGI","HRD","AGS","EGL"];
export const AVAIL_VALUES   = ["available","hold","sold"];

// Ordered scale index helpers — used by SQL builder for range queries on enum columns
export const COLOR_INDEX    = Object.fromEntries(COLOR_GRADES.map((v,i)=>[v,i]));
export const CLARITY_INDEX  = Object.fromEntries(CLARITY_GRADES.map((v,i)=>[v,i]));

/**
 * Each filter entry:
 *   key            – JSON key prefix (e.g. "carat" → min_carat / max_carat)
 *   column         – actual DB column name
 *   type           – "numeric" | "enum" | "enum_range" | "string"
 *   values         – allowed values for enum/enum_range (null for numeric/string)
 *   orderedScale   – for enum_range: ordered array for range expansion
 *   supportsRange  – true if min_X / max_X are valid AI output keys
 *   exactTolerance – for numeric: ±tolerance for exact value queries
 */
export const FILTER_CONFIG = [
  {
    key: "shape",
    column: "shape",
    type: "enum",
    values: ["Round","Oval","Princess","Emerald","Cushion","Pear","Marquise","Radiant","Asscher","Heart"],
    supportsRange: false,
  },
  {
    key: "carat",
    column: "carat",
    type: "numeric",
    values: null,
    supportsRange: true,
    exactTolerance: 0.1,
  },
  {
    key: "color",
    column: "color",
    type: "enum_range",
    values: COLOR_GRADES,
    orderedScale: COLOR_GRADES,
    supportsRange: true,
  },
  {
    key: "clarity",
    column: "clarity",
    type: "enum_range",
    values: CLARITY_GRADES,
    orderedScale: CLARITY_GRADES,
    supportsRange: true,
  },
  {
    key: "cut",
    column: "cut",
    type: "enum",
    values: CUT_GRADES,
    supportsRange: false,
  },
  {
    key: "polish",
    column: "polish",
    type: "enum",
    values: POLISH_GRADES,
    supportsRange: false,
  },
  {
    key: "symmetry",
    column: "symmetry",
    type: "enum",
    values: SYMMETRY_GRADES,
    supportsRange: false,
  },
  {
    key: "fluorescence",
    column: "fluorescence",
    type: "enum",
    values: FLUOR_GRADES,
    supportsRange: false,
  },
  {
    key: "lab",
    column: "lab",
    type: "enum",
    values: LAB_VALUES,
    supportsRange: false,
  },
  {
    key: "price_inr",
    column: "price_inr",
    type: "numeric",
    values: null,
    supportsRange: true,
    exactTolerance: null,
  },
  {
    key: "depth_pct",
    column: "depth_pct",
    type: "numeric",
    values: null,
    supportsRange: true,
    exactTolerance: null,
  },
  {
    key: "table_pct",
    column: "table_pct",
    type: "numeric",
    values: null,
    supportsRange: true,
    exactTolerance: null,
  },
  {
    key: "length_mm",
    column: "length_mm",
    type: "numeric",
    values: null,
    supportsRange: true,
    exactTolerance: null,
  },
  {
    key: "width_mm",
    column: "width_mm",
    type: "numeric",
    values: null,
    supportsRange: true,
    exactTolerance: null,
  },
  {
    key: "depth_mm",
    column: "depth_mm",
    type: "numeric",
    values: null,
    supportsRange: true,
    exactTolerance: null,
  },
  {
    key: "ratio",
    column: "ratio",
    type: "numeric",
    values: null,
    supportsRange: true,
    exactTolerance: null,
  },
  {
    key: "cert_no",
    column: "cert_no",
    type: "string",
    values: null,
    supportsRange: false,
  },
  {
    key: "stock_id",
    column: "stock_id",
    type: "string",
    values: null,
    supportsRange: false,
  },
  {
    key: "inscription",
    column: "inscription",
    type: "string",
    values: null,
    supportsRange: false,
  },
  {
    key: "availability",
    column: "availability",
    type: "enum",
    values: AVAIL_VALUES,
    supportsRange: false,
  },
];
