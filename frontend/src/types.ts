export interface SummaryData {
  tripleCount: number;
  artifactCount: number;
  sourceRecordCount: number;
  countryCount: number;
  continentCount: number;
  categoryCount: number;
  sharedArtifactCount: number;
  nativeNameCount: number;
  linkedCountryCount: number;
  linkedArtifactCount: number;
  associationCount: number;
  categoryCounts: Record<string, number>;
  continentCounts: Record<string, { countries: number; artifacts: number }>;
  sportsVsNonSports: {
    sports: number;
    nonSports: number;
  };
}

export interface CountryData {
  id: string;
  iso: string;
  name: string;
  continent: string;
  artifactCount: number;
  categoryCounts: Record<string, number>;
  wikidataId: string | null;
  sameAs: string[];
}

export interface ArtifactData {
  id: string;
  name: string;
  nativeName?: string;
  rdfClass: string;
  category: string;
  countries: string[];
  subprop?: string;
  sourceRef?: string;
  wikidataId?: string;
  sameAs?: string[];
}

export interface OntologyClass {
  id: string;
  subClassOf: string[];
  comment: string | null;
}

export interface OntologyObjectProperty {
  id: string;
  domain: string[];
  range: string[];
  subPropertyOf: string[];
  functional: boolean;
  inverseFunctional: boolean;
}

export interface OntologyDatatypeProperty {
  id: string;
  domain: string[];
  range: string[];
  functional: boolean;
}

export interface OntologyData {
  namespace: string;
  classes: OntologyClass[];
  objectProperties: OntologyObjectProperty[];
  datatypeProperties: OntologyDatatypeProperty[];
}

export interface SparqlQueryItem {
  id: string;
  code: string;
  title: string;
  file: string;
  federated: boolean;
  directEndpoint?: boolean;
  sparql: string;
}

export type TabId = 'overview' | 'explorer' | 'graph' | 'sparql' | 'ontology' | 'explainer';
