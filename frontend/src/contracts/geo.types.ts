/**
 * Standard RFC 7946 GeoJSON representations for Vantage geospatial operations.
 */

export type LngLat = [longitude: number, latitude: number];

export type GeoPointGeometry = {
  type: "Point";
  coordinates: LngLat;
};

export type GeoLineStringGeometry = {
  type: "LineString";
  coordinates: LngLat[];
};

export type GeoPolygonGeometry = {
  type: "Polygon";
  coordinates: LngLat[][];
};

export type GeoGeometry = GeoPointGeometry | GeoLineStringGeometry | GeoPolygonGeometry;

export type GeoJsonFeature<G extends GeoGeometry = GeoGeometry, P = Record<string, unknown>> = {
  type: "Feature";
  id?: string;
  geometry: G;
  properties: P;
};

export type GeoJsonFeatureCollection<G extends GeoGeometry = GeoGeometry, P = Record<string, unknown>> = {
  type: "FeatureCollection";
  features: GeoJsonFeature<G, P>[];
};
