import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
} from "react-leaflet";
import L from "leaflet";
import "leaflet-routing-machine";
import { useEffect } from "react";
import { useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

interface IncidentMapProps {
  incidents: any[];
}

const IncidentMap = ({
  incidents,
}: IncidentMapProps) => {
   const selectedIncident = incidents[0];

const nearestResource =
  selectedIncident?.nearestResources?.[0];

const resourceLocation =
  nearestResource
    ? [
        nearestResource.latitude,
        nearestResource.longitude,
      ]
    : null;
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
     {resourceLocation && (
  <RoutingMachine
    start={[
      selectedIncident.latitude,
      selectedIncident.longitude,
    ]}
    end={resourceLocation as [
      number,
      number
    ]}
  />
)}{resourceLocation && (
  <Marker
    position={
      resourceLocation as [
        number,
        number
      ]
    }
  >
    <Popup>
      {nearestResource.name}
      <br />
      {nearestResource.distance}
    </Popup>
  </Marker>
)}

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
function RoutingMachine({
  start,
  end,
}: {
  start: [number, number];
  end: [number, number];
}) {
  const map = useMap();

  useEffect(() => {
    const routingControl =(L as any).Routing.control({
      waypoints: [
        L.latLng(start[0], start[1]),
        L.latLng(end[0], end[1]),
      ],
      routeWhileDragging: false,
      show: false,
      addWaypoints: false,
    }).addTo(map);

    return () => {
      map.removeControl(routingControl);
    };
  }, [map, start, end]);

  return null;
}

export default IncidentMap;