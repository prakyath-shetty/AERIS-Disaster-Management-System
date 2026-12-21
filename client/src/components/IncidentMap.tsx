import { useEffect, useMemo } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { useLanguage } from "../context/useLanguage";
import type { Incident } from "../services/incidentService";

interface IncidentMapProps {
  incidents: Incident[];
  selectedIncidentId?: string;
  onSelectIncident?: (id: string) => void;
}

type Coordinates = [number, number];
type ResourceLabelKey = "mapShelter" | "mapHospital" | "mapFireStation" | "mapPoliceStation" | "mapOtherResource";

type ResourceCategory = {
  type: string;
  labelKey: ResourceLabelKey;
  color: string;
};

type MappableResource = {
  key: string;
  position: Coordinates;
  name: string;
  type: string;
  labelKey: ResourceLabelKey;
  color: string;
  distanceKm?: number;
};

const incidentStatuses = [
  { status: "pending", labelKey: "pending", color: "#df535a" },
  { status: "responding", labelKey: "responding", color: "#3478e5" },
  { status: "resolved", labelKey: "resolved", color: "#16a085" },
] as const;

const resourceCategories: ResourceCategory[] = [
  { type: "shelter", labelKey: "mapShelter", color: "#7c3aed" },
  { type: "hospital", labelKey: "mapHospital", color: "#0284c7" },
  { type: "fire_station", labelKey: "mapFireStation", color: "#ea580c" },
  { type: "police_station", labelKey: "mapPoliceStation", color: "#db2777" },
];

const otherResource: ResourceCategory = {
  type: "other",
  labelKey: "mapOtherResource",
  color: "#64748b",
};

const coordinatesOf = (latitude: unknown, longitude: unknown): Coordinates | null => {
  if (latitude === null || latitude === undefined || latitude === ""
    || longitude === null || longitude === undefined || longitude === "") return null;
  const lat = Number(latitude);
  const lon = Number(longitude);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90
    || !Number.isFinite(lon) || lon < -180 || lon > 180) return null;
  return [lat, lon];
};

const categoryFor = (type: unknown): ResourceCategory => {
  const normalized = String(type ?? "").toLowerCase().replace(/[\s-]+/g, "_");
  return resourceCategories.find((category) => category.type === normalized) ?? otherResource;
};

const incidentIcon = (status: string, selected: boolean) => {
  const color = incidentStatuses.find((item) => item.status === status.toLowerCase())?.color
    ?? incidentStatuses[0].color;
  return L.divIcon({
    className: "",
    html: `<span class="map-marker ${selected ? "map-marker-selected" : ""}" style="--marker:${color}"><i></i></span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
};

const resourceIcon = (category: ResourceCategory) => L.divIcon({
  className: "",
  html: `<span class="map-resource-marker" style="--resource-marker:${category.color}"><i></i></span>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

export default function IncidentMap({
  incidents,
  selectedIncidentId,
  onSelectIncident,
}: IncidentMapProps) {
  const { t } = useLanguage();
  const centerIncident = incidents.find((incident) =>
    (incident._id || incident.id) === selectedIncidentId) ?? incidents[0];
  const center: Coordinates = centerIncident
    ? coordinatesOf(centerIncident.latitude, centerIncident.longitude) ?? [20, 0]
    : [20, 0];
  const resources = useMemo(() => {
    const seen = new Set<string>();
    return (centerIncident?.nearestResources ?? []).flatMap((resource, index) => {
      const position = coordinatesOf(resource.latitude, resource.longitude);
      if (!position) return [];
      const category = categoryFor(resource.type);
      const key = `${category.type}:${position[0].toFixed(5)}:${position[1].toFixed(5)}`;
      if (seen.has(key)) return [];
      seen.add(key);
      const distance = resource.distanceKm === null || resource.distanceKm === undefined
        || resource.distanceKm === "" ? Number.NaN : Number(resource.distanceKm);
      return [{
        key: `${key}:${index}`,
        position,
        name: String(resource.name ?? "").trim() || t("emergencyResource"),
        type: category.type,
        labelKey: category.labelKey,
        color: category.color,
        ...(Number.isFinite(distance) ? { distanceKm: distance } : {}),
      }];
    });
  }, [centerIncident, t]);

  return (
    <div className="incident-map">
      <MapContainer center={center} zoom={centerIncident ? 11 : 2} scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapViewport
          incidents={incidents}
          selectedIncidentId={selectedIncidentId}
          resources={resources}
        />
        {incidents.map((incident) => {
          const id = incident._id || incident.id;
          const position = coordinatesOf(incident.latitude, incident.longitude);
          if (!id || !position) return null;
          const selected = id === selectedIncidentId;
          return (
            <Marker
              key={id}
              position={position}
              icon={incidentIcon(incident.status, selected)}
              title={`${incident.incidentId} · ${t(incident.disasterType.toLowerCase())}`}
              eventHandlers={{ click: () => onSelectIncident?.(id) }}
            >
              <Popup>
                <strong>{incident.incidentId}</strong><br />
                {t(incident.disasterType.toLowerCase())} · {t(incident.severity.toLowerCase())}<br />
                {incident.locationName || t("locationNotResolved")}
              </Popup>
            </Marker>
          );
        })}
        {resources.map((resource) => (
          <Marker
            key={resource.key}
            position={resource.position}
            icon={resourceIcon(categoryFor(resource.type))}
            title={`${resource.name} · ${t(resource.labelKey)}`}
          >
            <Popup>
              <strong>{resource.name}</strong><br />
              {t(resource.labelKey)}
              {resource.distanceKm !== undefined && <> · {resource.distanceKm.toFixed(1)} km</>}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      <div className="map-legend" role="group" aria-label={`${t("incidents")} / ${t("resources")}`}>
        <div className="map-legend-group">
          <strong>{t("incidents")}</strong>
          {incidentStatuses.map((item) => (
            <span className="map-legend-item" key={item.status}>
              <i className="map-legend-dot" style={{ backgroundColor: item.color }} />
              {t(item.labelKey)}
            </span>
          ))}
        </div>
        <div className="map-legend-group">
          <strong>{t("resources")}</strong>
          {resourceCategories.map((category) => (
            <span className="map-legend-item" key={category.type}>
              <i className="map-legend-dot" style={{ backgroundColor: category.color }} />
              {t(category.labelKey)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function MapViewport({
  incidents,
  selectedIncidentId,
  resources,
}: {
  incidents: Incident[];
  selectedIncidentId?: string;
  resources: MappableResource[];
}) {
  const map = useMap();
  useEffect(() => {
    const selected = incidents.find((incident) =>
      (incident._id || incident.id) === selectedIncidentId);
    if (selected) {
      const selectedPosition = coordinatesOf(selected.latitude, selected.longitude);
      if (!selectedPosition) return;
      const positions = [selectedPosition, ...resources.map((resource) => resource.position)];
      if (positions.length === 1) {
        map.flyTo(selectedPosition, Math.max(map.getZoom(), 12), { duration: 0.6 });
      } else {
        map.flyToBounds(positions, { padding: [32, 32], maxZoom: 12, duration: 0.6 });
      }
      return;
    }
    const positions = incidents.flatMap((incident) => {
      const position = coordinatesOf(incident.latitude, incident.longitude);
      return position ? [position] : [];
    });
    if (positions.length === 1) {
      map.setView(positions[0], 12);
      return;
    }
    if (positions.length > 1) map.fitBounds(positions, { padding: [28, 28], maxZoom: 12 });
  }, [incidents, map, resources, selectedIncidentId]);
  return null;
}
