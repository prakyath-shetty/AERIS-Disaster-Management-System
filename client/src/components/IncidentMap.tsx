import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

interface IncidentMapProps {
  incidents: any[];
}

const IncidentMap = ({
  incidents,
}: IncidentMapProps) => {
  return (
    <MapContainer
      center={[12.9716, 77.5946]}
      zoom={10}
      style={{
        height: "500px",
        width: "100%",
        borderRadius: "12px",
      }}
    >
      <TileLayer
        attribution="&copy; OpenStreetMap"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {incidents.map((incident) => (
        <Marker
          key={incident._id}
          position={[
            incident.latitude,
            incident.longitude,
          ]}
        >
          <Popup>
            <strong>
              {incident.incidentId}
            </strong>

            <br />

            Type:
            {" "}
            {incident.disasterType}

            <br />

            Status:
            {" "}
            {incident.status}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
};

export default IncidentMap;